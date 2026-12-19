import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const environmentSource = await readFile(new URL("../src/environment.js", import.meta.url), "utf8");
const provisioner = await readFile(new URL("../tools/provision-assets.mjs", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../assets/models/character-manifest.json", import.meta.url), "utf8"));
const campusManifest = JSON.parse(await readFile(new URL("../assets/environment/campus-assets.json", import.meta.url), "utf8"));
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

function parseGlb(bytes, label, minTriangles = 1) {
  assert.ok(bytes.length > 500000, label + " must be a substantial detailed GLB");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", label + " must have a GLB signature");
  assert.equal(bytes.readUInt32LE(4), 2, label + " must use glTF 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, label + " declared length must match its real file size");
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.toString("ascii", 16, 20), "JSON", label + " must begin with a glTF JSON chunk");
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replaceAll("\\0", "").trim());
  let triangles = 0;
  for (const mesh of document.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      if (Number.isInteger(primitive.indices)) triangles += Math.floor((document.accessors?.[primitive.indices]?.count || 0) / 3);
      else triangles += Math.floor((document.accessors?.[primitive.attributes?.POSITION]?.count || 0) / 3);
    }
  }
  assert.ok(triangles >= minTriangles, label + " must meet its detailed-geometry triangle threshold");
  assert.ok((document.textures || []).length >= 1, label + " must retain embedded surface textures");
  return { document, triangles };
}

function parseVrm(bytes, label) {
  assert.ok(bytes.length > 500000, label + " must be a full-size rigged anime VRM");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", label + " must have a GLB container signature");
  assert.equal(bytes.readUInt32LE(4), 2, label + " must use GLB 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, label + " declared length must match");
  const jsonLength = bytes.readUInt32LE(12);
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  assert.ok(document.extensions?.VRM || document.extensionsUsed?.includes("VRM"), label + " must have VRM metadata");
  assert.ok(document.skins?.length > 0, label + " must have a real humanoid skeleton");
  let triangles = 0;
  for (const mesh of document.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      triangles += Math.floor((document.accessors?.[primitive.indices]?.count || document.accessors?.[primitive.attributes?.POSITION]?.count || 0) / 3);
    }
  }
  assert.ok(triangles > 10000, label + " must not be a low-detail placeholder avatar");
  return { document, triangles };
}

assert.match(html, /id="world"/, "The real 3D canvas must be present");
assert.doesNotMatch(html, /id="main-cast"|main-cast-image/, "The former enlarged-thumbnail overlay must be removed");
assert.match(html, /data-character="idol_penguin"/, "The existing roster card remains selectable");
assert.match(main, /babylon-vrm-loader/, "The Babylon VRM loader must be active");
assert.match(main, /SceneLoader\.ImportMeshAsync/, "Actual 3D VRM character models must be loaded");
assert.ok(main.includes("camera.setPosition(new BABYLON.Vector3(0, 8.0, 24.0))"), "The title camera must be explicitly positioned in front of the +Z-facing VRM cast");
assert.ok(main.includes("height: 5.0"), "The five main-stage characters must use a consistent proportional height");
assert.match(main, /setCardPortrait/, "The approved bottom-card portrait artwork must remain loaded");
assert.match(main, /image\.src = "\.\/models\/" \+ item\.thumbnail_file/, "The card portraits must keep their original local image files");
assert.match(main, /createHumanoidMotionController/, "The live cast must use skeleton-based animation");
assert.match(main, /addPenguinGirlCostume/, "The penguin mascot must be an anime girl in a 3D penguin costume");
assert.doesNotMatch(main, /camera\.alpha\s*=|slot\.rotation\.y\s*=|slot\.rotation\.set\([^)]*[, ]y/i, "Camera and full characters must not yaw/spin around");
assert.match(main, /getMorphingList/, "Humanoid facial blink morphs must be animated");
assert.ok(pkg.dependencies["babylon-vrm-loader"], "The real VRM runtime dependency must be installed");

assert.equal(manifest.humanoids.length, 4, "Four established story characters must remain on their existing card IDs");
assert.equal(manifest.mascot.id, "idol_penguin");
assert.equal(manifest.mascot.license, "CC0 1.0");
assert.ok(manifest.humanoids.every(item => item.license === "CC0 1.0" && item.model_url.startsWith("https://handy.moe/3d/files/")), "Lead characters must use their original licensed VRM sources");
assert.ok(manifest.mascot.model_url.endsWith("/base-female.vrm"), "Penguin girl must be based on a real rigged anime female VRM");
assert.ok(provisioner.includes("await download(item.model_url"), "The provisioner must download the actual character meshes");
assert.doesNotMatch(provisioner, /await unlink\(join\(publicDir, item\.file\)\)/, "The provisioner must not delete the VRM models after download");
assert.doesNotMatch(provisioner, /buildPenguinModel/, "The obsolete low-detail mascot generator must stay removed");
assert.doesNotMatch(main, /idol-penguin\\.gltf/, "The old generated penguin animal mesh must not be loaded");

for (const item of [...manifest.humanoids, manifest.mascot]) {
  const bytes = await readFile(new URL("../public/models/" + item.file, import.meta.url));
  const facts = parseVrm(bytes, item.display_name);
  console.log("Rigged anime model:", item.display_name, facts.triangles, "triangles");
}
for (const item of manifest.humanoids) {
  const portrait = await readFile(new URL("../public/models/" + item.id + "-portrait.webp", import.meta.url));
  assert.ok(portrait.length > 256 && portrait.toString("ascii", 0, 4) === "RIFF", item.display_name + " card portrait must remain intact");
}

assert.equal(campusManifest.assets.length, 5, "The grand campus must be assembled from multiple detailed architecture/landscape assets");
assert.ok(campusManifest.assets.every(asset => asset.license === "CC0 1.0" && asset.triangles >= 18000), "Campus assets must be textured CC0 models with detailed geometry");
assert.match(environmentSource, /japanese-school-building\.glb/, "Main Japanese school building must be loaded");
assert.match(environmentSource, /modern-university-building\.glb/, "University wing must be loaded");
assert.match(environmentSource, /college-building\.glb/, "College hall must be loaded");
assert.match(environmentSource, /red-brick-schoolhouse\.glb/, "Secondary schoolhouse must be loaded");
assert.match(environmentSource, /japanese-maple-tree\.glb/, "Campus landscape must include detailed trees");
assert.match(environmentSource, /width: 180, height: 150/, "The campus landscape must be genuinely large");
assert.doesNotMatch(environmentSource, /komputek-campus\.glb|anime-classroom\.glb|CreateBox\(/, "The old campus and box-built fallback must not return");

for (const item of campusManifest.assets) {
  const bytes = await readFile(new URL("../public/environment/" + item.file, import.meta.url));
  const facts = parseGlb(bytes, item.display_name, item.triangles * 0.85);
  console.log("Grand campus asset:", item.display_name, facts.triangles, "triangles");
}

assert.ok(music.includes("berry-soda-loading-loop.ogg"), "The licensed local title soundtrack must remain");
assert.ok(music.includes("audio.loop = true"), "The music must loop");
assert.doesNotMatch(music, /AudioContext|createOscillator/, "Synthetic placeholder music must not return");
const ogg = await readFile(new URL("../public/audio/berry-soda-loading-loop.ogg", import.meta.url));
assert.ok(ogg.length > 250000 && ogg.toString("ascii", 0, 4) === "OggS", "The full title music OGG must be present");
const credits = await readFile(new URL("../public/audio/MUSIC-CREDITS.txt", import.meta.url), "utf8");
assert.ok(credits.includes("CC0 1.0"), "The music license must remain recorded");

for (const item of campusManifest.assets) await stat(new URL("../dist/environment/" + item.file, import.meta.url));
for (const item of [...manifest.humanoids, manifest.mascot]) await stat(new URL("../dist/models/" + item.file, import.meta.url));
await stat(new URL("../dist/audio/berry-soda-loading-loop.ogg", import.meta.url));
console.log("Demo checks passed: five rigged anime 3D characters, smooth penguin-girl costume, fixed facing animation, and a large detailed multi-building campus.");
