import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "babylon-vrm-loader";
import "./menu.css";
import { MenuMusic } from "./music.js";
import { loadAnimeCampus } from "./environment.js";

const canvas = document.querySelector("#world");
const renderStatus = document.querySelector("#render-status");
const toast = document.querySelector("#toast");
const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: true,
  adaptToDeviceRatio: true
});
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.46, 0.68, 0.9, 1);
scene.ambientColor = new BABYLON.Color3(0.075, 0.082, 0.115);
scene.metadata = scene.metadata || {};
scene.metadata.vrmManagers = scene.metadata.vrmManagers || [];

const STAGE_CENTER_X = 0;
const STAGE_Z = 8.5;
const camera = new BABYLON.ArcRotateCamera(
  "idol-pinguin-fixed-cast-camera",
  Math.PI / 2,
  1.34,
  14.5,
  new BABYLON.Vector3(STAGE_CENTER_X, 8.2, STAGE_Z),
  scene
);
camera.fov = 0.58;
// Keep all five characters in one fixed, front-facing waist-up lineup.
camera.setTarget(new BABYLON.Vector3(STAGE_CENTER_X, 8.2, STAGE_Z));
camera.setPosition(new BABYLON.Vector3(STAGE_CENTER_X, 8.2, -6));
camera.lowerRadiusLimit = camera.radius;
camera.upperRadiusLimit = camera.radius;
camera.lowerBetaLimit = camera.beta;
camera.upperBetaLimit = camera.beta;
// The title camera is deliberately not attached to the pointer and never orbits.
camera.detachControl();

const hemi = new BABYLON.HemisphericLight("anime-sky-fill", new BABYLON.Vector3(0, 1, 0), scene);
hemi.diffuse = BABYLON.Color3.FromHexString("#c9c4d0");
hemi.intensity = 0.42;
hemi.groundColor = BABYLON.Color3.FromHexString("#282433");
const sun = new BABYLON.DirectionalLight("anime-morning-sun", new BABYLON.Vector3(-0.4, -1, 0.38), scene);
sun.position = new BABYLON.Vector3(-22, 34, 28);
sun.diffuse = BABYLON.Color3.FromHexString("#f5d5ba");
sun.intensity = 0.58;
const shadowGenerator = new BABYLON.ShadowGenerator(2048, sun);
shadowGenerator.useBlurExponentialShadowMap = true;
shadowGenerator.blurKernel = 26;
shadowGenerator.bias = 0.00035;
scene.metadata.shadowGenerator = shadowGenerator;
const rimLight = new BABYLON.PointLight("character-stage-rim-light", new BABYLON.Vector3(0, 7, 14), scene);
rimLight.diffuse = BABYLON.Color3.FromHexString("#9bc5df");
rimLight.intensity = 0.045;

scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
scene.fogDensity = 0.00065;
scene.fogColor = new BABYLON.Color3(0.61, 0.74, 0.86);

const animePipeline = new BABYLON.DefaultRenderingPipeline("idol-pinguin-anime-cinematic-pipeline", true, scene, [camera]);
animePipeline.fxaaEnabled = true;
animePipeline.bloomEnabled = false;
animePipeline.bloomKernel = 72;
animePipeline.imageProcessingEnabled = true;
animePipeline.imageProcessing.contrast = 1.14;
animePipeline.imageProcessing.exposure = 0.72;

const roster = [
  { id: "shila", name: "Shila", file: "shila.vrm", x: -6, z: STAGE_Z, height: 10.8, role: "LEAD VOCAL", phase: 0.0 },
  { id: "realsifo", name: "Realsifo", file: "realsifo.vrm", x: -3, z: STAGE_Z, height: 10.8, role: "TECH SUPPORT", phase: 2.4 },
  { id: "silvia", name: "Silvia", file: "silvia.vrm", x: 0, z: STAGE_Z, height: 10.8, role: "SECURITY CLUB", phase: 4.8 },
  { id: "handoko", name: "Handoko", file: "handoko.vrm", x: 3, z: STAGE_Z, height: 10.8, role: "CREATIVE LAB", phase: 7.2 },
  { id: "idol_penguin", name: "Idol Penguin Girl", file: "penguin-darkness.vrm", x: 6, z: STAGE_Z, height: 10.8, role: "PENGUIN IDOL VTUBER", phase: 9.6, mascot: true }
];

const menuButtons = [...document.querySelectorAll(".menu-button")];
const characterCards = [...document.querySelectorAll(".roster-card")];
const musicButton = document.querySelector("#music-toggle");
const avatarSlots = new Map();
const avatarMotions = new Map();
const avatarManagers = new Map();
const avatarStageRings = new Map();
let selectedCharacter = "idol_penguin";
let selectedMenuIndex = 0;
let toastTimer = null;
let frameTime = 0;
let campusState = null;
let pointerGazeX = 0;
let pointerGazeY = 0;

const clampUnit = value => Math.max(-1, Math.min(1, value));
window.addEventListener("pointermove", event => {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  pointerGazeX = clampUnit(((event.clientX - bounds.left) / bounds.width - 0.5) * 2);
  pointerGazeY = clampUnit((0.5 - (event.clientY - bounds.top) / bounds.height) * 2);
});
window.addEventListener("pointerleave", () => {
  pointerGazeX = 0;
  pointerGazeY = 0;
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

function selectMenu(index) {
  selectedMenuIndex = (index + menuButtons.length) % menuButtons.length;
  menuButtons.forEach((button, i) => button.classList.toggle("active", i === selectedMenuIndex));
}
function activateMenu() {
  const key = menuButtons[selectedMenuIndex]?.dataset.menu;
  const messages = {
    "new-game": "NEW GAME selected. The live 3D cast and grand Komputek campus are ready.",
    "continue": "No local save exists in this title-menu demo yet.",
    "chapter": "Chapter 01 — The Signal",
    "gallery": "Gallery menu selected.",
    "settings": "Settings menu selected.",
    "credits": "IDOL PINGUIN · Babylon.js · CC0 VRM cast · detailed CC0 campus assets",
    "exit": "Close this browser tab to exit the demo."
  };
  showToast(messages[key] || "Menu selected.");
}
menuButtons.forEach((button, index) => button.addEventListener("click", () => {
  selectMenu(index);
  activateMenu();
}));

function selectCharacter(id) {
  selectedCharacter = id;
  characterCards.forEach(card => card.classList.toggle("selected", card.dataset.character === id));
  // Cards select/highlight a character, but the full cast remains visible.
  // No selection handler disables or moves another avatar.
  // The camera is waist-up, so ground rings are intentionally hidden.
  for (const ring of avatarStageRings.values()) ring.setEnabled(false);
  const character = roster.find(item => item.id === id);
  if (character) showToast(character.name + " selected.");
}
characterCards.forEach(card => card.addEventListener("click", () => {
  selectCharacter(card.dataset.character);
}));

function modelBounds(meshes) {
  const visible = (meshes || []).filter(mesh => mesh?.getTotalVertices?.() > 0);
  let minY = Infinity, maxY = -Infinity;
  let minX = Infinity, maxX = -Infinity;
  for (const mesh of visible) {
    mesh.computeWorldMatrix(true);
    const bounds = mesh.getBoundingInfo().boundingBox;
    minY = Math.min(minY, bounds.minimumWorld.y);
    maxY = Math.max(maxY, bounds.maximumWorld.y);
    minX = Math.min(minX, bounds.minimumWorld.x);
    maxX = Math.max(maxX, bounds.maximumWorld.x);
  }
  if (!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY - minY < 0.1) {
    throw new Error("Imported VRM has no measurable humanoid geometry.");
  }
  return { minY, maxY, height: maxY - minY, width: maxX - minX };
}

function attachModel(item, rootNode, meshes) {
  const bounds = modelBounds(meshes);
  const slot = new BABYLON.TransformNode("live-3d-slot-" + item.id, scene);
  rootNode.parent = slot;
  const scale = item.height / bounds.height;
  slot.scaling.setAll(scale);
  const baseY = -bounds.minY * scale;
  slot.position.set(item.x, baseY, item.z);
  slot.setEnabled(true);
  // Keep the imported model facing the camera. No automatic yaw or turning.
  slot.rotation.set(0, 0, 0);
  slot.metadata = {
    characterId: item.id,
    baseY,
    baseScale: scale,
    worldWidth: Math.max(1.45, bounds.width * scale)
  };
  avatarSlots.set(item.id, slot);

  const ring = BABYLON.MeshBuilder.CreateTorus("character-selection-ring-" + item.id, {
    diameter: 1.72, thickness: 0.042, tessellation: 96
  }, scene);
  ring.position.set(item.x, 0.09, item.z);
  ring.setEnabled(false);
  const ringMaterial = new BABYLON.StandardMaterial("character-ring-material-" + item.id, scene);
  ringMaterial.diffuseColor = BABYLON.Color3.FromHexString(item.id === "idol_penguin" ? "#ffe18b" : "#71dcff");
  ringMaterial.emissiveColor = ringMaterial.diffuseColor.scale(0.68);
  ringMaterial.specularColor = BABYLON.Color3.White();
  ring.material = ringMaterial;
  ring.visibility = item.id === selectedCharacter ? 1 : 0.24;
  avatarStageRings.set(item.id, ring);

  const avatarMaterials = new Map();
  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(mesh, false);
    if (mesh.material) {
      const hints = avatarMaterials.get(mesh.material) || [];
      hints.push(String(mesh.name || ""), String(mesh.material.name || ""));
      avatarMaterials.set(mesh.material, hints);
    }
  }

  const multiplyColor = (color, tint) => new BABYLON.Color3(
    color.r * tint.r, color.g * tint.g, color.b * tint.b
  );
  const neutralTint = new BABYLON.Color3(0.96, 0.95, 0.94);
  // A deliberate warm peach multiplier is applied only to skin/face materials.
  // This darkens chalk-white skin without recolouring hair, eyes or clothing.
  const skinTint = new BABYLON.Color3(0.91, 0.79, 0.75);
  let skinMaterials = 0;

  for (const [material, hints] of avatarMaterials) {
    const descriptor = hints.join(" ").toLowerCase();
    const isSkin = /skin|face|eyelid|cheek|(^|[ _.-])body([ _.-]|$)/i.test(descriptor);
    const tint = isSkin ? skinTint : neutralTint;
    if (isSkin) skinMaterials += 1;

    // Preserve the original color maps, but make sure color maps use the sRGB
    // path and keep high-quality anisotropic sampling.
    for (const texture of [
      material.diffuseTexture,
      material.albedoTexture,
      material.shadeTexture,
      material.emissiveTexture
    ]) {
      if (!texture) continue;
      texture.gammaSpace = true;
      texture.anisotropicFilteringLevel = Math.max(texture.anisotropicFilteringLevel || 1, 8);
      if (typeof texture.updateSamplingMode === "function") {
        texture.updateSamplingMode(BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
      }
    }
    for (const texture of [material.bumpTexture, material.normalTexture]) {
      if (texture) texture.gammaSpace = false;
    }

    if (material.diffuseColor && typeof material.diffuseColor.r === "number") {
      material.diffuseColor = multiplyColor(material.diffuseColor, tint);
    }
    if (material.albedoColor && typeof material.albedoColor.r === "number") {
      material.albedoColor = multiplyColor(material.albedoColor, tint);
    }

    if (typeof material.shadeToony === "number") {
      if (material.shadeColor && typeof material.shadeColor.r === "number") {
        const shadeTint = isSkin
          ? new BABYLON.Color3(0.78, 0.67, 0.66)
          : new BABYLON.Color3(0.84, 0.84, 0.86);
        material.shadeColor = multiplyColor(material.shadeColor, shadeTint);
      }
      material.shadeToony = isSkin ? 0.82 : Math.max(0.84, Math.min(material.shadeToony, 0.96));
      material.shadeShift = isSkin ? -0.10 : Math.min(material.shadeShift, -0.025);
      material.receiveShadowRate = isSkin ? 0.24 : 0.82;
      material.lightColorAttenuation = Math.max(material.lightColorAttenuation, 0.42);
      material.indirectLightIntensity = Math.min(material.indirectLightIntensity, 0.10);
      material.rimColor = BABYLON.Color3.FromHexString("#8fb6d0");
      material.rimLightingMix = Math.min(material.rimLightingMix, 0.035);
      material.rimFresnelPower = Math.max(material.rimFresnelPower, 2.8);
      material.rimLift = Math.min(material.rimLift, 0.02);
      material.outlineWidthMode = 2;
      material.outlineColorMode = 0;
      material.outlineColor = BABYLON.Color3.FromHexString("#292431");
      material.outlineWidth = 0.18;
      material.outlineLightingMix = 0.18;
    } else {
      if (typeof material.directIntensity === "number") material.directIntensity = Math.min(material.directIntensity, isSkin ? 0.44 : 0.54);
      if (typeof material.environmentIntensity === "number") material.environmentIntensity = Math.min(material.environmentIntensity, 0.18);
      if (typeof material.emissiveIntensity === "number") material.emissiveIntensity = Math.min(material.emissiveIntensity, 0.12);
      if (isSkin && material.roughness !== undefined) material.roughness = Math.max(material.roughness || 0, 0.78);
    }
  }
  console.info("VRM anime material tuning:", item.id, "|", skinMaterials, "skin/face materials | original maps preserved");
  ring.receiveShadows = true;
  return slot;
}

function arrangeCast() {
  const entries = roster
    .map(item => ({ item, slot: avatarSlots.get(item.id), ring: avatarStageRings.get(item.id) }))
    .filter(entry => entry.slot);

  if (!entries.length) return;

  const widths = entries.map(entry => entry.slot.metadata.worldWidth);
  const widest = Math.max(...widths);
  const gap = Math.max(0.9, widest * 0.36);
  const totalWidth = widths.reduce((sum, width) => sum + width * 1.08, 0) + gap * (entries.length - 1);
  let cursor = -totalWidth / 2;

  for (let index = 0; index < entries.length; index += 1) {
    const { item, slot, ring } = entries[index];
    const width = widths[index] * 1.08;
    const centerX = cursor + width / 2;
    slot.position.x = centerX;
    slot.position.z = STAGE_Z + (index % 2 === 0 ? 0 : 0.12);
    slot.metadata.baseX = centerX;
    if (ring) {
      ring.position.x = centerX;
      ring.position.z = slot.position.z;
    }
    cursor += width + gap;
  }

  // Derive the camera distance from the true combined model bounds, not
  // guessed fixed offsets. This keeps every hairstyle/shoulder silhouette clear.
  const aspect = Math.max(0.55, engine.getAspectRatio(camera));
  const horizontalHalfFov = Math.atan(Math.tan(camera.fov / 2) * aspect);
  const radius = Math.max(9.2, (totalWidth / 2 + 0.22) / Math.tan(horizontalHalfFov));
  const halfBodyTargetY = 8.18;
  camera.setTarget(new BABYLON.Vector3(STAGE_CENTER_X, halfBodyTargetY, STAGE_Z));
  camera.setPosition(new BABYLON.Vector3(STAGE_CENTER_X, halfBodyTargetY, STAGE_Z - radius));
  camera.lowerRadiusLimit = radius;
  camera.upperRadiusLimit = radius;
  camera.lowerBetaLimit = camera.beta;
  camera.upperBetaLimit = camera.beta;
}

function makeMaterial(name, hex, roughness = 0.72, metallic = 0) {
  const material = new BABYLON.PBRMaterial(name, scene);
  material.albedoColor = BABYLON.Color3.FromHexString(hex);
  material.roughness = roughness;
  material.metallic = metallic;
  material.environmentIntensity = 0.54;
  return material;
}

function buildPenguinIdolOutfit(manager) {
  const bones = manager.humanoidBone;
  const head = bones.head;
  const chest = bones.chest || bones.spine;
  if (!head || !chest) throw new Error("The penguin idol VRM is missing head/chest bones.");

  const ink = makeMaterial("penguin-idol-midnight-ink", "#17213b", 0.42, 0.05);
  const snow = makeMaterial("penguin-idol-snow-white", "#f8fbff", 0.52, 0);
  const ice = makeMaterial("penguin-idol-glacier-accent", "#82dff2", 0.32, 0.04);
  const rose = makeMaterial("penguin-idol-soft-rose", "#efa4c8", 0.4, 0.02);
  const gold = makeMaterial("penguin-idol-starlight", "#ffda8a", 0.28, 0.18);

  function sphere(name, parent, material, position, scaling, segments = 64) {
    const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 1, segments }, scene);
    mesh.parent = parent;
    mesh.position.copyFrom(BABYLON.Vector3.FromArray(position));
    mesh.scaling.copyFrom(BABYLON.Vector3.FromArray(scaling));
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  }

  // Keep Darkness's original silver-haired face and black frock coat visible.
  // Penguin identity is conveyed by small jewelry accents, never an animal hood.
  sphere("penguin-idol-ribbon-left", chest, rose, [-0.105, 0.015, -0.245], [0.12, 0.07, 0.045], 56);
  sphere("penguin-idol-ribbon-right", chest, rose, [0.105, 0.015, -0.245], [0.12, 0.07, 0.045], 56);
  sphere("penguin-idol-ribbon-knot", chest, gold, [0, 0.015, -0.285], [0.055, 0.06, 0.04], 48);

  // A tiny monochrome penguin crest sits on the coat; no bulky costume pieces.
  sphere("penguin-idol-crest-body", chest, ink, [0.245, -0.22, -0.235], [0.095, 0.125, 0.045], 56);
  sphere("penguin-idol-crest-belly", chest, snow, [0.245, -0.235, -0.275], [0.06, 0.078, 0.025], 48);
  sphere("penguin-idol-crest-star", chest, ice, [0.245, -0.085, -0.275], [0.04, 0.04, 0.024], 40);

  // Delicate wing-shaped hair pins sit outside the face and preserve her short hair.
  for (const side of ["left", "right"]) {
    const sign = side === "left" ? -1 : 1;
    sphere("penguin-idol-" + side + "-wing-hair-pin", head, ink, [sign * 0.48, 0.14, 0.04], [0.07, 0.12, 0.045], 56);
    sphere("penguin-idol-" + side + "-snow-hair-tip", head, snow, [sign * 0.48, 0.055, 0.015], [0.045, 0.05, 0.035], 48);
  }
}
function createHumanoidMotionController(item, manager) {
  const humanoid = manager.humanoidBone;
  const names = [
    "hips", "spine", "chest", "upperChest", "neck", "head",
    "leftShoulder", "rightShoulder", "leftUpperArm", "rightUpperArm",
    "leftLowerArm", "rightLowerArm", "leftHand", "rightHand",
    "leftEye", "rightEye",
    "leftThumbProximal", "leftIndexProximal", "leftMiddleProximal", "leftRingProximal", "leftLittleProximal",
    "rightThumbProximal", "rightIndexProximal", "rightMiddleProximal", "rightRingProximal", "rightLittleProximal"
  ];
  const nodes = {};
  const baseRotations = {};
  for (const name of names) {
    try {
      const node = humanoid[name];
      if (!node) continue;
      if (!node.rotationQuaternion) {
        node.rotationQuaternion = BABYLON.Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
      }
      nodes[name] = node;
      baseRotations[name] = node.rotationQuaternion.clone();
    } catch {
      // Optional VRM humanoid bones vary between samples and are safely ignored.
    }
  }
  if (!nodes.head || !nodes.hips || (!nodes.leftUpperArm && !nodes.rightUpperArm)) {
    throw new Error(item.name + " VRM is missing core humanoid bones.");
  }

  const morphingNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  const groups = manager.ext?.blendShapeMaster?.blendShapeGroups || [];
  const presetNames = new Map();
  for (const group of groups) {
    if (group?.presetName) presetNames.set(String(group.presetName).toLowerCase(), String(group.presetName));
  }
  const customName = pattern => morphingNames.find(name => pattern.test(String(name)));
  const presetName = key => presetNames.get(key.toLowerCase()) || null;
  const blinkName = customName(/blink/i);
  const smileName = customName(/joy|happy|smile|fun/i);
  const waveSide = item.id === "silvia" || item.id === "handoko" ? "left" : "right";
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const mix = (from, to, amount) => from + (to - from) * amount;
  const windowBlend = (time, start, end, fade = 0.75) => {
    const enter = ease((time - start) / fade);
    const leave = 1 - ease((time - (end - fade)) / fade);
    return clamp(enter * leave);
  };
  const setPreset = (key, value) => {
    const preset = presetName(key);
    if (preset && typeof manager.morphingPreset === "function") {
      manager.morphingPreset(preset, clamp(value));
    }
  };
  const setBlink = value => {
    if (presetName("blink")) setPreset("blink", value);
    else if (blinkName) manager.morphing(blinkName, clamp(value));
  };

  let seed = [...String(item.id)].reduce((sum, char) => (sum * 33 + char.charCodeAt(0)) >>> 0, 5381);
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let nextBlinkAt = 0.8 + random() * 1.7;
  let blinkDoubleAt = -1;
  let gazeFromX = 0;
  let gazeToX = 0;
  let gazeFromY = 0;
  let gazeToY = 0;
  let gazeStart = 0;
  let gazeEnd = 0.4;
  let nextGazeAt = 1.0 + random() * 1.8;

  return {
    item,
    manager,
    nodes,
    baseRotations,
    phase: item.phase,
    mode: "idle",
    update(time) {
      const t = ((time + this.phase) % 28 + 28) % 28;
      const greeting = windowBlend(t, 4.0, 6.9, 0.78);
      const explaining = windowBlend(t, 12.1, 15.1, 0.85);
      const delighted = windowBlend(t, 21.0, 23.4, 0.85);
      this.mode = greeting > 0.05 ? "greeting" : (explaining > 0.05 ? "explaining" : (delighted > 0.05 ? "delighted" : "idle"));

      // Natural idle is layered, not a single periodic bob: slow chest breathing,
      // very small weight shifts, asymmetrical head motion and long pauses.
      const breath = Math.sin(time * 1.28 + this.phase) * 0.021;
      const secondaryBreath = Math.sin(time * 2.55 + this.phase * 0.71) * 0.004;
      const bodySway = Math.sin(time * 0.43 + this.phase) * 0.012
        + Math.sin(time * 0.17 + this.phase * 1.61) * 0.007;
      const headSway = Math.sin(time * 0.51 + this.phase * 1.23) * 0.016
        + Math.sin(time * 0.19 + this.phase) * 0.010;
      const nod = Math.sin(time * 0.83 + this.phase * 0.8) * 0.010;

      // Occasionally glance a little away, then return to the viewer. Pointer input
      // adds a soft gaze target, never a large head turn or camera orbit.
      if (time >= nextGazeAt) {
        gazeFromX = gazeToX;
        gazeFromY = gazeToY;
        gazeToX = random() < 0.32 ? 0 : (random() - 0.5) * 0.34;
        gazeToY = (random() - 0.5) * 0.16;
        gazeStart = time;
        gazeEnd = time + 0.38 + random() * 0.38;
        nextGazeAt = gazeEnd + 1.4 + random() * 2.3;
      }
      const gazeMix = ease((time - gazeStart) / Math.max(0.001, gazeEnd - gazeStart));
      const idleGazeX = mix(gazeFromX, gazeToX, gazeMix);
      const idleGazeY = mix(gazeFromY, gazeToY, gazeMix);
      const pointerGain = item.id === selectedCharacter ? 0.22 : 0.12;
      const gazeX = clamp(idleGazeX + pointerGazeX * pointerGain, -0.32, 0.32);
      const gazeY = clamp(idleGazeY + pointerGazeY * pointerGain * 0.58, -0.18, 0.18);

      const pose = {};
      const put = (bone, x = 0, y = 0, z = 0) => { pose[bone] = [x, y, z]; };
      const armNeutral = { left: 0.88, right: -0.88 };

      put("hips", 0, 0, bodySway + Math.sin(time * 0.71 + this.phase) * 0.006);
      put("spine", breath * 0.46 + secondaryBreath, 0, bodySway * 0.52);
      put("chest", breath + secondaryBreath * 0.35, 0, Math.sin(time * 0.7 + this.phase) * 0.007);
      put("upperChest", breath * 0.40, 0, 0);
      put("neck", nod * 0.45, 0, headSway * 0.3);
      // Keep the face looking at the viewer; only micro-pitch, micro-yaw and tilt.
      put("head", nod + 0.012 * delighted - gazeY * 0.028, gazeX * 0.035, headSway + gazeX * 0.012);
      put("leftShoulder", 0.01 + breath * 0.16, 0, 0.032 + bodySway * 0.32);
      put("rightShoulder", 0.01 + breath * 0.16, 0, -0.032 + bodySway * 0.32);
      put("leftUpperArm", 0.015, 0, armNeutral.left + Math.sin(time * 0.72 + this.phase) * 0.012);
      put("rightUpperArm", 0.015, 0, armNeutral.right - Math.sin(time * 0.72 + this.phase) * 0.012);
      put("leftLowerArm", -0.12 + Math.sin(time * 0.64 + this.phase) * 0.012, 0, -0.075);
      put("rightLowerArm", -0.12 + Math.sin(time * 0.64 + this.phase) * 0.012, 0, 0.075);
      put("leftHand", 0, 0, 0.008 * Math.sin(time * 0.92 + this.phase));
      put("rightHand", 0, 0, -0.008 * Math.sin(time * 0.92 + this.phase));

      const lift = waveSide;
      const other = lift === "right" ? "left" : "right";
      const neutralZ = armNeutral[lift];
      const raisedZ = lift === "right" ? -0.18 : 0.18;
      // A small greeting stays within the silhouette instead of stretching over a neighbour.
      put(lift + "UpperArm", 0.015 - 0.065 * greeting, 0,
        mix(neutralZ, raisedZ, greeting));
      put(lift + "LowerArm", mix(-0.12, -0.76, greeting), 0,
        mix(lift === "right" ? 0.075 : -0.075, 0.10, greeting));
      put(lift + "Hand", 0, 0, Math.sin(time * 5.2 + this.phase) * 0.13 * greeting);
      put(other + "UpperArm", 0.015, 0, armNeutral[other] + (other === "right" ? -0.025 : 0.025) * greeting);
      put(other + "LowerArm", -0.12 - 0.04 * greeting, 0, other === "right" ? 0.075 : -0.075);

      // An explaining gesture: the hand lifts only a little, with a relaxed elbow.
      const talkSide = lift === "right" ? "left" : "right";
      put(talkSide + "UpperArm", mix(pose[talkSide + "UpperArm"][0], -0.045, explaining), 0,
        mix(pose[talkSide + "UpperArm"][2], talkSide === "right" ? -0.48 : 0.48, explaining));
      put(talkSide + "LowerArm", mix(pose[talkSide + "LowerArm"][0], -0.42, explaining), 0,
        talkSide === "right" ? 0.05 : -0.05);
      put(talkSide + "Hand", 0, 0, 0.035 * Math.sin(time * 3.2 + this.phase) * explaining);

      // A gentle delighted pose: forearms move toward the chest, not overhead.
      put("leftUpperArm", mix(pose.leftUpperArm[0], -0.04, delighted), 0,
        mix(pose.leftUpperArm[2], 0.64, delighted));
      put("rightUpperArm", mix(pose.rightUpperArm[0], -0.04, delighted), 0,
        mix(pose.rightUpperArm[2], -0.64, delighted));
      put("leftLowerArm", mix(pose.leftLowerArm[0], -0.44, delighted), 0, -0.11);
      put("rightLowerArm", mix(pose.rightLowerArm[0], -0.44, delighted), 0, 0.11);

      for (const [name, node] of Object.entries(nodes)) {
        const [x, y, z] = pose[name] || [0, 0, 0];
        node.rotationQuaternion = baseRotations[name].multiply(BABYLON.Quaternion.FromEulerAngles(x, y, z));
      }

      // VRM 0.x standard look expressions plus soft pointer-follow focus.
      setPreset("lookleft", Math.max(0, -gazeX));
      setPreset("lookright", Math.max(0, gazeX));
      setPreset("lookup", Math.max(0, gazeY));
      setPreset("lookdown", Math.max(0, -gazeY));

      // Randomized natural blink cadence, with an occasional gentle double blink.
      let blink = 0;
      const blinkEnvelope = start => {
        const elapsed = time - start;
        if (elapsed < 0 || elapsed > 0.19) return 0;
        if (elapsed < 0.075) return ease(elapsed / 0.075);
        return 1 - ease((elapsed - 0.075) / 0.115);
      };
      if (time >= nextBlinkAt) {
        blinkDoubleAt = random() < 0.16 ? time + 0.27 : -1;
        nextBlinkAt = time + (blinkDoubleAt > 0 ? 0.27 + 0.20 : 0) + 2.7 + random() * 2.7;
        // Store this event at the exact time it began for a non-clockwork blink rhythm.
        this.lastBlinkAt = time;
      }
      if (typeof this.lastBlinkAt === "number") blink = Math.max(blinkEnvelope(this.lastBlinkAt), blinkEnvelope(blinkDoubleAt));
      setBlink(blink);

      const smile = 0.035 + 0.10 * greeting + 0.11 * explaining + 0.20 * delighted;
      if (presetName("joy")) setPreset("joy", smile);
      else if (smileName) manager.morphing(smileName, smile);
    }
  };
}

function setCardPortrait(item) {
  const card = document.querySelector('[data-character="' + item.id + '"]');
  const image = card?.querySelector(".portrait-image");
  const status = card?.querySelector(".portrait-status");
  if (!card || !image || !item.thumbnail_file) return;

  // The same official preview for the exact VRM asset is used in the card and
  // recorded in the runtime manifest; no generic animal icon or unrelated image.
  image.src = "./models/" + item.thumbnail_file;
  image.alt = item.display_name + " — matching VRM avatar portrait";
  image.hidden = false;
  if (status) {
    status.hidden = false;
    status.textContent = "LOADING PORTRAIT…";
  }
  const hideLoadedPortraitStatus = () => {
    if (status) status.hidden = true;
  };
  image.addEventListener("load", hideLoadedPortraitStatus, { once: true });
  // The HTML ships the same local preview up front, so it may already be loaded
  // before the runtime manifest is read and this listener is attached.
  if (image.complete && image.naturalWidth > 0) hideLoadedPortraitStatus();
  image.addEventListener("error", () => {
    if (status) {
      status.hidden = false;
      status.textContent = "PORTRAIT ERROR";
    }
  }, { once: true });
}

async function loadCharacter(item) {
  const card = document.querySelector('[data-character="' + item.id + '"]');
  const status = card?.querySelector(".portrait-status");
  if (status) status.textContent = "LOADING TRUE 3D…";
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", "./models/", item.file, scene);
  const managers = scene.metadata.vrmManagers || [];
  const manager = managers[managers.length - 1];
  if (!manager?.rootMesh || !manager.humanoidBone) {
    throw new Error("VRM loader could not create a humanoid manager for " + item.file);
  }
  const morphingNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  if (!Array.isArray(morphingNames) || !morphingNames.some(name => /blink/i.test(name))) {
    throw new Error(item.file + " is not VTuber-ready: a working VRM blink blendshape is required.");
  }
  const slot = attachModel(item, manager.rootMesh, imported.meshes);
  if (item.mascot) buildPenguinIdolOutfit(manager);
  manager.update(engine.getDeltaTime());
  const motion = createHumanoidMotionController(item, manager);
  avatarMotions.set(item.id, motion);
  avatarManagers.set(item.id, manager);
  if (status && !status.hidden) status.textContent = "3D VTUBER READY";
  return { slot, manager, motion };
}

async function loadCharacters() {
  renderStatus.textContent = "LOADING 5 RIGGED VRM VTUBER AVATARS";
  const response = await fetch("./models/manifest.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Run npm start once to provision the rigged VRM character models.");
  const manifest = await response.json();
  let ready = 0;
  for (const item of [...manifest.humanoids, manifest.mascot]) {
    const rosterItem = roster.find(row => row.id === item.id);
    setCardPortrait(item);
    try {
      if (!rosterItem) throw new Error("Missing roster entry for " + item.id);
      await loadCharacter({ ...item, ...rosterItem, file: item.file, thumbnail_file: item.thumbnail_file });
      ready += 1;
    } catch (error) {
      const status = document.querySelector('[data-character="' + item.id + '"] .portrait-status');
      if (status) status.textContent = "3D MODEL ERROR";
      console.error("Could not load " + item.display_name + " as a live 3D model:", error);
      showToast(item.display_name + " could not load. Check the provisioned VRM files.");
    }
  }
  arrangeCast();
  renderStatus.textContent = ready === 5
    ? "5/5 VRM CHARACTERS READY · SPACED ANIME CAST"
    : ready + "/5 VRM CHARACTERS READY · CHECK MODEL STATUS";
  if (ready === 5) showToast("All five rigged characters are visible together on the main stage.");
  selectCharacter(selectedCharacter);
}

const music = new MenuMusic((state) => {
  if (!musicButton) return;
  const muted = state.includes("MUTED");
  const playing = state.includes("KOMPUTEK THEME");
  musicButton.textContent = muted ? "♫ MUSIC OFF" : (playing ? "♫ KOMPUTEK THEME" : "♫ TAP TO START");
  musicButton.setAttribute("aria-pressed", String(!muted));
  musicButton.title = state;
});
musicButton?.addEventListener("click", async () => {
  const on = await music.toggle();
  musicButton.textContent = on ? "♫ KOMPUTEK THEME" : "♫ MUSIC OFF";
  musicButton.setAttribute("aria-pressed", String(on));
});
void music.init();

const petals = [];
const petalMaterial = new BABYLON.StandardMaterial("falling-sakura-material", scene);
petalMaterial.diffuseColor = BABYLON.Color3.FromHexString("#ffd0e3");
petalMaterial.emissiveColor = BABYLON.Color3.FromHexString("#3e1a35");
petalMaterial.alpha = 0.76;
for (let i = 0; i < 38; i += 1) {
  const petal = BABYLON.MeshBuilder.CreatePlane("sakura-petal-" + i, {
    width: 0.13 + (i % 3) * 0.025,
    height: 0.19 + (i % 4) * 0.025,
    sideOrientation: BABYLON.Mesh.DOUBLESIDE
  }, scene);
  petal.material = petalMaterial;
  petal.position.set(((i * 19) % 30) - 15, 1 + ((i * 13) % 13), ((i * 11) % 30) - 5);
  petals.push({ mesh: petal, phase: i * 0.83, speed: 0.28 + (i % 5) * 0.055 });
}

window.addEventListener("keydown", event => {
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    selectMenu(selectedMenuIndex + 1);
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    selectMenu(selectedMenuIndex - 1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    activateMenu();
  } else if (event.key === "Escape") {
    toast.classList.remove("show");
    showToast("Main menu");
  }
});

engine.runRenderLoop(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  frameTime += dt;
  for (const { mesh, phase, speed } of petals.map(item => ({
    mesh: item.mesh, phase: item.phase, speed: item.speed
  }))) {
    mesh.position.y -= dt * speed;
    mesh.position.x += Math.sin(frameTime * 0.35 + phase) * dt * 0.12;
    mesh.rotation.z += dt * speed * 0.22;
    if (mesh.position.y < -0.25) {
      mesh.position.y = 12 + (phase % 4);
      mesh.position.x = ((phase * 5) % 30) - 15;
    }
  }

  for (const [id, slot] of avatarSlots) {
    const item = roster.find(row => row.id === id);
    if (!item) continue;
    // Subtle independent breathing/bobbing keeps the complete cast lively.
    slot.position.y = slot.metadata.baseY + Math.sin(frameTime * 1.35 + item.phase) * 0.034;
    slot.position.x = slot.metadata.baseX + Math.sin(frameTime * 0.58 + item.phase) * 0.018;
  }
  for (const [id, manager] of avatarManagers) {
    if (typeof manager.update === "function") manager.update(engine.getDeltaTime());
    avatarMotions.get(id)?.update(frameTime);
  }
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
  arrangeCast();
});
renderStatus.textContent = "LOADING GRAND 3D CAMPUS + LIVE ANIME CAST";
void loadAnimeCampus(BABYLON, scene).then(state => {
  campusState = state;
  renderStatus.textContent = "GRAND CAMPUS · 5 LIVE 3D ANIME CHARACTERS";
}).catch(error => {
  console.error("Grand 3D campus failed to load:", error);
  renderStatus.textContent = "CAMPUS MODEL ERROR";
  showToast("The detailed campus asset set could not load. Check npm run assets.");
});
void loadCharacters().catch(error => {
  console.error("Rigged 3D characters failed to load:", error);
  renderStatus.textContent = "3D CHARACTER ASSET ERROR";
  showToast(error.message);
});
window.addEventListener("pagehide", () => music.destroy());
