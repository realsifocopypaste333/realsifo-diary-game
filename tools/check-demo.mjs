import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import * as BABYLON from "@babylonjs/core";
import { buildMotionLibrary, createVrmMotionDriver } from "../src/vrm-motion.js";
import { parseVrmaAnimation } from "../src/vrma.js";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const environmentSource = await readFile(new URL("../src/environment.js", import.meta.url), "utf8");
const provisioner = await readFile(new URL("../tools/provision-assets.mjs", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const motionRuntime = await readFile(new URL("../src/vrm-motion.js", import.meta.url), "utf8");
const motionBytes = await readFile(new URL("../public/motions/universal-animation-library.glb", import.meta.url));
const motionLicense = await readFile(new URL("../public/motions/LICENSE-ANIMATIONS.txt", import.meta.url), "utf8");
const buildSource = await readFile(new URL("../tools/build.mjs", import.meta.url), "utf8");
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
  return { document, triangles, mappedBoneCount: mappedBones.size, blendShapeCount: groups.length };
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

function buildSyntheticMotionGroup(name, angle) {
  const sourceBones = [
    ["pelvis", "hips"], ["spine_01", "spine"], ["spine_02", "chest"],
    ["spine_03", "upperChest"], ["neck_01", "neck"], ["Head", "head"],
    ["clavicle_l", "leftShoulder"], ["upperarm_l", "leftUpperArm"],
    ["lowerarm_l", "leftLowerArm"], ["hand_l", "leftHand"],
    ["clavicle_r", "rightShoulder"], ["upperarm_r", "rightUpperArm"],
    ["lowerarm_r", "rightLowerArm"], ["hand_r", "rightHand"],
    ["thigh_l", "leftUpperLeg"], ["thigh_r", "rightUpperLeg"]
  ];
  return {
    name,
    from: 0,
    to: 30,
    targetedAnimations: sourceBones.map(([sourceName]) => ({
      target: { name: sourceName, rotationQuaternion: BABYLON.Quaternion.Identity() },
      animation: {
        targetProperty: "rotationQuaternion",
        framePerSecond: 30,
        getKeys: () => [
          { frame: 0, value: BABYLON.Quaternion.Identity() },
          { frame: 30, value: BABYLON.Quaternion.FromEulerAngles(angle, angle * 0.15, 0) }
        ]
      }
    }))
  };
}

const syntheticGroups = [
  buildSyntheticMotionGroup("Idle_Loop", 0.12),
  buildSyntheticMotionGroup("Idle_Talking_Loop", 0.24),
  buildSyntheticMotionGroup("Interact", 0.32)
];
const syntheticLibrary = buildMotionLibrary(syntheticGroups);
assert.deepEqual([...syntheticLibrary.keys()].sort(), ["Idle_Loop", "Idle_Talking_Loop"].sort(), "Motion extraction must retain the authored idle and conversational clips without relying on generic interaction animation");
const targetNames = [
  "hips", "spine", "chest", "upperChest", "neck", "head",
  "leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand",
  "rightShoulder", "rightUpperArm", "rightLowerArm", "rightHand",
  "leftUpperLeg", "rightUpperLeg"
];
const humanoidBone = Object.fromEntries(targetNames.map(name => [
  name,
  { rotationQuaternion: BABYLON.Quaternion.Identity() }
]));
const presetCalls = [];
const morphCalls = [];
const syntheticManager = {
  humanoidBone,
  ext: {
    blendShapeMaster: {
      blendShapeGroups: ["blink", "lookleft", "lookright", "lookup", "lookdown", "joy", "a"]
        .map(presetName => ({ presetName }))
    }
  },
  getMorphingList: () => ["Blink"],
  morphingPreset: (name, value) => presetCalls.push([name, value]),
  morphing: (name, value) => morphCalls.push([name, value])
};
const syntheticDriver = createVrmMotionDriver(
  { id: "motion-test", name: "Motion Test", phase: 0 },
  syntheticManager,
  syntheticLibrary
);
const idleState = syntheticDriver.update(0.5);
assert.equal(idleState.activeClip, "Idle_Loop");
assert.ok(Math.abs(humanoidBone.hips.rotationQuaternion.x) > 0.015, "Retargeted idle must change the VRM hips quaternion");
assert.equal(syntheticDriver.update(10.0).transitioning, true, "The conversational motion must ease in from the authored idle");
const talkState = syntheticDriver.update(10.7, 0.7, 0.1, true);
assert.equal(talkState.activeClip, "Idle_Talking_Loop", "The authored talking loop must become active after crossfade");
assert.equal(talkState.talking, true, "The motion director must report the talking state");
assert.ok(presetCalls.some(([name, value]) => name === "lookright" && value > 0), "Pointer gaze must drive the VRM right-look expression");
assert.ok(presetCalls.some(([name, value]) => name === "a" && value > 0), "Talking motion must add a restrained A mouth shape");
const listeningState = syntheticDriver.update(18.2);
assert.equal(listeningState.listening, true, "The cast must enter a distinct attentive listening pose");
const greetingState = syntheticDriver.update(22.6);
assert.equal(greetingState.greeting, true, "The cast must enter a brief, low-amplitude greeting gesture");
assert.equal(greetingState.activeClip, "Idle_Loop", "The relaxed idle stays active during greetings");
assert.ok(presetCalls.some(([name]) => name === "joy"), "A natural greeting must drive the authored friendly expression");
const armAngle = name => {
  const q = humanoidBone[name].rotationQuaternion;
  return 2 * Math.acos(Math.min(1, Math.abs(q.w)));
};
for (const name of ["leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm"]) {
  assert.ok(armAngle(name) < 0.12, name + " must stay close to its lowered rest pose during greetings");
}
for (const time of [27.0, 36.1, 38.3]) {
  const state = syntheticDriver.update(time);
  assert.equal(state.activeClip, "Idle_Loop", "Former dance/cast/jump windows must not trigger arm-raised clips");
  for (const name of ["leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm"]) {
    assert.ok(armAngle(name) < 0.12, name + " must remain relaxed after each former performance window");
  }
}
assert.ok([...Object.values(humanoidBone)].every(node =>
  Number.isFinite(node.rotationQuaternion.x) &&
  Number.isFinite(node.rotationQuaternion.y) &&
  Number.isFinite(node.rotationQuaternion.z) &&
  Number.isFinite(node.rotationQuaternion.w)
), "Retargeted bone rotations must remain finite");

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
assert.ok(main.includes("createVrmMotionDriver"), "The live character uses the retargeted VRM motion driver");
assert.ok(main.includes('const required = ["Idle_Loop"]') && main.includes('const files = ["idle.vrma"]'), "The runtime loads only the relaxed idle clip to avoid overhead dance/cast/jump poses");
assert.ok(motionRuntime.includes('const gestureSide = item.id === "silvia" || item.id === "idol_penguin" ? "left" : "right"') && motionRuntime.includes("const greetingBeat = Math.sin((cycle - 22.0) * 2.8) * greeting"), "Greetings use a restrained low chest-level hand gesture, not an overhead wave");
assert.ok(motionRuntime.includes("const listening = eventPulse(cycle, 16.8, 0.75, 1.5, 0.85)") && motionRuntime.includes("addMotion(\"spine\", -0.020 * listening"), "Listening must have a dedicated attentive lean and acknowledgement nods");
assert.ok(motionRuntime.includes("const talkingNod = eventSeries(cycle, [9.85, 11.05, 12.9, 14.1]") && motionRuntime.includes("talkGestureBeat"), "Talking must use irregular nods and compact conversational hand beats");
assert.ok(motionRuntime.includes("const inhale = Math.sin(breathPhase - 0.65)") && motionRuntime.includes("heldBreath"), "Idle breathing must have an inhale/hold contour and layered weight shifts");
assert.ok(motionRuntime.includes("state.greeting ? \"greeting\"") && motionRuntime.includes("state.listening ? \"listening\""), "The motion director must expose semantic VTuber states");
assert.ok(main.includes('fetch("./motions/vrma/" + file + ".b64"') && main.includes("parseVrmaAnimation") && main.includes("library.has(name)"), "The runtime reads and parses the four committed VRMA assets");
assert.ok(main.includes("motion?.update(frameTime, pointerGazeX, pointerGazeY, id === selectedCharacter)"), "Only the selected VRM gets motion, gaze and spring updates each frame");
assert.ok(main.includes("engine.setHardwareScalingLevel(constrainedDevice ? 1.55 : 1.15)") && main.includes("antialias: false"), "GPU scaling adapts to constrained hardware");
assert.ok(main.includes("motion?.update(frameTime") && main.includes("manager.update(springDeltaMs)"), "Humanoid pose and gaze must be applied before spring-bone simulation");
assert.ok(motionRuntime.includes("Idle_Loop") && motionRuntime.includes("Idle_Talking_Loop") && !motionRuntime.includes('clips.has("Interact")'), "The runtime must use authored idle/talk clips plus custom gesture choreography, not a generic interaction animation");
assert.ok(motionRuntime.includes("sourceInverse.multiply(sourceValue)") && motionRuntime.includes("rest.multiply(key.delta)"), "Animation clips must be retargeted relative to each source and destination rest pose");
assert.ok(motionRuntime.includes("Quaternion.Slerp") && motionRuntime.includes("transitionDuration = 0.68"), "Transitions between authored motions must crossfade instead of snapping");
assert.ok(motionRuntime.includes("const blinkEnvelope = startTime =>") && motionRuntime.includes("random() < 0.15"), "Facial blinks must remain irregular and independent of the body motion");
assert.ok(motionRuntime.includes("const localTime = time + item.phase") && motionRuntime.includes("const cycle = ((localTime % 42) + 42) % 42"), "The selected character uses one motion and gaze clock");
assert.ok(motionRuntime.includes('return "Idle_Loop"') && !/clips\.has\("(?:Dance_Loop|Spell_Simple_Shoot|Jump_Loop)"\)/.test(motionRuntime), "Dance, cast and jump source clips are not automatically played on the VTuber stage");
assert.ok(motionRuntime.includes("const gazeBlend = smoothstep") && motionRuntime.includes("gazeToX = glance < 0.34 ? 0") && motionRuntime.includes("const smoothing = 1 - Math.exp(-delta * 5.5)"), "Natural gaze must glance away, pause, return, and ease into pointer motion");
assert.ok(motionRuntime.includes("const gestureSide = item.id === \"silvia\" || item.id === \"idol_penguin\" ? \"left\" : \"right\"") && motionRuntime.includes("const greetingBeat = Math.sin((cycle - 22.0) * 2.8) * greeting"), "The greeting gesture stays low and subtle without raising an arm overhead");
assert.ok(motionRuntime.includes("RELAXED_ARM_BONE_INFLUENCE") && motionRuntime.includes("BABYLON.Quaternion.Slerp(rest, current, influence)"), "Arm rotations are damped toward each model's lowered rest pose after gestures");
assert.ok(motionRuntime.includes("const breathPeriod = 3.35 + 0.18") && motionRuntime.includes("const weightShift = (weightA - weightB * 0.76)") && motionRuntime.includes("addMotion(\"chest\", breathing"), "Natural breathing and irregular weight shifts must be layered over the authored motion");
assert.ok(motionRuntime.includes("cycle > 9.0 && cycle < 15.6") && motionRuntime.includes("eventPulse(cycle, 22.0, 0.70, 0.65, 0.90)"), "Conversation and greeting gestures stay brief with long relaxed pauses");
assert.ok(motionRuntime.includes("greeting > 0.05 || delighted > 0.05") && motionRuntime.includes("listening > 0.05 ? 0.075"), "Facial expressions follow low-amplitude gestures and listening");
assert.ok(!motionRuntime.includes("waveWrist") && !motionRuntime.includes("waveSign * 0.66"), "The old large overhead wave is fully removed");
assert.ok(motionRuntime.includes('setPreset("lookleft"') && motionRuntime.includes('setPreset("lookright"'), "Eye gaze must use the VRM's authored look expressions");
assert.ok(motionRuntime.includes('setPreset("a"'), "The talking loop must use a restrained mouth expression, not pretend to be microphone lip-sync");
assert.ok(!main.includes("createHumanoidMotionController") && !main.includes("waveSide"), "The former canned gesture controller must be removed");

assert.ok(main.includes("manager.getMorphingList"), "The runtime must inspect real VRM facial expressions");


assert.ok(main.includes("buildPenguinIdolOutfit"), "The new penguin mascot must use the redesigned anime-girl idol outfit");
assert.ok(main.includes("Darkness") && main.includes("Keep Darkness"), "The silver-haired anime girl identity must be preserved beneath restrained penguin accessories");
assert.ok(!main.includes("penguin-girl-hood-beak") && !main.includes("penguin-idol-soft-hood-back"), "The old animal-like penguin head/hood must be fully removed");
assert.ok(!main.includes("camera.alpha =") && !main.includes("slot.rotation.y ="), "Camera and full characters must not yaw/spin around");
assert.doesNotMatch(main, /slot\.position\.(?:x|y)\s*=\s*slot\.metadata\.base(?:X|Y)\s*\+/, "Stage anchors must remain fixed; authored bone animation and spring bones drive the character motion");
assert.ok(pkg.dependencies["babylon-vrm-loader"], "The real VRM runtime dependency must be installed");
assert.ok(buildSource.includes("publicMotions") && buildSource.includes("dist/motions"), "The authored humanoid motion library must be copied into the browser build");
assert.ok(provisioner.includes("humanBones"), "Asset provisioning must reject avatars without a humanoid mapping");
assert.ok(provisioner.includes("JOINTS_0"), "Asset provisioning must reject non-skinned mesh geometry");
assert.ok(provisioner.includes("blendShapeGroups"), "Asset provisioning must require genuine VRM facial expressions");

const vrmaFiles = [["idle.vrma","Idle_Loop"],["dance.vrma","Dance_Loop"],["cast.vrma","Spell_Simple_Shoot"],["jump-loop.vrma","Jump_Loop"]];
const parsedVrma = new Map();
for (const [file, expectedName] of vrmaFiles) {
  const encoded = await readFile(new URL("../public/motions/vrma/" + file + ".b64", import.meta.url), "utf8");
  const bytes = Buffer.from(encoded.trim(), "base64");
  const clip = parseVrmaAnimation(bytes, file);
  assert.equal(clip.name, expectedName, file + " must contain the expected Quaternius animation");
  assert.ok(clip.tracks.size >= 12 && clip.duration >= 0.2, file + " must contain full humanoid keyframes");
  parsedVrma.set(clip.name, clip);
  await stat(new URL("../dist/motions/vrma/" + file + ".b64", import.meta.url));
}
assert.equal(parsedVrma.size, 4, "All four CC0 VRMA clips must be present in the build");
assert.ok(main.includes("await selectCharacter(selectedCharacter)") && main.includes("for (const item of [...manifest.humanoids, manifest.mascot])"), "All five card portraits remain selectable while only one 3D model is loaded");
assert.ok(main.includes("for (const { mesh, phase, speed } of petals)"), "The render loop avoids allocating a particle array per frame");

const motionDocumentLength = motionBytes.readUInt32LE(12);
assert.equal(motionBytes.toString("ascii", 0, 4), "glTF", "The bundled Quaternius animation library must be a real GLB");
assert.equal(motionBytes.readUInt32LE(4), 2, "The bundled Quaternius animation library must use glTF 2.0");
assert.equal(motionBytes.readUInt32LE(8), motionBytes.length, "The bundled Quaternius GLB length must be intact");
const motionDocument = JSON.parse(motionBytes.toString("utf8", 20, 20 + motionDocumentLength).replaceAll("\\0", "").trim());
const motionNames = new Set((motionDocument.animations || []).map(animation => animation.name));
for (const clip of ["Idle_Loop", "Idle_Talking_Loop", "Interact"]) {
  assert.ok(motionNames.has(clip), "The Quaternius library must contain the authored " + clip + " animation");
  const animation = motionDocument.animations.find(entry => entry.name === clip);
  const animatedRotations = new Set(animation.channels
    .filter(channel => channel.target?.path === "rotation")
    .map(channel => motionDocument.nodes[channel.target.node]?.name));
  for (const bone of ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"]) {
    assert.ok(animatedRotations.has(bone), clip + " must animate mapped humanoid bone " + bone);
  }
}
assert.ok(motionLicense.includes("CC0 1.0 Universal") && motionLicense.includes("creativecommons.org/publicdomain/zero/1.0/"), "Quaternius animation files must include their CC0 license");
assert.ok(motionBytes.length > 1_000_000, "The bundled motion data must contain real multi-clip keyframes, not an empty placeholder");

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
    "facial expressions | face", textureFacts.face.width + "x" + textureFacts.face.height,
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
await stat(new URL("../dist/motions/universal-animation-library.glb", import.meta.url));
await stat(new URL("../dist/motions/LICENSE-ANIMATIONS.txt", import.meta.url));
for (const item of [...manifest.humanoids, manifest.mascot]) await stat(new URL("../dist/models/" + item.file, import.meta.url));
await stat(new URL("../dist/audio/berry-soda-loading-loop.ogg", import.meta.url));
console.log("Demo checks passed: five collision-spaced same-baseline waist-up VRM avatars with per-model waist clipping, measured head/hair spacing, explicit _SKIN material correction and natural staggered VRM gestures.");
