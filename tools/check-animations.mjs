import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourcePath = join(root, "assets", "animations", "idle_loop.vrma");
const stagedPath = join(root, "public", "animations", "idle_loop.vrma");
const manifestPath = join(root, "assets", "animations", "idle_loop.manifest.json");
const stagedManifestPath = join(root, "public", "animations", "idle_loop.manifest.json");
const source = await readFile(sourcePath);
const staged = await readFile(stagedPath);
const manifestBytes = await readFile(manifestPath);
const stagedManifest = await readFile(stagedManifestPath);
const manifest = JSON.parse(manifestBytes.toString("utf8"));

assert.ok(source.equals(staged), "The provisioned VRMA must be byte-identical to the checked-in source.");
assert.ok(manifestBytes.equals(stagedManifest), "The provisioned humanoid map must match the checked-in source.");
assert.equal(source.length, 157664, "Unexpected source VRMA size.");
assert.equal(source.toString("ascii", 0, 4), "glTF", "VRMA must be a GLB container.");
assert.equal(source.readUInt32LE(4), 2, "VRMA must use the glTF 2.0 binary container.");
assert.equal(source.readUInt32LE(8), source.length, "VRMA declared byte length must match its real file size.");
const jsonLength = source.readUInt32LE(12);
assert.equal(source.toString("ascii", 16, 20), "JSON", "VRMA JSON chunk is missing.");
assert.ok(20 + jsonLength + 8 <= source.length, "VRMA JSON chunk exceeds file bounds.");
assert.equal(source.toString("ascii", 20 + jsonLength + 4, 20 + jsonLength + 8), "BIN\\0", "VRMA BIN chunk is missing.");

const document = JSON.parse(source.toString("utf8", 20, 20 + jsonLength).trim());
assert.equal(document.asset?.version, "2.0");
assert.ok(document.extensionsUsed?.includes("VRMC_vrm_animation"), "VRMC_vrm_animation extension is required.");
const vrma = document.extensions?.VRMC_vrm_animation;
assert.equal(vrma?.specVersion, "1.0");
const humanoidBones = vrma?.humanoid?.humanBones || {};
assert.equal(Object.keys(humanoidBones).length, 22, "Expected 22 mapped humanoid bones.");
assert.equal(Object.keys(manifest.source_bones).length, 21, "Expected 21 animated mapped humanoid bones.");

const animation = document.animations?.[0];
assert.ok(animation, "The VRMA must contain an animation.");
assert.equal(animation.channels?.length, 28, "Expected 28 animation channels.");
const boneByNode = new Map(Object.entries(humanoidBones).map(([name, record]) => [record.node, name]));
const animatedBones = new Set(
  animation.channels.map(channel => boneByNode.get(channel.target?.node)).filter(Boolean)
);
assert.equal(animatedBones.size, 21, "Expected 21 animated mapped humanoid bones.");
assert.ok(!animatedBones.has("head"), "The helper named head must not be mistaken for the mapped humanoid head.");

for (const [boneName, record] of Object.entries(manifest.source_bones)) {
  assert.equal(humanoidBones[boneName]?.node, record.node_index, boneName + " node index must match the VRMA humanoid map.");
  assert.equal(document.nodes?.[record.node_index]?.name, record.node_name, boneName + " source node name must match.");
  assert.ok(animatedBones.has(boneName), boneName + " must have an actual humanoid animation channel.");
}

const jsonChunkOffset = 20;
const binaryChunkOffset = jsonChunkOffset + jsonLength + 8;
const viewData = new DataView(source.buffer, source.byteOffset, source.byteLength);

function readFloatAccessor(accessorIndex) {
  const accessor = document.accessors?.[accessorIndex];
  assert.ok(accessor, "Every animation accessor must exist.");
  assert.equal(accessor.componentType, 5126, "Animation accessors must use FLOAT components.");
  const components = accessor.type === "VEC4" ? 4 : accessor.type === "VEC3" ? 3 : 1;
  const bufferView = document.bufferViews?.[accessor.bufferView];
  assert.ok(bufferView, "Every animation accessor must reference a bufferView.");
  const byteOffset = binaryChunkOffset + (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
  const byteStride = bufferView.byteStride || components * 4;
  const values = new Float32Array(accessor.count * components);
  for (let i = 0; i < accessor.count; i++) {
    for (let component = 0; component < components; component++) {
      values[i * components + component] = viewData.getFloat32(
        byteOffset + i * byteStride + component * 4,
        true
      );
    }
  }
  return { accessor, components, values };
}

function qMultiply(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz
  ];
}
function qInverse(q) {
  const normSquared = q.reduce((sum, value) => sum + value * value, 0);
  assert.ok(normSquared > 1e-10, "Rest-pose quaternion must be non-zero.");
  return [-q[0] / normSquared, -q[1] / normSquared, -q[2] / normSquared, q[3] / normSquared];
}
function qAngle(q) {
  const length = Math.hypot(...q);
  return 2 * Math.acos(Math.min(1, Math.abs(q[3] / length)));
}
function qDistance(a, b) {
  const dot = Math.abs(a.reduce((sum, value, index) => sum + value * b[index], 0));
  return 2 * Math.acos(Math.min(1, dot));
}

const nodes = document.nodes || [];
const parentByNode = new Map();
nodes.forEach((node, parentIndex) => {
  for (const childIndex of node.children || []) parentByNode.set(childIndex, parentIndex);
});
const worldRestCache = new Map();
function worldRestQuaternion(nodeIndex) {
  if (worldRestCache.has(nodeIndex)) return worldRestCache.get(nodeIndex);
  const local = nodes[nodeIndex].rotation || [0, 0, 0, 1];
  const parentIndex = parentByNode.get(nodeIndex);
  const world = parentIndex == null
    ? local
    : qMultiply(worldRestQuaternion(parentIndex), local);
  worldRestCache.set(nodeIndex, world);
  return world;
}
function nearestSourceParent(boneName) {
  let parentName = manifest.humanoid_parent_map[boneName] ?? null;
  while (parentName && !manifest.source_bones[parentName]) {
    parentName = manifest.humanoid_parent_map[parentName] ?? null;
  }
  return parentName;
}

const channelByBone = new Map();
const durations = [];
const sampleCounts = [];
let maxQuaternionSeamRadians = 0;
let maxTranslationSeam = 0;

for (const channel of animation.channels) {
  const sampler = animation.samplers?.[channel.sampler];
  assert.ok(sampler, "Every channel must reference an animation sampler.");
  const input = readFloatAccessor(sampler.input);
  const output = readFloatAccessor(sampler.output);
  durations.push(input.accessor.max?.[0] ?? 0);
  sampleCounts.push(input.accessor.count);
  const boneName = boneByNode.get(channel.target?.node);
  if (boneName && channel.target.path === "rotation") channelByBone.set(boneName, output);

  if (channel.target.path === "rotation") {
    const first = Array.from(output.values.slice(0, 4));
    const last = Array.from(output.values.slice(-4));
    maxQuaternionSeamRadians = Math.max(maxQuaternionSeamRadians, qDistance(first, last));
  } else if (channel.target.path === "translation") {
    const first = Array.from(output.values.slice(0, 3));
    const last = Array.from(output.values.slice(-3));
    maxTranslationSeam = Math.max(
      maxTranslationSeam,
      Math.hypot(...first.map((value, index) => value - last[index]))
    );
  }
}

const duration = Math.max(...durations);
assert.ok(Math.abs(duration - manifest.duration_seconds) < 0.00001, "Unexpected source idle duration.");
assert.deepEqual([...new Set(sampleCounts)], [manifest.sample_count_per_track], "All tracks must contain the expected sample count.");
assert.ok(maxQuaternionSeamRadians < 0.01, "Every quaternion track must have a seamless loop boundary.");
assert.ok(maxTranslationSeam < 0.01, "Hips translation must have a seamless loop boundary.");

// The mapped source T-pose is converted to humanoid-normalized rotation
// before the VRM 0.x compatibility conversion is applied to the target rig.
for (const boneName of ["leftUpperArm", "rightUpperArm"]) {
  const output = channelByBone.get(boneName);
  assert.ok(output, boneName + " rotation track is required.");
  const sourceBoneIndex = manifest.source_bones[boneName].node_index;
  const parentName = nearestSourceParent(boneName);
  const parentWorld = parentName
    ? worldRestQuaternion(manifest.source_bones[parentName].node_index)
    : [0, 0, 0, 1];
  const sourceBoneWorld = worldRestQuaternion(sourceBoneIndex);
  const firstAnimatedLocal = Array.from(output.values.slice(0, 4));
  const normalized = qMultiply(
    qMultiply(parentWorld, firstAnimatedLocal),
    qInverse(sourceBoneWorld)
  );
  assert.ok(qAngle(normalized) > 0.65, boneName + " must be clearly below the source T-pose at the first frame.");
}

console.log(
  "VRMA idle passed:",
  duration.toFixed(3) + " s |",
  animation.channels.length + " channels |",
  animatedBones.size + " mapped humanoid tracks |",
  Math.max(...sampleCounts) + " samples/track |",
  "both upper arms off T-pose | loop seams verified."
);
