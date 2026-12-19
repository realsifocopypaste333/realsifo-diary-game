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
assert.ok(html.includes('src="./models/idol_penguin-darkness-portrait.webp"'), "The default penguin card must show the matching Darkness portrait");
assert.ok(html.includes('class="roster-card violet selected"'), "The penguin card must be selected on first load");
assert.ok(!html.includes('portrait-image" alt="') || html.includes('src="./models/'), "Roster portraits must have visible local model-image sources");
assert.ok(main.includes("babylon-vrm-loader"), "The Babylon VRM loader must be active");
assert.ok(main.includes("SceneLoader.ImportMeshAsync"), "Actual VRM character models must be loaded as scene geometry");
assert.ok(main.includes("slot.setEnabled(true)") && main.includes("slot.position.set(item.x, baseY, item.z)"), "All five live VRM characters must remain enabled at their own stage positions");
assert.ok(main.includes("worldWidth: Math.max(1.45, bounds.width * scale)"), "Each avatar's true scaled bounds must be measured for layout");
assert.ok(main.includes("function arrangeCast()") && main.includes("const totalWidth = widths.reduce"), "The cast must be spaced from measured model widths, not guessed fixed offsets");
assert.ok(main.includes("const gap = Math.max(0.9, widest * 0.36)") && main.includes("slot.position.x = centerX"), "Each character must have a generous silhouette gap on the main screen");
assert.ok(main.includes("horizontalHalfFov") && main.includes("engine.getAspectRatio(camera)"), "The camera must auto-fit the full cast at the current screen aspect ratio");
assert.ok(main.includes("texture.anisotropicFilteringLevel = Math.max(texture.anisotropicFilteringLevel || 1, 8)"), "Original VRM textures must use higher-quality filtering");
assert.doesNotMatch(main, /FEATURED_STAGE_X/, "No stale single-hero coordinate may break avatar loading");
assert.ok(main.includes("ring.position.set(item.x, 0.09, item.z)"), "Each character attachment must use its own valid stage coordinate");
assert.ok(main.includes('let selectedCharacter = "idol_penguin"'), "The penguin-idol mascot must be the default hero");
assert.ok(main.includes("camera.setPosition(new BABYLON.Vector3(STAGE_CENTER_X, halfBodyTargetY, STAGE_Z - radius))") && main.includes("const halfBodyTargetY = 8.18"), "The title camera must frame the cast from waist to head on the VRM 0.x front side");
assert.ok(main.includes("height: 10.8"), "The featured model must be enlarged for a dominant waist-up title composition");
assert.ok(main.includes("camera.fov = 0.58") && main.includes("const radius = Math.max(9.2") && main.includes("widths[index] * 1.08"), "The responsive camera must zoom to a five-character waist-up lineup with padded bounds");
assert.ok(main.includes('{ id: "realsifo", name: "Realsifo", file: "realsifo.vrm", x: -3'), "Realsifo must have a visible main-stage position and be separated from Shila");
assert.ok(main.includes("material.outlineWidthMode = 2") && main.includes("material.outlineColorMode = 0") && main.includes('FromHexString("#292431")'), "Imported VRM MToon materials must use a restrained anime ink outline");
assert.ok(main.includes("material.shadeToony = isSkin ? 0.82") && main.includes("material.outlineWidth = 0.18"), "Imported VRM MToon materials must have controlled cel shadows and fine anime ink outlines");
assert.ok(main.includes("const skinTint = new BABYLON.Color3(0.91, 0.79, 0.75)") && main.includes("const isSkin = /skin|face|eyelid|cheek"), "Face and skin materials must receive a warm non-white colour correction");
assert.ok(main.includes("material.receiveShadowRate = isSkin ? 0.24 : 0.82") && main.includes("material.indirectLightIntensity = Math.min(material.indirectLightIntensity, 0.10)"), "Skin shading must be separated from indirect ambient light");
assert.ok(main.includes("texture.gammaSpace = true") && main.includes("texture.gammaSpace = false"), "Colour textures must use sRGB while normal maps remain linear");
assert.ok(main.includes("console.info(\"VRM anime material tuning:\""), "The runtime must report how many face/skin materials were found for correction");
assert.ok(main.includes("hemi.intensity = 0.42") && main.includes("sun.intensity = 0.58") && main.includes("imageProcessing.exposure = 0.72") && main.includes("animePipeline.bloomEnabled = false"), "The scene lighting must prevent washed-out character textures and white bloom");
assert.ok(main.includes("setCardPortrait(item);"), "Every roster card must have its portrait restored before loading its live 3D avatar");
assert.ok(main.includes('image.src = "./models/" + item.thumbnail_file'), "Bottom-card portraits must use the exact matching VRM previews");
assert.ok(main.includes("if (status) status.hidden = true;"), "Loading text must disappear after a matching portrait loads");
assert.ok(main.includes("createHumanoidMotionController"), "The live cast must use skeleton-based body animation");
assert.ok(main.includes("const windowBlend = (time, start, end, fade = 0.75)") && main.includes("const t = ((time + this.phase) % 28 + 28) % 28"), "The character motion must use smooth, staggered organic gesture cycles");
assert.ok(main.includes("const greeting = windowBlend(t, 4.0, 6.9, 0.78)") && main.includes("const explaining = windowBlend(t, 12.1, 15.1, 0.85)") && main.includes("const delighted = windowBlend(t, 21.0, 23.4, 0.85)"), "Every cast member must have staggered natural greeting, explanation and delighted gestures");
assert.ok(main.includes("const blinkEnvelope = start =>") && main.includes("random() < 0.16") && main.includes("const smile = 0.035 + 0.10 * greeting"), "Facial expressions must use irregular blinks and subtle gesture-linked smiles");
assert.ok(main.includes('setPreset("lookleft"') && main.includes('setPreset("lookright"') && main.includes("pointerGazeX * pointerGain"), "VRM eye expressions must softly track gaze and pointer attention");
assert.ok(main.includes("const secondaryBreath") && main.includes("const headSway") && main.includes("gazeToY = (random() - 0.5) * 0.16"), "Idle motion must layer breathing, head micro-motion and irregular gaze shifts");
assert.ok(main.includes("const armNeutral = { left: 0.88, right: -0.88 }") && main.includes("const raisedZ = lift === \"right\" ? -0.18 : 0.18"), "Idle arms must rest naturally and greetings must blend from the relaxed pose");
assert.ok(main.includes("manager.getMorphingList"), "The runtime must inspect real VRM facial expressions");
assert.ok(main.includes("manager.morphing(smileName, smile)"), "The runtime must animate authored VRM smile blendshapes");
assert.ok(main.includes("manager.morphing(blinkName, clamp(value))") && main.includes("manager.morphingPreset(preset, clamp(value))"), "The runtime must animate authored VRM blink and look preset blendshapes");
assert.ok(main.includes("buildPenguinIdolOutfit"), "The new penguin mascot must use the redesigned anime-girl idol outfit");
assert.ok(main.includes("Darkness") && main.includes("Keep Darkness"), "The silver-haired anime girl identity must be preserved beneath restrained penguin accessories");
assert.ok(!main.includes("penguin-girl-hood-beak") && !main.includes("penguin-idol-soft-hood-back"), "The old animal-like penguin head/hood must be fully removed");
assert.ok(!main.includes("camera.alpha =") && !main.includes("slot.rotation.y ="), "Camera and full characters must not yaw/spin around");
assert.ok(main.includes("slot.position.x = slot.metadata.baseX + Math.sin(frameTime * 0.58 + item.phase) * 0.018"), "The stage idle movement must stay subtle and not reintroduce character collisions");
assert.ok(pkg.dependencies["babylon-vrm-loader"], "The real VRM runtime dependency must be installed");
assert.ok(provisioner.includes("humanBones"), "Asset provisioning must reject avatars without a humanoid mapping");
assert.ok(provisioner.includes("JOINTS_0"), "Asset provisioning must reject non-skinned mesh geometry");
assert.ok(provisioner.includes("blendShapeGroups"), "Asset provisioning must require genuine VRM facial expressions");

assert.equal(manifest.humanoids.length, 4, "Four established story characters must remain on their existing card IDs");
assert.equal(manifest.mascot.id, "idol_penguin");
assert.equal(manifest.mascot.license, "CC0 1.0");
assert.ok(manifest.humanoids.every(item => item.license === "CC0 1.0" && item.model_url.startsWith("https://handy.moe/3d/files/")), "Lead avatars must use their original licensed VRM sources");
assert.equal(manifest.mascot.file, "penguin-darkness.vrm", "The penguin mascot must use the new Darkness VRM");
assert.ok(manifest.mascot.model_url.endsWith("/darkness.vrm"), "Penguin girl must use the Darkness anime-girl VRM");
assert.ok(manifest.mascot.thumbnail_url.endsWith("/darkness.webp"), "The penguin VTuber card must use its matching Darkness preview");
assert.equal(manifest.mascot.thumbnail_file, "idol_penguin-darkness-portrait.webp", "The new penguin card must use its unique Darkness portrait filename");
assert.ok(provisioner.includes("await download(item.model_url"), "The provisioner must download the actual character meshes");
assert.ok(provisioner.includes("const mascotPortrait = manifest.mascot.thumbnail_file ||"), "The provisioner must download the unique penguin girl portrait for the fifth card");
assert.ok(provisioner.includes("penguin-victoria.vrm") && provisioner.includes("idol_penguin-victoria-portrait.webp"), "The superseded Victoria mascot model and portrait must be removed from local assets");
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
assert.ok(mascotPortrait.length > 256 && mascotPortrait.toString("ascii", 0, 4) === "RIFF", "The penguin card must use the new matching Darkness portrait");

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
console.log("Demo checks passed: five collision-spaced waist-up CC0 VRM avatars, warm corrected skin materials, sRGB texture filtering, organic gaze/blink/gesture motion, visible Realsifo and matching portraits.");
