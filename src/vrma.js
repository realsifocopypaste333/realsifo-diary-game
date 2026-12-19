import * as BABYLON from "@babylonjs/core";

const JSON_CHUNK=0x4e4f534a, BIN_CHUNK=0x004e4942, FLOAT=5126;
const COMPONENTS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};

function asBytes(source){
  if(source instanceof Uint8Array)return source;
  if(source instanceof ArrayBuffer)return new Uint8Array(source);
  if(ArrayBuffer.isView(source))return new Uint8Array(source.buffer,source.byteOffset,source.byteLength);
  throw new TypeError("VRMA parser expects ArrayBuffer or Uint8Array input.");
}

export function parseVrmaAnimation(source,label="animation.vrma"){
  const bytes=asBytes(source);
  if(bytes.byteLength<512||String.fromCharCode(...bytes.subarray(0,4))!=="glTF")throw new Error(label+" is not a valid GLB.");
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw new Error(label+" has invalid GLB version or length.");
  let cursor=12,document=null,binaryOffset=-1,binaryLength=0;
  while(cursor+8<=bytes.byteLength){
    const length=view.getUint32(cursor,true),kind=view.getUint32(cursor+4,true),start=cursor+8,end=start+length;
    if(end>bytes.byteLength)throw new Error(label+" contains an out-of-range GLB chunk.");
    if(kind===JSON_CHUNK)document=JSON.parse(new TextDecoder().decode(bytes.subarray(start,end)).replace(/\0+$/g,"").trim());
    else if(kind===BIN_CHUNK){binaryOffset=start;binaryLength=length;}
    cursor=end;
  }
  const extension=document?.extensions?.VRMC_vrm_animation;
  if(!extension||extension.specVersion!=="1.0")throw new Error(label+" is not VRMA 1.0.");
  if(binaryOffset<0||!Array.isArray(document.bufferViews)||!Array.isArray(document.accessors))throw new Error(label+" has no embedded animation buffer.");
  if((document.buffers?.[0]?.byteLength||0)>binaryLength)throw new Error(label+" contains truncated binary data.");

  function readAccessor(index,type){
    const accessor=document.accessors[index];
    if(!accessor||accessor.componentType!==FLOAT||accessor.type!==type)throw new Error(label+" contains an unsupported animation accessor.");
    const bufferView=document.bufferViews[accessor.bufferView];
    if(!bufferView)throw new Error(label+" references a missing buffer view.");
    const components=COMPONENTS[type],size=components*4,stride=bufferView.byteStride||size;
    const start=binaryOffset+(bufferView.byteOffset||0)+(accessor.byteOffset||0);
    if(stride<size||start+Math.max(0,accessor.count-1)*stride+size>binaryOffset+binaryLength)throw new Error(label+" contains an out-of-range accessor.");
    const rows=new Array(accessor.count);
    for(let i=0;i<accessor.count;i++){
      const row=new Array(components);
      for(let j=0;j<components;j++)row[j]=view.getFloat32(start+i*stride+j*4,true);
      rows[i]=row;
    }
    return rows;
  }

  const humanBones=extension.humanoid?.humanBones;
  if(!humanBones||typeof humanBones!=="object")throw new Error(label+" has no VRM humanoid map.");
  const nodeToBone=new Map(Object.entries(humanBones).filter(([,entry])=>Number.isInteger(entry?.node)).map(([bone,entry])=>[entry.node,bone]));
  const animation=document.animations?.[0];
  if(!animation?.channels?.length)throw new Error(label+" contains no animation channels.");
  const tracks=new Map(),nodes=document.nodes||[];
  let interpolation="LINEAR",minTime=Infinity,maxTime=-Infinity;
  for(const channel of animation.channels){
    if(channel.target?.path!=="rotation")continue;
    const bone=nodeToBone.get(channel.target.node);
    if(!bone)continue;
    const sampler=animation.samplers?.[channel.sampler];
    if(!sampler)throw new Error(label+" has a missing sampler.");
    const mode=sampler.interpolation||"LINEAR";
    if(mode!=="LINEAR"&&mode!=="STEP")throw new Error(label+" uses unsupported "+mode+" interpolation.");
    if(tracks.size>0&&interpolation!==mode)throw new Error(label+" mixes interpolation modes.");
    interpolation=mode;
    const times=readAccessor(sampler.input,"SCALAR").map(row=>row[0]);
    const rotations=readAccessor(sampler.output,"VEC4");
    if(times.length<2||times.length!==rotations.length)continue;
    const restValue=nodes[channel.target.node]?.rotation||[0,0,0,1];
    const rest=new BABYLON.Quaternion(restValue[0],restValue[1],restValue[2],restValue[3]).normalize();
    const inverse=new BABYLON.Quaternion(-rest.x,-rest.y,-rest.z,rest.w);
    const keys=times.map((time,index)=>{
      if(!Number.isFinite(time)||!rotations[index].every(Number.isFinite))throw new Error(label+" contains a non-finite keyframe.");
      const value=new BABYLON.Quaternion(rotations[index][0],rotations[index][1],rotations[index][2],rotations[index][3]).normalize();
      minTime=Math.min(minTime,time);maxTime=Math.max(maxTime,time);
      return {frame:time,delta:inverse.multiply(value).normalize()};
    });
    tracks.set(bone,keys);
  }
  if(tracks.size<12||!Number.isFinite(minTime)||!Number.isFinite(maxTime)||maxTime-minTime<0.2)throw new Error(label+" has too few humanoid rotation tracks.");
  for(const keys of tracks.values())for(const key of keys)key.frame-=minTime;
  const duration=maxTime-minTime;
  return {name:animation.name||label.replace(/\.vrma$/i,""),fps:1,from:0,to:duration,duration,interpolation,humanoidTracks:true,tracks};
}
