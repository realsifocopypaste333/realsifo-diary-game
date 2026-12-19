import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../assets/models/character-manifest.json", import.meta.url), "utf8"));
const penguinPath = new URL("../public/models/idol-penguin.gltf", import.meta.url);
const penguin = JSON.parse(await readFile(penguinPath, "utf8"));

assert.match(html, /id="world"/, "Babylon canvas must be present");
assert.match(html, /id="music-toggle"/, "Music control must be present");
assert.match(main, /autoLoadCharacters\(\)/, "3D cast must auto-load");
assert.match(main, /SceneLoader\.ImportMeshAsync/, "Babylon loader must import real model files");
assert.match(main, /babylon-vrm-loader|vrmManagers/, "VRM loader manager must be used");
assert.match(music, /startScheduler/, "Music sequencer must have a scheduler");
assert.match(music, /kick\(/, "Music must contain a kick drum part");
assert.match(music, /snare\(/, "Music must contain a snare part");
assert.equal(manifest.humanoids.length, 4, "Four CC0 VRM anime sources must be defined");
assert.equal(manifest.project_license,"CC0 1.0");
assert.ok(manifest.humanoids.every(item=>item.model_url.startsWith("https://handy.moe/3d/files/") && item.license==="CC0 1.0"),"Every model must come from the documented CC0 VRoid library");
assert.match(main,/createHumanoidMotionController/,"Real humanoid-bone animation controller must exist");
assert.match(main,/slot\.metadata\?\.baseY/,"Idle motion must preserve the model's measured foot placement");
for (const action of ["idle","wave","peace","cheer","dance"]) {
  assert.ok(main.includes('"'+action+'"') || main.includes('mode === "'+action+'"'),"Humanoid motion must include "+action);
}
assert.match(main,/leftUpperArm/,"Animation must articulate upper arms");
assert.match(main,/leftLowerArm/,"Animation must articulate elbows/forearms");
assert.match(main,/IndexProximal/,"Animation must articulate fingers where present");
assert.match(main,/Flipper Left/,"Penguin must have articulated flippers");

for (const item of manifest.humanoids) {
  const modelPath = new URL("../public/models/" + item.file, import.meta.url);
  const bytes = await readFile(modelPath);
  assert.ok(bytes.length > 512, item.file + " must be a real non-empty VRM file");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", item.file + " must have a GLB container signature");
  assert.equal(bytes.readUInt32LE(4), 2, item.file + " must use GLB 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, item.file + " declared file length must match");
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  assert.ok(gltf.asset?.version, item.file + " must contain a glTF asset version");
  assert.ok(gltf.extensions?.VRM || gltf.extensionsUsed?.includes("VRM"), item.file + " must contain VRM 0.x metadata");
}
assert.equal(manifest.mascot.file, "idol-penguin.gltf");
assert.equal(penguin.asset?.version, "2.0");
assert.ok(penguin.nodes?.[0]?.children?.length >= 7, "Penguin parts must share one root node");
assert.ok(penguin.nodes?.some(node=>/Flipper Left/i.test(node.name||"")),"Penguin left flipper must be an independent node");
assert.ok(penguin.nodes?.some(node=>/Flipper Right/i.test(node.name||"")),"Penguin right flipper must be an independent node");
assert.ok(penguin.meshes?.length >= 5, "Custom penguin must contain multiple mesh parts");
assert.ok(penguin.meshes.every(mesh => mesh.primitives?.length), "Every penguin material group must have renderable primitives");
await stat(penguinPath);
console.log("Demo checks passed: Babylon scene, CC0 anime VRMs, skeleton choreography, layered music and articulated penguin glTF.");
