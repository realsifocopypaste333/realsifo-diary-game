import * as BABYLON from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import "babylon-vrm-loader";
import "./menu.css";

const canvas = document.querySelector("#world");
const renderStatus = document.querySelector("#render-status");
const toast = document.querySelector("#toast");
const fileInput = document.querySelector("#vrm-file");
const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, antialias: true, adaptToDeviceRatio: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.37, 0.64, 0.9, 1);
scene.ambientColor = new BABYLON.Color3(0.46, 0.5, 0.62);
scene.metadata = scene.metadata || {};
scene.metadata.vrmManagers = scene.metadata.vrmManagers || [];

const camera = new BABYLON.ArcRotateCamera("campus-camera", -Math.PI / 2, 1.31, 32, new BABYLON.Vector3(0, 5.1, 2.5), scene);
camera.fov = 0.78;
camera.lowerRadiusLimit = 26;
camera.upperRadiusLimit = 38;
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

const roster=[
  {id:"shila",name:"Shila",x:-8,role:"LEAD VOCAL"},
  {id:"realsifo",name:"Realsifo",x:-4,role:"TECH SUPPORT"},
  {id:"silvia",name:"Silvia",x:0,role:"SECURITY CLUB"},
  {id:"handoko",name:"Handoko",x:4,role:"CREATIVE LAB"},
  {id:"idol_penguin",name:"Idol Penguin",x:8,role:"OFFICIAL MASCOT"}
];
const avatarRoots=new Map();
const menuButtons=[...document.querySelectorAll(".menu-button")];
const characterCards=[...document.querySelectorAll(".roster-card")];
let selectedMenuIndex=0;
let toastTimer=null;

function showToast(message){
  toast.textContent=message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove("show"),3000);
}
function selectMenu(index){
  selectedMenuIndex=(index+menuButtons.length)%menuButtons.length;
  menuButtons.forEach((button,i)=>button.classList.toggle("active",i===selectedMenuIndex));
}
function activateMenu(){
  const key=menuButtons[selectedMenuIndex].dataset.menu;
  const messages={
    "new-game":"NEW GAME selected. This branch contains the original title-menu demo only.",
    "continue":"No local save exists in this menu-only demo yet.",
    "chapter":"Chapter 01 — The Signal",
    "gallery":"Gallery menu selected. Gallery screens are outside this menu-only build.",
    "settings":"Settings menu selected. This build focuses on the title screen.",
    "credits":"IDOL PINGUIN · Babylon.js · VRM / VTuber stage",
    "exit":"Close this browser tab to exit the demo."
  };
  showToast(messages[key]||"Menu selected.");
}
menuButtons.forEach((button,index)=>button.addEventListener("click",()=>{selectMenu(index);activateMenu();}));

function selectCharacter(id){
  characterCards.forEach(card=>card.classList.toggle("selected",card.dataset.character===id));
  const character=roster.find(item=>item.id===id);
  if(character) showToast(character.name+" selected.");
}
characterCards.forEach(card=>{
  card.addEventListener("click",event=>{
    const id=card.dataset.character;
    if(event.target.closest(".load-vrm")){fileInput.dataset.character=id;fileInput.click();return;}
    selectCharacter(id);
  });
});

async function loadCharacterVRM(file,id){
  const character=roster.find(item=>item.id===id);
  if(!character) throw new Error("Unknown character slot.");
  if(!file||!file.name.toLowerCase().endsWith(".vrm")) throw new Error("Choose a VRM 0.x file with the .vrm extension.");
  const oldRoot=avatarRoots.get(id);
  if(oldRoot){oldRoot.dispose(false,true);avatarRoots.delete(id);}
  const status=document.querySelector('[data-character="'+id+'"] .portrait-status');
  const loadButton=document.querySelector('[data-character="'+id+'"] .load-vrm');
  status.textContent="LOADING REAL VRM…"; loadButton.disabled=true;
  try{
    const imported=await BABYLON.SceneLoader.ImportMeshAsync("", "", file, scene, undefined, ".vrm");
    const meshes=imported.meshes.filter(mesh=>mesh&&mesh.getTotalVertices&&mesh.getTotalVertices()>0);
    if(!meshes.length) throw new Error("VRM imported without a renderable mesh.");
    const root=new BABYLON.TransformNode("vrm-slot-"+id,scene);
    imported.meshes.filter(mesh=>mesh&&!mesh.parent).forEach(mesh=>{mesh.parent=root;});
    const bounds=BABYLON.Mesh.MinMax(meshes);
    const height=Math.max(.01,bounds.max.y-bounds.min.y);
    const scale=(id==="idol_penguin"?2.35:5.6)/height;
    root.scaling.set(scale,scale,scale);
    root.position.set(character.x,-bounds.min.y*scale,-.25);
    root.rotation.y=id==="realsifo"?.12:-.08;
    if(Array.isArray(imported.animationGroups)) imported.animationGroups.forEach(group=>group.start(true));
    const manager=scene.metadata.vrmManagers.slice(-1)[0];
    if(manager&&!scene.metadata.vrmManagers.includes(manager)) scene.metadata.vrmManagers.push(manager);
    avatarRoots.set(id,root);
    status.textContent="3D MODEL LOADED";
    loadButton.textContent="↻ REPLACE VRM";
    selectCharacter(id);
    showToast(character.name+" 3D VTuber model loaded.");
  }catch(error){
    status.textContent="VRM LOAD FAILED";
    const detail=error&&error.message?error.message:"Unknown VRM loader error";
    showToast("Could not load "+character.name+": "+detail);
    console.error("VRM import failed:",error);
  }finally{loadButton.disabled=false;}
}
fileInput.addEventListener("change",async()=>{
  const file=fileInput.files&&fileInput.files[0],id=fileInput.dataset.character;
  if(!file||!id)return;
  await loadCharacterVRM(file,id);
  fileInput.value="";
});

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
  scene.render();
});
window.addEventListener("resize",()=>engine.resize());
renderStatus.textContent="BABYLON 3D READY · VRM SLOTS EMPTY";
showToast("3D campus ready. Load real VRM files from the character cards.");
