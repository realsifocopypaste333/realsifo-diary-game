import assert from "node:assert/strict";
import { MeshBuilder, NullEngine, Scene, TransformNode } from "@babylonjs/core";
import { isRenderableVrmMesh } from "../game/runtime/vrm-mesh-guard.js";

const engine = new NullEngine({ renderWidth: 64, renderHeight: 64, textureSize: 64 });
const scene = new Scene(engine);

try {
  const root = new TransformNode("vrm-root", scene);
  const skeletonNode = new TransformNode("vrm-skeleton-bone", scene);
  skeletonNode.parent = root;

  // A simple geometry probe, not a character. The regression is about Babylon's
  // hierarchy traversal calling its predicate on TransformNode descendants.
  const geometry = MeshBuilder.CreateBox("vrm-geometry-probe", { size: 1 }, scene);
  geometry.parent = skeletonNode;
  geometry.position.y = 1;

  const visited = [];
  const bounds = root.getHierarchyBoundingVectors(true, candidate => {
    visited.push(candidate);
    return isRenderableVrmMesh(candidate);
  });

  assert.ok(visited.includes(skeletonNode), "test must visit a TransformNode descendant");
  assert.equal(isRenderableVrmMesh(skeletonNode), false,
    "TransformNode must be rejected before any Mesh-only method call");
  assert.equal(isRenderableVrmMesh(geometry), true,
    "renderable Babylon Mesh must pass the guard");
  assert.ok(Number.isFinite(bounds.min.y) && Number.isFinite(bounds.max.y));
  assert.ok(bounds.max.y > bounds.min.y,
    "guarded hierarchy bounds must still include the real mesh geometry");

  const malformed = { getBoundingInfo() { return {}; } };
  assert.equal(isRenderableVrmMesh(malformed), false,
    "partial mesh-like objects must be rejected safely");

  console.log("PASS: TransformNode skeleton descendants are safely rejected by the VRM mesh guard.");
  console.log("PASS: real Babylon Mesh geometry still contributes to hierarchy bounds.");
  console.log("PASS: malformed mesh-like objects do not throw.");
} finally {
  scene.dispose();
  engine.dispose();
}
