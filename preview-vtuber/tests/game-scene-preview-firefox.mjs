import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { firefox } from 'playwright';

const repoRoot=path.resolve('..');
const testRoot=path.resolve('..','.game-scene-preview-test');
const gameRoot=path.join(testRoot,'game');
const threeTestDir=path.resolve('.game-scene-preview-three');
const threeEntry=path.join(threeTestDir,'three-entry.js');
const threeBundle=path.join(gameRoot,'assets/vendor/three.min.js');
const screenshots=path.resolve('..','dist/vtuber-firefox-screenshots');
await fs.rm(testRoot,{recursive:true,force:true});
await fs.rm(threeTestDir,{recursive:true,force:true});
await fs.mkdir(path.join(gameRoot,'assets/vendor'),{recursive:true});
await fs.mkdir(path.join(gameRoot,'assets/audio'),{recursive:true});
await fs.mkdir(threeTestDir,{recursive:true});
await fs.mkdir(screenshots,{recursive:true});
await fs.writeFile(threeEntry,"import * as THREE from 'three'; window.THREE = THREE;\n");
execFileSync(path.resolve('node_modules/.bin/esbuild'),[threeEntry,'--bundle','--format=iife','--outfile='+threeBundle],{stdio:'inherit'});
for(const name of ['index.html','style.css','game.js','scene-01-data.js']){
  await fs.copyFile(path.join(repoRoot,'game',name),path.join(gameRoot,name));
}
await fs.cp(path.join(repoRoot,'game/assets/audio'),path.join(gameRoot,'assets/audio'),{recursive:true});
const entry=pathToFileURL(path.join(gameRoot,'index.html')).href;
const browser=await firefox.launch({headless:false,firefoxUserPrefs:{
  'webgl.disabled':false,'webgl.force-enabled':true,'webgl.allow-software':true,'webgl.enable-webgl2':true,
  'webgl.disable-fail-if-major-performance-caveat':true,'gfx.webrender.all':true,'gfx.webrender.software':true,
  'layers.acceleration.force-enabled':true
}});
const page=await browser.newPage({viewport:{width:1440,height:950}});
const errors=[],remote=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
await page.route(url=>url.protocol==='http:'||url.protocol==='https:',route=>route.abort());
try{
  await page.goto(entry,{waitUntil:'load'});
  await page.waitForFunction(()=>window.IDOL_GAME_RENDERER_READY===true);
  const audioInventory=await page.evaluate(()=>({voices:Object.keys(window.IDOL_VOICE_INDEX?.lines||{}).length,sfx:window.IDOL_ASSET_INDEX?.audioFiles?.length||0}));
  assert.deepEqual(audioInventory,{voices:9,sfx:151},'Preview package must include every spoken line and the full CC0 SFX index.');
  await page.locator('#scene-preview-btn').click();
  await page.waitForFunction(()=>window.IDOL_GAME_AUDIO_STATE?.().hasPlayedEvent===true,null,{timeout:10000});
  await page.waitForFunction(()=>window.IDOL_GAME_AUDIO_STATE?.().currentTime>0,null,{timeout:5000});
  const speechState=await page.evaluate(()=>window.IDOL_GAME_AUDIO_STATE?.());
  console.log('LOCAL_VOICE_DIAGNOSTIC',JSON.stringify(speechState));
  console.log('LOCAL_VOICE_MEDIA_ERRORS',JSON.stringify(errors));
  assert.ok(speechState?.hasPlayedEvent&&speechState.currentTime>0&&speechState.errorCode===0,
    'The first local TTS OGG must actually play through the virtual audio sink in Firefox file:// mode: '+JSON.stringify(speechState));
  await page.waitForFunction(()=>document.getElementById('start-screen').classList.contains('hidden'));
  assert.match(await page.locator('#chapter-label').textContent(),/PREVIEW 02 · SCENE 01/);
  assert.match(await page.locator('#dialogue-text').textContent(),/One last export/);
  const openingShot=path.join(screenshots,'preview-02-home-studio.png');
  await page.locator('#stage').screenshot({path:openingShot,animations:'disabled',timeout:30000});
  for(let i=0;i<5;i++)await page.locator('#next-btn').click();
  assert.match(await page.locator('#dialogue-text').textContent(),/post details show 00:20/i);
  assert.equal(await page.locator('#next-btn').isDisabled(),true);
  assert.equal(await page.locator('#preview-evidence-panel').isVisible(),true);
  const evidenceShot=path.join(screenshots,'preview-02-timestamp-evidence.png');
  await page.locator('#stage').screenshot({path:evidenceShot,animations:'disabled',timeout:30000});
  await page.locator('#preview-record-times-btn').click();
  assert.equal(await page.locator('#next-btn').isDisabled(),false);
  assert.match(await page.locator('#preview-evidence-status').textContent(),/RECORDED/);
  for(let i=0;i<3;i++)await page.locator('#next-btn').click();
  assert.match(await page.locator('#dialogue-text').textContent(),/I am not going to share this/);
  await page.locator('#next-btn').click();
  assert.match(await page.locator('#chapter-label').textContent(),/PREVIEW 02 · COMPLETE/);
  assert.equal(await page.locator('#next-btn').textContent(),'REPLAY SCENE ↻');
  await page.locator('#next-btn').click();
  assert.match(await page.locator('#dialogue-text').textContent(),/One last export/);
  assert.equal(await page.locator('#preview-exit-btn').isVisible(),true);
  await page.locator('#preview-exit-btn').click();
  assert.equal(await page.locator('#start-screen').isVisible(),true,'Preview exit returns to the main game menu.');
  const canvas=await page.locator('#world').evaluate(el=>({width:el.width,height:el.height}));
  assert.ok(canvas.width>0&&canvas.height>0);
  assert.equal(remote.length,0,'Main game preview must not request remote resources.');
  assert.deepEqual(errors,[],'Main game preview must not produce Firefox errors.');
  assert.ok((await fs.stat(openingShot)).size>5000);
  assert.ok((await fs.stat(evidenceShot)).size>5000);

  const packageRoot=path.resolve('..','dist/main-game-preview/package');
  const packageDir=path.resolve('..','dist/main-game-preview');
  const packageZip=path.join(packageDir,'IDOL-PINGUIN-GAME-PREVIEW-02.zip');
  await fs.rm(packageDir,{recursive:true,force:true});
  await fs.mkdir(packageRoot,{recursive:true});
  // The distributed one-scene build exposes Preview 02 as its only start-screen action.
  await fs.writeFile(path.join(gameRoot,'style.css'),(await fs.readFile(path.join(gameRoot,'style.css'),'utf8'))+'\\n#start-btn,#continue-btn{display:none!important}\\n');
  await fs.writeFile(path.join(gameRoot,'index.html'),(await fs.readFile(path.join(gameRoot,'index.html'),'utf8')).replace('A STORY OF COURAGE &amp; CONNECTION','ONE PLAYABLE SCENE · PREVIEW 02'));
await fs.copyFile(path.join(repoRoot,'docs/GAME_PREVIEW_02_README.md'),path.join(gameRoot,'PREVIEW-02-README.md'));
  await fs.writeFile(path.join(gameRoot,'START-HERE.txt'),'Extract this ZIP and open index.html. Select PREVIEW 02 · PLAY SCENE 01. This one-scene demo is fully offline.\\n');
await fs.writeFile(path.join(gameRoot,'THIRD_PARTY_NOTICES.md'),"# Third-Party Notices — Game Preview 02\n\nThree.js is MIT; see assets/vendor/THREE-LICENSE.txt. Kenney interface SFX are CC0 1.0; original licenses and per-file manifest are in assets/audio/source-notices/cc0-sfx/. Nine local speech clips were generated from Piper LibriTTS-R; model card and dataset attribution are preserved in assets/audio/source-notices/piper-libritts-r/. Piper and ONNX weights are not shipped. Game code and story notices are included separately.\n");
  await fs.copyFile(path.resolve('node_modules/three/LICENSE'),path.join(gameRoot,'assets/vendor/THREE-LICENSE.txt'));
  await fs.copyFile(path.join(repoRoot,'LICENSE-CODE.md'),path.join(gameRoot,'LICENSE-CODE.md'));
  await fs.cp(gameRoot,packageRoot,{recursive:true});
  const pythonPacker = `import hashlib,json,pathlib,sys,zipfile
root=pathlib.Path(sys.argv[1])
archive=pathlib.Path(sys.argv[2])
items=[]
for p in sorted(root.rglob("*")):
    if p.is_file() and p.name!="ASSET-MANIFEST.json":
        data=p.read_bytes()
        items.append({"path":p.relative_to(root).as_posix(),"size_bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
voice_index=json.loads((root/"assets/audio/voice-index.js").read_text(encoding="utf-8").split("=",1)[1].strip().rstrip(";"))
asset_index=json.loads((root/"assets/audio/asset-index.js").read_text(encoding="utf-8").split("=",1)[1].strip().rstrip(";"))
assert len(voice_index["lines"]) == 9
assert len(asset_index["audioFiles"]) == 151
assert not any(p.suffix == ".onnx" for p in root.rglob("*"))
assert all((root/line["file"]).is_file() for line in voice_index["lines"].values())
assert all((root/"assets/audio/sfx"/name).is_file() for name in asset_index["audioFiles"])
manifest={"project":"IDOL PINGUIN: ZERO TRACE","package":"Playable Main Game Preview 02","scene_id":"zt_ch01_sc01_studio","dialogue_lines":9,"offline_voice_clips":9,"cc0_sfx_files":151,"piper_onnx_shipped":False,"requires_network":False,"requires_server":False,"assets":items}
(root/"ASSET-MANIFEST.json").write_text(json.dumps(manifest,indent=2)+"\\n",encoding="utf-8")
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(root.rglob("*")):
        if p.is_file(): z.write(p,p.relative_to(root).as_posix())
with zipfile.ZipFile(archive) as z:
    bad=z.testzip()
    assert bad is None, bad
digest=hashlib.sha256(archive.read_bytes()).hexdigest()
pathlib.Path(str(archive)+".sha256").write_text(f"{digest}  {archive.name}\\n",encoding="ascii")
print(json.dumps({"archive":str(archive),"bytes":archive.stat().st_size,"sha256":digest,"files":len(items)}))
`;
  execFileSync('python',['-c',pythonPacker,packageRoot,packageZip],{stdio:'inherit'});
  assert.ok((await fs.stat(packageZip)).size>100000,'Main-game preview ZIP must contain the local 3D renderer and game runtime.');
  const packedAudio=await fs.readFile(packageZip);
  assert.ok(packedAudio.includes(Buffer.from('VOICE-SOURCE-NOTICES.md')),'ZIP must carry Piper voice attribution.');
  assert.ok(packedAudio.includes(Buffer.from('AUDIO-ASSET-MANIFEST.json')),'ZIP must carry the audio asset manifest.');
  assert.ok((await fs.stat(packageZip+'.sha256')).size>60,'Main-game preview ZIP must include SHA-256.');
  console.log('MAIN_GAME_PREVIEW_02_FIREFOX_PASS',JSON.stringify({
    sceneId:'zt_ch01_sc01_studio',dialogueLines:9,requiredEvidenceGate:true,replay:true,
    canvas,remoteRequests:0,errors,screenshots:[openingShot,evidenceShot]
  }));
}finally{
  await browser.close();
  await fs.rm(testRoot,{recursive:true,force:true});
  await fs.rm(threeTestDir,{recursive:true,force:true});
}
