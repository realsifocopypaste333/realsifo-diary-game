/** Safe finite bounds for real Babylon.js VRM geometry, including stale skinned-mesh world AABBs. */
const MAX_ABS_WORLD_COORDINATE = 1_000_000;
export function isRenderableVrmMesh(candidate) {
  if (!candidate || typeof candidate.getTotalVertices !== "function" || typeof candidate.getBoundingInfo !== "function") return false;
  try { const n = candidate.getTotalVertices(); return Number.isFinite(n) && n > 0; } catch { return false; }
}
function sane(v) {
  return !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z) &&
    Math.abs(v.x) <= MAX_ABS_WORLD_COORDINATE && Math.abs(v.y) <= MAX_ABS_WORLD_COORDINATE && Math.abs(v.z) <= MAX_ABS_WORLD_COORDINATE;
}
function ordered(min, max) { return sane(min) && sane(max) && max.x >= min.x && max.y >= min.y && max.z >= min.z; }
function transformedLocalBounds(minimum, maximum, matrix) {
  const m = matrix && matrix.m;
  if (!sane(minimum) || !sane(maximum) || !m || m.length < 16 || !Array.from(m).every(Number.isFinite)) return null;
  const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const x of [minimum.x, maximum.x]) for (const y of [minimum.y, maximum.y]) for (const z of [minimum.z, maximum.z]) {
    const w = x*m[3] + y*m[7] + z*m[11] + m[15];
    if (!Number.isFinite(w) || Math.abs(w) < 1e-12) return null;
    const p = { x:(x*m[0]+y*m[4]+z*m[8]+m[12])/w, y:(x*m[1]+y*m[5]+z*m[9]+m[13])/w, z:(x*m[2]+y*m[6]+z*m[10]+m[14])/w };
    if (!sane(p)) return null;
    min.x=Math.min(min.x,p.x); min.y=Math.min(min.y,p.y); min.z=Math.min(min.z,p.z);
    max.x=Math.max(max.x,p.x); max.y=Math.max(max.y,p.y); max.z=Math.max(max.z,p.z);
  }
  return ordered(min,max) ? {min,max} : null;
}
function readBounds(mesh) {
  const info=mesh.getBoundingInfo(), box=info && info.boundingBox;
  if (!box) return null;
  const local=transformedLocalBounds(box.minimum,box.maximum,typeof mesh.getWorldMatrix==="function" ? mesh.getWorldMatrix() : null);
  if (local) return local;
  if (ordered(box.minimumWorld,box.maximumWorld)) return {
    min:{x:box.minimumWorld.x,y:box.minimumWorld.y,z:box.minimumWorld.z},
    max:{x:box.maximumWorld.x,y:box.maximumWorld.y,z:box.maximumWorld.z}
  };
  return null;
}
export function measureRenderableVrmBounds(root) {
  if (!root) throw new Error("Cannot measure VRM geometry without a root node.");
  if (typeof root.computeWorldMatrix==="function") root.computeWorldMatrix(true);
  const candidates=new Set();
  if (isRenderableVrmMesh(root)) candidates.add(root);
  if (typeof root.getChildMeshes==="function") for (const mesh of root.getChildMeshes(false)) if (isRenderableVrmMesh(mesh)) candidates.add(mesh);
  const min={x:Infinity,y:Infinity,z:Infinity}, max={x:-Infinity,y:-Infinity,z:-Infinity};
  const meshes=[]; let vertexCount=0, ignoredBoundsCount=0; const invalidNames=[];
  for (const mesh of candidates) {
    try {
      if (typeof mesh.computeWorldMatrix==="function") mesh.computeWorldMatrix(true);
      const bounds=readBounds(mesh);
      if (!bounds) { ignoredBoundsCount++; invalidNames.push(String(mesh.name||mesh.id||"unnamed mesh")); continue; }
      min.x=Math.min(min.x,bounds.min.x); min.y=Math.min(min.y,bounds.min.y); min.z=Math.min(min.z,bounds.min.z);
      max.x=Math.max(max.x,bounds.max.x); max.y=Math.max(max.y,bounds.max.y); max.z=Math.max(max.z,bounds.max.z);
      meshes.push(mesh); vertexCount+=mesh.getTotalVertices();
    } catch { ignoredBoundsCount++; invalidNames.push(String(mesh.name||mesh.id||"unnamed mesh")); }
  }
  if (!meshes.length || !ordered(min,max)) throw new Error(
    "VRM has no usable finite world bounds from renderable geometry meshes. Renderable candidates: "+candidates.size+
    "; ignored invalid mesh bounds: "+ignoredBoundsCount+
    (invalidNames.length ? "; affected meshes: "+invalidNames.join(", ") : "")+
    ". Empty GLB container bounds are intentionally excluded."
  );
  return {bounds:{min,max},meshes,meshCount:meshes.length,vertexCount,ignoredBoundsCount};
}
