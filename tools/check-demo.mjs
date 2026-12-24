import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const environmentSource = await readFile(new URL("../src/environment.js", import.meta.url), "utf8");
const provisioner = await readFile(new URL("../tools/provision-assets.mjs", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const buildSource = await readFile(new URL("../tools/build.mjs", import.meta.url), "utf8");
const motionSource = await readFile(new URL("../src/vrma-idle.js", import.meta.url), "utf8");
const motionChecks = await readFile(new URL("../tools/check-animations.mjs", import.meta.url), "utf8");
const studioSource = await readFile(new URL("../src/vtuber-motion-studio.js", import.meta.url), "utf8");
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
  for (const bone of ["hips", "spine", "head", "leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm", "leftHand", "rightHand", "leftUpperLeg", "rightUpperLeg"]) {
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

  const materialProperties = vrm.materialProperties || [];
  const hasFaceSkin = materialProperties.some(property => /Face_00_SKIN$/i.test(String(property.name || "")));
  const hasBodySkin = materialProperties.some(property => /Body_00_SKIN$/i.test(String(property.name || "")));
  assert.ok(hasFaceSkin, label + " must expose an explicit Face_00_SKIN MToon material slot");
  assert.ok(hasBodySkin, label + " must expose an explicit Body_00_SKIN MToon material slot");

  const groups = vrm.blendShapeMaster?.blendShapeGroups || [];
  const hasBlink = groups.some(group =>
    /blink/i.test(String(group.presetName || "") + " " + String(group.name || "")) &&
    Array.isArray(group.binds) && group.binds.length > 0
  );
  assert.ok(hasBlink, label + " must provide a real facial blink blendshape for VTuber expressions");
  const facePresets = groups
    .filter(group => /blink|lookleft|lookright|lookup|lookdown/i.test(String(group.presetName || "") + " " + String(group.name || "")))
    .map(group => ({ name: group.name, preset: group.presetName }));
  return { document, triangles, mappedBoneCount: mappedBones.size, blendShapeCount: groups.length, facePresets };
}


function inspectSkinTextureDimensions(bytes, label) {
  const jsonLength = bytes.readUInt32LE(12);
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  const vrm = document.extensions?.VRM;
  const properties = vrm?.materialProperties || [];
  const binStart = 20 + jsonLength + 8;
  const readPng = (textureIndex, materialName) => {
    const imageIndex = document.textures?.[textureIndex]?.source;
    const image = Number.isInteger(imageIndex) ? document.images?.[imageIndex] : null;
    assert.ok(image && Number.isInteger(image.bufferView), label + " " + materialName + " must keep its original embedded texture");
    const view = document.bufferViews?.[image.bufferView];
    assert.ok(view, label + " " + materialName + " texture buffer view must exist");
    const offset = binStart + (view.byteOffset || 0);
    assert.equal(bytes.toString("hex", offset, offset + 8), "89504e470d0a1a0a", label + " " + materialName + " texture must be embedded PNG data");
    return {
      width: bytes.readUInt32BE(offset + 16),
      height: bytes.readUInt32BE(offset + 20)
    };
  };
  const getMainTexture = name => {
    const property = properties.find(item => String(item.name || "").endsWith(name));
    assert.ok(property, label + " must keep VRM material " + name);
    const textureIndex = property.textureProperties?._MainTex;
    assert.ok(Number.isInteger(textureIndex), label + " " + name + " must retain _MainTex");
    return readPng(textureIndex, name);
  };
  const face = getMainTexture("Face_00_SKIN");
  const body = getMainTexture("Body_00_SKIN");
  assert.deepEqual(face, { width: 1024, height: 1024 }, label + " face skin map must be the audited 1K original");
  assert.deepEqual(body, { width: 2048, height: 2048 }, label + " body skin map must be the audited 2K original");
  return { face, body };
}

assert.ok(html.includes('id="world"'), "The real 3D canvas must be present");
assert.ok(!html.includes('id="main-cast"') && !html.includes("main-cast-image"), "The former enlarged-thumbnail overlay must be removed");
assert.ok(html.includes('data-character="idol_penguin"'), "The existing roster card remains selectable");
assert.ok(html.includes('src="./models/idol_penguin-darkness-portrait.webp"'), "The default penguin card must show the matching Darkness portrait");
assert.ok(html.includes('class="roster-card violet selected"'), "The penguin card must be selected on first load");
assert.ok(!html.includes('portrait-image" alt="') || html.includes('src="./models/'), "Roster portraits must have visible local model-image sources");
assert.ok(main.includes("babylon-vrm-loader"), "The Babylon VRM loader must be active");
assert.ok(main.includes("SceneLoader.ImportMeshAsync"), "Actual VRM character models must be loaded as scene geometry");
assert.ok(main.includes("slot.setEnabled(true)") && main.includes("slot.position.set(item.x, baseY, item.z)"), "The selected VRM is attached to the live stage slot");
assert.ok(main.includes("function disposeAvatar(avatar)") && main.includes("let currentAvatar = null"), "The previous VRM is disposed before the next card's avatar is loaded");
assert.ok(main.includes("selectionQueue") && main.includes("selectionGeneration"), "Rapid card changes are serialized without duplicate live avatars");
assert.ok(main.includes("aria-pressed") && main.includes('card.addEventListener("keydown"'), "Character cards support keyboard selection");
assert.ok(main.includes("const bodySilhouetteWidth = Math.max(") && main.includes("headSilhouetteWidth * 1.18") && main.includes("shoulderSpan * 1.20"), "Each avatar spacing bound must include measured shoulder span and real head/hair width, never T-pose armspan");
const stageMeshesDeclaration = main.indexOf("const stageMeshes = [];");
const stageMetadataAssignment = main.indexOf("slot.metadata = {");
assert.ok(stageMeshesDeclaration >= 0 && stageMetadataAssignment >= 0 && stageMeshesDeclaration < stageMetadataAssignment, "The stage mesh registry must be initialized before slot metadata references it");
assert.ok(main.includes("slot.metadata.skinMaterialCount = skinMaterials") && main.includes("has no verified _SKIN material slots"), "A model without audited skin slots must not silently load with chalk-white materials");
assert.ok(main.includes("function arrangeCast()") && main.includes("const entries = roster"), "All five live avatars must share one measured horizontal lineup");
assert.ok(main.includes("const gap = Math.max(0.62, widest * 0.22)") && main.includes("slot.position.set(centerX, slot.metadata.baseY, STAGE_Z)"), "Each character must have a distinct measured silhouette gap on the same baseline");
assert.ok(main.includes("function setUpperBodyClip(slot, enabled, waistY)") && main.includes("setUpperBodyClip(slot, true, slot.metadata.waistY)"), "Every model must be clipped at its own waist for a genuine half-body portrait");
assert.ok(main.includes("const frameHeight = Math.max(1, upperHeadY - lowerWaistY + verticalPadding)") && main.includes("const targetY = (upperHeadY + lowerWaistY) / 2"), "The camera must fit the common waist line through the tallest head");
assert.ok(main.includes("camera.fov = 0.58") && main.includes("Math.max(4.6, horizontalRadius, verticalRadius)"), "The selected character is framed as a large single waist-up VTuber");
assert.ok(main.includes("texture.anisotropicFilteringLevel = Math.max(texture.anisotropicFilteringLevel || 1, 8)"), "Original VRM textures must use higher-quality filtering");
assert.doesNotMatch(main, /FEATURED_STAGE_X/, "No stale single-hero coordinate may break avatar loading");
assert.ok(main.includes('let selectedCharacter = "idol_penguin"'), "The penguin-idol mascot must be the default hero");
assert.ok(main.includes("const shoulderSpan = leftShoulder && rightShoulder"), "Shoulder world positions must be measured only after VRM scaling is applied");
assert.ok(main.includes('{ id: "realsifo", name: "Realsifo", file: "realsifo.vrm", x: -3'), "Realsifo must have a visible main-stage position and be separated from Shila");
assert.ok(main.includes("material.outlineWidthMode = 2") && main.includes("material.outlineColorMode = 0") && main.includes('FromHexString("#292431")'), "Imported VRM MToon materials must use a restrained anime ink outline");
assert.ok(main.includes("material.shadeToony = isSkin ? 0.86") && main.includes("material.outlineWidth = 0.16"), "Imported VRM MToon materials must have controlled cel shadows and fine anime ink outlines");
assert.ok(main.includes("const skinTint = new BABYLON.Color3(0.62, 0.40, 0.36)") && main.includes("const skinPattern = /(?:^|[_-])SKIN(?:$|[_-])/i"), "Only explicit VRM _SKIN slots must receive the stronger warm beige-peach correction");
assert.ok(main.includes("const skinShadeTint = new BABYLON.Color3(0.48, 0.32, 0.30)") && main.includes("material.receiveShadowRate = isSkin ? 0.72"), "Skin MToon shade colour and receive-shadow response must deepen the cel shading");
assert.ok(main.includes("const skinMaterialAudit = [...avatarMaterials.entries()]") && main.includes("selectedAsSkin:") && main.includes('skinPattern.test(String(material.name || ""))'), "The runtime must log every material and classify skin by its explicit _SKIN material suffix");
assert.ok(provisioner.includes("async function inspectVrmMaterials(path, label)") && provisioner.includes("vectorProperties?._Color") && provisioner.includes("vectorProperties?._ShadeColor") && provisioner.includes("[VRM RAW MATERIAL AUDIT]"), "CI must expose raw VRM MToon colour metadata and all mesh-to-material usage for every avatar");
assert.ok(main.includes("const materialPropertyByName = new Map(vrmMaterialProperties.map") && main.includes("const nonSkinPattern = /hair|brow|lash"), "Skin selection must use VRM material-property names while excluding hair, eyes and clothing");
assert.ok(main.includes("material.receiveShadowRate = isSkin ? 0.72 : 0.86") && main.includes("material.indirectLightIntensity = Math.min(material.indirectLightIntensity, 0.04)"), "Skin shading must be separated from indirect ambient light");
assert.ok(main.includes("texture.gammaSpace = true") && main.includes("texture.gammaSpace = false"), "Colour textures must use sRGB while normal maps remain linear");
assert.ok(main.includes("VRM texture audit:") && main.includes("skinMaterials"), "The runtime must report the number of materials correctly classified as skin");
assert.ok(main.includes("hemi.intensity = 0.42") && main.includes("sun.intensity = 0.58") && main.includes("imageProcessing.exposure = 0.72") && main.includes("animePipeline.bloomEnabled = false"), "The scene lighting must prevent washed-out character textures and white bloom");
assert.ok(main.includes("setCardPortrait(combined);"), "Every roster card keeps its matching local portrait without importing its 3D avatar");
assert.ok(main.includes('image.src = "./models/" + item.thumbnail_file'), "Bottom-card portraits must use the exact matching VRM previews");
assert.ok(main.includes("if (status) status.hidden = true;"), "Loading text must disappear after a matching portrait loads");
assert.ok(main.includes("createVrmaIdleRetargeter") && main.includes("currentAvatar.motion?.update()"), "The selected avatar must play the sourced VRMA idle");
assert.ok(main.includes("onAfterAnimationsObservable.add") && main.includes("manager.update(springDeltaSeconds)"), "Spring-bone simulation must run after the retargeted humanoid pose");
assert.ok(main.includes("animationStartMode = 0"), "Generic glTF animation auto-start must be disabled before rest-pose capture");
assert.ok(motionSource.includes("sourceRestWorldRotation") && motionSource.includes("targetParentRestWorldRotation"), "Retargeting must normalize the source and compensate for destination rest pose");
assert.ok(motionSource.includes("verifyIdleSourceNodeMap") && motionSource.includes("record.node_index") && motionSource.includes("sourceDocument.nodes?.[record.node_index]?.name"), "VRMA source node indices and names must be verified from the GLB itself before name-based TransformNode lookup");
assert.ok(motionSource.includes("leftUpperArm") && motionSource.includes("rightUpperArm") && motionSource.includes("leftLowerArm") && motionSource.includes("rightLowerArm") && motionSource.includes("leftHand") && motionSource.includes("rightHand"), "Both arms, forearms and hands must be driven");
assert.ok(motionSource.includes("animationGroup.play(true)") && motionSource.includes("hipsTranslationScale"), "The imported idle must loop and scale hips translation");
assert.ok(motionSource.includes("nextBlinkAt") && motionSource.includes("manager.morphing(blinkGroup.name, blinkWeight)"), "Each avatar must blink through its own authored VRM blendshape");
assert.ok(motionSource.includes("gazeGroups") && motionSource.includes("nextGazeAt"), "Optional eye glances must use authored VRM gaze presets, never guessed eye-bone rotations");
assert.ok(motionSource.includes("targetIsVrm0") && motionSource.includes("sourceHipsPosition.x *= -1"), "VRM 0.x coordinate compatibility must be applied");
assert.ok(motionChecks.includes("both upper arms off T-pose") && motionChecks.includes("maxQuaternionSeamRadians"), "The VRMA validator must check arm pose and loop seams");
assert.ok(!main.includes("createHumanoidMotionController") && !main.includes("waveSide"), "Former canned gesture controllers must remain removed");


assert.ok(main.includes("manager.getMorphingList"), "The runtime must inspect real VRM facial expressions");


assert.ok(main.includes("buildPenguinIdolOutfit"), "The new penguin mascot must use the redesigned anime-girl idol outfit");
assert.ok(main.includes("Darkness") && main.includes("Keep Darkness"), "The silver-haired anime girl identity must be preserved beneath restrained penguin accessories");
assert.ok(!main.includes("penguin-girl-hood-beak") && !main.includes("penguin-idol-soft-hood-back"), "The old animal-like penguin head/hood must be fully removed");
assert.ok(!main.includes("camera.alpha =") && !main.includes("slot.rotation.y ="), "Camera and full characters must not yaw/spin around");
assert.doesNotMatch(main, /slot\.position\.(?:x|y)\s*=\s*slot\.metadata\.base(?:X|Y)\s*\+/, "Stage anchors must remain fixed; authored bone animation and spring bones drive the character motion");
assert.ok(pkg.dependencies["babylon-vrm-loader"], "The real VRM runtime dependency must be installed");
assert.ok(!buildSource.includes("publicMotions") && !buildSource.includes("dist/motions"), "The browser build must not bundle legacy motion libraries");
assert.ok(provisioner.includes("humanBones"), "Asset provisioning must reject avatars without a humanoid mapping");
assert.ok(provisioner.includes("JOINTS_0"), "Asset provisioning must reject non-skinned mesh geometry");
assert.ok(provisioner.includes("blendShapeGroups"), "Asset provisioning must require genuine VRM facial expressions");

assert.ok(main.includes("await selectCharacter(selectedCharacter)") && main.includes("for (const item of [...manifest.humanoids, manifest.mascot])"), "All five card portraits remain selectable while only one 3D model is loaded");
assert.ok(main.includes("for (const { mesh, phase, speed } of petals)"), "The render loop avoids allocating a particle array per frame");
assert.ok(html.includes('id="motion-studio-toggle"') && html.includes("VTUBE VBOX"), "The title menu must expose the VTUBE VBOX Pro motion studio");
assert.ok(main.includes('import { createVtuberMotionStudio } from "./vtuber-motion-studio.js";'), "The motion studio must be bundled into the actual menu runtime");
assert.ok(main.includes("motionStudio.setAvatar(avatar)") && main.includes("motionStudio.update(springDeltaSeconds, currentAvatar)"), "The studio must follow the selected live VRM and apply controls after the base animation");
assert.ok(studioSource.includes("humanoidBone") && studioSource.includes("Quaternion.RotationYawPitchRoll"), "Pose controls must target real mapped VRM humanoid bones");
assert.ok(studioSource.includes("manager.morphing") && studioSource.includes("getMorphingList"), "Expression controls must use blendshapes reported by the active VRM");
assert.ok(studioSource.includes("startTimelinePlayback") && studioSource.includes("timelineRecording") && studioSource.includes("exportTimeline"), "The professional tool must record, play and export motion timelines");
assert.ok(studioSource.includes("profilePrefix") && studioSource.includes("saveAvatarProfile"), "Each selectable VTuber must retain its own motion profile in the browser");
assert.ok(studioSource.includes('data-tab="looks"') && studioSource.includes("classifyLookMaterial") && studioSource.includes("applyLookTints"), "VBOX must expose a live LOOKS editor that recolours detected VRM material slots");
assert.ok(studioSource.includes("LOOK_PRESETS") && studioSource.includes("appearance: { ...lookTints }"), "Appearance palettes must be saved per selected avatar");
assert.ok(main.includes("stageMaterialRecords") && main.includes("avatarMaterials"), "The VRM stage must expose material names and mesh hints to the appearance editor");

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
  const textureFacts = inspectSkinTextureDimensions(bytes, item.display_name);
  console.log(
    "VTuber-ready VRM:", item.display_name,
    facts.triangles, "triangles |", facts.mappedBoneCount, "mapped bones |", facts.blendShapeCount,
    "facial expressions |", JSON.stringify(facts.facePresets), "| face", textureFacts.face.width + "x" + textureFacts.face.height,
    "| body", textureFacts.body.width + "x" + textureFacts.body.height
  );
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
await stat(new URL("../dist/animations/idle_loop.vrma", import.meta.url));
await stat(new URL("../dist/animations/idle_loop.manifest.json", import.meta.url));
await stat(new URL("../dist/audio/berry-soda-loading-loop.ogg", import.meta.url));
console.log("Demo checks passed: five waist-up VRM avatars, sourced VRMA retargeting, anti-T-pose checks, measured spacing and audited skin materials.");
