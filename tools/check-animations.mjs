import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourcePath = join(root, "assets", "animations", "idle_loop.vrma");
const stagedPath = join(root, "public", "animations", "idle_loop.vrma");
const source = await readFile(sourcePath);
const staged = await readFile(stagedPath);

assert.ok(source.equals(staged), "The provisioned VRMA must be byte-identical to the checked-in source.");
assert.equal(source.length, 157664, "Unexpected source VRMA size.");
assert.equal(source.toString("ascii", 0, 4), "glTF", "VRMA must be a GLB container.");
assert.equal(source.readUInt32LE(4), 2, "VRMA must use the glTF 2.0 binary container.");
assert.equal(source.readUInt32LE(8), source.length, "VRMA declared byte length must match the file.");
const jsonLength = source.readUInt32LE(12);
assert.equal(source.toString("ascii", 16, 20), "JSON", "VRMA JSON chunk is missing.");
assert.ok(20 + jsonLength <= source.length, "VRMA JSON chunk exceeds file bounds.");

const document = JSON.parse(
  source.toString("utf8", 20, 20 + jsonLength).trim()
);
assert.equal(document.asset?.version, "2.0");
assert.ok(document.extensionsUsed?.includes("VRMC_vrm_animation"), "VRMC_vrm_animation extension is required.");
const vrma = document.extensions?.VRMC_vrm_animation;
assert.equal(vrma?.specVersion, "1.0");
const humanoidBones = vrma?.humanoid?.humanBones || {};
assert.equal(Object.keys(humanoidBones).length, 22, "Expected 22 mapped humanoid bones.");

const animation = document.animations?.[0];
assert.ok(animation, "The VRMA must contain an animation.");
assert.equal(animation.channels?.length, 28, "Expected 28 channels in the source clip.");
const boneByNode = new Map(Object.entries(humanoidBones).map(([name, record]) => [record.node, name]));
const animatedBones = new Set(
  animation.channels.map(channel => boneByNode.get(channel.target?.node)).filter(Boolean)
);
assert.equal(animatedBones.size, 21, "Expected 21 animated mapped humanoid bones.");
assert.ok(!animatedBones.has("head"), "A source helper node named head must not be mistaken for the mapped humanoid head.");
for (const name of [
  "leftShoulder", "rightShoulder",
  "leftUpperArm", "rightUpperArm",
  "leftLowerArm", "rightLowerArm",
  "leftHand", "rightHand"
]) {
  assert.ok(animatedBones.has(name), "The idle clip must animate " + name + ".");
}

const durations = [];
const sampleCounts = [];
for (const sampler of animation.samplers || []) {
  const input = document.accessors?.[sampler.input];
  assert.ok(input, "Every animation sampler must have a valid input accessor.");
  if (Array.isArray(input.max) && Number.isFinite(input.max[0])) durations.push(input.max[0]);
  if (Number.isInteger(input.count)) sampleCounts.push(input.count);
}
const duration = Math.max(...durations);
assert.ok(Math.abs(duration - 10.375082969665527) < 0.00001, "Unexpected source clip duration.");
assert.deepEqual([...new Set(sampleCounts)], [250], "Every source track must contain 250 time samples.");

console.log(
  "VRMA source passed:",
  duration.toFixed(3) + " seconds |",
  animation.channels.length + " channels |",
  animatedBones.size + " mapped humanoid tracks |",
  [...sampleCounts][0] + " samples per track | arms, forearms and hands verified."
);
