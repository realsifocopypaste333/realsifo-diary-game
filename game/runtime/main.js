import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders";
import "babylon-vrm-loader";
import { TtsSession } from "@realtimex/piper-tts-web";
import { isRenderableVrmMesh, measureRenderableVrmBounds } from "./vrm-mesh-guard.js";
import { normalizeSavedProgress, resolveDisplayLine } from "./story-state.js";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "idol-pinguin-demo-babylon-vrm-v2";
const VOICE_ID = "en_US-libritts_r-medium";
const VOICE_PATH = "./assets/voices/en/en_US-libritts_r-medium";
const MODEL_FILES = {
  shila: "shila-jenny-281.vrm",
  realsifo: "realsifo-kiba-213.vrm",
  silvia: "silvia-juanita-252.vrm",
  handoko: "handoko-bruno-233.vrm",
  penguin: "idol-penguin-chillpenguin-160.vrm"
};
const SPEAKER_ROLE = {
  Narrator: "narrator", Shila: "shila", Handoko: "handoko", Phone: "phone",
  "Unknown account": "unknown", Realsifo: "realsifo", Silvia: "silvia", Everyone: "everyone"
};
const LINES = [
  ["Narrator", "Monday morning at Komputek School. The auditorium is being prepared for the student showcase, and Shila is rehearsing one last time."],
  ["Shila", "Mic check. Camera ready. And the penguin mascot is definitely stealing the show."],
  ["Handoko", "I heard that. Idol Penguin has a very strict no-autographs-before-lunch policy."],
  ["Narrator", "Shila's phone vibrates. A security notification appears above a message from an account she does not recognize."],
  ["Phone", "A sign-in attempt to your account was blocked."],
  ["Shila", "That wasn't me. And this account just sent me a photo I never sent to them."],
  ["Unknown account", "Nice view outside your classroom. Still at Komputek?"],
  ["Shila", "How do they know where I am? I feel like someone is watching me."],
  ["Narrator", "The message includes a link and a cropped image from one of Shila's public posts. She does not open the link."],
  ["Realsifo", "Good call. Don't reply, don't open that link, and don't forward the message to a group chat."],
  ["Silvia", "Keep the message details privately. Note the time and preserve the original notification without exposing it to more people."],
  ["Shila", "I'm scared they might share something personal. I don't know what to do first."],
  ["Realsifo", "You don't have to decide alone. We can ask a trusted school staff member to help us handle this safely."],
  ["Shila", "Thank you. I want someone I trust with me."],
  ["Silvia", "We'll stick to what we know. A blocked sign-in is not proof that anyone got into the account."],
  ["Handoko", "And we are not going to play detective or accuse somebody based on a weird message."],
  ["Shila", "Okay. Let's check the account using its official settings, not the link in that message."],
  ["Narrator", "In the computer lab, Realsifo types the service's known address directly. Silvia sits beside Shila while Handoko writes a checklist."],
  ["Realsifo", "The activity page shows a blocked attempt and no unfamiliar successful session in the recent list."],
  ["Silvia", "That is useful evidence, but it still doesn't tell us who sent the message or how they found the photo."],
  ["Shila", "I did post a rehearsal picture yesterday. I added the school location sticker without thinking."],
  ["Silvia", "That public detail may have revealed more than you intended. We should remove location tags and limit who can see future posts."],
  ["Realsifo", "Let's secure the account: change any reused password to a long, unique one, enable two-step verification, review sessions, and revoke apps you no longer use."],
  ["Handoko", "Penguin checklist: no reused passwords, no mystery links, and no location sticker on public posts."],
  ["Shila", "And if the messages keep coming?"],
  ["Silvia", "Save each message privately, block and report the account, and tell a trusted adult or the school's safeguarding contact. Get urgent local help if anyone is in immediate danger."],
  ["Narrator", "By afternoon, the rehearsal lights glow over the auditorium. Shila has taken the first steps and decides to turn the lesson into something useful."],
  ["Shila", "I want to explain what I learned without showing anyone the private messages, the photo, or my location."],
  ["Realsifo", "A clear guide can help people pause before they click a suspicious link or share too much."],
  ["Silvia", "Keep it practical. No names, no screenshots, and no claims about who was responsible."],
  ["Handoko", "The headline is ready: PAUSE. CHECK. PROTECT. I made the penguin a tiny clipboard."],
  ["Shila", "How should we share the advice with our school?"],
  ["Shila", "I don't need to identify the sender to protect my accounts, ask for help, and choose what I share."],
  ["Everyone", "PAUSE. CHECK. PROTECT!"],
  ["Narrator", "Shila's privacy incident is not solved by a dramatic guess. She has preserved the evidence, used official security settings, asked for support, and kept other people's information private."]
];
const SCENES = [
  { at: 0, title: "THE MORNING REHEARSAL", location: "KOMPUTEK SCHOOL COURTYARD", time: "MONDAY · 08:13 AM", kind: "courtyard", cast: ["shila", "handoko", "penguin"] },
  { at: 8, title: "A QUIET PLACE TO TALK", location: "COURTYARD GARDEN", time: "MONDAY · 08:19 AM", kind: "garden", cast: ["shila", "realsifo", "silvia", "handoko"] },
  { at: 17, title: "CHECK THE FACTS", location: "KOMPUTEK COMPUTER LAB", time: "MONDAY · 08:34 AM", kind: "lab", cast: ["shila", "realsifo", "silvia", "handoko"] },
  { at: 26, title: "A PROMISE TO SHARE SAFELY", location: "SCHOOL AUDITORIUM", time: "MONDAY · 02:10 PM", kind: "auditorium", cast: ["shila", "realsifo", "silvia", "handoko", "penguin"] }
];
const CHOICES = [
  {
    id: "trusted-support", at: 12,
    prompt: "What should Shila do before checking the account?",
    options: [
      { label: "Ask the school counselor to join", detail: "Bring in a trusted adult straight away.", flag: "adult-support", reply: "Let's ask Ms. Amina to sit with us. I don't want to handle a threatening message alone." },
      { label: "Have her friends stay beside her", detail: "Keep trusted friends close while asking for help.", flag: "friend-support", reply: "Please stay with me while I tell Ms. Amina. I feel safer with people I trust beside me." }
    ]
  },
  {
    id: "sharing-plan", at: 31,
    prompt: "How should the friends share what they learned?",
    options: [
      { label: "Publish an anonymous safety checklist", detail: "A short guide with no screenshots or personal details.", flag: "public-checklist", reply: "Let's publish a short checklist. No screenshots, names, account details, or location information." },
      { label: "Host a small privacy workshop", detail: "A quieter session where classmates can ask questions.", flag: "small-workshop", reply: "Let's start with a small workshop where classmates can ask questions safely and privately." }
    ]
  }
];
const ENDINGS = {
  "public-checklist": "ENDING · THE OPEN CHECKLIST — The anonymous PAUSE. CHECK. PROTECT. guide is placed on the school noticeboard. Students can use it without seeing Shila's private messages or knowing who contacted her.",
  "small-workshop": "ENDING · THE QUIET WORKSHOP — The friends host a small session with a trusted staff member. Classmates learn how to check account activity and ask for help without exposing anyone's private information."
};

const state = {
  line: 0, flags: {}, backlog: [], started: false, ended: false,
  choicePending: false, pendingReply: "", auto: false, autoTimer: null,
  settings: { voiceAuto: true, speed: "normal", reducedMotion: false }
};
let engine, scene, camera, stageRoot, environmentRoot;
let vrmActors = new Map();
let vrmManagers = [];
let currentSceneIndex = -1;
let currentLine = LINES[0];
let audioPlayer = null, lastObjectUrl = null;
let piperSession = null, piperReadyPromise = null, piperSpeakerIds = [];
let voiceCache = new Map(), currentAudioKey = "";
let audioIndex = null;
let voiceAutoTimer = null;
let offlineManifest = null;
let offlineStoragePersistent = false;
let voiceRequestId = 0;
let voiceSynthesisQueue = Promise.resolve();

async function prepareOfflineSupport() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    throw new Error("Firefox offline mode requires Service Worker support on localhost or HTTPS.");
  }
  $("voice-status").textContent = "OFFLINE · CHECKING LOCAL STORAGE";
  const response = await fetch("./offline-assets.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Offline manifest missing. Run npm install, provision assets, and npm run build first.");
  const manifest = await response.json();
  if (manifest.schema !== 1 || manifest.cacheName !== "idol-pinguin-offline-v2" ||
      !Array.isArray(manifest.assets) || manifest.assets.length < 160 ||
      manifest.assetCount !== manifest.assets.length ||
      !Number.isFinite(manifest.assetBytes) || !Number.isFinite(manifest.piperOpfsBytes) ||
      !Number.isFinite(manifest.requiredStorageBytes) ||
      manifest.requiredStorageBytes < manifest.assetBytes + manifest.piperOpfsBytes ||
      !manifest.assetSizes || typeof manifest.assetSizes !== "object") {
    throw new Error("Offline manifest failed file-count or storage-size validation. Run npm run build again.");
  }

  offlineManifest = manifest;
  if (navigator.storage && typeof navigator.storage.persist === "function") {
    try { offlineStoragePersistent = await navigator.storage.persist(); } catch {}
  }

  const cache = await caches.open(manifest.cacheName);
  const cacheMissing = [];
  for (const asset of ["./offline-assets.json", ...manifest.assets]) {
    if (!(await cache.match(new URL(asset, document.baseURI).href))) cacheMissing.push(asset);
  }
  let missingCacheBytes = cacheMissing.reduce((total, asset) =>
    total + (manifest.assetSizes[asset] || 0), 0);

  let missingPiperBytes = manifest.piperOpfsBytes;
  if (navigator.storage && typeof navigator.storage.getDirectory === "function") {
    try {
      const root = await navigator.storage.getDirectory();
      const folder = await root.getDirectoryHandle("piper");
      const model = await folder.getFileHandle("en_US-libritts_r-medium.onnx");
      const config = await folder.getFileHandle("en_US-libritts_r-medium.onnx.json");
      const [modelFile, configFile] = await Promise.all([model.getFile(), config.getFile()]);
      const modelExpected = manifest.assetSizes["./assets/voices/en/en_US-libritts_r-medium.onnx"];
      const configExpected = manifest.assetSizes["./assets/voices/en/en_US-libritts_r-medium.onnx.json"];
      if (!Number.isSafeInteger(modelExpected) || !Number.isSafeInteger(configExpected)) {
        throw new Error("Offline manifest is missing exact Piper OPFS file sizes.");
      }
      missingPiperBytes = 0;
      if (modelFile.size !== modelExpected) missingPiperBytes += modelExpected;
      if (configFile.size !== configExpected) missingPiperBytes += configExpected;
    } catch {
      missingPiperBytes = manifest.piperOpfsBytes;
    }
  }

  if ((cacheMissing.length || missingPiperBytes) &&
      navigator.storage && typeof navigator.storage.estimate === "function") {
    const estimate = await navigator.storage.estimate();
    if (Number.isFinite(estimate.quota)) {
      const available = Math.max(0, estimate.quota - (estimate.usage || 0));
      const requiredAdditional = missingCacheBytes + missingPiperBytes + (32 * 1024 * 1024);
      if (available < requiredAdditional) {
        throw new Error("Firefox site storage may be too small for offline mode: about " +
          (available / 1048576).toFixed(1) + " MiB available, " +
          (requiredAdditional / 1048576).toFixed(1) + " MiB needed including safety margin. " +
          "Free browser site storage and reload.");
      }
    }
  }

  $("voice-status").textContent = "OFFLINE · INSTALLING " + manifest.assets.length + " LOCAL FILES";
  const onOfflineMessage = event => {
    const data = event.data || {};
    if (data.type === "OFFLINE_CACHE_PROGRESS") {
      const completed = Number(data.completed) || 0;
      const total = Number(data.total) || manifest.assets.length;
      const percent = total ? Math.round(completed / total * 100) : 0;
      $("voice-status").textContent = "OFFLINE CACHE · " + completed + "/" + total + " (" + percent + "%)";
    } else if (data.type === "OFFLINE_CACHE_FAILED") {
      $("voice-status").textContent = "OFFLINE CACHE FAILED · " + String(data.message || "Unknown error").slice(0, 100);
    } else if (data.type === "OFFLINE_CACHE_COMPLETE") {
      $("voice-status").textContent = "OFFLINE CACHE COMPLETE · VERIFYING";
    }
  };
  navigator.serviceWorker.addEventListener("message", onOfflineMessage);
  try {
    const registration = await navigator.serviceWorker.register("./offline-service-worker.js", { scope: "./" });
    const installingWorker = registration.installing;
    let readyTimeout = null;
    let stateChangeHandler = null;
    const failedInstall = installingWorker ? new Promise((resolve, reject) => {
      stateChangeHandler = () => {
        if (installingWorker.state === "redundant") {
          reject(new Error("Firefox could not install the offline cache. Check network access and available site storage, then reload."));
        }
      };
      installingWorker.addEventListener("statechange", stateChangeHandler);
      stateChangeHandler();
    }) : new Promise(() => {});
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        failedInstall,
        new Promise((resolve, reject) => {
          readyTimeout = setTimeout(() => reject(new Error(
            "Offline asset installation timed out after 10 minutes. Check available site storage and reload."
          )), 10 * 60 * 1000);
        })
      ]);
    } finally {
      clearTimeout(readyTimeout);
      if (installingWorker && stateChangeHandler) installingWorker.removeEventListener("statechange", stateChangeHandler);
    }

    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          navigator.serviceWorker.removeEventListener("controllerchange", onControl);
          reject(new Error("Offline service worker did not take control of this page. Reload and retry."));
        }, 15000);
        const onControl = () => {
          clearTimeout(timeout);
          navigator.serviceWorker.removeEventListener("controllerchange", onControl);
          resolve();
        };
        navigator.serviceWorker.addEventListener("controllerchange", onControl, { once: true });
        if (navigator.serviceWorker.controller) onControl();
      });
    }

    const verifiedCache = await caches.open(manifest.cacheName);
    const missing = [];
    for (const asset of ["./offline-assets.json", ...manifest.assets]) {
      if (!(await verifiedCache.match(new URL(asset, document.baseURI).href))) missing.push(asset);
    }
    if (missing.length) throw new Error("Offline cache incomplete (" + missing.length +
      " files missing). Keep internet enabled and reload to finish installation.");
    $("voice-status").textContent = "OFFLINE READY · " + manifest.assets.length + " LOCAL FILES CACHED" +
    (offlineStoragePersistent ? " · PERSISTENT STORAGE" : " · BROWSER MAY EVICT STORAGE");
    if ($("avatar-stage-status")) $("avatar-stage-status").textContent = "OFFLINE READY · LOADING 5 REAL VRM CHARACTERS";
  } finally {
    navigator.serviceWorker.removeEventListener("message", onOfflineMessage);
  }
}

function localAssetUrl(relativePath) {
  // Resolve against the page, never against assets/vendor/game-runtime.js.
  return new URL(relativePath, document.baseURI).href;
}
async function verifyLocalPiperRuntimeAssets() {
  const required = [
    "./assets/piper-runtime/onnx/ort-wasm-simd-threaded.wasm",
    "./assets/piper-runtime/onnx/ort-wasm-simd-threaded.mjs",
    "./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.wasm",
    "./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.mjs",
    "./assets/piper-runtime/piper_phonemize.wasm",
    "./assets/piper-runtime/piper_phonemize.data"
  ];
  await Promise.all(required.map(async relativePath => {
    const url = localAssetUrl(relativePath);
    let response;
    try {
      response = await fetch(url, { method: "HEAD", cache: "no-store" });
    } catch (error) {
      throw new Error("Cannot reach required local Piper runtime asset: " + url + " (" + error.message + ")");
    }
    if (!response.ok) {
      throw new Error("Missing local Piper runtime asset (" + response.status + "): " + url +
        ". Run npm run build to provision ONNX Runtime modules and WASM files.");
    }
    if (url.endsWith(".mjs")) {
      const contentType = response.headers.get("content-type") || "";
      if (!/(javascript|ecmascript)/i.test(contentType)) {
        throw new Error("ONNX Runtime module has an invalid JavaScript MIME type (" +
          (contentType || "missing") + "): " + url);
      }
    }
  }));
  // ONNX Runtime 1.22 requires absolute per-file overrides when the
  // runtime is bundled away from its WASM assets. A relative prefix is
  // incorrectly resolved against /assets/vendor/game-runtime.js.
  return {
    onnxWasm: {
      mjs: localAssetUrl("./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.mjs"),
      wasm: localAssetUrl("./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.wasm")
    },
    piperData: localAssetUrl("./assets/piper-runtime/piper_phonemize.data"),
    piperWasm: localAssetUrl("./assets/piper-runtime/piper_phonemize.wasm")
  };
}

function toast(message) {
  const element = $("toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("show"), 2600);
}
function saveSettings() {
  try { localStorage.setItem("idol-pinguin-settings-v2", JSON.stringify(state.settings)); } catch {}
}
function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("idol-pinguin-settings-v2") || "null");
    if (saved) Object.assign(state.settings, saved);
  } catch {}
  $("voice-auto-toggle").checked = !!state.settings.voiceAuto;
  $("text-speed").value = state.settings.speed || "normal";
  $("motion-toggle").checked = !!state.settings.reducedMotion;
}
function makeMaterial(name, color) {
  const material = new BABYLON.StandardMaterial(name, scene);
  material.diffuseColor = BABYLON.Color3.FromHexString(color);
  material.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);
  material.roughness = 0.86;
  return material;
}
function addStageProp(name, size, position, color) {
  const mesh = BABYLON.MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.parent = environmentRoot;
  mesh.material = makeMaterial(name + "-material", color);
  return mesh;
}
function buildSceneSet(kind) {
  if (environmentRoot) {
    for (const child of environmentRoot.getChildren()) child.dispose(false, true);
    for (const mesh of environmentRoot.getChildMeshes()) mesh.dispose(false, true);
  }
  const palette = {
    courtyard: ["#c2d8d2", "#e5e0d8", "#b7c7b0"],
    garden: ["#c1d9d0", "#e5e0d8", "#9ebd9e"],
    lab: ["#a9b6c7", "#d7dce4", "#35465b"],
    auditorium: ["#b8a7b5", "#e6dfe0", "#57465b"]
  }[kind] || ["#c2d8d2", "#e5e0d8", "#b7c7b0"];
  scene.clearColor = BABYLON.Color4.FromHexString(palette[0] + "ff");
  const backdrop = BABYLON.MeshBuilder.CreateBox("scene-backdrop", { width: 15, height: 5.5, depth: 0.2 }, scene);
  backdrop.position.set(0, 2.7, -3.3);
  backdrop.parent = environmentRoot;
  backdrop.material = makeMaterial("scene-backdrop-material", palette[1]);
  const ground = BABYLON.MeshBuilder.CreateGround("scene-floor", { width: 15, height: 12 }, scene);
  ground.parent = environmentRoot;
  ground.material = makeMaterial("scene-floor-material", palette[2]);
  if (kind === "courtyard" || kind === "garden") {
    for (let i = 0; i < 3; i++) {
      addStageProp("courtyard-bench-" + i, [1.8, 0.16, 0.52], [-4 + i * 4, 0.55, -0.5], "#947b68");
      addStageProp("courtyard-seat-" + i, [1.8, 0.15, 0.52], [-4 + i * 4, 0.93, -0.5], "#b99a79");
    }
    for (let i = 0; i < 4; i++) {
      const column = BABYLON.MeshBuilder.CreateCylinder("campus-column-" + i, { height: 2.7, diameter: 0.32, tessellation: 16 }, scene);
      column.position.set(-6 + i * 4, 1.35, -2.5);
      column.parent = environmentRoot;
      column.material = makeMaterial("column-material-" + i, "#f0e9df");
    }
  } else if (kind === "lab") {
    for (let i = 0; i < 4; i++) {
      addStageProp("computer-desk-" + i, [1.6, 0.14, 0.8], [-4.5 + i * 3, 0.9, -0.9], "#8d9cae");
      addStageProp("monitor-screen-" + i, [0.85, 0.62, 0.1], [-4.5 + i * 3, 1.55, -1.15], "#233d59");
      addStageProp("monitor-stand-" + i, [0.13, 0.25, 0.14], [-4.5 + i * 3, 1.16, -1.15], "#c4cbd2");
    }
    addStageProp("lab-whiteboard", [8.5, 1.7, 0.1], [0, 2.65, -3.0], "#f8f8f3");
  } else {
    addStageProp("auditorium-platform", [10.5, 0.35, 2.0], [0, 0.28, -1.5], "#856d80");
    addStageProp("auditorium-screen", [7.5, 3.5, 0.12], [0, 2.75, -3.1], "#26334d");
    addStageProp("auditorium-banner-left", [0.9, 2.5, 0.12], [-5.2, 2.0, -2.9], "#d8a7ad");
    addStageProp("auditorium-banner-right", [0.9, 2.5, 0.12], [5.2, 2.0, -2.9], "#9cc8bd");
  }
}
async function loadVrm(characterId, filename) {
  const source = "./assets/avatars/" + filename;
  const previousManagers = scene.metadata && scene.metadata.vrmManagers ? scene.metadata.vrmManagers.length : 0;
  await BABYLON.SceneLoader.AppendAsync("", source, scene, undefined, ".vrm");
  const managers = scene.metadata && scene.metadata.vrmManagers;
  if (!managers || managers.length <= previousManagers) {
    throw new Error("Babylon VRM loader did not register a VRM manager for " + characterId);
  }
  const manager = managers[managers.length - 1];
  const root = manager.rootMesh;
  if (!root || typeof root.setEnabled !== "function") throw new Error("Loaded VRM has no valid root mesh: " + characterId);
  root.rotationQuaternion = null;
  root.rotation.y = Math.PI;

  // Measure actual geometry meshes individually; ignore empty GLB root bounds.
  const measured = measureRenderableVrmBounds(root);
  const bounds = measured.bounds;
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height < 0.1 || height > 20) {
    throw new Error("VRM " + characterId + " has invalid geometry bounds (height " + height +
      "; render meshes " + measured.meshCount + "; ignored invalid bounds " + measured.ignoredBoundsCount + ").");
  }

  const rootOriginY = root.position.y;
  const scale = 1.72 / height;
  root.scaling.scaleInPlace(scale);
  root.position.y = -(bounds.min.y - rootOriginY) * scale;
  root.computeWorldMatrix(true);

  const fitted = measureRenderableVrmBounds(root);
  const fittedHeight = fitted.bounds.max.y - fitted.bounds.min.y;
  if (!Number.isFinite(fittedHeight) || fittedHeight < 1.4 || fittedHeight > 2.0) {
    throw new Error("VRM " + characterId + " could not be normalized using actual geometry meshes (height " +
      fittedHeight + "; render meshes " + fitted.meshCount + ").");
  }

  vrmActors.set(characterId, {
    root, manager, meshes: fitted.meshes,
    meshCount: fitted.meshCount,
    vertexCount: fitted.vertexCount,
    baseY: root.position.y,
    phase: vrmActors.size * 0.8
  });
  root.setEnabled(false);
  vrmManagers.push(manager);
}
function frameCameraToCast(activeIds) {
  if (!camera || !engine || !activeIds.length) return;
  const bounds = activeIds
    .map(id => vrmActors.get(id))
    .filter(Boolean)
    .map(item => {
      item.root.computeWorldMatrix(true);
      return measureRenderableVrmBounds(item.root).bounds;
    });
  if (!bounds.length) return;

  const minX = Math.min(...bounds.map(box => box.min.x));
  const maxX = Math.max(...bounds.map(box => box.max.x));
  const minY = Math.min(...bounds.map(box => box.min.y));
  const maxY = Math.max(...bounds.map(box => box.max.y));
  const minZ = Math.min(...bounds.map(box => box.min.z));
  const maxZ = Math.max(...bounds.map(box => box.max.z));
  const width = Math.max(0.1, maxX - minX);
  const height = Math.max(0.1, maxY - minY);
  const aspect = Math.max(0.65, engine.getAspectRatio(camera));
  const verticalHalfFov = camera.fov / 2;
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
  const fitHeight = height * 1.22 / (2 * Math.tan(verticalHalfFov));
  const fitWidth = width * 1.18 / (2 * Math.tan(horizontalHalfFov));
  const radius = Math.max(5.25, fitHeight, fitWidth);

  camera.setTarget(new BABYLON.Vector3(
    (minX + maxX) / 2,
    minY + height * 0.53,
    (minZ + maxZ) / 2
  ));
  camera.radius = Math.min(9.8, radius);
}

function verifyVisibleCast(activeIds) {
  const details = activeIds.map(id => {
    const actor = vrmActors.get(id);
    if (!actor) throw new Error("Active VRM actor is missing: " + id);
    actor.root.setEnabled(true);
    for (const mesh of actor.meshes) mesh.setEnabled(true);
    actor.root.computeWorldMatrix(true);

    const visibleMeshes = actor.meshes.filter(mesh =>
      isRenderableVrmMesh(mesh) &&
      mesh.isEnabled() &&
      mesh.isVisible &&
      (mesh.visibility ?? 1) > 0
    );
    if (!visibleMeshes.length) {
      throw new Error("VRM " + id + " is loaded but has no enabled visible geometry.");
    }

    const measured = measureRenderableVrmBounds(actor.root);
    const height = measured.bounds.max.y - measured.bounds.min.y;
    if (!Number.isFinite(height) || height < 1.2 || height > 2.1) {
      throw new Error("VRM " + id + " has invalid visible geometry bounds after placement (height " + height + ").");
    }
    return {
      id,
      meshCount: visibleMeshes.length,
      vertexCount: visibleMeshes.reduce((total, mesh) => total + mesh.getTotalVertices(), 0),
      height: Number(height.toFixed(3)),
      ignoredInvalidBounds: measured.ignoredBoundsCount
    };
  });

  window.__IDOL_VRM_DIAGNOSTICS__ = {
    loadedActors: vrmActors.size,
    activeActors: details,
    babylonMeshes: scene.meshes.length,
    timestamp: new Date().toISOString()
  };
  const status = $("avatar-stage-status");
  if (status) {
    status.textContent = details.length + " VRM CHARACTERS VISIBLE · " +
      details.map(item => item.id.toUpperCase()).join(" / ");
  }
}

function arrangeCast(characterIds) {
  const active = characterIds || [];
  const aspect = engine ? engine.getAspectRatio(camera) : 2;
  const spacing = aspect < 1.25 ? 0.9 : aspect < 1.8 ? 1.2 :
    active.length >= 5 ? 1.42 : active.length === 4 ? 1.62 : 2.0;

  for (const [id, item] of vrmActors) {
    const index = active.indexOf(id);
    const visible = index >= 0;
    if (!visible) {
      item.root.setEnabled(false);
      continue;
    }
    item.root.setEnabled(true);
    item.root.position.x = (index - (active.length - 1) / 2) * spacing;
    item.root.position.z = index % 2 ? 0.18 : 0;
    for (const mesh of item.meshes) mesh.setEnabled(true);
    item.root.computeWorldMatrix(true);
  }
  frameCameraToCast(active);
  verifyVisibleCast(active);
}

let titleMenuRoot = null;
let titleMenuPointerObserver = null;
let titleMenuNewGameButton = null;
let titleMenuContinueButton = null;
const titleMenuPickActions = new Map();
const titleMenuCharacterCards = new Map();
const titleMenuCharacterBaseZ = new Map();

function createTitleTexture(name, text, options = {}) {
  const texture = new BABYLON.DynamicTexture(name + "-texture", { width: 1024, height: 256 }, scene, false);
  texture.hasAlpha = true;
  const context = texture.getContext();
  context.clearRect(0, 0, 1024, 256);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = options.font || "900 112px Georgia, serif";
  context.fillStyle = options.color || "#ffe2a4";
  context.shadowColor = options.glow || "#d7a957";
  context.shadowBlur = options.glow ? 24 : 0;
  context.fillText(text, 512, 128, 980);
  texture.update();
  const plane = BABYLON.MeshBuilder.CreatePlane(name, {
    width: options.width || 4.8, height: options.height || 1.05,
    sideOrientation: BABYLON.Mesh.DOUBLESIDE
  }, scene);
  plane.parent = titleMenuRoot;
  plane.rotation.y = Math.PI;
  plane.isPickable = false;
  const material = new BABYLON.StandardMaterial(name + "-material", scene);
  material.diffuseTexture = texture;
  material.emissiveTexture = texture;
  material.opacityTexture = texture;
  material.disableLighting = true;
  material.backFaceCulling = false;
  plane.material = material;
  return plane;
}
function createTitleText(name, text, x, y, z, options = {}) {
  const plane = createTitleTexture(name, text, options);
  plane.position.set(x, y, z);
  return plane;
}
function createTitlePanel(name, x, y, width, height, accent = "#78bfff") {
  const frame = BABYLON.MeshBuilder.CreateBox(name + "-frame", {
    width: width + 0.12, height: height + 0.12, depth: 0.2
  }, scene);
  frame.parent = titleMenuRoot;
  frame.position.set(x, y, 0.12);
  const frameMaterial = new BABYLON.StandardMaterial(name + "-frame-material", scene);
  frameMaterial.diffuseColor = BABYLON.Color3.FromHexString(accent);
  frameMaterial.emissiveColor = BABYLON.Color3.FromHexString(accent).scale(0.2);
  frameMaterial.specularColor = BABYLON.Color3.FromHexString("#ffffff");
  frameMaterial.roughness = 0.26;
  frame.material = frameMaterial;
  const face = BABYLON.MeshBuilder.CreateBox(name + "-face", {
    width, height, depth: 0.16
  }, scene);
  face.parent = titleMenuRoot;
  face.position.set(x, y, -0.035);
  const faceMaterial = new BABYLON.StandardMaterial(name + "-face-material", scene);
  faceMaterial.diffuseColor = BABYLON.Color3.FromHexString("#101a35");
  faceMaterial.emissiveColor = BABYLON.Color3.FromHexString("#101a35").scale(0.48);
  faceMaterial.specularColor = BABYLON.Color3.FromHexString("#8dbfff");
  faceMaterial.roughness = 0.32;
  face.material = faceMaterial;
  return face;
}
function createTitleButton(action, label, x, y, color, width = 3.78, height = 0.54) {
  const button = BABYLON.MeshBuilder.CreateBox("title-button-" + action, {
    width, height, depth: 0.2
  }, scene);
  button.parent = titleMenuRoot;
  button.position.set(x, y, -0.29);
  const material = new BABYLON.StandardMaterial(button.name + "-material", scene);
  material.diffuseColor = BABYLON.Color3.FromHexString(color);
  material.emissiveColor = material.diffuseColor.scale(0.28);
  material.specularColor = new BABYLON.Color3(0.8, 0.84, 0.92);
  material.roughness = 0.24;
  button.material = material;
  button.metadata = { titleMenuAction: action, idleColor: color };
  titleMenuPickActions.set(button, action);
  const face = createTitleTexture(button.name + "-face", label, {
    width: width - 0.16, height: height - 0.09,
    font: width < 2 ? "900 48px sans-serif" : "900 58px sans-serif",
    color: "#fff5df", glow: "#8dbfff"
  });
  face.parent = button;
  face.position.set(0, 0, -0.108);
  face.isPickable = true;
  face.metadata = { titleMenuAction: action };
  titleMenuPickActions.set(face, action);
  return button;
}
function addTitleStageMesh(name, mesh, position, color, glow = 0) {
  mesh.name = name;
  mesh.parent = titleMenuRoot;
  mesh.position.set(position[0], position[1], position[2]);
  const material = new BABYLON.StandardMaterial(name + "-material", scene);
  material.diffuseColor = BABYLON.Color3.FromHexString(color);
  material.emissiveColor = BABYLON.Color3.FromHexString(color).scale(glow);
  material.specularColor = BABYLON.Color3.FromHexString("#ffffff").scale(0.28);
  material.roughness = 0.7;
  mesh.material = material;
  return mesh;
}
function buildTitleStage() {
  const platform = BABYLON.MeshBuilder.CreateCylinder("title-stage-platform", {
    diameter: 9.6, height: 0.18, tessellation: 96
  }, scene);
  addTitleStageMesh("title-stage-platform", platform, [2.35, 0.13, 0.3], "#263d65", 0.18);
  const lightRing = BABYLON.MeshBuilder.CreateTorus("title-stage-neon-ring", {
    diameter: 9.75, thickness: 0.075, tessellation: 96
  }, scene);
  addTitleStageMesh("title-stage-neon-ring", lightRing, [2.35, 0.24, 0.3], "#69caff", 0.95);
  const goldRing = BABYLON.MeshBuilder.CreateTorus("title-stage-gold-ring", {
    diameter: 8.75, thickness: 0.035, tessellation: 96
  }, scene);
  addTitleStageMesh("title-stage-gold-ring", goldRing, [2.35, 0.245, 0.3], "#f2ca7c", 0.85);

  const facade = BABYLON.MeshBuilder.CreateBox("title-school-facade", {
    width: 13.5, height: 3.25, depth: 0.42
  }, scene);
  addTitleStageMesh("title-school-facade", facade, [2.55, 2.8, 4.6], "#aebbd0", 0.06);
  for (let row = 0; row < 2; row++) for (let column = 0; column < 8; column++) {
    const windowMesh = BABYLON.MeshBuilder.CreateBox("title-school-window-" + row + "-" + column, {
      width: 0.92, height: 0.82, depth: 0.055
    }, scene);
    addTitleStageMesh("title-school-window-" + row + "-" + column, windowMesh,
      [-3.15 + column * 1.62, 2.25 + row * 1.25, 4.35], row === 0 ? "#34577e" : "#426b90", 0.12);
  }
  const tower = BABYLON.MeshBuilder.CreateBox("title-school-clock-tower", {
    width: 1.65, height: 2.1, depth: 0.52
  }, scene);
  addTitleStageMesh("title-school-clock-tower", tower, [2.55, 5.45, 4.6], "#c9d3df", 0.08);
  createTitleText("title-school-clock", "◷", 2.55, 5.55, 4.3, {
    width: 0.9, height: 0.9, font: "900 170px sans-serif", color: "#fff0cb", glow: "#77c8ff"
  });
  createTitleText("title-school-sign", "KOMPUTEK SCHOOL", 2.55, 3.35, 4.3, {
    width: 5.8, height: 0.38, font: "900 46px sans-serif", color: "#fff0cb", glow: "#7ecaff"
  });

  const addSakuraTree = (name, x, z, scale) => {
    const trunk = BABYLON.MeshBuilder.CreateCylinder(name + "-trunk", {
      height: 2.65 * scale, diameterTop: 0.09 * scale, diameterBottom: 0.24 * scale
    }, scene);
    addTitleStageMesh(name + "-trunk", trunk, [x, 1.3 * scale, z], "#735746");
    const clusters = [[-0.52,2,0],[0.18,2.35,0.08],[0.7,1.95,-0.06],[-0.18,2.75,-0.12],[0.43,2.8,0.12]];
    clusters.forEach((offset, index) => {
      const blossom = BABYLON.MeshBuilder.CreateSphere(name + "-blossom-" + index, {
        diameter: 0.9 * scale, segments: 12
      }, scene);
      blossom.scaling.set(1.15, 0.84, 0.8);
      addTitleStageMesh(name + "-blossom-" + index, blossom,
        [x + offset[0] * scale, offset[1] * scale, z + offset[2]], index % 2 ? "#f6b6d4" : "#e991c1", 0.12);
    });
  };
  addSakuraTree("title-sakura-left", -4.9, 3.8, 1.0);
  addSakuraTree("title-sakura-right", 7.5, 3.7, 1.18);
}
function disposeTitleMenu() {
  if (titleMenuPointerObserver && scene) {
    scene.onPointerObservable.remove(titleMenuPointerObserver);
    titleMenuPointerObserver = null;
  }
  if (titleMenuRoot) titleMenuRoot.dispose(false, true);
  titleMenuRoot = null;
  titleMenuNewGameButton = null;
  titleMenuContinueButton = null;
  titleMenuPickActions.clear();
  titleMenuCharacterCards.clear();
  titleMenuCharacterBaseZ.clear();
}
function selectTitleCharacter(id) {
  for (const [characterId, actor] of vrmActors) {
    const baseZ = titleMenuCharacterBaseZ.get(characterId);
    if (Number.isFinite(baseZ)) actor.root.position.z = characterId === id ? baseZ - 0.55 : baseZ;
  }
  for (const [characterId, card] of titleMenuCharacterCards) {
    const tint = characterId === id ? "#f5c86f" : card.metadata.idleColor;
    card.material.diffuseColor = BABYLON.Color3.FromHexString(tint);
    card.material.emissiveColor = BABYLON.Color3.FromHexString(tint).scale(characterId === id ? 0.65 : 0.24);
  }
}
function buildTitleMenu() {
  disposeTitleMenu();
  titleMenuRoot = new BABYLON.TransformNode("idol-pinguin-3d-title-menu", scene);
  document.body.classList.add("title-menu-open");
  buildTitleStage();

  createTitlePanel("title-main-panel", -4.95, 1.18, 4.5, 6.0, "#e6bd73");
  createTitleText("title-menu-logo-main", "IDOL", -4.95, 3.4, -0.22, {
    width: 3.6, height: 0.62, font: "900 136px Georgia, serif", color: "#f4f8ff", glow: "#75bbff"
  });
  createTitleText("title-menu-logo-sub", "PINGUIN", -4.95, 2.8, -0.22, {
    width: 4.0, height: 0.58, font: "900 112px Georgia, serif", color: "#ffe2a0", glow: "#f1bd60"
  });
  createTitleText("title-menu-subtitle", "3D ANIME VISUAL NOVEL", -4.95, 2.25, -0.22, {
    width: 3.8, height: 0.28, font: "700 34px sans-serif", color: "#d9eaff", glow: "#75bbff"
  });

  const penguin = BABYLON.MeshBuilder.CreateSphere("title-penguin-emblem-body", { diameter: 0.68, segments: 20 }, scene);
  penguin.scaling.set(0.78, 1.05, 0.36);
  addTitleStageMesh("title-penguin-emblem-body", penguin, [-6.55, 3.18, -0.32], "#15223d", 0.12);
  const face = BABYLON.MeshBuilder.CreateSphere("title-penguin-emblem-face", { diameter: 0.43, segments: 20 }, scene);
  face.scaling.set(0.82, 0.95, 0.32);
  addTitleStageMesh("title-penguin-emblem-face", face, [-6.55, 3.2, -0.52], "#fff4df", 0.05);
  const beak = BABYLON.MeshBuilder.CreateCylinder("title-penguin-emblem-beak", {
    height: 0.16, diameterTop: 0.015, diameterBottom: 0.18, tessellation: 12
  }, scene);
  beak.rotation.x = Math.PI / 2;
  addTitleStageMesh("title-penguin-emblem-beak", beak, [-6.55, 3.13, -0.71], "#ffbf4e", 0.24);
  for (const eyeX of [-6.66, -6.44]) {
    const eye = BABYLON.MeshBuilder.CreateSphere("title-penguin-emblem-eye-" + eyeX, { diameter: 0.055 }, scene);
    addTitleStageMesh("title-penguin-emblem-eye-" + eyeX, eye, [eyeX, 3.27, -0.72], "#17213a", 0.05);
  }
  const crown = BABYLON.MeshBuilder.CreateCylinder("title-penguin-emblem-crown", {
    height: 0.2, diameterTop: 0.36, diameterBottom: 0.23, tessellation: 5
  }, scene);
  crown.parent = titleMenuRoot;
  crown.position.set(-6.55, 3.69, -0.32);
  crown.rotation.y = Math.PI / 5;
  crown.material = makeMaterial("title-penguin-emblem-crown-material", "#f2c46b");

  createTitleText("title-menu-chapter", "CHAPTER 01  /  THE SIGNAL", -4.95, 1.83, -0.23, {
    width: 4.0, height: 0.28, font: "700 31px monospace", color: "#c8e7ff", glow: "#65b7e5"
  });
  titleMenuNewGameButton = createTitleButton("new-game", "▶   NEW GAME", -4.95, 1.12, "#d2a44e");
  titleMenuNewGameButton.setEnabled(false);
  titleMenuContinueButton = createTitleButton("continue", "▣   CONTINUE", -4.95, 0.4, "#315f83");
  titleMenuContinueButton.setEnabled(false);
  createTitleButton("settings", "⚙   SETTINGS", -4.95, -0.32, "#355b82", 3.78, 0.5);
  createTitleButton("credits", "✦   CREDITS", -4.95, -1.04, "#594b79", 3.78, 0.5);

  createTitlePanel("title-chapter-card", 6.35, 3.3, 2.5, 1.18, "#77c8ff");
  createTitleText("title-chapter-kicker", "NOW PLAYING · CHAPTER 01", 6.35, 3.64, -0.22, {
    width: 2.32, height: 0.2, font: "800 22px monospace", color: "#a8deff", glow: "#6abaff"
  });
  createTitleText("title-chapter-name", "THE SIGNAL", 6.35, 3.2, -0.22, {
    width: 2.3, height: 0.38, font: "900 55px Georgia, serif", color: "#fff1d0", glow: "#f1c97d"
  });
  createTitleText("title-chapter-meta", "ONE CHAPTER · FOUR LOCATIONS", 6.35, 2.84, -0.22, {
    width: 2.32, height: 0.17, font: "700 18px monospace", color: "#cae8ff"
  });
  createTitlePanel("title-story-card", 6.35, 0.35, 2.5, 2.05, "#77c8ff");
  createTitleText("title-story-heading", "✧  STORY", 6.35, 1.0, -0.22, {
    width: 2.25, height: 0.28, font: "900 43px Georgia, serif", color: "#eff7ff", glow: "#6abaff"
  });
  createTitleText("title-story-line-1", "A mysterious message", 6.35, 0.56, -0.22, {
    width: 2.3, height: 0.2, font: "600 25px sans-serif", color: "#e7f0ff"
  });
  createTitleText("title-story-line-2", "reaches Komputek School.", 6.35, 0.25, -0.22, {
    width: 2.3, height: 0.2, font: "600 25px sans-serif", color: "#e7f0ff"
  });
  createTitleText("title-story-line-3", "Five friends face it together.", 6.35, -0.06, -0.22, {
    width: 2.3, height: 0.2, font: "600 23px sans-serif", color: "#e7f0ff"
  });

  const roster = [
    ["shila", "SHILA", "#b85f91"], ["realsifo", "REAL SIFO", "#368bb5"],
    ["silvia", "SILVIA", "#7967b4"], ["handoko", "HANDOKO", "#b77c4c"],
    ["penguin", "IDOL PINGUIN", "#4a9e9c"]
  ];
  const rosterX = [-0.1, 1.25, 2.6, 3.95, 5.3];
  roster.forEach(([id, label, color], index) => {
    const card = createTitleButton("character:" + id, label, rosterX[index], -2.35, color, 1.2, 0.46);
    card.metadata.idleColor = color;
    card.setEnabled(false);
    titleMenuCharacterCards.set(id, card);
  });
  createTitleText("title-menu-footer-left", "✧  IDOL PINGUIN", -4.9, -1.92, -0.2, {
    width: 3.7, height: 0.18, font: "800 22px monospace", color: "#ffe2a0"
  });
  createTitleText("title-menu-footer-right", "BABYLON.JS · REAL VRM · LOCAL PIPER", 2.65, -3.05, -0.2, {
    width: 6.9, height: 0.18, font: "700 20px monospace", color: "#d7eaff"
  });

  titleMenuPointerObserver = scene.onPointerObservable.add(pointer => {
    if (pointer.type !== BABYLON.PointerEventTypes.POINTERPICK || !pointer.pickInfo?.hit) return;
    const action = titleMenuPickActions.get(pointer.pickInfo.pickedMesh);
    if (action === "new-game" && titleMenuNewGameButton?.isEnabled()) $("start-btn").click();
    else if (action === "continue" && titleMenuContinueButton?.isEnabled()) $("continue-btn").click();
    else if (action === "settings") openModal("settings-modal");
    else if (action === "credits") openModal("credits-modal");
    else if (typeof action === "string" && action.startsWith("character:")) {
      const id = action.slice("character:".length);
      if (vrmActors.has(id)) selectTitleCharacter(id);
    }
  }, BABYLON.PointerEventTypes.POINTERPICK);
  const canvas = $("world");
  if (canvas) canvas.style.cursor = "pointer";
}
function setSceneForLine(index) {
  let chosen = 0;
  for (let i = 0; i < SCENES.length; i++) if (index >= SCENES[i].at) chosen = i;
  if (chosen !== currentSceneIndex) {
    currentSceneIndex = chosen;
    const entry = SCENES[chosen];
    $("scene-location").textContent = entry.location;
    $("scene-time").textContent = entry.time;
    $("scene-tag").textContent = entry.title;
    buildSceneSet(entry.kind);
    arrangeCast(entry.cast);
  }
}
function initBabylon() {
  // The title screen is built entirely from Babylon.js meshes and text planes.
  document.body.classList.add("title-menu-open");
  const canvas = $("world");
  engine = new BABYLON.Engine(canvas, true, {
    antialias: true, stencil: true, preserveDrawingBuffer: false,
    powerPreference: "high-performance", adaptToDeviceRatio: true
  });
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.76, 0.85, 0.82, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.008;
  camera = new BABYLON.ArcRotateCamera("story-camera", -Math.PI / 2, 1.18, 13.4,
    new BABYLON.Vector3(1.15, 1.35, 0), scene);
  camera.fov = 0.74;
  camera.lowerRadiusLimit = 9.5;
  camera.upperRadiusLimit = 15.5;
  camera.wheelPrecision = 70;
  camera.panningSensibility = 0;
  camera.attachControl(canvas, true);
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  const hemi = new BABYLON.HemisphericLight("soft-sky", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.88;
  hemi.groundColor = BABYLON.Color3.FromHexString("#7b8991");
  const key = new BABYLON.DirectionalLight("warm-key", new BABYLON.Vector3(-0.5, -1, 0.45), scene);
  key.position = new BABYLON.Vector3(-4, 8, 5);
  key.intensity = 1.3;
  const rim = new BABYLON.DirectionalLight("cool-rim", new BABYLON.Vector3(0.5, -0.4, -1), scene);
  rim.position = new BABYLON.Vector3(5, 4, -5);
  rim.intensity = 0.5;
  environmentRoot = new BABYLON.TransformNode("scene-environment", scene);
  buildSceneSet("courtyard");
  engine.runRenderLoop(() => {
    if (!scene || scene.isDisposed()) return;
    const dt = engine.getDeltaTime();
    for (const actor of vrmActors.values()) {
      actor.manager.update(dt);
      if (!state.settings.reducedMotion && actor.root.isEnabled()) {
        actor.root.position.y = actor.baseY + Math.sin(performance.now() / 900 + actor.phase) * 0.018;
      }
    }
    scene.render();
  });
  window.addEventListener("resize", () => engine.resize());
}
async function loadAllVrm() {
  for (const [id, filename] of Object.entries(MODEL_FILES)) {
    $("voice-status").textContent = "LOADING VRM · " + id.toUpperCase();
    await loadVrm(id, filename);
  }
  setSceneForLine(0);
  // Stage the five validated VRM actors as the title-screen cast.
  const allActors = Object.keys(MODEL_FILES);
  arrangeCast(allActors);
  const titlePositions = { shila: -0.1, realsifo: 1.25, silvia: 2.6, handoko: 3.95, penguin: 5.3 };
  for (const [id, actor] of vrmActors) {
    actor.root.position.x = titlePositions[id] ?? actor.root.position.x;
    actor.root.position.z = id === "penguin" ? -0.95 : 0.08;
    titleMenuCharacterBaseZ.set(id, actor.root.position.z);
    actor.root.computeWorldMatrix(true);
  }
  verifyVisibleCast(allActors);
  camera.setTarget(new BABYLON.Vector3(0.35, 1.5, 0));
  camera.radius = 11.4;
  if (titleMenuNewGameButton) titleMenuNewGameButton.setEnabled(true);
  let hasSave = false;
  try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch {}
  if (titleMenuContinueButton) titleMenuContinueButton.setEnabled(hasSave);
  for (const card of titleMenuCharacterCards.values()) card.setEnabled(true);
  currentSceneIndex = -1;
  $("voice-status").textContent = "5 REAL VRM MODELS LOADED · PREPARING LOCAL PIPER";
}

function currentSpeaker() { return currentLine && currentLine[0] ? currentLine[0] : "Narrator"; }
function currentText() { return currentLine && currentLine[1] ? currentLine[1] : ""; }
function addBacklog(speaker, text) {
  const last = state.backlog[state.backlog.length - 1];
  if (last && last.speaker === speaker && last.text === text) return;
  state.backlog.push({ speaker, text });
  if (state.backlog.length > 100) state.backlog.shift();
}
function renderBacklog() {
  const list = $("history-list");
  list.replaceChildren();
  for (const item of state.backlog) {
    const article = document.createElement("article");
    article.className = "history-item";
    const heading = document.createElement("b");
    heading.textContent = item.speaker.toUpperCase();
    const body = document.createElement("p");
    body.textContent = item.text;
    article.append(heading, body);
    list.append(article);
  }
  $("history-panel").classList.remove("hidden");
}
function renderChoices(choice) {
  const list = $("choice-list");
  list.replaceChildren();
  list.classList.remove("hidden");
  state.choicePending = true;
  $("dialogue-hint").textContent = "CHOOSE HOW THE STORY CONTINUES";
  const prompt = document.createElement("p");
  prompt.className = "choice-prompt";
  prompt.textContent = choice.prompt;
  list.append(prompt);
  for (const option of choice.options) {
    const button = document.createElement("button");
    button.className = "choice-option";
    const title = document.createElement("strong");
    title.textContent = option.label;
    const detail = document.createElement("small");
    detail.textContent = option.detail;
    button.append(title, detail);
    button.addEventListener("click", () => {
      state.flags[choice.id] = option.flag;
      state.pendingReply = option.reply;
      state.choicePending = false;
      list.classList.add("hidden");
      addBacklog("CHOICE", option.label);
      addBacklog("Shila", option.reply);
      currentLine = ["Shila", option.reply];
      $("speaker-label").textContent = "SHILA";
      $("dialogue-text").textContent = option.reply;
      $("dialogue-hint").textContent = "PRESS NEXT TO CONTINUE";
      playCurrentVoice();
      playSfx("choice");
      saveProgress();
    });
    list.append(button);
  }
}
function showEnding() {
  state.ended = true;
  state.started = false;
  clearTimeout(state.autoTimer);
  stopVoice();
  const ending = ENDINGS[state.flags["sharing-plan"]] || ENDINGS["public-checklist"];
  currentLine = ["Narrator", ending];
  $("speaker-label").textContent = "CHAPTER ENDING";
  $("line-count").textContent = "COMPLETE";
  $("dialogue-text").textContent = ending;
  $("choice-list").classList.add("hidden");
  $("dialogue-hint").textContent = "CHAPTER COMPLETE · SAVE OR REPLAY";
  $("next-btn").innerHTML = "REPLAY <span>↻</span>";
  $("story-progress").style.width = "100%";
  addBacklog("CHAPTER ENDING", ending);
  playCurrentVoice();
  saveProgress();
}
function renderLine() {
  if (state.line >= LINES.length) return showEnding();
  currentLine = resolveDisplayLine(LINES, state);
  setSceneForLine(state.line);
  $("speaker-label").textContent = currentLine[0].toUpperCase();
  $("line-count").textContent = "LINE " + String(state.line + 1).padStart(2, "0") + " / " + LINES.length;
  $("dialogue-text").textContent = currentLine[1];
  $("choice-list").classList.add("hidden");
  $("dialogue-hint").textContent = "CLICK THE STORY OR PRESS ENTER TO CONTINUE";
  $("next-btn").innerHTML = "NEXT <span>→</span>";
  $("story-progress").style.width = ((state.line / LINES.length) * 100) + "%";
  addBacklog(currentLine[0], currentLine[1]);
  const choice = CHOICES.find(item => item.at === state.line && !state.flags[item.id]);
  if (choice) renderChoices(choice);
  stopVoice();
  if (state.settings.voiceAuto) {
    voiceAutoTimer = setTimeout(() => {
      voiceAutoTimer = null;
      void playCurrentVoice();
    }, state.line === 0 ? 700 : 280);
  }
  if (state.auto) scheduleAuto();
}
function startGame(continueSaved) {
  if (continueSaved) {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (saved && Number.isInteger(saved.line)) {
        const progress = normalizeSavedProgress(saved, LINES.length);
        if (progress) {
          state.line = progress.line;
          state.flags = progress.flags;
          state.backlog = progress.backlog;
          state.pendingReply = progress.pendingReply;
        }
      }
    } catch {}
  } else {
    state.line = 0;
    state.flags = {};
    state.backlog = [];
    state.pendingReply = "";
    state.choicePending = false;
    state.ended = false;
  }
  state.started = true;
  state.ended = false;
  disposeTitleMenu();
  document.body.classList.remove("title-menu-open");
  renderLine();
  saveProgress();
}
function advance() {
  if (state.ended) { startGame(false); return; }
  if (!state.started || state.choicePending) return;
  state.pendingReply = "";
  state.line += 1;
  if (state.line >= LINES.length) return showEnding();
  renderLine();
  saveProgress();
}
function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ line: state.line, flags: state.flags, backlog: state.backlog, pendingReply: state.pendingReply, version: 3 }));
    $("save-indicator").textContent = "SAVED LOCALLY";
  } catch { $("save-indicator").textContent = "SAVE UNAVAILABLE"; }
}
function toggleAuto() {
  state.auto = !state.auto;
  $("auto-btn").setAttribute("aria-pressed", String(state.auto));
  $("auto-btn").classList.toggle("active", state.auto);
  if (state.auto) scheduleAuto();
  else clearTimeout(state.autoTimer);
}
function scheduleAuto() {
  clearTimeout(state.autoTimer);
  if (!state.auto || !state.started || state.choicePending || state.ended) return;
  const delay = state.settings.speed === "fast" ? 3600 : state.settings.speed === "slow" ? 7200 : 5200;
  state.autoTimer = setTimeout(advance, delay);
}
function toggleSkip() {
  if (!state.started || state.ended || state.choicePending) return;
  let count = 0;
  while (count < 5 && state.line < LINES.length &&
         !CHOICES.some(choice => choice.at === state.line && !state.flags[choice.id])) {
    state.line += 1;
    count += 1;
  }
  renderLine();
  saveProgress();
}
function openModal(id) { $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }
async function verifyOpfsFile(name, expectedSize) {
  if (!navigator.storage || typeof navigator.storage.getDirectory !== "function") {
    throw new Error("Firefox OPFS is unavailable; local Piper cannot be guaranteed offline.");
  }
  const root = await navigator.storage.getDirectory();
  const folder = await root.getDirectoryHandle("piper");
  const file = await folder.getFileHandle(name);
  const stored = await file.getFile();
  if (!Number.isSafeInteger(expectedSize) || expectedSize <= 0 || stored.size !== expectedSize) {
    throw new Error("Piper OPFS verification failed for " + name + ": expected " +
      expectedSize + " bytes, found " + stored.size + ".");
  }
  return stored;
}
async function opfsWrite(name, blob) {
  if (!navigator.storage || typeof navigator.storage.getDirectory !== "function") {
    throw new Error("This browser does not support the Origin Private File System needed for local Piper model caching.");
  }
  const root = await navigator.storage.getDirectory();
  const folder = await root.getDirectoryHandle("piper", { create: true });
  const file = await folder.getFileHandle(name, { create: true });
  const writer = await file.createWritable();
  await writer.write(blob);
  await writer.close();
}
async function preparePiper() {
  if (piperReadyPromise) return piperReadyPromise;
  piperReadyPromise = (async () => {
    $("voice-status").textContent = "PIPER · VERIFYING LOCAL RUNTIME";
    const wasmPaths = await verifyLocalPiperRuntimeAssets();
    $("voice-status").textContent = "PIPER · PREPARING LOCAL MODEL";
    const files = [
      ["en_US-libritts_r-medium.onnx", VOICE_PATH + ".onnx"],
      ["en_US-libritts_r-medium.onnx.json", VOICE_PATH + ".onnx.json"]
    ];
    for (const [name, localPath] of files) {
      const manifestPath = "./assets/voices/en/" + name;
      const expectedSize = offlineManifest && offlineManifest.assetSizes[manifestPath];
      if (!Number.isSafeInteger(expectedSize) || expectedSize <= 0) {
        throw new Error("Offline manifest has no valid size for Piper asset " + name + ".");
      }
      try {
        await verifyOpfsFile(name, expectedSize);
        continue;
      } catch {
        // Missing or partial OPFS entries are repaired from the verified local cache below.
      }
      const response = await fetch(localPath, { cache: "no-store" });
      if (!response.ok) throw new Error("Missing local Piper model file: " + localPath);
      const blob = await response.blob();
      if (blob.size !== expectedSize) {
        throw new Error("Local Piper asset size mismatch for " + name + ": expected " +
          expectedSize + " bytes, received " + blob.size + ".");
      }
      await opfsWrite(name, blob);
      await verifyOpfsFile(name, expectedSize);
    }
    const configResponse = await fetch(VOICE_PATH + ".onnx.json", { cache: "no-store" });
    if (!configResponse.ok) throw new Error("Local Piper voice configuration is missing.");
    const config = await configResponse.json();
    const speakerMap = config.speaker_id_map || {};
    const speakerRows = Object.entries(speakerMap).sort((a, b) => Number(a[1]) - Number(b[1]));
    if (speakerRows.length < 5) throw new Error("The included Piper model has fewer than five speaker IDs.");
    piperSpeakerIds = speakerRows.map(row => ({ name: row[0], id: Number(row[1]) }));
    const select = $("voice-select");
    select.replaceChildren(new Option("Character voice", "auto"));
    for (const item of piperSpeakerIds.slice(0, 16)) {
      select.add(new Option("Piper speaker " + item.name, String(item.id)));
    }
    piperSession = await TtsSession.create({
      voiceId: VOICE_ID,
      allowLocalModels: true,
      fallbackStrategy: "local",
      wasmPaths,
      progress: progress => {
        const percent = progress.total ? Math.round(progress.loaded / progress.total * 100) : 0;
        $("voice-status").textContent = "PIPER · LOCAL MODEL " + percent + "%";
      },
      logger: message => $("voice-status").textContent = String(message).slice(0, 90)
    });
    $("voice-status").textContent = "PIPER NEURAL TTS · " + piperSpeakerIds.length + " SPEAKER IDS";
    return piperSession;
  })().catch(error => {
    piperReadyPromise = null;
    $("voice-status").textContent = "PIPER ERROR · " + error.message;
    throw error;
  });
  return piperReadyPromise;
}
function defaultSpeakerId(speaker) {
  if (!piperSpeakerIds.length) return 0;
  const role = SPEAKER_ROLE[speaker] || "narrator";
  const index = {
    narrator: 0, shila: 1, handoko: 2, phone: 3, unknown: 4,
    realsifo: 5, silvia: 6, everyone: 1
  }[role] ?? 0;
  return piperSpeakerIds[Math.min(index, piperSpeakerIds.length - 1)].id;
}
function selectedSpeakerId(speaker) {
  const selected = $("voice-select").value;
  return selected === "auto" ? defaultSpeakerId(speaker) : Number(selected);
}
function stopVoice() {
  voiceRequestId += 1;
  clearTimeout(voiceAutoTimer);
  voiceAutoTimer = null;
  if (audioPlayer) {
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
  }
  if (lastObjectUrl) {
    URL.revokeObjectURL(lastObjectUrl);
    lastObjectUrl = null;
  }
  currentAudioKey = "";
}
async function playCurrentVoice() {
  if (!currentText()) return;
  clearTimeout(voiceAutoTimer);
  voiceAutoTimer = null;
  const requestId = ++voiceRequestId;
  const speaker = currentSpeaker();
  const text = currentText();
  const speakerId = selectedSpeakerId(speaker);
  const key = speakerId + ":" + text;
  $("voice-status").textContent = "PIPER · GENERATING NEURAL SPEECH";
  if (audioPlayer) audioPlayer.pause();
  try {
    const session = await preparePiper();
    if (requestId !== voiceRequestId) return;
    let blob = voiceCache.get(key);
    if (!blob) {
      const synthesis = voiceSynthesisQueue.then(async () => {
        if (requestId !== voiceRequestId) return null;
        session.speakerId = speakerId;
        return session.predict(text);
      });
      voiceSynthesisQueue = synthesis.then(() => undefined, () => undefined);
      blob = await synthesis;
      if (!blob || requestId !== voiceRequestId) return;
      voiceCache.set(key, blob);
    }
    if (requestId !== voiceRequestId) return;
    if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
    lastObjectUrl = URL.createObjectURL(blob);
    currentAudioKey = key;
    audioPlayer = new Audio(lastObjectUrl);
    audioPlayer.preload = "auto";
    audioPlayer.onended = () => {
      if (requestId === voiceRequestId) $("voice-status").textContent = "PIPER NEURAL TTS · READY";
    };
    await audioPlayer.play();
    if (requestId === voiceRequestId) $("voice-status").textContent = "PIPER PLAYING · " + speaker.toUpperCase();
  } catch (error) {
    if (requestId !== voiceRequestId) return;
    console.error("Piper browser TTS:", error);
    $("voice-status").textContent = "PIPER ERROR · " + error.message;
    toast("Piper could not generate speech. Check the local model and WASM files.");
  }
}
function playSfx(kind) {
  if (!audioIndex || !Array.isArray(audioIndex.files) || !audioIndex.files.length) return;
  const matches = audioIndex.files.filter(file => {
    const name = file.toLowerCase();
    if (kind === "choice") return name.includes("confirm") || name.includes("success") || name.includes("select");
    return name.includes("click") || name.includes("tap") || name.includes("button");
  });
  const file = matches[0] || audioIndex.files[0];
  const audio = new Audio("./assets/" + file);
  audio.volume = 0.28;
  audio.play().catch(() => {});
}
function pauseVoice() {
  clearTimeout(voiceAutoTimer);
  voiceAutoTimer = null;
  voiceRequestId += 1;
  if (audioPlayer) {
    audioPlayer.pause();
    $("voice-status").textContent = "PIPER SPEECH PAUSED";
  }
}
function replayVoice() {
  if (audioPlayer && currentAudioKey) {
    audioPlayer.currentTime = 0;
    audioPlayer.play().catch(() => playCurrentVoice());
  } else playCurrentVoice();
}
async function loadAudioIndex() {
  try {
    const response = await fetch("./assets/audio/asset-index.json", { cache: "no-store" });
    if (response.ok) audioIndex = await response.json();
  } catch {}
}
function setupEvents() {
  $("start-btn").addEventListener("click", () => startGame(false));
  $("continue-btn").addEventListener("click", () => startGame(true));
  $("next-btn").addEventListener("click", advance);
  $("next-mini").addEventListener("click", advance);
  $("dialogue-panel").addEventListener("click", event => {
    if (event.target.closest("button,select,.choice-list")) return;
    advance();
  });
  $("auto-btn").addEventListener("click", toggleAuto);
  $("skip-btn").addEventListener("click", toggleSkip);
  $("history-btn").addEventListener("click", renderBacklog);
  $("backlog-btn").addEventListener("click", renderBacklog);
  $("save-btn").addEventListener("click", () => { saveProgress(); toast("Progress saved locally in this browser."); });
  $("settings-btn").addEventListener("click", () => openModal("settings-modal"));
  $("credits-btn").addEventListener("click", () => openModal("credits-modal"));
  $("voice-play").addEventListener("click", playCurrentVoice);
  $("voice-pause").addEventListener("click", pauseVoice);
  $("voice-stop").addEventListener("click", () => { stopVoice(); $("voice-status").textContent = "PIPER SPEECH STOPPED"; });
  $("voice-replay").addEventListener("click", replayVoice);
  $("voice-select").addEventListener("change", () => { if (state.started) playCurrentVoice(); });
  $("voice-auto-toggle").addEventListener("change", event => {
    state.settings.voiceAuto = event.target.checked;
    saveSettings();
  });
  $("text-speed").addEventListener("change", event => { state.settings.speed = event.target.value; saveSettings(); });
  $("motion-toggle").addEventListener("change", event => { state.settings.reducedMotion = event.target.checked; saveSettings(); });
  document.querySelectorAll("[data-close]").forEach(button =>
    button.addEventListener("click", () => closeModal(button.dataset.close)));
  document.querySelectorAll(".modal").forEach(modal =>
    modal.addEventListener("click", event => { if (event.target === modal) modal.classList.add("hidden"); }));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal").forEach(modal => modal.classList.add("hidden"));
      $("history-panel").classList.add("hidden");
      return;
    }
    if (["Enter", " "].includes(event.key) && !event.target.matches("button,select,input,textarea")) {
      event.preventDefault();
      advance();
    }
    if (event.key === "ArrowRight" && !state.choicePending) advance();
  });
  try { $("continue-btn").hidden = !localStorage.getItem(SAVE_KEY); }
  catch { $("continue-btn").hidden = true; }
}
async function main() {
  loadSettings();
  setupEvents();
  try {
    initBabylon();
    buildTitleMenu();
    await prepareOfflineSupport();
    await loadAudioIndex();
    await loadAllVrm();
    const piper = await preparePiper();
    piper.speakerId = defaultSpeakerId("Narrator");
    $("voice-status").textContent = "PIPER · CHECKING LOCAL NEURAL INFERENCE";
    const piperSmokeAudio = await piper.predict("Piper neural TTS is ready.");
    if (!(piperSmokeAudio instanceof Blob) || piperSmokeAudio.size < 1024) {
      throw new Error("Piper local neural inference did not produce a valid audio stream.");
    }
    $("start-btn").disabled = false;
    $("continue-btn").disabled = false;
    if (titleMenuNewGameButton) titleMenuNewGameButton.setEnabled(true);
    if (titleMenuContinueButton) {
      let hasSave = false;
      try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch {}
      titleMenuContinueButton.setEnabled(hasSave);
    }
    $("voice-status").textContent = "BABYLON.JS READY · 5 VRM MODELS · PIPER NEURAL READY" +
      (offlineStoragePersistent ? "" : " · BROWSER MAY EVICT STORAGE");
  } catch (error) {
    console.error("IDOL PINGUIN initialization failed:", error);
    $("load-error").classList.remove("hidden");
    $("load-error").textContent = "3D TITLE MENU READY · GAMEPLAY LOCKED: " + String(error.message || error).slice(0, 240);
    if ($("avatar-stage-status")) $("avatar-stage-status").textContent = "STARTUP VALIDATION FAILED";
    // Keep the real 3D title menu visible for preview; never bypass the VRM/Piper gameplay gate.
    // No primitive-character fallback is allowed when a real model fails validation.
    $("start-btn").disabled = true;
    $("continue-btn").disabled = true;
    $("voice-status").textContent = "STARTUP VALIDATION FAILED · " + String(error.message || error).slice(0, 100);
  }
}
main();
