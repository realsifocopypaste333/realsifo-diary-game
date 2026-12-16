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
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 0.92;

const scene = new THREE.Scene();
const sceneMode = document.body.dataset.mode === 'scene';
// Keep the WebGL canvas transparent so the responsive CSS studio backdrop can show through.
scene.background = null;
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
camera.position.set(0, 1.68, 5.85);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.target.set(0, 1.35, 0);
controls.minDistance = 0.85;
controls.maxDistance = 8.5;
controls.maxPolarAngle = Math.PI * 0.92;

scene.add(new THREE.HemisphereLight(0xf4f5ff, 0x68748d, 0.68));
const key = new THREE.DirectionalLight(0xfff2e7, Math.PI * 0.92);
key.position.set(2.4, 4.0, 4.2).normalize();
scene.add(key);
const fill = new THREE.DirectionalLight(0x9ddcff, Math.PI * 0.28);
fill.position.set(-3.4, 2.2, 2.6).normalize();
scene.add(fill);
const rim = new THREE.DirectionalLight(0xb8a8ff, Math.PI * 0.42);
rim.position.set(-1.2, 3.2, -3.4).normalize();
scene.add(rim);

const floor = new THREE.Mesh(new THREE.CircleGeometry(4.7, 96), new THREE.MeshStandardMaterial({ color: 0x1a2742, roughness: 0.72, metalness: 0.12 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.035;
scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.035, 96), new THREE.MeshBasicMaterial({ color: 0x56dbe8, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = -0.018;
ring.material.opacity = 0.76;
scene.add(ring);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.445, 96), new THREE.MeshBasicMaterial({ color: 0xa47aff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
ring2.rotation.x = -Math.PI / 2;
ring2.position.y = -0.025;
ring2.material.opacity = 0.34;
scene.add(ring2);
const grid = new THREE.GridHelper(16, 34, 0x36496c, 0x1d2c47);
grid.position.y = -0.025;
grid.material.transparent = true;
grid.material.opacity = 0.18;
scene.add(grid);

if (sceneMode) {
  // Original stylized 3D home-studio blockout; not a final production location.
  floor.material.color.setHex(0x473b38);
  floor.material.roughness = 0.94;
  floor.material.metalness = 0.02;
  ring.visible = false; ring2.visible = false; grid.visible = false;
  camera.fov = 37; camera.updateProjectionMatrix();
  const room = new THREE.Group();
  const mat = (color, roughness = 0.78, metalness = 0.02) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const wall = mat(0x26364a,0.95), wood = mat(0x674c3d,0.84), dark = mat(0x111b2a,0.62,0.12), metal = mat(0x647187,0.42,0.58), frame = mat(0x8295a8,0.65,0.18);
  const screen = new THREE.MeshBasicMaterial({color:0x143d5d}), cyan = new THREE.MeshBasicMaterial({color:0x53d6e8}), warm = new THREE.MeshBasicMaterial({color:0xf3b875});
  const box = (x,y,z,w,h,d,material) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);room.add(m);return m; };
  box(0,2.15,-2.65,10,4.3,0.16,wall);
  box(-2.05,2.26,-2.535,1.95,1.42,0.035,screen);
  for(const [x,y,w,h,d,material] of [
    [-2.05,2.98,2.04,.06,.08,frame],[-2.05,1.54,2.04,.06,.08,frame],[-3.06,2.26,.06,1.48,.08,frame],[-1.04,2.26,.06,1.48,.08,frame],
    [-2.05,2.26,.035,1.38,.04,frame],[-2.05,2.26,1.96,.035,.04,frame],
    [-2.72,2.58,.11,.035,.02,cyan],[-2.32,2.08,.17,.035,.02,cyan],[-1.62,2.72,.10,.035,.02,cyan],[-1.34,1.92,.13,.035,.02,cyan]
  ]) box(x,y,-2.47,w,h,d,material);
  box(-1.22,.88,-.1,2.55,.13,.94,wood);
  for(const x of [-2.28,-.18]) box(x,.43,-.08,.12,.86,.16,dark);
  box(-1.38,1.48,-.52,1.05,.68,.09,dark);
  box(-1.38,1.48,-.463,.94,.56,.018,screen);
  for(let i=0;i<5;i++) box(-1.69+(i%2)*.08,1.66-i*.072,-.448,.47+(i%2)*.12,.018,.008,i===0?warm:cyan);
  box(-1.38,1.10,-.5,.24,.18,.08,metal);
  box(-.12,1.015,.12,.19,.035,.31,dark);
  box(-.12,1.038,.12,.155,.009,.27,screen);
  box(-.12,1.045,.225,.05,.01,.018,warm);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.15,.18,.045,24),metal);base.position.set(-2.2,.98,-.28);room.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.024,.032,.55,16),metal);stem.position.set(-2.2,1.27,-.28);stem.rotation.z=-.16;room.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.10,.24,.20,24,1,true),warm);shade.position.set(-2.25,1.56,-.28);shade.rotation.z=-.18;room.add(shade);
  const lampLight = new THREE.PointLight(0xffc58f,2.3,5.5);lampLight.position.set(-2.24,1.5,.05);room.add(lampLight);
  const monitorLight = new THREE.PointLight(0x70cfff,1.6,4.5);monitorLight.position.set(-1.35,1.55,.2);room.add(monitorLight);
  scene.add(room);
}

const anchor = new THREE.Group();
scene.add(anchor);
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));
let currentVrm = null;
let activeKey = null;
let currentMorphs = [];
let frameClock = new THREE.Clock();
let autoRotate = !sceneMode;
let targetYaw = 0;
let idlePhase = 0;
let currentExpression = 'neutral';
let errorMessage = '';
let currentModelFrame = {
  center: new THREE.Vector3(0, 1.35, 0),
  size: new THREE.Vector3(1.6, 2.72, 0.6),
  faceTarget: new THREE.Vector3(0, 1.95, 0),
  distance: 5.6
};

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


function measureArmDrop(vrm, side) {
  const shoulder = vrm.humanoid?.getRawBoneNode(side + 'Shoulder');
  const hand = vrm.humanoid?.getRawBoneNode(side + 'Hand');
  if (!shoulder || !hand) return null;
  vrm.scene.updateMatrixWorld(true);
  const shoulderPosition = shoulder.getWorldPosition(new THREE.Vector3());
  const handPosition = hand.getWorldPosition(new THREE.Vector3());
  return shoulderPosition.y - handPosition.y;
}

// The source VRMs are authored in a T-pose. Apply a presentation-only relaxed
// arm pose through three-vrm's normalized humanoid rig; source bytes stay intact.
function applyCandidateShowcasePose(vrm) {
  const humanoid = vrm.humanoid;
  if (!humanoid?.getNormalizedBoneNode || !humanoid?.getRawBoneNode) {
    return { applied: false, reason: 'Humanoid bone API unavailable' };
  }
  const nodes = {
    leftShoulder: humanoid.getNormalizedBoneNode('leftShoulder'),
    leftUpperArm: humanoid.getNormalizedBoneNode('leftUpperArm'),
    leftLowerArm: humanoid.getNormalizedBoneNode('leftLowerArm'),
    rightShoulder: humanoid.getNormalizedBoneNode('rightShoulder'),
    rightUpperArm: humanoid.getNormalizedBoneNode('rightUpperArm'),
    rightLowerArm: humanoid.getNormalizedBoneNode('rightLowerArm')
  };
  if (!nodes.leftUpperArm || !nodes.leftLowerArm || !nodes.rightUpperArm || !nodes.rightLowerArm) {
    return { applied: false, reason: 'Required upper-arm or lower-arm bone is missing' };
  }

  const signs = { left: -1, right: 1 };
  const setSide = (side, sign) => {
    const shoulder = nodes[side + 'Shoulder'];
    const upper = nodes[side + 'UpperArm'];
    const lower = nodes[side + 'LowerArm'];
    if (shoulder) shoulder.rotation.z = sign * 0.045;
    upper.rotation.z = sign * 0.68;
    lower.rotation.z = sign * 0.22;
  };

  setSide('left', signs.left);
  setSide('right', signs.right);
  humanoid.update();
  vrm.scene.updateMatrixWorld(true);

  // VRM coordinate conventions differ between source models. Verify each side
  // from the actual raw shoulder/hand world positions and invert only if needed.
  for (const side of ['left', 'right']) {
    let drop = measureArmDrop(vrm, side);
    if (drop !== null && drop < 0.035) {
      signs[side] *= -1;
      setSide(side, signs[side]);
      humanoid.update();
      vrm.scene.updateMatrixWorld(true);
      drop = measureArmDrop(vrm, side);
    }
  }

  return {
    applied: true,
    style: 'relaxed-editorial',
    leftSign: signs.left,
    rightSign: signs.right,
    leftUpperArmRadians: signs.left * 0.68,
    rightUpperArmRadians: signs.right * 0.68
  };
}

function getFrameMetrics() {
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const verticalSpan = 2 * currentModelFrame.distance * tangent;
  const horizontalSpan = verticalSpan * Math.max(0.01, camera.aspect);
  return {
    heightFraction: currentModelFrame.size.y / verticalSpan,
    widthFraction: currentModelFrame.size.x / horizontalSpan,
    distance: currentModelFrame.distance
  };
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
    if (gltf.userData.vrm && vrm.meta?.metaVersion === '0') {
      VRMUtils.rotateVRM0(vrm);
    }
    // Preserve authored material culling, texture colour space and MToon values.
    vrm.scene.traverse((object) => {
      if (object.isMesh) object.frustumCulled = false;
    });

    const poseAudit = applyCandidateShowcasePose(vrm);
    vrm.scene.updateMatrixWorld(true);
    const sourceBox = new THREE.Box3().setFromObject(vrm.scene);
    const sourceSize = sourceBox.getSize(new THREE.Vector3());
    const sourceHeight = Math.max(0.1, sourceSize.y);
    const sourceCenter = sourceBox.getCenter(new THREE.Vector3());
    const modelScale = 2.72 / sourceHeight;
    vrm.scene.scale.setScalar(modelScale);
    vrm.scene.position.set(
      -sourceCenter.x * modelScale,
      -sourceBox.min.y * modelScale,
      -sourceCenter.z * modelScale
    );
    anchor.rotation.set(0, 0, 0);
    anchor.position.set(sceneMode ? 0.92 : 0, 0, 0);
    anchor.add(vrm.scene);
    vrm.scene.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(vrm.scene);
    currentModelFrame = {
      center: finalBox.getCenter(new THREE.Vector3()),
      size: finalBox.getSize(new THREE.Vector3()),
      faceTarget: new THREE.Vector3(),
      distance: 5.6
    };
    const headNode = vrm.humanoid?.getRawBoneNode('head');
    if (headNode) {
      headNode.getWorldPosition(currentModelFrame.faceTarget);
      currentModelFrame.faceTarget.y += currentModelFrame.size.y * 0.035;
    } else {
      currentModelFrame.faceTarget.copy(currentModelFrame.center);
      currentModelFrame.faceTarget.y += currentModelFrame.size.y * 0.22;
    }
    poseAudit.leftDropMeters = measureArmDrop(vrm, 'left');
    poseAudit.rightDropMeters = measureArmDrop(vrm, 'right');
    poseAudit.applied = Boolean(
      poseAudit.applied &&
      poseAudit.leftDropMeters !== null && poseAudit.leftDropMeters > 0.08 &&
      poseAudit.rightDropMeters !== null && poseAudit.rightDropMeters > 0.08
    );
    currentVrm = vrm;
    updateSpecs(vrm);
    setExpression('neutral');
    $('asset-name').textContent = def.name;
    $('hash-short').textContent = 'SHA-256 ' + def.hash.slice(0, 12).toUpperCase();
    $('model-status').textContent = 'VRM LOADED';
    $('loading-detail').textContent = 'Rig, materials and facial blendshapes loaded locally.';
    $('loading-panel').classList.add('hidden');
    resetView();
    window.ZERO_TRACE_DEBUG = {
      ...window.ZERO_TRACE_DEBUG,
      model: key,
      name: def.name,
      morphs: currentMorphs.length,
      bones: $('spec-bones').textContent,
      vrmLoaded: true,
      status: 'ready',
      pose: poseAudit,
      frame: getFrameMetrics(),
      view: 'full'
    };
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
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const verticalFit = (currentModelFrame.size.y * 0.5) / tangent;
  const horizontalFit = (currentModelFrame.size.x * 0.5) / (tangent * Math.max(0.2, camera.aspect));
  currentModelFrame.distance = Math.max(verticalFit, horizontalFit) * 1.16;
  controls.target.copy(currentModelFrame.center);
  controls.target.y += currentModelFrame.size.y * 0.018;
  camera.position.set(
    currentModelFrame.center.x,
    controls.target.y + currentModelFrame.size.y * 0.025,
    currentModelFrame.center.z + currentModelFrame.distance
  );
  controls.minDistance = Math.max(0.55, currentModelFrame.distance * 0.18);
  controls.maxDistance = currentModelFrame.distance * 2.2;
  controls.update();
  window.ZERO_TRACE_DEBUG = { ...window.ZERO_TRACE_DEBUG, view: 'full', frame: getFrameMetrics() };
}
function faceView() {
  controls.target.copy(currentModelFrame.faceTarget);
  const distance = Math.max(1.15, currentModelFrame.size.y * 0.58);
  camera.position.set(
    currentModelFrame.faceTarget.x,
    currentModelFrame.faceTarget.y + currentModelFrame.size.y * 0.015,
    currentModelFrame.faceTarget.z + distance
  );
  controls.minDistance = Math.max(0.4, distance * 0.35);
  controls.maxDistance = distance * 2.8;
  controls.update();
  window.ZERO_TRACE_DEBUG = { ...window.ZERO_TRACE_DEBUG, view: 'face' };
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
