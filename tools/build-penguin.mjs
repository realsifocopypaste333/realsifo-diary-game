import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const MATERIALS = [
  { name:"Midnight Navy", color:[0.025,0.075,0.19,1], metallic:0.04, roughness:0.72 },
  { name:"Snow White", color:[0.94,0.97,1,1], metallic:0, roughness:0.85 },
  { name:"Warm Tangerine", color:[1,0.36,0.035,1], metallic:0, roughness:0.5 },
  { name:"Ice Blue Scarf", color:[0.06,0.68,0.88,1], metallic:0.1, roughness:0.45 },
  { name:"Tiny Gold Cape", color:[1,0.68,0.12,1], metallic:0.35, roughness:0.4 },
  { name:"Glossy Eyes", color:[0.003,0.004,0.012,1], metallic:0.1, roughness:0.14 }
];

function makeGroup() { return { positions:[], normals:[], indices:[] }; }
function addEllipsoid(group,cx,cy,cz,sx,sy,sz,segments=16,rings=10) {
  const base=group.positions.length/3;
  for(let y=0;y<=rings;y++) {
    const v=y/rings, theta=v*Math.PI;
    for(let x=0;x<=segments;x++) {
      const u=x/segments, phi=u*Math.PI*2;
      const nx=Math.sin(theta)*Math.cos(phi);
      const ny=Math.cos(theta);
      const nz=Math.sin(theta)*Math.sin(phi);
      group.positions.push(cx+nx*sx,cy+ny*sy,cz+nz*sz);
      const inv=[nx/sx,ny/sy,nz/sz];
      const length=Math.hypot(inv[0],inv[1],inv[2])||1;
      group.normals.push(inv[0]/length,inv[1]/length,inv[2]/length);
    }
  }
  for(let y=0;y<rings;y++) for(let x=0;x<segments;x++) {
    const a=base+y*(segments+1)+x, b=a+segments+1;
    group.indices.push(a,b,a+1,a+1,b,b+1);
  }
}
function addTorus(group,cx,cy,cz,major,minor,majorSegments=18,minorSegments=7) {
  const base=group.positions.length/3;
  for(let i=0;i<=majorSegments;i++) {
    const u=i/majorSegments*Math.PI*2;
    for(let j=0;j<=minorSegments;j++) {
      const v=j/minorSegments*Math.PI*2;
      const radial=major+minor*Math.cos(v);
      const nx=Math.cos(v)*Math.cos(u), ny=Math.sin(v), nz=Math.cos(v)*Math.sin(u);
      group.positions.push(cx+radial*Math.cos(u),cy+minor*Math.sin(v),cz+radial*Math.sin(u));
      group.normals.push(nx,ny,nz);
    }
  }
  for(let i=0;i<majorSegments;i++) for(let j=0;j<minorSegments;j++) {
    const a=base+i*(minorSegments+1)+j, b=a+minorSegments+1;
    group.indices.push(a,a+1,b,a+1,b+1,b);
  }
}
function addForwardBeak(group) {
  const base=group.positions.length/3, segments=12, zBase=.76, zTip=1.02, radius=.17, cx=0, cy=2.18;
  group.positions.push(cx,cy,zTip); group.normals.push(0,0,1);
  for(let i=0;i<segments;i++) {
    const a=i/segments*Math.PI*2;
    group.positions.push(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius*.72,zBase);
    const n=[Math.cos(a)*.7,Math.sin(a)*.6,.7],l=Math.hypot(...n);
    group.normals.push(n[0]/l,n[1]/l,n[2]/l);
  }
  for(let i=0;i<segments;i++) group.indices.push(base,base+1+i,base+1+((i+1)%segments));
}

export async function buildPenguinModel(targetPath) {
  const groups=MATERIALS.map(()=>makeGroup());
  const leftFlipper=makeGroup();
  const rightFlipper=makeGroup();
  const navy=groups[0], white=groups[1], orange=groups[2], teal=groups[3], gold=groups[4], black=groups[5];
  const groupSpecs=[
    ...groups.map((group,material)=>({group,material,name:MATERIALS[material].name})),
    {group:leftFlipper,material:0,name:"Flipper Left",translation:[-.76,1.25,-.02],pivot:true},
    {group:rightFlipper,material:0,name:"Flipper Right",translation:[.76,1.25,-.02],pivot:true}
  ];

  // Original upright penguin mascot body, head, flippers, belly and face.
  addEllipsoid(navy,0,1.12,0,.82,1.12,.62,18,12);
  addEllipsoid(navy,0,2.28,0,.73,.68,.62,18,12);
  // Independent flipper meshes pivot at the shoulder so the mascot can flap.
  addEllipsoid(leftFlipper,0,0,0,.23,.63,.28,12,8);
  addEllipsoid(rightFlipper,0,0,0,.23,.63,.28,12,8);
  addEllipsoid(white,0,1.10,.48,.60,.86,.18,18,12);
  addEllipsoid(white,0,2.25,.48,.52,.40,.16,18,10);
  addEllipsoid(white,-.22,2.42,.62,.14,.17,.06,10,7);
  addEllipsoid(white,.22,2.42,.62,.14,.17,.06,10,7);
  addEllipsoid(black,-.22,2.42,.68,.065,.085,.045,10,7);
  addEllipsoid(black,.22,2.42,.68,.065,.085,.045,10,7);
  addForwardBeak(orange);
  addEllipsoid(orange,-.34,.10,.18,.30,.12,.38,12,8);
  addEllipsoid(orange,.34,.10,.18,.30,.12,.38,12,8);

  // Signature ice-blue scarf, gold mini cape and top goggles.
  addTorus(teal,0,1.88,0,.58,.11,18,7);
  addEllipsoid(teal,.31,1.55,.48,.15,.42,.11,12,8);
  addEllipsoid(gold,0,1.38,-.48,.65,.75,.14,16,10);
  addTorus(teal,-.25,2.91,.36,.20,.045,14,6);
  addTorus(teal,.25,2.91,.36,.20,.045,14,6);

  const chunks=[];
  const bufferViews=[];
  const accessors=[];
  const meshes=[];
  const nodes=[];
  let offset=0;
  function align4() {
    const padding=(4-(offset%4))%4;
    if(padding){chunks.push(Buffer.alloc(padding));offset+=padding;}
  }
  for(const spec of groupSpecs) {
    const group=spec.group;
    if(!group.indices.length) continue;
    const positions=Float32Array.from(group.positions);
    const normals=Float32Array.from(group.normals);
    const indices=Uint16Array.from(group.indices);
    align4();
    const posOffset=offset, posBuffer=Buffer.from(positions.buffer,positions.byteOffset,positions.byteLength);
    chunks.push(posBuffer); offset+=posBuffer.length;
    const posView=bufferViews.push({buffer:0,byteOffset:posOffset,byteLength:posBuffer.length,target:34962})-1;
    const xs=[],ys=[],zs=[];
    for(let i=0;i<positions.length;i+=3){xs.push(positions[i]);ys.push(positions[i+1]);zs.push(positions[i+2]);}
    const posAccessor=accessors.push({bufferView:posView,componentType:5126,count:positions.length/3,type:"VEC3",min:[Math.min(...xs),Math.min(...ys),Math.min(...zs)],max:[Math.max(...xs),Math.max(...ys),Math.max(...zs)]})-1;

    align4();
    const normOffset=offset, normBuffer=Buffer.from(normals.buffer,normals.byteOffset,normals.byteLength);
    chunks.push(normBuffer);offset+=normBuffer.length;
    const normView=bufferViews.push({buffer:0,byteOffset:normOffset,byteLength:normBuffer.length,target:34962})-1;
    const normAccessor=accessors.push({bufferView:normView,componentType:5126,count:normals.length/3,type:"VEC3"})-1;

    align4();
    const indexOffset=offset, indexBuffer=Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength);
    chunks.push(indexBuffer);offset+=indexBuffer.length;
    const indexView=bufferViews.push({buffer:0,byteOffset:indexOffset,byteLength:indexBuffer.length,target:34963})-1;
    const indexAccessor=accessors.push({bufferView:indexView,componentType:5123,count:indices.length,type:"SCALAR"})-1;

    const meshIndex=meshes.push({
      name:"Idol Penguin — "+spec.name,
      primitives:[{attributes:{POSITION:posAccessor,NORMAL:normAccessor},indices:indexAccessor,material:spec.material,mode:4}]
    })-1;
    nodes.push({name:"Idol Penguin — "+spec.name,mesh:meshIndex,...(spec.translation?{translation:spec.translation}:{})});
  }
  align4();
  const binary=Buffer.concat(chunks);
  const gltf={
    asset:{version:"2.0",generator:"IDOL PINGUIN original mascot mesh builder"},
    scene:0,scenes:[{nodes:[0]}],
    nodes:[{name:"Idol Penguin Root",children:nodes.map((_,i)=>i+1)},...nodes],meshes,materials:MATERIALS.map(m=>({
      name:m.name,
      pbrMetallicRoughness:{baseColorFactor:m.color,metallicFactor:m.metallic,roughnessFactor:m.roughness},
      doubleSided:true
    })),
    accessors,bufferViews,
    buffers:[{byteLength:binary.length,uri:"data:application/octet-stream;base64,"+binary.toString("base64")}]
  };
  await mkdir(dirname(targetPath),{recursive:true});
  await writeFile(targetPath,JSON.stringify(gltf));
  console.log("Generated custom Idol Penguin glTF with articulated flippers:",targetPath,"bytes:",binary.length);
}
