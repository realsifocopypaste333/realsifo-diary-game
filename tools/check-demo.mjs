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
  assert.ok(bytes.length > 500000, label + " must be a full-size rigged anime VTuber model");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", label + " must have a GLB container signature");
  assert.equal(bytes.readUInt32LE(4), 2, label + " must use GLB 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, label + " declared length must match");
  const jsonLength = bytes.readUInt32LE(12);
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  const vrm = document.extensions?.VRM;
  assert.ok(vrm, label + " must carry VRM 0.x avatar metadata");
  assert.ok(Array.isArray(document.skins) && document.skins.length > 0, label + " must contain an actual glTF skin");

  const humanBones = vrm.humanoid?.humanBones;
  assert.ok(Array.isArray(humanBones), label + " must contain the VRM humanoid bone map");
  const mappedBones = new Set(humanBones.map(entry => entry?.bone).filter(Boolean));
  for (const bone of ["hips", "spine", "head", "leftUpperArm", "rightUpperArm", "leftUpperLeg", "rightUpperLeg"]) {
    assert.ok(mappedBones.has(bone), label + " must map the " + bone + " humanoid bone");
  }
  assert.ok(document.skins.some(skin => (skin.joints || []).length >= 15), label + " must have a full-body humanoid skeleton");

  let triangles = 0;
  let hasWeightedGeometry = false;
  for (const mesh of document.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      triangles += Math.floor((document.accessors?.[primitive.indices]?.count || document.accessors?.[primitive.attributes?.POSITION]?.count || 0) / 3);
      if (Number.isInteger(primitive.attributes?.JOINTS_0) && Number.isInteger(primitive.attributes?.WEIGHTS_0)) {
        hasWeightedGeometry = true;
      }
    }
  }
  assert.ok(triangles > 10000, label + " must not be a low-detail placeholder avatar");
  assert.ok(hasWeightedGeometry, label + " must have vertex-weighted geometry that deforms with its skeleton");

  const groups = vrm.blendShapeMaster?.blendShapeGroups || [];
  const hasBlink = groups.some(group =>
    /blink/i.test(String(group.presetName || "") + " " + String(group.name || "")) &&
    Array.isArray(group.binds) && group.binds.length > 0
  );
  assert.ok(hasBlink, label + " must provide a real facial blink blendshape for VTuber expressions");
  return { document, triangles, mappedBoneCount: mappedBones.size, blendShapeCount: groups.length };
}

assert.ok(html.includes('id="world"'), "The real 3D canvas must be present");
assert.ok(!html.includes('id="main-cast"') && !html.includes("main-cast-image"), "The former enlarged-thumbnail overlay must be removed");
assert.ok(html.includes('data-character="idol_penguin"'), "The existing roster card remains selectable");
for (const portrait of ["shila-portrait.webp", "realsifo-portrait.webp", "silvia-portrait.webp", "handoko-portrait.webp", "idol_penguin-victoria-portrait.webp"]) assert.ok(html.includes(portrait), "Every roster card must show its matching model portrait: " + portrait);
assert.ok(!html.includes('portrait-image" alt="') || html.includes('src="./models/'), "Roster portraits must have visible local model-image sources");
assert.ok(main.includes("babylon-vrm-loader"), "The Babylon VRM loader must be active");
assert.ok(main.includes("SceneLoader.ImportMeshAsync"), "Actual VRM character models must be loaded as scene geometry");
assert.ok(main.includes("camera.setPosition(new BABYLON.Vector3(0, 6.85, -0.5))"), "The title camera must be close and on the -Z front side of VRM 0.x avatars");
assert.ok(main.includes("height: 8.2"), "The five main-stage characters must be large enough for waist-up title framing");
assert.ok(main.includes("camera.fov = 0.54"), "The main title camera must crop the cast to a large waist-up composition");
assert.ok(main.includes("setCardPortrait(item);"), "Every roster card must have its portrait restored before loading its live 3D avatar");
assert.ok(main.includes('image.src = "./models/" + item.thumbnail_file'), "Bottom-card portraits must use the exact matching VRM previews");
assert.ok(main.includes("if (status) status.hidden = true;"), "Loading text must disappear after a matching portrait loads");
assert.ok(main.includes("createHumanoidMotionController"), "The live cast must use skeleton-based body animation");
assert.ok(main.includes('put("leftUpperArm", 0.025, 0, 0.96)') && main.includes('put("rightUpperArm", 0.025, 0, -0.96)'), "Idle arms must rest down beside the body, never in a T-pose");
assert.ok(main.includes("manager.getMorphingList"), "The runtime must inspect real VRM facial expressions");
assert.ok(main.includes("manager.morphing(smileName, smile)"), "The runtime must animate authored VRM smile blendshapes");
assert.ok(main.includes("manager.morphing(name, Math.max(0, blink))"), "The runtime must animate authored VRM blink blendshapes");
assert.ok(main.includes("buildPenguinIdolOutfit"), "The new penguin mascot must use the redesigned anime-girl idol outfit");
assert.ok(main.includes("Victoria Rubin"), "The selected anime girl identity must be preserved beneath the penguin-idol accessories");
assert.ok(!main.includes("penguin-girl-hood-beak") && !main.includes("penguin-idol-soft-hood-back"), "The old animal-like penguin head/hood must be fully removed");
assert.ok(!main.includes("camera.alpha =") && !main.includes("slot.rotation.y ="), "Camera and full characters must not yaw/spin around");
assert.ok(pkg.dependencies["babylon-vrm-loader"], "The real VRM runtime dependency must be installed");
assert.ok(provisioner.includes("humanBones"), "Asset provisioning must reject avatars without a humanoid mapping");
assert.ok(provisioner.includes("JOINTS_0"), "Asset provisioning must reject non-skinned mesh geometry");
assert.ok(provisioner.includes("blendShapeGroups"), "Asset provisioning must require genuine VRM facial expressions");

assert.equal(manifest.humanoids.length, 4, "Four established story characters must remain on their existing card IDs");
assert.equal(manifest.mascot.id, "idol_penguin");
assert.equal(manifest.mascot.license, "CC0 1.0");
assert.ok(manifest.humanoids.every(item => item.license === "CC0 1.0" && item.model_url.startsWith("https://handy.moe/3d/files/")), "Lead avatars must use their original licensed VRM sources");
assert.equal(manifest.mascot.file, "penguin-victoria.vrm", "The penguin mascot must use the new Victoria Rubin VRM");
assert.ok(manifest.mascot.model_url.endsWith("/victoria-rubin.vrm"), "Penguin girl must use the Victoria Rubin anime-girl VRM");
assert.ok(manifest.mascot.thumbnail_url.endsWith("/victoria-rubin.webp"), "The penguin VTuber card must use its matching Victoria Rubin preview");
assert.equal(manifest.mascot.thumbnail_file, "idol_penguin-victoria-portrait.webp", "The new penguin card must not reuse a stale old portrait filename");
assert.ok(provisioner.includes("await download(item.model_url"), "The provisioner must download the actual character meshes");
assert.ok(provisioner.includes("const mascotPortrait = manifest.mascot.thumbnail_file ||"), "The provisioner must download the unique penguin girl portrait for the fifth card");
assert.ok(provisioner.includes("\"penguin-girl-base.vrm\"") && provisioner.includes("\"penguin-vita.vrm\""), "The superseded generic and Vita mascot avatars must be removed from local assets");
assert.doesNotMatch(provisioner, /await unlink\\(join\\(publicDir, item\\.file\\)\\)/, "The provisioner must not delete the VRM models after download");
assert.doesNotMatch(provisioner, /buildPenguinModel/, "The obsolete generated mascot must stay removed");
assert.doesNotMatch(main, /idol-penguin\\.gltf/, "The old generated penguin animal mesh must not be loaded");

for (const item of [...manifest.humanoids, manifest.mascot]) {
  const bytes = await readFile(new URL("../public/models/" + item.file, import.meta.url));
  const facts = parseVrm(bytes, item.display_name);
  console.log("VTuber-ready VRM:", item.display_name, facts.triangles, "triangles |", facts.mappedBoneCount, "mapped bones |", facts.blendShapeCount, "facial expressions");
}
for (const item of manifest.humanoids) {
  const portrait = await readFile(new URL("../public/models/" + item.id + "-portrait.webp", import.meta.url));
  assert.ok(portrait.length > 256 && portrait.toString("ascii", 0, 4) === "RIFF", item.display_name + " card portrait must be restored");
}
const mascotPortrait = await readFile(new URL("../public/models/" + manifest.mascot.thumbnail_file, import.meta.url));
assert.ok(mascotPortrait.length > 256 && mascotPortrait.toString("ascii", 0, 4) === "RIFF", "The penguin card must use the new matching Victoria portrait");

assert.equal(campusManifest.assets.length, 5, "The grand campus must be assembled from multiple detailed architecture/landscape assets");
assert.ok(campusManifest.assets.every(asset => asset.license === "CC0 1.0" && asset.triangles >= 18000), "Campus assets must be textured CC0 models with detailed geometry");
assert.ok(environmentSource.includes("japanese-school-building.glb"), "Main Japanese school building must be loaded");
assert.ok(environmentSource.includes("modern-university-building.glb"), "University wing must be loaded");
assert.ok(environmentSource.includes("college-building.glb"), "College hall must be loaded");
assert.ok(environmentSource.includes("red-brick-schoolhouse.glb"), "Secondary schoolhouse must be loaded");
assert.ok(environmentSource.includes("japanese-maple-tree.glb"), "Campus landscape must include detailed trees");
assert.match(environmentSource, /width: 180, height: 150/, "The campus landscape must be genuinely large");
assert.ok(!environmentSource.includes("komputek-campus.glb") && !environmentSource.includes("anime-classroom.glb") && !environmentSource.includes("CreateBox("), "The old campus and box-built fallback must not return");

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
console.log("Demo checks passed: five full-body VRM VTuber avatars with facial blendshapes, fixed facing, detailed penguin-girl costume, and a grand multi-building campus.");
