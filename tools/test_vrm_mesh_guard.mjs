import assert from "node:assert/strict";
import {
  BoundingInfo, Mesh, MeshBuilder, NullEngine, Scene, TransformNode, Vector3
} from "@babylonjs/core";
import {
  isRenderableVrmMesh,
  measureRenderableVrmBounds
} from "../game/runtime/vrm-mesh-guard.js";

const engine = new NullEngine({ renderWidth: 64, renderHeight: 64, textureSize: 64 });
const scene = new Scene(engine);

try {
  // Reproduce the empty glTF "__root__" sentinel bounds behind the 6.479e38
  // height report. The root is a Mesh instance but has no vertex geometry.
  const root = new Mesh("__root__", scene);
  root.setBoundingInfo(new BoundingInfo(
    new Vector3(-3.2398628e38, -3.2398628e38, -3.2398628e38),
    new Vector3( 3.2398628e38,  3.2398628e38,  3.2398628e38)
  ));

  const skeletonNode = new TransformNode("vrm-skeleton-bone", scene);
  skeletonNode.parent = root;

  const geometry = MeshBuilder.CreateBox("vrm-real-geometry-probe", { size: 1 }, scene);
  geometry.parent = skeletonNode;
  geometry.position.y = 1;

  root.computeWorldMatrix(true);
  const measured = measureRenderableVrmBounds(root);
  const height = measured.bounds.max.y - measured.bounds.min.y;

  assert.equal(root.getTotalVertices(), 0, "GLB container must remain an empty root");
  assert.ok(root.getBoundingInfo().boundingBox.maximumWorld.x > 1e38,
    "test fixture must contain the reported huge root sentinel");
  assert.equal(isRenderableVrmMesh(skeletonNode), false,
    "TransformNode skeleton must be rejected before Mesh-only APIs");
  assert.equal(isRenderableVrmMesh(geometry), true,
    "real Babylon Mesh geometry must pass the structural guard");
  assert.equal(measured.meshCount, 1,
    "only real child geometry should contribute to VRM bounds");
  assert.equal(measured.vertexCount, geometry.getTotalVertices());
  assert.ok(Number.isFinite(height) && height > 0.9 && height < 1.1,
    "height must be measured from real geometry, not the GLB root sentinel");
  assert.ok(height < 10,
    "measured height must not inherit the +/-3.2e38 root container box");

  const staleBoundsMesh = MeshBuilder.CreateBox("stale-vrm-bounds", { size: 1 }, scene);
  staleBoundsMesh.position.y = 2;
  staleBoundsMesh.computeWorldMatrix(true);
  staleBoundsMesh.refreshBoundingInfo = () => {};
  staleBoundsMesh.getBoundingInfo = () => ({
    boundingBox: {
      minimumWorld: { x: -Infinity, y: -Infinity, z: -Infinity },
      maximumWorld: { x: Infinity, y: Infinity, z: Infinity }
    }
  });
  const recovered = measureRenderableVrmBounds(staleBoundsMesh);
  const recoveredHeight = recovered.bounds.max.y - recovered.bounds.min.y;
  assert.equal(recovered.meshCount, 1);
  assert.equal(recovered.recoveredBoundsCount, 1);
  assert.ok(Number.isFinite(recoveredHeight) && recoveredHeight > 0.9 && recoveredHeight < 1.1);
  assert.ok(Math.abs(recovered.bounds.min.y - 1.5) < 0.001 &&
            Math.abs(recovered.bounds.max.y - 2.5) < 0.001);
  const malformed = { getBoundingInfo() { return {}; } };
  assert.equal(isRenderableVrmMesh(malformed), false,
    "partial mesh-like objects must be rejected safely");

  const emptyRoot = new Mesh("empty-vrm-root", scene);
  assert.throws(
    () => measureRenderableVrmBounds(emptyRoot),
    /no usable finite world bounds from renderable geometry meshes/i,
    "empty VRM roots must fail clearly instead of returning enormous bounds"
  );

  console.log("PASS: TransformNode skeleton descendants are safely rejected.");
  console.log("PASS: +/-3.239e38 empty GLB root sentinel is excluded from avatar bounds.");
  console.log("PASS: real Babylon Mesh geometry produces a finite 1-unit bounds height.");
  console.log("PASS: vertex POSITION fallback recovers stale/non-finite world bounds.");
  console.log("PASS: empty/malformed VRM geometry fails safely without a primitive fallback.");
} finally {
  scene.dispose();
  engine.dispose();
}
