import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "babylon-vrm-loader";
import "./menu.css";
import { MenuMusic } from "./music.js";

const canvas = document.querySelector("#world");
const renderStatus = document.querySelector("#render-status");
const toast = document.querySelector("#toast");
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, antialias: true, adaptToDeviceRatio: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.37, 0.64, 0.9, 1);
scene.ambientColor = new BABYLON.Color3(0.46, 0.5, 0.62);
scene.metadata = scene.metadata || {};
scene.metadata.vrmManagers = scene.metadata.vrmManagers || [];

const camera = new BABYLON.ArcRotateCamera("campus-camera", -Math.PI / 2, 1.31, 32, new BABYLON.Vector3(0, 4.7, 1.6), scene);
camera.fov = 0.78;
camera.lowerRadiusLimit = 21;
camera.upperRadiusLimit = 29;
camera.radius = 25.5;
camera.lowerBetaLimit = 1.05;
camera.upperBetaLimit = 1.48;
camera.attachControl(canvas, true);
camera.inputs.clear();

const hemi = new BABYLON.HemisphericLight("sky-fill", new BABYLON.Vector3(0, 1, 0), scene);
hemi.intensity = 0.88;
hemi.groundColor = new BABYLON.Color3(0.25, 0.23, 0.38);
const sun = new BABYLON.DirectionalLight("morning-sun", new BABYLON.Vector3(-0.42, -1, 0.34), scene);
sun.position = new BABYLON.Vector3(-12, 20, -14);
sun.intensity = 1.15;

function material(name, color, options = {}) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = BABYLON.Color3.FromHexString(color);
  mat.specularColor = new BABYLON.Color3(0.24, 0.3, 0.4);
  mat.specularPower = 48;
  if (options.emissive) mat.emissiveColor = BABYLON.Color3.FromHexString(options.emissive);
  if (options.alpha !== undefined) mat.alpha = options.alpha;
  return mat;
}
const mats = {
  wall: material("warm-campus-plaster", "#e8eaf4"),
  roof: material("blue-roof", "#344e79"),
  glass: material("blue-glass", "#5d91bd"),
  glassLight: material("sunlit-glass", "#a8d7ef"),
  trim: material("white-trim", "#f7f6f2"),
  dark: material("navy-metal", "#233c63"),
  paving: material("courtyard-stone", "#a9bbd0"),
  grass: material("campus-grass", "#668d72"),
  bark: material("sakura-bark", "#624b55"),
  blossomA: material("sakura-pink", "#f7a6ce"),
  blossomB: material("sakura-light", "#ffd0e5"),
  blossomC: material("sakura-white", "#fff0f8"),
  petal: material("falling-petal", "#ffc4df", { alpha: 0.82, emissive: "#3e172b" })
};
function box(name, x, y, z, w, h, d, mat) {
  const mesh = BABYLON.MeshBuilder.CreateBox(name, { width:w, height:h, depth:d }, scene);
  mesh.position.set(x,y,z);
  mesh.material = mat;
  return mesh;
}
function cylinder(name, x, y, z, diameter, height, mat, segments = 24) {
  const mesh = BABYLON.MeshBuilder.CreateCylinder(name, { diameter, height, tessellation:segments }, scene);
  mesh.position.set(x,y,z);
  mesh.material = mat;
  return mesh;
}
function sphere(name, x, y, z, diameter, mat, sx=1, sy=1, sz=1) {
  const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter, segments:12 }, scene);
  mesh.position.set(x,y,z);
  mesh.scaling.set(sx,sy,sz);
  mesh.material = mat;
  return mesh;
}
function makeTextTexture(name, text, width, height, fontSize, color, bg) {
  const texture = new BABYLON.DynamicTexture(name, { width, height }, scene, false);
  const ctx = texture.getContext();
  ctx.fillStyle = bg; ctx.fillRect(0,0,width,height);
  ctx.font = "800 " + fontSize + "px Segoe UI, Arial";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.shadowColor = "rgba(25,55,105,.55)"; ctx.shadowBlur = 7;
  ctx.fillText(text,width/2,height/2); texture.update();
  return texture;
}
function createCampus() {
  const ground = BABYLON.MeshBuilder.CreateGround("campus-courtyard", { width:70, height:58, subdivisions:2 }, scene);
  ground.position.z = 5; ground.material = mats.paving;
  const lawn = BABYLON.MeshBuilder.CreateGround("front-lawn", { width:70, height:20 }, scene);
  lawn.position.set(0,-0.025,-15); lawn.material = mats.grass;

  box("school-main-wing",0,5.5,10,25,9.8,3.6,mats.wall);
  box("school-left-wing",-13.2,4.55,10.2,4.2,7.9,3.4,mats.wall);
  box("school-right-wing",13.2,4.55,10.2,4.2,7.9,3.4,mats.wall);
  box("school-front-balcony",0,8.2,7.95,27,.28,.34,mats.trim);
  box("school-roof-edge",0,10.55,10,26,.35,4.1,mats.roof);

  for (let floor=0; floor<3; floor++) {
    const y = 2.05 + floor*2.68;
    for (let col=-5; col<=5; col++) {
      const x = col*2.1;
      box("campus-window-"+floor+"-"+col,x,y,8.12,1.48,1.56,.12,(col+floor)%3===0?mats.glassLight:mats.glass);
      box("window-sill-"+floor+"-"+col,x,y-.86,8.03,1.63,.12,.26,mats.trim);
      box("window-mullion-v-"+floor+"-"+col,x,y,7.99,.055,1.56,.06,mats.trim);
    }
  }
  for (const x of [-13.2,13.2]) for (let floor=0; floor<3; floor++) for (let col=-1; col<=1; col++) {
    box("wing-window-"+x+"-"+floor+"-"+col,x+col*1.25,1.9+floor*2.5,8.4,.85,1.35,.1,mats.glass);
  }

  box("clock-tower",5.2,12.1,10.1,4.5,6.4,4.4,mats.wall);
  const roof = BABYLON.MeshBuilder.CreateCylinder("tower-hip-roof",{diameterTop:.25,diameterBottom:5.5,height:2.2,tessellation:4},scene);
  roof.position.set(5.2,16.35,10.1); roof.rotation.y=Math.PI/4; roof.material=mats.roof;
  box("tower-clock-frame",5.2,13.4,7.79,2.5,2.5,.18,mats.trim);
  const face = BABYLON.MeshBuilder.CreateDisc("tower-clock-face",{radius:1.05,tessellation:48},scene);
  face.position.set(5.2,13.4,7.66); face.material=material("clock-face","#f9fbff");
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const mark=box("clock-mark-"+i,5.2+Math.sin(a)*.83,13.4+Math.cos(a)*.83,7.61,.045,.16,.035,mats.dark);
    mark.rotation.z=-a;
  }
  const hour=box("clock-hour-hand",5.2,13.53,7.56,.07,.58,.035,mats.dark); hour.rotation.z=-.45;
  const minute=box("clock-minute-hand",5.36,13.4,7.55,.58,.055,.035,mats.dark); minute.rotation.z=.08;
  const sign=box("komputek-sign",0,8.88,7.67,8.1,.95,.22,mats.dark);
  const signMat=new BABYLON.StandardMaterial("school-sign-material",scene);
  signMat.diffuseTexture=makeTextTexture("school-sign-text","KOMPUTEK SCHOOL",1024,180,94,"#f4fbff","#203e70");
  sign.material=signMat;

  box("school-entrance",-1.2,1.6,7.7,4.1,3.2,.6,mats.roof);
  box("entrance-glass",-1.2,1.8,7.32,2.8,2.7,.08,mats.glassLight);
  for(let step=0;step<4;step++) box("entrance-step-"+step,-1.2,.2+step*.18,5.7+step*.4,5.4,.16,.85,mats.trim);
  for(const side of [-1,1]) box("portico-column-"+side,-1.2+side*2.35,2.8,6.95,.26,5.4,.26,mats.trim);

  const trees=[[-17,0,-2,1.25],[-13.8,0,3.7,.9],[17,0,-1.2,1.25],[14.5,0,4.2,.92],[-21,0,11,1.1],[21,0,10,1.1]];
  trees.forEach((p,index)=>{
    const [x,y,z,s]=p;
    const trunk=cylinder("sakura-trunk-"+index,x,y+2.6*s,z,.62*s,5.3*s,mats.bark,10);
    trunk.rotation.z=index%2?-.08:.1;
    for(let branch=0;branch<3;branch++){
      const limb=cylinder("sakura-branch-"+index+"-"+branch,x+(branch-1)*.55*s,y+4.1*s,z,.2*s,2.6*s,mats.bark,8);
      limb.rotation.z=(branch-1)*.5;
    }
    for(let cluster=0;cluster<18;cluster++){
      const a=cluster*2.399, radius=(1.1+(cluster%4)*.27)*s;
      sphere("sakura-crown-"+index+"-"+cluster,x+Math.cos(a)*radius,y+(4.8+(cluster%5)*.34)*s,z+Math.sin(a)*radius*.7,(1.45+(cluster%3)*.25)*s,cluster%3===0?mats.blossomC:(cluster%2?mats.blossomA:mats.blossomB),1.15,.84,1.08);
    }
  });
  for(const x of [-10.5,10.5]){
    box("sakura-planter-"+x,x,.35,-1.8,4.2,.7,1.4,mats.dark);
    for(let i=0;i<5;i++) sphere("planter-bloom-"+x+"-"+i,x-1.4+i*.7,.95,-1.8,.75,mats.blossomA,1.2,.6,1.1);
  }
}
createCampus();

function createPetals(){
  const result=[];
  for(let i=0;i<52;i++){
    const mesh=BABYLON.MeshBuilder.CreatePlane("falling-sakura-"+i,{width:.12+(i%3)*.035,height:.22+(i%4)*.035,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
    mesh.material=mats.petal;
    mesh.position.set(((i*17)%32)-16,1+((i*11)%15),((i*13)%26)-9);
    mesh.rotation.set(i*.37,i*.22,i*.73);
    result.push({mesh,phase:i*.91,speed:.45+(i%7)*.08});
  }
  return result;
}
const petals=createPetals();

const roster = [
  {id:"shila",name:"Shila",x:-8.2,targetHeight:6.6,role:"LEAD VOCAL"},
  {id:"realsifo",name:"Realsifo",x:-4.1,targetHeight:6.6,role:"TECH SUPPORT"},
  {id:"silvia",name:"Silvia",x:0,targetHeight:6.6,role:"SECURITY CLUB"},
  {id:"handoko",name:"Handoko",x:4.1,targetHeight:6.6,role:"CREATIVE LAB"},
  {id:"idol_penguin",name:"Idol Penguin",x:8.2,targetHeight:3.8,role:"OFFICIAL MASCOT"}
];
const avatarSlots = new Map();
const motionControllers = new Map();
let penguinMotion = null;
const menuButtons = [...document.querySelectorAll(".menu-button")];
const characterCards = [...document.querySelectorAll(".roster-card")];
const musicButton = document.querySelector("#music-toggle");
let selectedMenuIndex = 0;
let toastTimer = null;
let frameTime = 0;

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
  const key = menuButtons[selectedMenuIndex].dataset.menu;
  const messages = {
    "new-game":"NEW GAME selected. The menu and live 3D cast are ready.",
    "continue":"No local save exists in this title-menu demo yet.",
    "chapter":"Chapter 01 — The Signal",
    "gallery":"Gallery menu selected.",
    "settings":"Settings menu selected.",
    "credits":"IDOL PINGUIN · Babylon.js · CC0 preview avatars · original music",
    "exit":"Close this browser tab to exit the demo."
  };
  showToast(messages[key] || "Menu selected.");
}
menuButtons.forEach((button,index)=>button.addEventListener("click",()=>{
  selectMenu(index);
  activateMenu();
}));

function selectCharacter(id) {
  characterCards.forEach(card=>card.classList.toggle("selected",card.dataset.character===id));
  const character=roster.find(item=>item.id===id);
  if(character) showToast(character.name+" selected.");
}
characterCards.forEach(card=>card.addEventListener("click",()=>selectCharacter(card.dataset.character)));

function measureModelBounds(meshes) {
  const visibleMeshes = (meshes || []).filter(mesh=>mesh && mesh.getTotalVertices && mesh.getTotalVertices()>0);
  let minY = Infinity;
  let maxY = -Infinity;
  for(const mesh of visibleMeshes) {
    mesh.computeWorldMatrix(true);
    const bounds = mesh.getBoundingInfo().boundingBox;
    minY = Math.min(minY,bounds.minimumWorld.y);
    maxY = Math.max(maxY,bounds.maximumWorld.y);
  }
  if(!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY-minY<0.01) {
    throw new Error("The imported 3D model has no measurable geometry.");
  }
  return {minY,maxY,height:maxY-minY};
}

function attachModelToStage(id, rootNode, meshes, targetHeight, x, z, rotation=0) {
  if(!rootNode) throw new Error("The imported model has no root node.");
  const bounds = measureModelBounds(meshes);
  const slot = new BABYLON.TransformNode("stage-slot-"+id,scene);
  const scale = targetHeight/bounds.height;
  rootNode.parent = slot;
  slot.scaling.setAll(scale);
  const baseY = -bounds.minY*scale;
  slot.position.set(x,baseY,z);
  slot.rotation.y = rotation;
  slot.metadata = { characterId:id, idlePhase:roster.find(item=>item.id===id)?.x || 0, baseY };
  avatarSlots.set(id,slot);
  return slot;
}

function createHumanoidMotionController(id, manager) {
  const humanoid = manager.humanoidBone;
  const names = [
    "hips","spine","chest","upperChest","neck","head",
    "leftShoulder","rightShoulder","leftUpperArm","rightUpperArm",
    "leftLowerArm","rightLowerArm","leftHand","rightHand",
    "leftUpperLeg","rightUpperLeg","leftLowerLeg","rightLowerLeg",
    "leftFoot","rightFoot",
    "leftThumbProximal","leftIndexProximal","leftMiddleProximal","leftRingProximal","leftLittleProximal",
    "rightThumbProximal","rightIndexProximal","rightMiddleProximal","rightRingProximal","rightLittleProximal"
  ];
  const nodes = {};
  const baseRotations = {};
  for (const name of names) {
    try {
      const node = humanoid[name];
      if (!node) continue;
      if (!node.rotationQuaternion) {
        node.rotationQuaternion = BABYLON.Quaternion.FromEulerAngles(node.rotation.x,node.rotation.y,node.rotation.z);
      }
      nodes[name] = node;
      baseRotations[name] = node.rotationQuaternion.clone();
    } catch {
      // Some VRM avatars omit optional bones. Missing bones are skipped safely.
    }
  }
  if (!nodes.head || !nodes.hips || (!nodes.leftUpperArm && !nodes.rightUpperArm)) {
    throw new Error("VRM humanoid rig is missing required head, hip or arm bones.");
  }
  const blinkNames = (typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [])
    .filter(name => /blink/i.test(name));

  const waveSide = id === "silvia" || id === "handoko" ? "left" : "right";
  return {
    id,
    manager,
    nodes,
    baseRotations,
    blinkNames,
    waveSide,
    phase: ({shila:0,realsifo:4.4,silvia:8.8,handoko:13.2}[id] || 0),
    mode: "idle",
    update(time) {
      const cycle = 22;
      const t = (time + this.phase) % cycle;
      const section = Math.floor(t / 4);
      const local = t - section * 4;
      const mode = ["idle","wave","peace","cheer","dance"][section] || "idle";
      this.mode = mode;
      const edge = Math.min(1,local/0.42,(4-local)/0.42);
      const action = Math.max(0,edge);
      const beat = time * (mode === "dance" ? 8.2 : 3.0) + this.phase;
      const breathe = Math.sin(time * 2.05 + this.phase) * 0.025;
      const sway = Math.sin(time * 0.92 + this.phase) * 0.055;
      const pose = {};
      const put = (bone,x=0,y=0,z=0) => { pose[bone] = [x,y,z]; };
      put("hips",0,Math.sin(time*0.68+this.phase)*0.055,sway*.55);
      put("spine",breathe*.35,0,sway*.7);
      put("chest",breathe,0,Math.sin(time*1.15+this.phase)*0.025);
      put("upperChest",breathe*.6,0,0);
      put("neck",Math.sin(time*1.1+this.phase)*0.025,Math.sin(time*.73+this.phase)*.07,0);
      put("head",Math.sin(time*1.7+this.phase)*.035,Math.sin(time*.6+this.phase)*.12,Math.sin(time*.85+this.phase)*.045);
      put("leftShoulder",0,0,.025);
      put("rightShoulder",0,0,-.025);
      put("leftUpperArm",0,0,.04 + Math.sin(time*1.35+this.phase)*.025);
      put("rightUpperArm",0,0,-.04 - Math.sin(time*1.35+this.phase)*.025);
      put("leftLowerArm",0,0,.05);
      put("rightLowerArm",0,0,-.05);
      put("leftHand",0,0,0);
      put("rightHand",0,0,0);
      put("leftUpperLeg",Math.sin(time*.85+this.phase)*.018,0,0);
      put("rightUpperLeg",-Math.sin(time*.85+this.phase)*.018,0,0);
      put("leftLowerLeg",0,0,0);
      put("rightLowerLeg",0,0,0);

      const lift = this.waveSide === "right" ? "right" : "left";
      const other = lift === "right" ? "left" : "right";
      const liftSign = lift === "right" ? -1 : 1;
      if (mode === "wave") {
        put(lift+"Shoulder",0,0,liftSign*.20*action);
        put(lift+"UpperArm",-.18*action,.02*action,liftSign*1.28*action);
        put(lift+"LowerArm",-.62*action,0,liftSign*.12*action);
        put(lift+"Hand",0,0,Math.sin(beat*2.6)*.42*action);
        put(other+"UpperArm",0,0,(other==="right"?-.09:.09)*action);
      } else if (mode === "peace") {
        put(lift+"UpperArm",-.12*action,.02*action,liftSign*1.02*action);
        put(lift+"LowerArm",-.92*action,0,liftSign*.16*action);
        put(lift+"Hand",0,0,liftSign*.18*action);
        put(lift+"IndexProximal",0,0,-.04*action);
        put(lift+"MiddleProximal",0,0,-.04*action);
        put(lift+"RingProximal",0,0,.68*action);
        put(lift+"LittleProximal",0,0,.72*action);
        put(lift+"ThumbProximal",0,0,.24*action);
      } else if (mode === "cheer") {
        put("leftUpperArm",-.1*action,0,1.38*action);
        put("rightUpperArm",-.1*action,0,-1.38*action);
        put("leftLowerArm",-.35*action,0,.08*action);
        put("rightLowerArm",-.35*action,0,-.08*action);
        put("leftHand",0,0,.18*action);
        put("rightHand",0,0,-.18*action);
        put("hips",0,0,Math.sin(beat)*.055*action);
      } else if (mode === "dance") {
        const groove = Math.sin(beat);
        const counter = Math.sin(beat + Math.PI);
        put("hips",0,groove*.18*action,sway + groove*.075*action);
        put("spine",breathe*.35,0,counter*.095*action);
        put("chest",breathe,0,groove*.06*action);
        put("leftUpperArm",-.15*action,0,.58*action + groove*.52*action);
        put("rightUpperArm",-.15*action,0,-.58*action - counter*.52*action);
        put("leftLowerArm",-.32*action,0,.20*action);
        put("rightLowerArm",-.32*action,0,-.20*action);
        put("leftUpperLeg",counter*.20*action,0,.035*action);
        put("rightUpperLeg",groove*.20*action,0,-.035*action);
        put("leftLowerLeg",Math.max(0,groove)*.28*action,0,0);
        put("rightLowerLeg",Math.max(0,counter)*.28*action,0,0);
        put("head",Math.sin(time*1.7+this.phase)*.035,Math.sin(beat*.5)*.1,groove*.07*action);
      }

      for (const [name,node] of Object.entries(nodes)) {
        const [x,y,z] = pose[name] || [0,0,0];
        const base = baseRotations[name];
        const offset = BABYLON.Quaternion.FromEulerAngles(x,y,z);
        node.rotationQuaternion = base.multiply(offset);
      }

      if (blinkNames.length && time - Math.floor(time/3.7)*3.7 > 3.48) {
        for (const name of blinkNames) manager.morphing(name,Math.max(0,Math.sin((time%3.7-3.48)/.22*Math.PI)));
      } else if (blinkNames.length) {
        for (const name of blinkNames) manager.morphing(name,0);
      }
    }
  };
}

async function loadHumanoid(item) {
  const status = document.querySelector('[data-character="'+item.id+'"] .portrait-status');
  const portrait = document.querySelector('[data-character="'+item.id+'"] .portrait-image');
  status.textContent = "DOWNLOADING 3D…";
  if(item.thumbnail_file && portrait) {
    portrait.src = "./models/"+item.thumbnail_file;
    portrait.hidden = false;
  }
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", "./models/", item.file, scene);
  const managers = scene.metadata.vrmManagers || [];
  const manager = managers[managers.length-1];
  if(!manager || !manager.rootMesh) throw new Error("VRM loader did not create a VRM manager for "+item.file);
  const slotInfo = roster.find(row=>row.id===item.id);
  attachModelToStage(item.id,manager.rootMesh,imported.meshes,slotInfo.targetHeight,slotInfo.x,-3.2,Math.PI);
  if(Array.isArray(imported.animationGroups)) imported.animationGroups.forEach(group=>group.start(true));
  manager.update(engine.getDeltaTime());
  const motion = createHumanoidMotionController(item.id,manager);
  motionControllers.set(item.id,motion);
  status.textContent = "3D ANIMATED · IDLE";
  return manager;
}

async function loadPenguin(mascot) {
  const status = document.querySelector('[data-character="idol_penguin"] .portrait-status');
  status.textContent = "LOADING PENGUIN…";
  const imported = await BABYLON.SceneLoader.ImportMeshAsync("", "./models/", mascot.file, scene);
  const root = imported.transformNodes?.find(node=>node.name==="Idol Penguin Root")
    || imported.transformNodes?.[0]
    || imported.meshes.find(mesh=>!mesh.parent);
  if(!root) throw new Error("The custom Idol Penguin glTF has no root node.");
  const slot = attachModelToStage("idol_penguin",root,imported.meshes,3.8,8.2,-2.2,Math.PI);
  penguinMotion = {
    slot,
    left: imported.transformNodes?.find(node=>/Flipper Left/i.test(node.name)),
    right: imported.transformNodes?.find(node=>/Flipper Right/i.test(node.name)),
    phase: 0.7
  };
  status.textContent = "3D ANIMATED · FLAP";
}

async function autoLoadCharacters() {
  renderStatus.textContent = "AUTO LOADING 5 REAL 3D MODELS";
  try {
    const response = await fetch("./models/manifest.json",{cache:"no-store"});
    if(!response.ok) throw new Error("Local 3D model files are missing. Run npm start so the asset provisioner can download them.");
    const manifest = await response.json();
    const loadedManagers = [];
    for(const item of manifest.humanoids) {
      const status = document.querySelector('[data-character="'+item.id+'"] .portrait-status');
      try {
        const manager = await loadHumanoid(item);
        loadedManagers.push(manager);
      } catch(error) {
        status.textContent = "3D LOAD FAILED";
        console.error("Could not auto-load "+item.display_name+" preview model:",error);
        showToast("3D model "+item.display_name+" failed to load. Check the local assets folder.");
      }
    }
    try {
      await loadPenguin(manifest.mascot);
    } catch(error) {
      document.querySelector('[data-character="idol_penguin"] .portrait-status').textContent = "3D LOAD FAILED";
      console.error("Could not auto-load the custom penguin model:",error);
      showToast("Idol Penguin 3D model failed to load.");
    }
    const ready = avatarSlots.size;
    renderStatus.textContent = ready===5 ? "5/5 3D MODELS READY" : ready+"/5 3D MODELS READY · CHECK ASSETS";
    if(ready===5) showToast("Five 3D characters loaded into the Babylon.js stage.");
  } catch(error) {
    renderStatus.textContent = "3D ASSETS NOT FOUND";
    console.error("3D model provisioning is required:",error);
    showToast(error.message);
  }
}

const music = new MenuMusic((state)=>{
  if(!musicButton) return;
  const isMuted = state.includes("MUTED");
  const isPlaying = state.includes("ON");
  musicButton.textContent = isMuted ? "♫ MUSIC OFF" : (isPlaying ? "♫ MUSIC ON" : "♫ TAP FOR MUSIC");
  musicButton.setAttribute("aria-pressed",String(!isMuted));
  musicButton.title = state;
});
musicButton?.addEventListener("click",async()=>{
  const on = await music.toggle();
  musicButton.textContent = on ? "♫ MUSIC ON" : "♫ MUSIC OFF";
  musicButton.setAttribute("aria-pressed",String(on));
});
void music.init();

window.addEventListener("keydown",event=>{
  if(event.key==="ArrowDown"||event.key==="ArrowRight"){event.preventDefault();selectMenu(selectedMenuIndex+1);}
  else if(event.key==="ArrowUp"||event.key==="ArrowLeft"){event.preventDefault();selectMenu(selectedMenuIndex-1);}
  else if(event.key==="Enter"){event.preventDefault();activateMenu();}
  else if(event.key==="Escape"){toast.classList.remove("show");showToast("Main menu");}
});

let elapsed=0;
engine.runRenderLoop(()=>{
  const dt=Math.min(engine.getDeltaTime()/1000,.05); elapsed+=dt;
  petals.forEach(({mesh,phase,speed})=>{
    mesh.position.y-=dt*speed;
    mesh.position.x+=Math.sin(elapsed*.7+phase)*dt*.22;
    mesh.rotation.z+=dt*speed*.65;
    if(mesh.position.y<-.4){mesh.position.y=14+(phase%5);mesh.position.x=((phase*7)%32)-16;}
  });
  const managers=scene.metadata&&scene.metadata.vrmManagers?scene.metadata.vrmManagers:[];
  managers.forEach(manager=>{if(manager&&typeof manager.update==="function")manager.update(engine.getDeltaTime());});
  frameTime += dt;
  avatarSlots.forEach((slot,id)=>{
    const phase = roster.find(item=>item.id===id)?.x || 0;
    const amplitude = id==="idol_penguin" ? 0.10 : 0.035;
    slot.position.y = (slot.metadata?.baseY || 0) + Math.sin(frameTime*1.55 + phase)*amplitude;
    slot.rotation.y = Math.PI + Math.sin(frameTime*0.35 + phase)*0.035;
  });
  for (const [id,controller] of motionControllers) {
    controller.update(frameTime);
    const status = document.querySelector('[data-character="'+id+'"] .portrait-status');
    if (status) status.textContent = "3D · " + controller.mode.toUpperCase();
  }
  if (penguinMotion) {
    const flap = Math.sin(frameTime*5.7 + penguinMotion.phase);
    if (penguinMotion.left) penguinMotion.left.rotation.z = flap*.52;
    if (penguinMotion.right) penguinMotion.right.rotation.z = -flap*.52;
    penguinMotion.slot.rotation.y = Math.PI + Math.sin(frameTime*.7)*.08;
    const status = document.querySelector('[data-character="idol_penguin"] .portrait-status');
    if (status) status.textContent = "3D · FLAP / IDLE";
  }
  scene.render();
});
window.addEventListener("resize",()=>engine.resize());
renderStatus.textContent="BABYLON 3D READY · AUTO LOADING 5 MODELS";
showToast("Loading five 3D characters and the original anime title theme.");
void autoLoadCharacters();
window.addEventListener("pagehide",()=>music.destroy());
