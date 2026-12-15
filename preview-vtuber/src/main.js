import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const MODELS = {
  kael: { name: 'LBG Kael Ronin', payload: 'kael', bones: 129, triangles: 38259, hash: '2cda3f82a03c37ad88fb7055d04535eeb8c8ae05eee2eb5c6b8f7aaeabba4bb4', thumb: 'Kael_Ronin_thumb.png' },
  lyra: { name: 'LBG Lyra Archmage', payload: 'lyra', bones: 162, triangles: 31960, hash: '92b49c20f32da65e9cebdaf23259b9eb31288a0bc479d5f972959d155a303591', thumb: 'Lyra_Archmage_thumb.png' },
  nova: { name: 'LBG Nova Valkyrie', payload: 'nova', bones: 155, triangles: 27614, hash: 'ed3412de622de8c297e558117abadaf99d5e72c503976304b6cd17b67a3de791', thumb: 'Nova_Valkyrie_thumb.png' },
  shade: { name: 'LBG Shade Demon', payload: 'shade', bones: 149, triangles: 36874, hash: '4d79d570fa1757b9bb274e224c79778c445188c12988eeba775e09c27ad93cde', thumb: 'Shade_Demon_thumb.png' }
};

const $ = (id) => document.getElementById(id);
const canvas = $('stage-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#25324d');
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
camera.position.set(0, 1.68, 5.85);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.target.set(0, 1.35, 0);
controls.minDistance = 0.85;
controls.maxDistance = 8.5;
controls.maxPolarAngle = Math.PI * 0.92;

scene.add(new THREE.HemisphereLight(0xf4f5ff, 0x707b9b, 2.8));
scene.add(new THREE.AmbientLight(0xe7efff, 0.9));
const key = new THREE.DirectionalLight(0xfff3e6, 4.6);
key.position.set(0.8, 5.5, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0x9edfff, 3.4);
fill.position.set(-5, 3.4, 3.2);
scene.add(fill);
const frontFill = new THREE.DirectionalLight(0xffffff, 2.2);
frontFill.position.set(0, 2.8, 5.5);
scene.add(frontFill);
const rim = new THREE.DirectionalLight(0xcbbcff, 2.6);
rim.position.set(0.5, 5, -4.5);
scene.add(rim);

const floor = new THREE.Mesh(new THREE.CircleGeometry(4.7, 96), new THREE.MeshStandardMaterial({ color: 0x111b34, roughness: 0.48, metalness: 0.32 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.035;
scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.035, 96), new THREE.MeshBasicMaterial({ color: 0x56dbe8, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = -0.018;
scene.add(ring);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.445, 96), new THREE.MeshBasicMaterial({ color: 0xa47aff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
ring2.rotation.x = -Math.PI / 2;
ring2.position.y = -0.025;
scene.add(ring2);
const grid = new THREE.GridHelper(16, 34, 0x36496c, 0x1d2c47);
grid.position.y = -0.025;
grid.material.transparent = true;
grid.material.opacity = 0.28;
scene.add(grid);

const anchor = new THREE.Group();
scene.add(anchor);
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));
let currentVrm = null;
let activeKey = null;
let currentMorphs = [];
let frameClock = new THREE.Clock();
let autoRotate = true;
let targetYaw = 0;
let idlePhase = 0;
let currentExpression = 'neutral';
let errorMessage = '';

function resize() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

function resetMorphs() {
  currentMorphs.forEach(({ mesh, index }) => { mesh.morphTargetInfluences[index] = 0; });
  if (currentVrm?.expressionManager) {
    const presets = ['neutral', 'angry', 'joy', 'sorrow', 'fun', 'unknown', 'a', 'i', 'u', 'e', 'o', 'blink', 'blink_l', 'blink_r'];
    for (const key of presets) {
      try { currentVrm.expressionManager.setValue(key, 0); } catch (_) {}
    }
  }
}
function morphToken(token, amount = 1) {
  const key = token.toLowerCase();
  currentMorphs.forEach((item) => {
    if (item.name.toLowerCase().includes(key)) item.mesh.morphTargetInfluences[item.index] = amount;
  });
}
function setExpression(name) {
  if (!currentVrm) return;
  resetMorphs();
  const managerMap = { neutral: 'neutral', happy: 'joy', angry: 'angry', sad: 'sorrow', surprised: 'unknown', blink: 'blink' };
  const preset = managerMap[name];
  if (currentVrm.expressionManager && preset) {
    try { currentVrm.expressionManager.setValue(preset, 1); } catch (_) {}
  } else {
    const fallback = {
      happy: ['Fcl_ALL_Joy', 'Fcl_EYE_Joy', 'Fcl_MTH_Joy'],
      angry: ['Fcl_ALL_Angry', 'Fcl_BRW_Angry', 'Fcl_EYE_Angry', 'Fcl_MTH_Angry'],
      sad: ['Fcl_ALL_Sorrow', 'Fcl_BRW_Sorrow', 'Fcl_EYE_Sorrow', 'Fcl_MTH_Sorrow'],
      surprised: ['Fcl_ALL_Surprised', 'Fcl_EYE_Surprised', 'Fcl_MTH_Surprised'],
      blink: ['Fcl_EYE_Close']
    };
    for (const token of fallback[name] || []) morphToken(token, 1);
  }
  currentExpression = name;
  $('expression-indicator').textContent = name.toUpperCase();
  window.ZERO_TRACE_DEBUG = { ...window.ZERO_TRACE_DEBUG, expression: name };
  document.querySelectorAll('.expression-button').forEach((button) => button.classList.toggle('active', button.dataset.expression === name));
}
function setViseme(letter) {
  if (!currentVrm) return;
  resetMorphs();
  morphToken('Fcl_MTH_' + letter, 1);
  currentExpression = 'viseme ' + letter;
  if (currentVrm.expressionManager) {
    const preset = letter.toLowerCase();
    try { currentVrm.expressionManager.setValue(preset, 1); } catch (_) {}
  } else {
    morphToken('Fcl_MTH_' + letter, 1);
  }
  window.ZERO_TRACE_DEBUG = { ...window.ZERO_TRACE_DEBUG, expression: currentExpression };
  $('expression-indicator').textContent = ('MOUTH ' + letter).toUpperCase();
  document.querySelectorAll('.expression-button').forEach((button) => button.classList.remove('active'));
}

function updateSpecs(vrm) {
  const bones = new Set();
  const materials = new Set();
  let meshes = 0;
  let morphCount = 0;
  currentMorphs = [];
  vrm.scene.traverse((object) => {
    if (object.isBone) bones.add(object);
    if (object.isSkinnedMesh || object.isMesh) {
      meshes += 1;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.filter(Boolean).forEach((material) => materials.add(material));
      if (object.morphTargetDictionary && object.morphTargetInfluences) {
        for (const [name, index] of Object.entries(object.morphTargetDictionary)) {
          currentMorphs.push({ mesh: object, name, index });
        }
        morphCount += Object.keys(object.morphTargetDictionary).length;
      }
    }
  });
  $('spec-bones').textContent = String(bones.size || '—');
  $('spec-meshes').textContent = String(meshes);
  $('spec-morphs').textContent = String(morphCount);
  $('spec-materials').textContent = String(materials.size);
}

async function ensureModelPayload(key) {
  if (window.ZERO_TRACE_VRM_DATA?.[key]) return window.ZERO_TRACE_VRM_DATA[key];
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './models-data/' + key + '.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load the embedded local VRM payload for ' + key + '.'));
    document.head.appendChild(script);
  });
  const payload = window.ZERO_TRACE_VRM_DATA?.[key];
  if (!payload) throw new Error('Embedded local VRM payload did not register: ' + key);
  return payload;
}
function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let offset = 0; offset < binary.length; offset += 1) bytes[offset] = binary.charCodeAt(offset);
  return bytes.buffer;
}

async function loadModel(key) {
  const def = MODELS[key];
  if (!def) return;
  activeKey = key;
  window.ZERO_TRACE_DEBUG = { model: key, status: 'loading', vrmLoaded: false };
  document.querySelectorAll('.model-choice').forEach((button) => button.classList.toggle('active', button.dataset.model === key));
  $('loading-panel').classList.remove('hidden');
  $('loading-title').textContent = 'Loading ' + def.name;
  $('loading-detail').textContent = 'Importing the original local VRM rig and materials…';
  $('stage-error').hidden = true;
  $('model-status').textContent = 'IMPORTING VRM…';
  try {
    const base64 = await ensureModelPayload(def.payload);
    $('loading-detail').textContent = 'Parsing the embedded VRM binary locally…';
    const binary = base64ToArrayBuffer(base64);
    const gltf = await new Promise((resolve, reject) => loader.parse(binary, '', resolve, reject));
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('This file did not produce a VRM runtime. Check the local VRM loader bundle.');
    if (currentVrm) {
      anchor.remove(currentVrm.scene);
      try { VRMUtils.deepDispose(currentVrm.scene); } catch (_) {}
      currentVrm = null;
    }
    if (gltf.userData.vrm) {
      if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(vrm);
    }
    vrm.scene.traverse((object) => {
      if (object.isMesh) {
        object.frustumCulled = false;
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((material) => {
            material.side = THREE.DoubleSide;
            // GLTFLoader normally assigns SRGB to base-colour textures. Set it
            // explicitly for VRM0 MToon materials too, so Firefox/software GL
            // cannot display a valid sRGB albedo as an unexpectedly dark map.
            for (const texture of [material.map, material.emissiveMap, material.matcapMap]) {
              if (texture && texture.isTexture) {
                texture.colorSpace = THREE.SRGBColorSpace;
                texture.needsUpdate = true;
              }
            }
            if (material.roughness !== undefined) material.roughness = Math.max(material.roughness, 0.58);
            material.needsUpdate = true;
          });
        }
      }
    });
    const box = new THREE.Box3().setFromObject(vrm.scene);
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(0.1, size.y);
    const center = box.getCenter(new THREE.Vector3());
    vrm.scene.scale.setScalar(2.72 / height);
    vrm.scene.position.set(-center.x * (2.72 / height), -box.min.y * (2.72 / height), -center.z * (2.72 / height));
    anchor.add(vrm.scene);
    currentVrm = vrm;
    updateSpecs(vrm);
    setExpression('neutral');
    $('asset-name').textContent = def.name;
    $('hash-short').textContent = 'SHA-256 ' + def.hash.slice(0, 12).toUpperCase();
    $('model-status').textContent = 'VRM LOADED';
    $('loading-detail').textContent = 'Rig, materials and facial blendshapes loaded locally.';
    $('loading-panel').classList.add('hidden');
    resetView();
    window.ZERO_TRACE_DEBUG = { model: key, name: def.name, morphs: currentMorphs.length, bones: $('spec-bones').textContent, vrmLoaded: true, status: 'ready' };
  } catch (error) {
    console.error(error);
    $('loading-panel').classList.add('hidden');
    $('model-status').textContent = 'MODEL LOAD ERROR';
    $('stage-error').textContent = 'The local VRM could not load: ' + (error?.message || String(error));
    $('stage-error').hidden = false;
    window.ZERO_TRACE_DEBUG = { model: key, vrmLoaded: false, status: 'failed', error: String(error) };
  }
}
function resetView() {
  controls.target.set(0, 1.35, 0);
  camera.position.set(0, 1.68, 5.85);
  controls.minDistance = 0.75;
  controls.maxDistance = 8.5;
  controls.update();
}
function faceView() {
  controls.target.set(0, 1.9, 0);
  camera.position.set(0, 1.95, 1.9);
  controls.minDistance = 0.45;
  controls.maxDistance = 8.5;
  controls.update();
}

document.querySelectorAll('.model-choice').forEach((button) => button.addEventListener('click', () => loadModel(button.dataset.model)));
document.querySelectorAll('.expression-button').forEach((button) => button.addEventListener('click', () => setExpression(button.dataset.expression)));
document.querySelectorAll('[data-viseme]').forEach((button) => button.addEventListener('click', () => setViseme(button.dataset.viseme)));
$('view-full').addEventListener('click', () => {
  $('view-full').classList.add('active'); $('view-face').classList.remove('active'); resetView();
});
$('view-face').addEventListener('click', () => {
  $('view-face').classList.add('active'); $('view-full').classList.remove('active'); faceView();
});
$('auto-rotate').addEventListener('click', () => {
  autoRotate = !autoRotate;
  $('auto-rotate').classList.toggle('active', autoRotate);
  $('auto-rotate').setAttribute('aria-pressed', String(autoRotate));
  $('auto-rotate').innerHTML = 'AUTO ROTATE <span>' + (autoRotate ? 'ON' : 'OFF') + '</span>';
});

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(frameClock.getDelta(), 0.05);
  idlePhase += delta;
  if (currentVrm) {
    currentVrm.update(delta);
    if (autoRotate) anchor.rotation.y += delta * 0.16;
    anchor.position.y = Math.sin(idlePhase * 1.2) * 0.018;
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();
loadModel('kael');
