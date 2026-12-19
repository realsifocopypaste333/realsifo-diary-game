import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const environmentSource = await readFile(new URL("../src/environment.js", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../assets/models/character-manifest.json", import.meta.url), "utf8"));
const penguin = JSON.parse(await readFile(new URL("../public/models/idol-penguin.gltf", import.meta.url), "utf8"));

function parseGlb(bytes, label) {
  assert.ok(bytes.length > 1024, label + " must be a substantial GLB model");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", label + " must have a GLB signature");
  assert.equal(bytes.readUInt32LE(4), 2, label + " must use glTF 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, label + " declared length must match its real file size");
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.toString("ascii", 16, 20), "JSON", label + " must begin with a glTF JSON chunk");
  return JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
}

assert.match(html, /id="world"/, "Full-screen Babylon canvas must be present");
assert.match(html, /id="music-toggle"/, "Music control must be present");
assert.match(main, /loadAnimeCampus/, "Main scene must load a real campus GLB");
assert.ok(main.includes("SceneLoader.ImportMeshAsync"), "Babylon must import real 3D models");
assert.ok(!main.includes("function createCampus("), "The procedural box-campus block must be removed");
assert.match(main, /createCharacterStage/, "The live 3D cast must stand on the foreground stage");
assert.match(main, /createHumanoidMotionController/, "Humanoid skeleton animation must exist");
assert.ok(main.includes("slot.metadata?.baseY"), "Idle motion must preserve character foot placement");
for (const action of ["idle", "wave", "peace", "cheer", "dance"]) {
  assert.ok(main.includes('"' + action + '"') || main.includes('mode === "' + action + '"'), "Humanoid motion must include " + action);
}
assert.match(main, /leftUpperArm/, "Animation must articulate upper arms");
assert.match(main, /leftLowerArm/, "Animation must articulate elbows and forearms");
assert.match(main, /IndexProximal/, "Animation must articulate fingers where present");
assert.match(main, /Flipper Left/, "Penguin must have articulated flippers");

assert.ok(environmentSource.includes("komputek-campus.glb"), "The imported outdoor campus model must be used");
assert.ok(environmentSource.includes("anime-classroom.glb"), "The separate stylized anime classroom must be used");
assert.match(environmentSource, /renderOutline = true/, "The environment must have anime ink outlines");
assert.match(environmentSource,/CellMaterial/,"The campus and classroom must use Babylon.js cel shading");
assert.match(environmentSource,/computeHighLevel = true/,"Anime shading must use multi-level light bands");
assert.ok(main.includes('new BABYLON.ArcRotateCamera("campus-camera", Math.PI / 2'),"The camera must face the foreground character stage");
assert.ok(main.includes("slotInfo.z"),"The main cast must be positioned on the front stage");

assert.ok(music.includes("afterschool-sunbeam-loop.ogg"), "The real licensed OGG must be used");
assert.ok(music.includes("audio.loop = true"), "The OGG track must loop seamlessly");
assert.doesNotMatch(music, /AudioContext|createOscillator/, "The old synthesized placeholder music must be removed");

assert.equal(manifest.humanoids.length, 4, "Four CC0 VRoid anime sources must be defined");
assert.equal(manifest.project_license, "CC0 1.0");
assert.ok(manifest.humanoids.every(item => item.model_url.startsWith("https://handy.moe/3d/files/") && item.license === "CC0 1.0"), "Every VRM must come from the documented CC0 VRoid library");

for (const item of manifest.humanoids) {
  const bytes = await readFile(new URL("../public/models/" + item.file, import.meta.url));
  assert.ok(bytes.length > 512, item.file + " must be a real non-empty VRM");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", item.file + " must have a GLB container signature");
  assert.equal(bytes.readUInt32LE(4), 2, item.file + " must use GLB 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, item.file + " declared file length must match");
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  assert.ok(gltf.asset?.version, item.file + " must contain glTF asset metadata");
  assert.ok(gltf.extensions?.VRM || gltf.extensionsUsed?.includes("VRM"), item.file + " must contain VRM metadata");
}

const campusBytes = await readFile(new URL("../public/environment/komputek-campus.glb", import.meta.url));
const campus = parseGlb(campusBytes, "Komputek full campus");
assert.ok(campus.meshes?.length >= 100, "Full campus must contain the composed 165-mesh school/street environment");
console.log("Campus GLB scene roots:", (campus.scenes?.[campus.scene || 0]?.nodes || []).map(index => campus.nodes?.[index]?.name || index));
console.log("Campus named nodes:", (campus.nodes || []).filter(node => node.name).slice(0, 55).map(node => node.name).join(" | "));

const classroomBytes = await readFile(new URL("../public/environment/anime-classroom.glb", import.meta.url));
const classroom = parseGlb(classroomBytes, "Anime classroom");
assert.ok(classroom.meshes?.length >= 1, "Stylized classroom diorama must contain a real mesh");

const ogg = await readFile(new URL("../public/audio/afterschool-sunbeam-loop.ogg", import.meta.url));
assert.ok(ogg.length > 250000, "The soundtrack must be a real full-length OGG file");
assert.equal(ogg.toString("ascii", 0, 4), "OggS", "The soundtrack must have a valid OGG page signature");
const credits = await readFile(new URL("../public/audio/MUSIC-CREDITS.txt", import.meta.url), "utf8");
assert.ok(credits.includes("CC0 1.0"), "The selected soundtrack must have track-level CC0 metadata");
assert.ok(credits.includes("\n"), "The music credits must be formatted as readable lines");

assert.equal(manifest.mascot.file, "idol-penguin.gltf");
assert.equal(penguin.asset?.version, "2.0");
assert.ok(penguin.nodes?.[0]?.children?.length >= 7, "Penguin parts must share one root node");
assert.ok(penguin.nodes?.some(node => /Flipper Left/i.test(node.name || "")), "Penguin left flipper must be an independent node");
assert.ok(penguin.nodes?.some(node => /Flipper Right/i.test(node.name || "")), "Penguin right flipper must be an independent node");
assert.ok(penguin.meshes?.length >= 5 && penguin.meshes.every(mesh => mesh.primitives?.length), "Penguin must have multiple renderable mesh parts");

await stat(new URL("../dist/environment/komputek-campus.glb", import.meta.url));
await stat(new URL("../dist/environment/anime-classroom.glb", import.meta.url));
await stat(new URL("../dist/audio/afterschool-sunbeam-loop.ogg", import.meta.url));
console.log("Demo checks passed: full 3D campus and anime classroom, auto-loaded anime VRMs, skeleton choreography, custom animated penguin and real CC0 seamless-loop OGG.");
