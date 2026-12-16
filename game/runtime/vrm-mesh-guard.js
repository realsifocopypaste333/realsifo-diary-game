/**
 * Structural mesh guard for Babylon.js VRM bounds traversal.
 *
 * Babylon.js Node.getHierarchyBoundingVectors() walks every descendant node,
 * including TransformNode skeleton/bone nodes, before applying its predicate.
 * Those nodes do not implement getTotalVertices(). Never call mesh-only APIs
 * until their presence has been checked.
 */
export function isRenderableVrmMesh(candidate) {
  if (!candidate ||
      typeof candidate.getTotalVertices !== "function" ||
      typeof candidate.getBoundingInfo !== "function") {
    return false;
  }
  const totalVertices = candidate.getTotalVertices();
  return Number.isFinite(totalVertices) && totalVertices > 0;
}
