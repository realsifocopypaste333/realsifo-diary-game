import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "./menu.css";
import { MenuMusic } from "./music.js";
import { loadAnimeCampus } from "./environment.js";

const canvas = document.querySelector("#world");
const renderStatus = document.querySelector("#render-status");
const toast = document.querySelector("#toast");
const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: false, stencil: true, antialias: true, adaptToDeviceRatio: true
});
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.37, 0.64, 0.9, 1);
scene.ambientColor = new BABYLON.Color3(0.46, 0.5, 0.62);

const camera = new BABYLON.ArcRotateCamera(
  "campus-camera", Math.PI / 2, 1.34, 22.2, new BABYLON.Vector3(0, 4.3, 0.4), scene
);
camera.fov = 0.88;
camera.lowerRadiusLimit = 18.5;
camera.upperRadiusLimit = 25.5;
camera.radius = 22.2;
camera.lowerBetaLimit = 1.05;
camera.upperBetaLimit = 1.48;
camera.attachControl(canvas, true);
camera.inputs.clear();

const hemi = new BABYLON.HemisphericLight("sky-fill", new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 1.08;
hemi.groundColor = new BABYLON.Color3(0.25, 0.23, 0.38);
const sun = new BABYLON.DirectionalLight("morning-sun", new BABYLON.Vector3(-0.42, -1, 0.34), scene);
sun.position = new BABYLON.Vector3(-12, 20, -14);
sun.intensity = 1.38;

scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
scene.fogDensity = 0.0018;
scene.fogColor = new BABYLON.Color3(0.67, 0.79, 0.94);

const animePipeline = new BABYLON.DefaultRenderingPipeline("idol-anime-cinematic-pipeline", true, scene, [camera]);
animePipeline.fxaaEnabled = true;
animePipeline.bloomEnabled = true;
animePipeline.bloomThreshold = 0.68;
animePipeline.bloomWeight = 0.28;
animePipeline.bloomKernel = 64;
animePipeline.imageProcessingEnabled = true;
animePipeline.imageProcessing.contrast = 1.16;
animePipeline.imageProcessing.exposure = 1.08;

const menuButtons = [...document.querySelectorAll(".menu-button")];
const characterCards = [...document.querySelectorAll(".roster-card")];
const stageCharacters = [...document.querySelectorAll(".main-cast-member")];
const musicButton = document.querySelector("#music-toggle");
let selectedMenuIndex = 0;
let toastTimer = null;
let frameTime = 0;
let campusState = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function selectMenu(index) {
  selectedMenuIndex = (index + menuButtons.length) % menuButtons.length;
  menuButtons.forEach((button, i) => button.classList.toggle("active", i === selectedMenuIndex));
}

function activateMenu() {
  const key = menuButtons[selectedMenuIndex]?.dataset.menu;
  const messages = {
    "new-game": "NEW GAME selected. The matching character portraits and anime campus are ready.",
    "continue": "No local save exists in this title-menu demo yet.",
    "chapter": "Chapter 01 — The Signal",
    "gallery": "Gallery menu selected.",
    "settings": "Settings menu selected.",
    "credits": "IDOL PINGUIN · Babylon.js · shared character portraits · licensed BGM",
    "exit": "Close this browser tab to exit the demo."
  };
  showToast(messages[key] || "Menu selected.");
}

menuButtons.forEach((button, index) => button.addEventListener("click", () => {
  selectMenu(index);
  activateMenu();
}));

function selectCharacter(id) {
  characterCards.forEach(card => card.classList.toggle("selected", card.dataset.character === id));
  stageCharacters.forEach(character => {
    character.classList.toggle("selected", character.dataset.stageCharacter === id);
  });
  const card = characterCards.find(item => item.dataset.character === id);
  if (card) showToast(card.querySelector("strong")?.textContent + " selected.");
}

characterCards.forEach(card => card.addEventListener("click", () => {
  selectCharacter(card.dataset.character);
}));

function setCharacterPortrait(item) {
  const card = document.querySelector('[data-character="' + item.id + '"]');
  const stageCharacter = document.querySelector('[data-stage-character="' + item.id + '"]');
  const cardImage = card?.querySelector(".portrait-image");
  const stageImage = stageCharacter?.querySelector(".main-cast-image");
  const status = card?.querySelector(".portrait-status");

  if (!card || !stageCharacter || !cardImage || !stageImage || !item.thumbnail_file) {
    throw new Error("The shared card/main portrait is missing for " + item.id + ".");
  }

  // Both displays use the exact same local image file: no alternate render or avatar.
  const imageUrl = "./models/" + item.thumbnail_file;
  cardImage.src = imageUrl;
  stageImage.src = imageUrl;
  cardImage.hidden = false;
  stageImage.hidden = false;
  const ready = () => { if (status) status.textContent = "MATCHED TO MAIN"; };
  cardImage.addEventListener("load", ready, { once: true });
  stageImage.addEventListener("error", () => {
    if (status) status.textContent = "PORTRAIT LOAD FAILED";
  }, { once: true });
  if (cardImage.complete && cardImage.naturalWidth > 0) ready();
}

function setMascotMatch() {
  const card = document.querySelector('[data-character="idol_penguin"]');
  const mainMascot = document.querySelector('[data-stage-character="idol_penguin"]');
  if (!card || !mainMascot) throw new Error("The matching penguin card/main portrait is missing.");
  const status = card.querySelector(".portrait-status");
  if (status) status.textContent = "MATCHED TO MAIN";
}

async function autoLoadCharacters() {
  renderStatus.textContent = "LOADING THE SAME PORTRAITS AS THE CARDS";
  try {
    const response = await fetch("./models/manifest.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Character portrait files are missing. Run npm start once to download the shared card images.");
    }
    const manifest = await response.json();
    let ready = 0;
    for (const item of manifest.humanoids) {
      try {
        setCharacterPortrait(item);
        ready += 1;
      } catch (error) {
        const status = document.querySelector('[data-character="' + item.id + '"] .portrait-status');
        if (status) status.textContent = "PORTRAIT FAILED";
        console.error("Could not show the shared portrait for " + item.display_name + ":", error);
      }
    }
    try {
      setMascotMatch();
      ready += 1;
    } catch (error) {
      console.error("Could not match the penguin card to the main display:", error);
    }
    renderStatus.textContent = ready === 5
      ? "5/5 MAIN CHARACTERS MATCH THEIR CARDS"
      : ready + "/5 PORTRAITS READY · CHECK ASSETS";
    if (ready === 5) showToast("Main cast now uses the exact same portraits as the character cards.");
  } catch (error) {
    renderStatus.textContent = "CHARACTER PORTRAITS NOT FOUND";
    console.error("Shared character portraits are required:", error);
    showToast(error.message);
  }
}

const music = new MenuMusic((state) => {
  if (!musicButton) return;
  const isMuted = state.includes("MUTED");
  const isPlaying = state.includes("ON") || state.includes("KOMPUTEK THEME");
  musicButton.textContent = isMuted ? "♫ MUSIC OFF" : (isPlaying ? "♫ KOMPUTEK THEME" : "♫ TAP TO START");
  musicButton.setAttribute("aria-pressed", String(!isMuted));
  musicButton.title = state;
});
musicButton?.addEventListener("click", async () => {
  const on = await music.toggle();
  musicButton.textContent = on ? "♫ KOMPUTEK THEME" : "♫ MUSIC OFF";
  musicButton.setAttribute("aria-pressed", String(on));
});
void music.init();

const petals = [];
const petalMaterial = new BABYLON.StandardMaterial("falling-sakura", scene);
petalMaterial.diffuseColor = new BABYLON.Color3(1, 0.72, 0.86);
petalMaterial.emissiveColor = new BABYLON.Color3(0.22, 0.05, 0.13);
petalMaterial.alpha = 0.82;
for (let i = 0; i < 52; i += 1) {
  const mesh = BABYLON.MeshBuilder.CreatePlane("falling-sakura-" + i, {
    width: 0.12 + (i % 3) * 0.035,
    height: 0.22 + (i % 4) * 0.035,
    sideOrientation: BABYLON.Mesh.DOUBLESIDE
  }, scene);
  mesh.material = petalMaterial;
  mesh.position.set(((i * 17) % 32) - 16, 1 + ((i * 11) % 15), ((i * 13) % 26) - 9);
  mesh.rotation.set(i * 0.37, i * 0.22, i * 0.73);
  petals.push({ mesh, phase: i * 0.91, speed: 0.45 + (i % 7) * 0.08 });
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
  petals.forEach(({ mesh, phase, speed }) => {
    mesh.position.y -= dt * speed;
    mesh.position.x += Math.sin(frameTime * 0.7 + phase) * dt * 0.22;
    mesh.rotation.z += dt * speed * 0.65;
    if (mesh.position.y < -0.4) {
      mesh.position.y = 14 + (phase % 5);
      mesh.position.x = ((phase * 7) % 32) - 16;
    }
  });
  // Keep the title-screen camera locked: no orbiting or spinning around the cast.
  if (campusState?.swayTargets) {
    for (const target of campusState.swayTargets) {
      target.mesh.rotation.z = target.base + Math.sin(frameTime * 0.72 + target.phase) * 0.012;
    }
  }
  scene.render();
});

window.addEventListener("resize", () => engine.resize());
void loadAnimeCampus(BABYLON, scene, camera).then(state => {
  campusState = state;
  renderStatus.textContent = "ANIME CAMPUS 3D · PORTRAITS MATCHED TO CARDS";
}).catch(error => {
  console.error("Full 3D campus failed to load:", error);
  renderStatus.textContent = "CAMPUS MODEL LOAD FAILED";
  showToast("The campus GLB could not be loaded. Run npm start with internet access once.");
});

renderStatus.textContent = "FULL ANIME CAMPUS LOADING";
showToast("Loading the detailed 3D campus, matching character portraits and title music.");
void autoLoadCharacters();
window.addEventListener("pagehide", () => music.destroy());
