import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "babylon-vrm-loader";
import "./menu.css";
import { MenuMusic } from "./music.js";
import { loadAnimeCampus } from "./environment.js";
import { buildMotionLibrary, createVrmMotionDriver } from "./vrm-motion.js";
import { parseVrmaAnimation } from "./vrma.js";

const canvas = document.querySelector("#world");
const renderStatus = document.querySelector("#render-status");
const toast = document.querySelector("#toast");
const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: false,
  adaptToDeviceRatio: true
});
const constrainedDevice =
  Number(navigator.deviceMemory || 8) <= 4 ||
  Number(navigator.hardwareConcurrency || 8) <= 4;
engine.setHardwareScalingLevel(constrainedDevice ? 1.55 : 1.15);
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
const shadowGenerator = new BABYLON.ShadowGenerator(1024, sun);
shadowGenerator.useBlurExponentialShadowMap = true;
shadowGenerator.blurKernel = 14;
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
let motionLibrary = null;
let manifestItems = new Map();
let currentAvatar = null;
let selectionGeneration = 0;
let selectionQueue = Promise.resolve();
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

function disposeAvatar(avatar) {
  if (!avatar) return;
  const id = avatar.item?.id;
  if (id) {
    avatarMotions.delete(id);
    avatarManagers.delete(id);
    avatarSlots.delete(id);
    avatarStageRings.delete(id);
  }
  if (avatar.ring && !avatar.ring.isDisposed?.()) avatar.ring.dispose(false, true);
  if (avatar.slot && !avatar.slot.isDisposed?.()) avatar.slot.dispose(false, true);
  for (const node of [...(avatar.imported?.meshes || []), ...(avatar.imported?.transformNodes || [])]) {
    if (node && !node.isDisposed?.()) node.dispose(false, true);
  }
  for (const skeleton of avatar.imported?.skeletons || []) skeleton.dispose?.();
  for (const group of avatar.imported?.animationGroups || []) group.dispose?.();
  if (avatar.manager?.dispose) avatar.manager.dispose();
  if (avatar.manager && Array.isArray(scene.metadata.vrmManagers)) {
    scene.metadata.vrmManagers = scene.metadata.vrmManagers.filter(entry => entry !== avatar.manager);
  }
  if (currentAvatar === avatar) currentAvatar = null;
}

function selectCharacter(id) {
  const character = roster.find(item => item.id === id);
  if (!character) return Promise.resolve();
  selectedCharacter = id;
  characterCards.forEach(card => {
    const selected = card.dataset.character === id;
    card.classList.toggle("selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
  for (const ring of avatarStageRings.values()) ring.setEnabled(false);
  showToast(character.name + " selected.");

  const generation = ++selectionGeneration;
  if (!manifestItems.size) return Promise.resolve();

  selectionQueue = selectionQueue.then(async () => {
    if (generation !== selectionGeneration) return;
    if (currentAvatar?.item.id === id) return;
    if (currentAvatar) {
      disposeAvatar(currentAvatar);
      currentAvatar = null;
    }
    if (generation !== selectionGeneration) return;
    const item = manifestItems.get(id);
    if (!item) throw new Error("No VRM manifest entry exists for " + id);
    renderStatus.textContent = "LOADING " + item.display_name.toUpperCase() + " · ONE 3D AVATAR";
    const avatar = await loadCharacter(item);
    if (generation !== selectionGeneration) {
      disposeAvatar(avatar);
      return;
    }
    currentAvatar = avatar;
    arrangeCast();
    renderStatus.textContent = item.display_name.toUpperCase() + " · 1/1 VRM VTUBER ACTIVE";
  }).catch(error => {
    if (generation === selectionGeneration) {
      console.error("Selected VRM could not be loaded:", error);
      renderStatus.textContent = "SELECTED CHARACTER LOAD ERROR";
      showToast(error.message || "Character could not be loaded.");
    }
  });
  return selectionQueue;
}

characterCards.forEach(card => {
  card.setAttribute("role", "button");
  card.tabIndex = 0;
  card.setAttribute("aria-pressed", String(card.dataset.character === selectedCharacter));
  card.addEventListener("click", () => selectCharacter(card.dataset.character));
  card.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    selectCharacter(card.dataset.character);
  });
});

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

function attachModel(item, rootNode, meshes, manager) {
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
  const humanoid = manager.humanoidBone;
  slot.computeWorldMatrix(true);
  const leftShoulder = humanoid.leftShoulder || humanoid.leftUpperArm;
  const rightShoulder = humanoid.rightShoulder || humanoid.rightUpperArm;
  leftShoulder?.computeWorldMatrix(true);
  rightShoulder?.computeWorldMatrix(true);
  const shoulderSpan = leftShoulder && rightShoulder
    ? Math.abs(leftShoulder.getAbsolutePosition().x - rightShoulder.getAbsolutePosition().x)
    : 0;
  // Measure actual head/face/hair mesh bounds separately. Full model bounds are
  // invalid here because they include bind-pose armspan, but ignoring hair width
  // lets two large hairstyles overlap even when the shoulder joints are spaced.
  let headSilhouetteWidth = 0;
  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || !/hair|face|head/i.test(String(mesh.name || ""))) continue;
    mesh.computeWorldMatrix(true);
    const width = mesh.getBoundingInfo().boundingBox.extendSizeWorld.x * 2;
    if (Number.isFinite(width)) headSilhouetteWidth = Math.max(headSilhouetteWidth, width);
  }
  const bodySilhouetteWidth = Math.max(
    item.height * 0.18,
    shoulderSpan * 1.20,
    headSilhouetteWidth * 1.18,
    1.72
  );
  const stageMeshes = [];
  slot.metadata = {
    characterId: item.id,
    baseY,
    baseScale: scale,
    worldHeight: item.height,
    shoulderSpan,
    headSilhouetteWidth,
    worldWidth: bodySilhouetteWidth,
    stageMeshes,
    stageMaterials: [],
    skinMaterialCount: 0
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

  const vrmMaterialProperties = manager.ext?.materialProperties || [];
  const materialPropertyByName = new Map(vrmMaterialProperties.map(property => [String(property.name || ""), property]));
  const avatarMaterials = new Map();
  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    stageMeshes.push(mesh);
    if (mesh.material) {
      const property = materialPropertyByName.get(String(mesh.material.name || ""));
      const hints = avatarMaterials.get(mesh.material) || [];
      hints.push(
        String(mesh.name || ""),
        String(mesh.material.name || ""),
        String(property?.name || "")
      );
      avatarMaterials.set(mesh.material, hints);
    }
  }

  const multiplyColor = (color, tint) => new BABYLON.Color3(
    color.r * tint.r, color.g * tint.g, color.b * tint.b
  );
  const neutralTint = new BABYLON.Color3(0.98, 0.97, 0.96);
  // The model's own material/mesh names and VRM material-property records are
  // combined. Skin tokens are explicit; hair, clothing and eye materials are
  // excluded before a warm skin correction is applied.
  // The raw VRM audit found the actual intended skin slots carry the explicit
  // _SKIN suffix (Face_00_SKIN / Body_00_SKIN). Do not infer skin from "Face":
  // that mesh also contains eyes, brow, mouth and lash materials.
  const skinTint = new BABYLON.Color3(0.62, 0.40, 0.36);
  const skinShadeTint = new BABYLON.Color3(0.48, 0.32, 0.30);
  const skinPattern = /(?:^|[_-])SKIN(?:$|[_-])/i;
  const nonSkinPattern = /hair|brow|lash|eyeline|eyelash|eye|iris|pupil|coat|dress|shirt|cloth|skirt|shoe|boot|glove|accessory|armor|armour|metal/i;
  let skinMaterials = 0;
  let mtoonMaterials = 0;

  for (const [material, hints] of avatarMaterials) {
    const descriptor = hints.join(" ").toLowerCase();
    const materialName = String(material.name || "");
    const isSkin = skinPattern.test(materialName) && !nonSkinPattern.test(descriptor);
    const tint = isSkin ? skinTint : neutralTint;
    if (isSkin) skinMaterials += 1;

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
      mtoonMaterials += 1;
      if (material.shadeColor && typeof material.shadeColor.r === "number") {
        material.shadeColor = multiplyColor(material.shadeColor, isSkin ? skinShadeTint : new BABYLON.Color3(0.90, 0.90, 0.91));
      }
      material.shadeToony = isSkin ? 0.86 : Math.max(0.84, Math.min(material.shadeToony, 0.96));
      material.shadeShift = isSkin ? -0.15 : Math.min(material.shadeShift, -0.025);
      material.receiveShadowRate = isSkin ? 0.72 : 0.86;
      material.lightColorAttenuation = Math.max(material.lightColorAttenuation, 0.52);
      material.indirectLightIntensity = Math.min(material.indirectLightIntensity, 0.04);
      material.rimColor = BABYLON.Color3.FromHexString("#819fb8");
      material.rimLightingMix = Math.min(material.rimLightingMix, 0.02);
      material.rimFresnelPower = Math.max(material.rimFresnelPower, 3.0);
      material.rimLift = Math.min(material.rimLift, 0.015);
      material.outlineWidthMode = 2;
      material.outlineColorMode = 0;
      material.outlineColor = BABYLON.Color3.FromHexString("#292431");
      material.outlineWidth = 0.16;
      material.outlineLightingMix = 0.16;
    } else {
      if (typeof material.directIntensity === "number") material.directIntensity = Math.min(material.directIntensity, isSkin ? 0.38 : 0.50);
      if (typeof material.environmentIntensity === "number") material.environmentIntensity = Math.min(material.environmentIntensity, 0.14);
      if (typeof material.emissiveIntensity === "number") material.emissiveIntensity = Math.min(material.emissiveIntensity, 0.08);
      if (isSkin && material.roughness !== undefined) material.roughness = Math.max(material.roughness || 0, 0.80);
    }
  }
  slot.metadata.stageMaterials = [...avatarMaterials.keys()];
  slot.metadata.skinMaterialCount = skinMaterials;
  if (skinMaterials === 0) {
    throw new Error(item.name + " has no verified _SKIN material slots; refusing an uncorrected chalk-white avatar.");
  }
  const skinMaterialAudit = [...avatarMaterials.entries()].map(([material, hints]) => ({
    name: material.name,
    hints: [...new Set(hints)],
    mtoon: typeof material.shadeToony === "number",
    selectedAsSkin: skinPattern.test(String(material.name || "")) &&
      !nonSkinPattern.test(hints.join(" ").toLowerCase())
  }));
  console.info(
    "VRM texture audit:", item.id,
    "|", skinMaterials, "skin/face materials",
    "|", mtoonMaterials, "MToon materials",
    "|", avatarMaterials.size, "total material slots",
    "| shoulder", shoulderSpan.toFixed(2),
    "| head/hair", headSilhouetteWidth.toFixed(2),
    "| layout width", bodySilhouetteWidth.toFixed(2),
    "|", JSON.stringify(skinMaterialAudit)
  );
  ring.receiveShadows = true;
  return slot;
}

function setUpperBodyClip(slot, enabled, waistY) {
  const plane = enabled ? new BABYLON.Plane(0, -1, 0, waistY) : null;
  for (const mesh of slot.metadata.stageMeshes || []) {
    mesh.metadata = mesh.metadata || {};
    let clipState = mesh.metadata.idolPenguinUpperBodyClip;
    if (!clipState) {
      clipState = { enabled: false, plane: null };
      clipState.before = mesh.onBeforeRenderObservable.add(() => {
        if (clipState.enabled && clipState.plane) scene.clipPlane = clipState.plane;
      });
      clipState.after = mesh.onAfterRenderObservable.add(() => {
        if (clipState.enabled && scene.clipPlane === clipState.plane) scene.clipPlane = null;
      });
      mesh.metadata.idolPenguinUpperBodyClip = clipState;
    }
    clipState.enabled = enabled;
    clipState.plane = plane;
  }
}

function arrangeCast() {
  const entries = roster
    .map(item => ({
      item,
      slot: avatarSlots.get(item.id),
      ring: avatarStageRings.get(item.id)
    }))
    .filter(entry => entry.slot);

  if (!entries.length) return;

  // All five avatars share one front-facing row. Each model is clipped at its
  // own waist, so no hidden legs or bind-pose T-pose arms inflate the camera fit.
  // Head/hair and shoulder bounds provide a conservative gap between silhouettes.
  const widths = entries.map(entry => entry.slot.metadata.worldWidth);
  const widest = Math.max(...widths);
  const gap = Math.max(0.62, widest * 0.22);
  const totalWidth = widths.reduce((sum, width) => sum + width, 0)
    + gap * (entries.length - 1);
  let cursor = -totalWidth / 2;
  let lowerWaistY = Infinity;
  let upperHeadY = -Infinity;

  for (let index = 0; index < entries.length; index += 1) {
    const { slot, ring } = entries[index];
    const width = widths[index];
    const centerX = cursor + width / 2;
    slot.position.set(centerX, slot.metadata.baseY, STAGE_Z);
    slot.metadata.baseX = centerX;
    slot.metadata.layoutRow = "single-waist-up";
    slot.metadata.waistY = slot.position.y + slot.metadata.worldHeight * 0.50;
    setUpperBodyClip(slot, true, slot.metadata.waistY);

    // The upper-body lineup does not cast full-body floor shadows; this avoids
    // ghost legs/feet appearing below the waist crop on the campus floor.
    for (const mesh of slot.metadata.stageMeshes || []) {
      mesh.metadata = mesh.metadata || {};
      if (mesh.metadata.idolPenguinShadowCaster) {
        shadowGenerator.removeShadowCaster(mesh);
        mesh.metadata.idolPenguinShadowCaster = false;
      }
    }

    lowerWaistY = Math.min(lowerWaistY, slot.metadata.waistY);
    upperHeadY = Math.max(upperHeadY, slot.position.y + slot.metadata.worldHeight * 0.99);
    if (ring) {
      ring.position.x = centerX;
      ring.position.z = STAGE_Z;
    }
    cursor += width + gap;
  }

  // The camera fits the true visible crop, not the full-body bounds. Horizontal
  // spacing determines distance when five busts fill the row; vertical fit keeps
  // every waist and head inside the viewport even on shorter screens.
  const verticalPadding = Math.max(0.32, widest * 0.07);
  const frameHeight = Math.max(1, upperHeadY - lowerWaistY + verticalPadding);
  const targetY = (upperHeadY + lowerWaistY) / 2;
  const aspect = Math.max(0.55, engine.getAspectRatio(camera));
  const horizontalHalfFov = Math.atan(Math.tan(camera.fov / 2) * aspect);
  const horizontalRadius = (totalWidth / 2 + 0.28) / Math.tan(horizontalHalfFov);
  const verticalRadius = (frameHeight / 2) / Math.tan(camera.fov / 2);
  const radius = Math.max(4.6, horizontalRadius, verticalRadius);
  camera.setTarget(new BABYLON.Vector3(STAGE_CENTER_X, targetY, STAGE_Z));
  camera.setPosition(new BABYLON.Vector3(STAGE_CENTER_X, targetY, STAGE_Z - radius));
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

async function loadMotionLibrary() {
  renderStatus.textContent = "LOADING CC0 VRMA MOTION PACK";
  const files = ["idle.vrma", "dance.vrma", "cast.vrma", "jump-loop.vrma"];
  const parsed = await Promise.all(files.map(async file => {
    const response = await fetch("./motions/vrma/" + file + ".b64", { cache: "force-cache" });
    if (!response.ok) throw new Error("Missing VRMA animation asset: " + file);
    const encoded = (await response.text()).trim();
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return parseVrmaAnimation(bytes, file);
  }));
  const library = new Map(parsed.map(clip => [clip.name, clip]));
  const required = ["Idle_Loop", "Dance_Loop", "Spell_Simple_Shoot", "Jump_Loop"];
  const missing = required.filter(name => !library.has(name));
  if (missing.length) throw new Error("VRMA motion pack is incomplete: " + missing.join(", "));
  console.info("Loaded CC0 VRMA 1.0 clips:", [...library.keys()].join(", "));
  return library;
}

async function loadCharacter(item) {
  const card = document.querySelector('[data-character="' + item.id + '"]');
  const status = card?.querySelector(".portrait-status");
  if (status) status.textContent = "LOADING TRUE 3D…";
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", "./models/", item.file, scene);
  const managers = scene.metadata.vrmManagers || [];
  const manager = managers[managers.length - 1];
  let slot = null;
  let motion = null;
  try {
    if (!manager?.rootMesh || !manager.humanoidBone) {
      throw new Error("VRM loader could not create a humanoid manager for " + item.file);
    }
    const morphingNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
    if (!Array.isArray(morphingNames) || !morphingNames.some(name => /blink/i.test(name))) {
      throw new Error(item.file + " is not VTuber-ready: a working VRM blink blendshape is required.");
    }
    slot = attachModel(item, manager.rootMesh, imported.meshes, manager);
    if (item.mascot) buildPenguinIdolOutfit(manager);
    motion = createVrmMotionDriver(item, manager, motionLibrary);
    avatarMotions.set(item.id, motion);
    avatarManagers.set(item.id, manager);
    if (status && !status.hidden) status.textContent = "3D VTUBER READY";
    return { item, slot, manager, motion, imported, ring: avatarStageRings.get(item.id) };
  } catch (error) {
    disposeAvatar({ item, slot, manager, motion, imported, ring: avatarStageRings.get(item.id) });
    throw error;
  }
}

async function loadCharacters() {
  renderStatus.textContent = "LOADING ONE-AT-A-TIME VRM VTUBER ROSTER";
  motionLibrary = await loadMotionLibrary();
  const response = await fetch("./models/manifest.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Run npm start once to provision the rigged VRM character models.");
  const manifest = await response.json();
  manifestItems = new Map();
  for (const item of [...manifest.humanoids, manifest.mascot]) {
    const rosterItem = roster.find(row => row.id === item.id);
    if (!rosterItem) continue;
    const combined = { ...item, ...rosterItem, file: item.file, thumbnail_file: item.thumbnail_file };
    manifestItems.set(item.id, combined);
    setCardPortrait(combined);
  }
  if (!manifestItems.has(selectedCharacter)) {
    selectedCharacter = roster.find(item => manifestItems.has(item.id))?.id || "";
  }
  if (!selectedCharacter) throw new Error("No valid VRM avatar exists in the character manifest.");
  renderStatus.textContent = manifestItems.size + " CHARACTER CARDS READY · ONLY ONE 3D AVATAR LOADED";
  await selectCharacter(selectedCharacter);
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
for (let i = 0; i < 16; i += 1) {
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
  if (event.target instanceof Element && event.target.closest(".roster-card")) return;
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
  for (const { mesh, phase, speed } of petals) {
    mesh.position.y -= dt * speed;
    mesh.position.x += Math.sin(frameTime * 0.35 + phase) * dt * 0.12;
    mesh.rotation.z += dt * speed * 0.22;
    if (mesh.position.y < -0.25) {
      mesh.position.y = 12 + (phase % 4);
      mesh.position.x = ((phase * 5) % 30) - 15;
    }
  }

  const springDeltaMs = Math.min(dt * 1000, 16.666);
  if (currentAvatar) {
    const id = currentAvatar.item.id;
    const manager = currentAvatar.manager;
    const motion = currentAvatar.motion;
    motion?.update(frameTime, pointerGazeX, pointerGazeY, id === selectedCharacter);
    if (typeof manager.update === "function") void manager.update(springDeltaMs);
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
