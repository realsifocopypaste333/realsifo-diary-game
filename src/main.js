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
scene.ambientColor = new BABYLON.Color3(0.14, 0.16, 0.22);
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
hemi.intensity = 0.58;
hemi.groundColor = new BABYLON.Color3(0.24, 0.25, 0.31);
const sun = new BABYLON.DirectionalLight("anime-morning-sun", new BABYLON.Vector3(-0.4, -1, 0.38), scene);
sun.position = new BABYLON.Vector3(-22, 34, 28);
sun.intensity = 0.82;
const shadowGenerator = new BABYLON.ShadowGenerator(2048, sun);
shadowGenerator.useBlurExponentialShadowMap = true;
shadowGenerator.blurKernel = 26;
shadowGenerator.bias = 0.00035;
scene.metadata.shadowGenerator = shadowGenerator;
const rimLight = new BABYLON.PointLight("character-stage-rim-light", new BABYLON.Vector3(0, 7, 14), scene);
rimLight.diffuse = BABYLON.Color3.FromHexString("#83dfff");
rimLight.intensity = 0.11;

scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
scene.fogDensity = 0.00065;
scene.fogColor = new BABYLON.Color3(0.61, 0.74, 0.86);

const animePipeline = new BABYLON.DefaultRenderingPipeline("idol-pinguin-anime-cinematic-pipeline", true, scene, [camera]);
animePipeline.fxaaEnabled = true;
animePipeline.bloomEnabled = true;
animePipeline.bloomThreshold = 0.93;
animePipeline.bloomWeight = 0.035;
animePipeline.bloomKernel = 72;
animePipeline.imageProcessingEnabled = true;
animePipeline.imageProcessing.contrast = 1.22;
animePipeline.imageProcessing.exposure = 0.82;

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

  const avatarMaterials = new Set();
  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(mesh, false);
    if (mesh.material) avatarMaterials.add(mesh.material);
  }
  // Keep the original VRM maps, then tune their native MToon shader for a
  // richer anime-game finish: controlled cel shadows, fine dark outlines,
  // restrained rim light and higher-quality texture filtering.
  for (const material of avatarMaterials) {
    for (const texture of [
      material.diffuseTexture,
      material.shadeTexture,
      material.emissiveTexture,
      material.bumpTexture
    ]) {
      if (!texture) continue;
      texture.anisotropicFilteringLevel = Math.max(texture.anisotropicFilteringLevel || 1, 8);
      if (typeof texture.updateSamplingMode === "function") {
        texture.updateSamplingMode(BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
      }
    }

    if (typeof material.shadeToony === "number") {
      if (material.shadeColor?.scale) material.shadeColor = material.shadeColor.scale(0.88);
      if (material.diffuseColor?.scale) material.diffuseColor = material.diffuseColor.scale(0.96);
      material.shadeToony = Math.max(0.78, Math.min(material.shadeToony, 0.92));
      material.shadeShift = Math.min(material.shadeShift, -0.035);
      material.lightColorAttenuation = Math.max(material.lightColorAttenuation, 0.28);
      material.indirectLightIntensity = Math.min(material.indirectLightIntensity, 0.26);
      material.rimColor = BABYLON.Color3.FromHexString("#93c9ed");
      material.rimLightingMix = Math.max(material.rimLightingMix, 0.08);
      material.rimFresnelPower = Math.max(material.rimFresnelPower, 2.4);
      material.rimLift = Math.min(material.rimLift, 0.04);
      // MToon outline modes: 2 = screen-space, 0 = fixed ink colour.
      material.outlineWidthMode = 2;
      material.outlineColorMode = 0;
      material.outlineColor = BABYLON.Color3.FromHexString("#26263f");
      material.outlineWidth = 0.22;
      material.outlineLightingMix = 0.24;
    } else {
      if (typeof material.directIntensity === "number") material.directIntensity = Math.min(material.directIntensity, 0.66);
      if (typeof material.environmentIntensity === "number") material.environmentIntensity = Math.min(material.environmentIntensity, 0.28);
      if (typeof material.emissiveIntensity === "number") material.emissiveIntensity = Math.min(material.emissiveIntensity, 0.42);
    }
  }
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
  const gap = Math.max(0.72, widest * 0.24);
  const totalWidth = widths.reduce((sum, width) => sum + width, 0) + gap * (entries.length - 1);
  let cursor = -totalWidth / 2;

  for (let index = 0; index < entries.length; index += 1) {
    const { item, slot, ring } = entries[index];
    const width = widths[index];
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
  const radius = Math.max(15.5, (totalWidth / 2 + 0.45) / Math.tan(horizontalHalfFov));
  camera.setTarget(new BABYLON.Vector3(STAGE_CENTER_X, 8.15, STAGE_Z));
  camera.setPosition(new BABYLON.Vector3(STAGE_CENTER_X, 8.15, STAGE_Z - radius));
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
    "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
    "leftFoot", "rightFoot",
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
      // VRM samples vary; optional bones are skipped without breaking the model.
    }
  }
  if (!nodes.head || !nodes.hips || (!nodes.leftUpperArm && !nodes.rightUpperArm)) {
    throw new Error(item.name + " VRM is missing core humanoid bones.");
  }

  const morphingNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  const blinkNames = morphingNames.filter(name => /blink/i.test(name));
  const smileName = morphingNames.find(name => /joy|happy|smile|fun/i.test(name));
  const waveSide = item.id === "silvia" || item.id === "handoko" ? "left" : "right";
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const windowBlend = (time, start, end, fade = 0.62) => {
    const enter = ease((time - start) / fade);
    const leave = 1 - ease((time - (end - fade)) / fade);
    return clamp(enter * leave);
  };
  const mix = (from, to, amount) => from + (to - from) * amount;

  return {
    item,
    manager,
    nodes,
    baseRotations,
    blinkNames,
    phase: item.phase,
    mode: "idle",
    update(time) {
      const t = ((time + this.phase) % 22 + 22) % 22;
      // Stagger the greetings so each character gets a clear moment on screen.
      const wave = windowBlend(t, 3.2, 6.6, 0.72);
      const cheer = windowBlend(t, 11.2, 14.3, 0.72);
      const waveSide = item.id === "silvia" || item.id === "handoko" ? "left" : "right";
      this.mode = wave > 0.05 ? "wave" : (cheer > 0.05 ? "cheer" : "idle");

      const breath = Math.sin(time * 1.45 + this.phase) * 0.026;
      const bodySway = Math.sin(time * 0.62 + this.phase) * 0.014;
      const headSway = Math.sin(time * 0.88 + this.phase * 1.1) * 0.018;
      const nod = Math.sin(time * 1.22 + this.phase) * 0.012;
      const beat = time * 4.6 + this.phase;
      const pose = {};
      const put = (bone, x = 0, y = 0, z = 0) => { pose[bone] = [x, y, z]; };
      const armNeutral = { left: 0.88, right: -0.88 };

      // Soft breathing and a calm, confident stage posture.
      put("hips", 0, 0, bodySway + Math.sin(beat * 0.28) * cheer * 0.025);
      put("spine", breath * 0.46, 0, bodySway * 0.52);
      put("chest", breath, 0, Math.sin(time * 0.8 + this.phase) * 0.008);
      put("upperChest", breath * 0.45, 0, 0);
      put("neck", nod * 0.55, 0, headSway * 0.38);
      // Tiny front-facing head motion; deliberately no head turns or full-body spins.
      put("head", nod + 0.018 * cheer, 0.008 * Math.sin(time * 0.42 + this.phase), headSway);
      put("leftShoulder", 0.012 + breath * 0.2, 0, 0.035);
      put("rightShoulder", 0.012 + breath * 0.2, 0, -0.035);
      put("leftUpperArm", 0.018, 0, armNeutral.left + Math.sin(time * 0.9 + this.phase) * 0.018);
      put("rightUpperArm", 0.018, 0, armNeutral.right + Math.sin(time * 0.9 + this.phase) * -0.018);
      put("leftLowerArm", -0.13 + Math.sin(time * 0.78 + this.phase) * 0.018, 0, -0.08);
      put("rightLowerArm", -0.13 + Math.sin(time * 0.78 + this.phase) * 0.018, 0, 0.08);
      put("leftHand", 0, 0, 0.012 * Math.sin(time * 1.1 + this.phase));
      put("rightHand", 0, 0, 0.012 * Math.sin(time * 1.1 + this.phase));

      // A gentle one-hand greeting with wrist motion, rather than a sudden arm snap.
      const lift = waveSide;
      const other = lift === "right" ? "left" : "right";
      const neutralZ = armNeutral[lift];
      const raisedZ = lift === "right" ? -0.16 : 0.16;
      put(lift + "Shoulder", 0.012, 0, (lift === "right" ? -0.04 : 0.04) + wave * 0.1);
      put(lift + "UpperArm",
        0.018 - 0.13 * wave,
        0,
        mix(neutralZ, raisedZ, wave));
      put(lift + "LowerArm", mix(-0.13, -0.92, wave), 0, mix(lift === "right" ? 0.08 : -0.08, 0.12, wave));
      put(lift + "Hand", 0, 0, Math.sin(beat * 1.3) * 0.24 * wave);
      const otherNeutral = armNeutral[other];
      put(other + "UpperArm", 0.018, 0, otherNeutral + (other === "right" ? -0.035 : 0.035) * wave);
      put(other + "LowerArm", -0.13 - 0.06 * wave, 0, other === "right" ? 0.08 : -0.08);

      // A compact celebratory pose: both forearms rise with bent elbows and settle smoothly.
      const leftRaised = mix(armNeutral.left, 2.02, cheer);
      const rightRaised = mix(armNeutral.right, -2.02, cheer);
      put("leftUpperArm", mix(pose.leftUpperArm[0], -0.10, cheer), 0, leftRaised);
      put("rightUpperArm", mix(pose.rightUpperArm[0], -0.10, cheer), 0, rightRaised);
      put("leftLowerArm", mix(pose.leftLowerArm[0], -0.58, cheer), 0, mix(-0.08, -0.18, cheer));
      put("rightLowerArm", mix(pose.rightLowerArm[0], -0.58, cheer), 0, mix(0.08, 0.18, cheer));

      for (const [name, node] of Object.entries(nodes)) {
        const [x, y, z] = pose[name] || [0, 0, 0];
        node.rotationQuaternion = baseRotations[name].multiply(BABYLON.Quaternion.FromEulerAngles(x, y, z));
      }

      if (blinkNames.length) {
        const blinkTime = (time + this.phase * 0.37) % 5.2;
        const firstBlink = blinkTime < 0.18 ? Math.sin((blinkTime / 0.18) * Math.PI) : 0;
        const secondBlink = blinkTime > 0.26 && blinkTime < 0.39
          ? 0.62 * Math.sin(((blinkTime - 0.26) / 0.13) * Math.PI)
          : 0;
        const blink = Math.max(firstBlink, secondBlink);
        for (const name of blinkNames) manager.morphing(name, blink);
      }
      if (smileName) {
        const smile = 0.06 + 0.18 * wave + 0.48 * cheer;
        manager.morphing(smileName, smile);
      }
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
