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
await fs.writeFile(path.join(gameRoot,'assets/audio/asset-index.js'),'window.IDOL_ASSET_INDEX = {audioFiles:[]};\n');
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
  await page.locator('#scene-preview-btn').click();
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
  await fs.writeFile(path.join(gameRoot,'PREVIEW-02-README.md'),"# IDOL PINGUIN — Game Preview 02\n\nThis is a small, self-contained, playable build of the main visual-novel runtime containing one opening scene: **Scene 01 — The Impossible Upload**.\n\n## Run it\n1. Extract this ZIP.\n2. Open `index.html` directly in Firefox or another modern desktop browser with WebGL.\n3. Choose **PREVIEW 02 · PLAY SCENE 01**.\n4. Advance through the nine English dialogue lines.\n5. At the timestamp evidence card, compare **00:20** and **00:13** and choose **RECORD BOTH TIMES** before continuing.\n6. Use **RETURN TO MENU** to exit or **REPLAY SCENE** to play again.\n\nNo local web server, account, CDN, online API or runtime network connection is needed. Three.js is bundled locally. The scene data comes from the canonical Chapter 01 English JSON script. The game uses the current provisional procedural Shila character and a stylized home-studio blockout; these are not final approved VRM casting, wardrobe or production environment assets.\n\nThis scene is currently unvoiced. Music is generated locally by the existing game runtime. The audio index is intentionally empty in this one-scene preview package.\n\nThis is a small preview-only build. It does not unlock or replace the full 24-chapter campaign or its save data.\n");
  await fs.writeFile(path.join(gameRoot,'START-HERE.txt'),'Extract this ZIP and open index.html. Select PREVIEW 02 · PLAY SCENE 01. This one-scene demo is fully offline.\\n');
  await fs.writeFile(path.join(gameRoot,'THIRD_PARTY_NOTICES.md'),"# Third-Party Notices — Game Preview 02\n\n- Three.js 0.186.0 is bundled locally under `assets/vendor/three.min.js`. It is distributed under the MIT License; the upstream license text is included as `assets/vendor/THREE-LICENSE.txt`.\n- Original IDOL PINGUIN game source files are distributed under the project code license; see `LICENSE-CODE.md`.\n- The original English story is distributed under CC BY-SA 4.0 as documented in the source repository. This package contains the opening scene's existing dialogue without changing its wording.\n- No third-party model, soundtrack, voice model, external font or remote image is added by this one-scene package.\n- The main-game character is the project's existing provisional procedural Shila model. It is not an approved canonical VRM identity.\n");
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
manifest={"project":"IDOL PINGUIN: ZERO TRACE","package":"Playable Main Game Preview 02","scene_id":"zt_ch01_sc01_studio","dialogue_lines":9,"requires_network":False,"requires_server":False,"assets":items}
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
