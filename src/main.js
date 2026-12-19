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
scene.ambientColor = new BABYLON.Color3(0.42, 0.47, 0.58);
scene.metadata = scene.metadata || {};
scene.metadata.vrmManagers = scene.metadata.vrmManagers || [];

const camera = new BABYLON.ArcRotateCamera(
  "idol-pinguin-fixed-title-camera",
  Math.PI / 2,
  1.34,
  20.5,
  new BABYLON.Vector3(0, 3.3, 8.5),
  scene
);
camera.fov = 0.68;
// VRM 0.x models face -Z. Keep the title camera on that front side so the
// lineup shows faces, not the backs of heads. The camera is fixed and zoomed in.
camera.setTarget(new BABYLON.Vector3(0, 3.3, 8.5));
camera.setPosition(new BABYLON.Vector3(0, 7.4, -5.5));
camera.lowerRadiusLimit = camera.radius;
camera.upperRadiusLimit = camera.radius;
camera.lowerBetaLimit = camera.beta;
camera.upperBetaLimit = camera.beta;
// The title camera is deliberately not attached to the pointer and never orbits.
camera.detachControl();

const hemi = new BABYLON.HemisphericLight("anime-sky-fill", new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.94;
hemi.groundColor = new BABYLON.Color3(0.34, 0.35, 0.43);
const sun = new BABYLON.DirectionalLight("anime-morning-sun", new BABYLON.Vector3(-0.4, -1, 0.38), scene);
sun.position = new BABYLON.Vector3(-22, 34, 28);
sun.intensity = 1.52;
const shadowGenerator = new BABYLON.ShadowGenerator(2048, sun);
shadowGenerator.useBlurExponentialShadowMap = true;
shadowGenerator.blurKernel = 26;
shadowGenerator.bias = 0.00035;
scene.metadata.shadowGenerator = shadowGenerator;
const rimLight = new BABYLON.PointLight("character-stage-rim-light", new BABYLON.Vector3(0, 7, 14), scene);
rimLight.diffuse = BABYLON.Color3.FromHexString("#83dfff");
rimLight.intensity = 0.42;

scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
scene.fogDensity = 0.00065;
scene.fogColor = new BABYLON.Color3(0.61, 0.74, 0.86);

const animePipeline = new BABYLON.DefaultRenderingPipeline("idol-pinguin-anime-cinematic-pipeline", true, scene, [camera]);
animePipeline.fxaaEnabled = true;
animePipeline.bloomEnabled = true;
animePipeline.bloomThreshold = 0.74;
animePipeline.bloomWeight = 0.2;
animePipeline.bloomKernel = 72;
animePipeline.imageProcessingEnabled = true;
animePipeline.imageProcessing.contrast = 1.12;
animePipeline.imageProcessing.exposure = 1.06;

const roster = [
  { id: "shila", name: "Shila", file: "shila.vrm", x: -5.6, z: 8.5, height: 6.4, role: "LEAD VOCAL", phase: 0.0 },
  { id: "realsifo", name: "Realsifo", file: "realsifo.vrm", x: -2.8, z: 8.5, height: 6.4, role: "TECH SUPPORT", phase: 2.4 },
  { id: "silvia", name: "Silvia", file: "silvia.vrm", x: 0, z: 8.5, height: 6.4, role: "SECURITY CLUB", phase: 4.8 },
  { id: "handoko", name: "Handoko", file: "handoko.vrm", x: 2.8, z: 8.5, height: 6.4, role: "CREATIVE LAB", phase: 7.2 },
  { id: "idol_penguin", name: "Idol Penguin Girl", file: "penguin-vita.vrm", x: 5.6, z: 8.5, height: 6.4, role: "PENGUIN IDOL VTUBER", phase: 9.6, mascot: true }
];

const menuButtons = [...document.querySelectorAll(".menu-button")];
const characterCards = [...document.querySelectorAll(".roster-card")];
const musicButton = document.querySelector("#music-toggle");
const avatarSlots = new Map();
const avatarMotions = new Map();
const avatarManagers = new Map();
const avatarStageRings = new Map();
let selectedCharacter = "shila";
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
  for (const [characterId, ring] of avatarStageRings) {
    ring.visibility = characterId === id ? 1 : 0.24;
    ring.scaling.setAll(characterId === id ? 1.16 : 1);
  }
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
  // Keep the imported model facing the camera. No automatic yaw or turning.
  slot.rotation.set(0, 0, 0);
  slot.metadata = { characterId: item.id, baseY, baseScale: scale };
  avatarSlots.set(item.id, slot);

  const ring = BABYLON.MeshBuilder.CreateTorus("character-selection-ring-" + item.id, {
    diameter: 1.72, thickness: 0.042, tessellation: 96
  }, scene);
  ring.position.set(item.x, 0.09, item.z);
  const ringMaterial = new BABYLON.StandardMaterial("character-ring-material-" + item.id, scene);
  ringMaterial.diffuseColor = BABYLON.Color3.FromHexString(item.id === "idol_penguin" ? "#ffe18b" : "#71dcff");
  ringMaterial.emissiveColor = ringMaterial.diffuseColor.scale(0.68);
  ringMaterial.specularColor = BABYLON.Color3.White();
  ring.material = ringMaterial;
  ring.visibility = item.id === selectedCharacter ? 1 : 0.24;
  avatarStageRings.set(item.id, ring);

  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(mesh, false);
  }
  ring.receiveShadows = true;
  return slot;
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
  const hips = bones.hips;
  if (!head || !chest || !hips) throw new Error("The penguin idol VRM is missing core humanoid bones.");

  const navy = makeMaterial("penguin-idol-midnight-velvet", "#111d43", 0.44, 0.05);
  const snow = makeMaterial("penguin-idol-snow-white", "#f5f8ff", 0.58, 0);
  const ice = makeMaterial("penguin-idol-glacier-blue", "#6ddaf2", 0.36, 0.04);
  const rose = makeMaterial("penguin-idol-rose-ribbon", "#f4a6cb", 0.42, 0.02);
  const gold = makeMaterial("penguin-idol-star-gold", "#ffd47b", 0.3, 0.2);

  function sphere(name, parent, material, position, scaling, segments = 72) {
    const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 1, segments }, scene);
    mesh.parent = parent;
    mesh.position.copyFrom(BABYLON.Vector3.FromArray(position));
    mesh.scaling.copyFrom(BABYLON.Vector3.FromArray(scaling));
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  }

  // A soft penguin hood frames the back of the head; the full anime face,
  // eyes, fringe and expression remain completely uncovered toward -Z.
  sphere("penguin-idol-soft-hood-back", head, navy, [0, 0.08, 0.19], [0.66, 0.72, 0.46]);
  sphere("penguin-idol-snow-hood-crown", head, snow, [0, 0.47, 0.07], [0.55, 0.17, 0.32]);
  sphere("penguin-idol-left-wing-hood-charm", head, navy, [-0.47, 0.22, 0.18], [0.17, 0.24, 0.19]);
  sphere("penguin-idol-right-wing-hood-charm", head, navy, [0.47, 0.22, 0.18], [0.17, 0.24, 0.19]);
  sphere("penguin-idol-left-hood-inner", head, snow, [-0.46, 0.2, -0.005], [0.075, 0.13, 0.045], 56);
  sphere("penguin-idol-right-hood-inner", head, snow, [0.46, 0.2, -0.005], [0.075, 0.13, 0.045], 56);
  sphere("penguin-idol-crown-star", head, gold, [0, 0.56, -0.12], [0.095, 0.095, 0.055], 48);

  // A tailored navy idol coat and snow-white front panel create a clear
  // human-girl silhouette rather than an animal head or mascot suit.
  const coat = BABYLON.MeshBuilder.CreateCapsule("penguin-idol-tailored-coat", {
    radius: 0.35, height: 1.12, subdivisions: 14, tessellation: 72
  }, scene);
  coat.parent = chest;
  coat.position.set(0, -0.16, 0.015);
  coat.scaling.set(1.1, 1.0, 0.91);
  coat.material = navy;
  coat.isPickable = false;

  sphere("penguin-idol-white-front-bib", chest, snow, [0, -0.17, -0.315], [0.36, 0.56, 0.085]);
  sphere("penguin-idol-bow-left-loop", chest, rose, [-0.14, 0.25, -0.32], [0.17, 0.11, 0.07], 56);
  sphere("penguin-idol-bow-right-loop", chest, rose, [0.14, 0.25, -0.32], [0.17, 0.11, 0.07], 56);
  sphere("penguin-idol-bow-center", chest, gold, [0, 0.25, -0.37], [0.075, 0.085, 0.055], 48);

  const collar = BABYLON.MeshBuilder.CreateTorus("penguin-idol-ice-collar", {
    diameter: 0.61, thickness: 0.075, tessellation: 96
  }, scene);
  collar.parent = chest;
  collar.position.set(0, 0.22, -0.015);
  collar.rotation.x = Math.PI / 2;
  collar.material = ice;
  collar.isPickable = false;

  const skirt = BABYLON.MeshBuilder.CreateCylinder("penguin-idol-pleated-skirt", {
    height: 0.46, diameterTop: 0.55, diameterBottom: 1.02, tessellation: 96
  }, scene);
  skirt.parent = hips;
  skirt.position.set(0, -0.31, 0);
  skirt.material = navy;
  skirt.isPickable = false;
  sphere("penguin-idol-skirt-front-panel", hips, snow, [0, -0.31, -0.39], [0.34, 0.22, 0.07], 64);
  sphere("penguin-idol-back-tail", hips, snow, [0, -0.12, 0.43], [0.22, 0.2, 0.22], 56);

  for (const side of ["left", "right"]) {
    const upperArm = bones[side + "UpperArm"];
    const lowerArm = bones[side + "LowerArm"];
    const foot = bones[side + "Foot"];
    if (upperArm) {
      const sleeve = BABYLON.MeshBuilder.CreateCapsule("penguin-idol-" + side + "-wing-sleeve", {
        radius: 0.17, height: 0.78, subdivisions: 12, tessellation: 72
      }, scene);
      sleeve.parent = upperArm;
      sleeve.position.set(0, -0.22, 0.025);
      sleeve.rotation.z = side === "left" ? -0.12 : 0.12;
      sleeve.material = navy;
      sleeve.isPickable = false;

      const cuff = BABYLON.MeshBuilder.CreateTorus("penguin-idol-" + side + "-ice-cuff", {
        diameter: 0.29, thickness: 0.06, tessellation: 72
      }, scene);
      cuff.parent = lowerArm || upperArm;
      cuff.position.set(0, -0.24, -0.015);
      cuff.material = ice;
      cuff.isPickable = false;
      sphere("penguin-idol-" + side + "-cuff-star", lowerArm || upperArm, gold, [0, -0.24, -0.15], [0.07, 0.07, 0.045], 40);
    }
    if (foot) {
      const boot = BABYLON.MeshBuilder.CreateSphere("penguin-idol-" + side + "-winter-boot", {
        diameter: 1, segments: 56
      }, scene);
      boot.parent = foot;
      boot.position.set(0, -0.05, -0.025);
      boot.scaling.set(0.19, 0.13, 0.27);
      boot.material = navy;
      boot.isPickable = false;
      sphere("penguin-idol-" + side + "-boot-sole", foot, ice, [0, -0.13, -0.025], [0.2, 0.045, 0.28], 48);
    }
  }

  sphere("penguin-idol-hip-brooch", chest, gold, [0, -0.47, -0.36], [0.085, 0.085, 0.05], 48);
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
      // Optional VRM bones vary by avatar. Missing bones are ignored safely.
    }
  }
  if (!nodes.head || !nodes.hips || (!nodes.leftUpperArm && !nodes.rightUpperArm)) {
    throw new Error(item.name + " VRM is missing core humanoid bones.");
  }

  const morphingNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  const blinkNames = morphingNames.filter(name => /blink/i.test(name));
  const smileName = morphingNames.find(name => /joy|happy|smile|fun/i.test(name));
  const waveSide = item.id === "silvia" || item.id === "handoko" ? "left" : "right";

  return {
    item,
    manager,
    nodes,
    baseRotations,
    blinkNames,
    phase: item.phase,
    mode: "idle",
    update(time) {
      const t = (time + this.phase) % 18;
      const mode = t > 5.5 && t < 8.7 ? "wave" : (t > 12.2 && t < 14.6 ? "cheer" : "idle");
      this.mode = mode;
      const blend = Math.min(1, Math.max(0, (t > 5.5 && t < 8.7) ? Math.min((t - 5.5) / 0.45, (8.7 - t) / 0.45) : (t > 12.2 && t < 14.6 ? Math.min((t - 12.2) / 0.45, (14.6 - t) / 0.45) : 0)));
      const breath = Math.sin(time * 1.7 + this.phase) * 0.022;
      const settle = Math.sin(time * 0.7 + this.phase) * 0.012;
      const beat = time * 3.5 + this.phase;
      const pose = {};
      const put = (bone, x = 0, y = 0, z = 0) => { pose[bone] = [x, y, z]; };

      // The face never looks left/right. Only a tiny natural pitch/roll is allowed.
      put("hips", 0, 0, settle);
      put("spine", breath * 0.45, 0, settle * 0.7);
      put("chest", breath, 0, 0);
      put("upperChest", breath * 0.55, 0, 0);
      put("neck", 0.008 * Math.sin(time * 0.5 + this.phase), 0, 0);
      put("head", 0.012 * Math.sin(time * 0.9 + this.phase), 0, 0.01 * Math.sin(time * 0.7 + this.phase));
      put("leftShoulder", 0, 0, 0.018);
      put("rightShoulder", 0, 0, -0.018);
      put("leftUpperArm", 0, 0, 0.035);
      put("rightUpperArm", 0, 0, -0.035);
      put("leftLowerArm", 0, 0, 0.04);
      put("rightLowerArm", 0, 0, -0.04);
      put("leftHand", 0, 0, 0);
      put("rightHand", 0, 0, 0);
      put("leftUpperLeg", Math.sin(time * 1.2 + this.phase) * 0.01, 0, 0);
      put("rightUpperLeg", -Math.sin(time * 1.2 + this.phase) * 0.01, 0, 0);

      const lift = waveSide;
      const other = lift === "right" ? "left" : "right";
      const sign = lift === "right" ? -1 : 1;
      if (mode === "wave") {
        const wave = blend;
        put(lift + "Shoulder", 0, 0, sign * 0.14 * wave);
        put(lift + "UpperArm", -0.1 * wave, 0, sign * 1.12 * wave);
        put(lift + "LowerArm", -0.66 * wave, 0, sign * 0.1 * wave);
        put(lift + "Hand", 0, 0, Math.sin(beat * 2.4) * 0.35 * wave);
        put(other + "UpperArm", 0, 0, (other === "right" ? -0.035 : 0.035) * wave);
      } else if (mode === "cheer") {
        put("leftUpperArm", -0.1 * blend, 0, 0.85 * blend);
        put("rightUpperArm", -0.1 * blend, 0, -0.85 * blend);
        put("leftLowerArm", -0.2 * blend, 0, 0.08 * blend);
        put("rightLowerArm", -0.2 * blend, 0, -0.08 * blend);
        put("hips", 0, 0, settle + Math.sin(beat) * 0.035 * blend);
      }

      for (const [name, node] of Object.entries(nodes)) {
        const [x, y, z] = pose[name] || [0, 0, 0];
        node.rotationQuaternion = baseRotations[name].multiply(BABYLON.Quaternion.FromEulerAngles(x, y, z));
      }

      if (blinkNames.length) {
        const blinkTime = (time + this.phase * 0.31) % 4.2;
        const blink = blinkTime > 3.96 ? Math.sin((blinkTime - 3.96) / 0.24 * Math.PI) : 0;
        for (const name of blinkNames) manager.morphing(name, Math.max(0, blink));
      }
      // Use the VRM's authored facial blendshape when available; never fake a face
      // with a billboard. A small smile accompanies greetings and a stronger one cheers.
      if (smileName) {
        const smile = mode === "cheer" ? 0.82 * blend : (mode === "wave" ? 0.2 * blend : 0.035);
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
  // Preserve the already-approved bottom card artwork while its matching 3D model loads.
  image.src = "./models/" + item.thumbnail_file;
  image.hidden = false;
  if (status) status.textContent = "LOADING TRUE 3D…";
  image.addEventListener("error", () => {
    if (status) status.textContent = "CARD IMAGE ERROR";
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
  if (status) status.textContent = "3D VTUBER READY";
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
      await loadCharacter(rosterItem);
      ready += 1;
    } catch (error) {
      const status = document.querySelector('[data-character="' + item.id + '"] .portrait-status');
      if (status) status.textContent = "3D MODEL ERROR";
      console.error("Could not load " + item.display_name + " as a live 3D model:", error);
      showToast(item.display_name + " could not load. Check the provisioned VRM files.");
    }
  }
  renderStatus.textContent = ready === 5 ? "5/5 FULL-SIZE 3D VTUBER AVATARS READY" : ready + "/5 RIGGED 3D AVATARS READY · CHECK MODELS";
  if (ready === 5) showToast("All five real rigged 3D VTuber avatars are on the main stage.");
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
    // A subtle root bob only; no character yaw, head turning or continuous spin.
    slot.position.y = slot.metadata.baseY + Math.sin(frameTime * 1.35 + item.phase) * 0.018;
  }
  for (const [id, manager] of avatarManagers) {
    if (typeof manager.update === "function") manager.update(engine.getDeltaTime());
    avatarMotions.get(id)?.update(frameTime);
  }
  scene.render();
});

window.addEventListener("resize", () => engine.resize());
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
