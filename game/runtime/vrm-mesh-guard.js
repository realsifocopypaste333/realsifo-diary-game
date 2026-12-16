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

  for (const mesh of candidates) {
    try {
      if (typeof mesh.computeWorldMatrix === "function") mesh.computeWorldMatrix(true);
      const info = mesh.getBoundingInfo();
      const box = info && info.boundingBox;
      const meshMin = box && box.minimumWorld;
      const meshMax = box && box.maximumWorld;

      if (!isSaneWorldVector(meshMin) || !isSaneWorldVector(meshMax) ||
          meshMax.x < meshMin.x || meshMax.y < meshMin.y || meshMax.z < meshMin.z) {
        ignoredBoundsCount += 1;
        continue;
      }

      min.x = Math.min(min.x, meshMin.x);
      min.y = Math.min(min.y, meshMin.y);
      min.z = Math.min(min.z, meshMin.z);
      max.x = Math.max(max.x, meshMax.x);
      max.y = Math.max(max.y, meshMax.y);
      max.z = Math.max(max.z, meshMax.z);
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
    ignoredBoundsCount
  };
}
