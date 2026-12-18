/**
 * Safe VRM geometry measurement for Babylon.js.
 *
 * Do not use Node.getHierarchyBoundingVectors() on a GLB root mesh: Babylon
 * includes the root Mesh's own bounding info before applying the descendants
 * predicate. Empty glTF "__root__" containers can therefore contribute
 * sentinel bounds (roughly +/-3.2e38) even when child geometry is valid.
 *
 * This module measures only actual renderable Mesh objects, one at a time,
 * and unions their world-space boxes. TransformNode skeleton/bone nodes and
 * empty GLB container bounds are never considered.
 */
const MAX_ABS_WORLD_COORDINATE = 1_000_000;
function boundsFromVertexPositions(mesh) {
  let positions;
  try { positions = mesh.getVerticesData("position"); } catch { return null; }
  if (!positions || positions.length < 9) return null;
  let matrix = null;
  try {
    const candidate = mesh.getWorldMatrix?.();
    if (candidate?.m?.length >= 16 && Array.from(candidate.m).every(Number.isFinite)) matrix = candidate.m;
  } catch {}
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  let validVertices = 0;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const px = Number(positions[i]), py = Number(positions[i + 1]), pz = Number(positions[i + 2]);
    if (![px, py, pz].every(Number.isFinite)) continue;
    let x = px, y = py, z = pz;
    if (matrix) {
      const w = px * matrix[3] + py * matrix[7] + pz * matrix[11] + matrix[15];
      if (!Number.isFinite(w) || Math.abs(w) < 1e-8) continue;
      x = (px * matrix[0] + py * matrix[4] + pz * matrix[8] + matrix[12]) / w;
      y = (px * matrix[1] + py * matrix[5] + pz * matrix[9] + matrix[13]) / w;
      z = (px * matrix[2] + py * matrix[6] + pz * matrix[10] + matrix[14]) / w;
    }
    const point = { x, y, z };
    if (!isSaneWorldVector(point)) continue;
    min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
    max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
    validVertices += 1;
  }
  if (!validVertices || !isSaneWorldVector(min) || !isSaneWorldVector(max)) return null;
  return { min, max, validVertices };
}

export function isRenderableVrmMesh(candidate) {
  if (!candidate ||
      typeof candidate.getTotalVertices !== "function" ||
      typeof candidate.getBoundingInfo !== "function") {
    return false;
  }
  try {
    const totalVertices = candidate.getTotalVertices();
    return Number.isFinite(totalVertices) && totalVertices > 0;
  } catch {
    return false;
  }
}

function isSaneWorldVector(vector) {
  return !!vector &&
    Number.isFinite(vector.x) &&
    Number.isFinite(vector.y) &&
    Number.isFinite(vector.z) &&
    Math.abs(vector.x) <= MAX_ABS_WORLD_COORDINATE &&
    Math.abs(vector.y) <= MAX_ABS_WORLD_COORDINATE &&
    Math.abs(vector.z) <= MAX_ABS_WORLD_COORDINATE;
}

export function measureRenderableVrmBounds(root) {
  if (!root) throw new Error("Cannot measure VRM geometry without a root node.");

  if (typeof root.computeWorldMatrix === "function") root.computeWorldMatrix(true);

  const candidates = new Set();
  if (isRenderableVrmMesh(root)) candidates.add(root);
  if (typeof root.getChildMeshes === "function") {
    for (const mesh of root.getChildMeshes(false)) {
      if (isRenderableVrmMesh(mesh)) candidates.add(mesh);
    }
  }

  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  const meshes = [];
  let vertexCount = 0;
  let ignoredBoundsCount = 0;
  let recoveredBoundsCount = 0;

  for (const mesh of candidates) {
    try {
      try { if (typeof mesh.refreshBoundingInfo === "function") mesh.refreshBoundingInfo(true); } catch {}
      if (typeof mesh.computeWorldMatrix === "function") mesh.computeWorldMatrix(true);
      const info = mesh.getBoundingInfo();
      const box = info && info.boundingBox;
      const meshMin = box && box.minimumWorld;
      const meshMax = box && box.maximumWorld;

      let usableMin = meshMin, usableMax = meshMax;
      if (!isSaneWorldVector(usableMin) || !isSaneWorldVector(usableMax) ||
          usableMax.x < usableMin.x || usableMax.y < usableMin.y || usableMax.z < usableMin.z) {
        const recovered = boundsFromVertexPositions(mesh);
        if (!recovered) { ignoredBoundsCount += 1; continue; }
        usableMin = recovered.min;
        usableMax = recovered.max;
        recoveredBoundsCount += 1;
      }
      min.x = Math.min(min.x, usableMin.x);
      min.y = Math.min(min.y, usableMin.y);
      min.z = Math.min(min.z, usableMin.z);
      max.x = Math.max(max.x, usableMax.x);
      max.y = Math.max(max.y, usableMax.y);
      max.z = Math.max(max.z, usableMax.z);
      meshes.push(mesh);
      vertexCount += mesh.getTotalVertices();
    } catch {
      ignoredBoundsCount += 1;
    }
  }

  if (!meshes.length ||
      !Number.isFinite(min.x) || !Number.isFinite(min.y) || !Number.isFinite(min.z) ||
      !Number.isFinite(max.x) || !Number.isFinite(max.y) || !Number.isFinite(max.z)) {
    throw new Error(
      "VRM has no usable finite world bounds from renderable geometry meshes. " +
      "Renderable candidates: " + candidates.size +
      "; ignored invalid mesh bounds: " + ignoredBoundsCount +
      ". Empty GLB container bounds are intentionally excluded."
    );
  }

  return {
    bounds: { min, max },
    meshes,
    meshCount: meshes.length,
    vertexCount,
    ignoredBoundsCount,
    recoveredBoundsCount
  };
}
