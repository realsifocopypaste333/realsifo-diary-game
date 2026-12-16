import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { firefox } from 'playwright';

const repoRoot=path.resolve('..');
const testRoot=path.resolve('..','.game-scene-preview-test');
const gameRoot=path.join(testRoot,'game');
const threeTestDir=path.resolve('.game-scene-preview-three');
const threeEntry=path.join(threeTestDir,'three-entry.js');
const threeBundle=path.join(gameRoot,'assets/vendor/three.min.js');
const screenshots=path.resolve('..','dist/vtuber-firefox-screenshots');
let localServer=null,browser=null;

await fs.rm(testRoot,{recursive:true,force:true});
await fs.rm(threeTestDir,{recursive:true,force:true});
await fs.mkdir(path.join(gameRoot,'assets/vendor'),{recursive:true});
await fs.mkdir(threeTestDir,{recursive:true});
await fs.mkdir(screenshots,{recursive:true});
await fs.writeFile(threeEntry,"import * as THREE from 'three'; window.THREE = THREE;\n");
execFileSync(path.resolve('node_modules/.bin/esbuild'),[threeEntry,'--bundle','--format=iife','--outfile='+threeBundle],{stdio:'inherit'});
for(const name of ['index.html','style.css','game.js','scene-01-data.js','serve_local.py','run-game.sh']){
  await fs.copyFile(path.join(repoRoot,'game',name),path.join(gameRoot,name));
}
await fs.cp(path.join(repoRoot,'game/assets/audio'),path.join(gameRoot,'assets/audio'),{recursive:true});
await fs.cp(path.join(repoRoot,'game/assets/tts'),path.join(gameRoot,'assets/tts'),{recursive:true});
await fs.chmod(path.join(gameRoot,'run-game.sh'),0o755);

const serverUrl=await new Promise((resolve,reject)=>{
  localServer=spawn('python3',[path.join(gameRoot,'serve_local.py'),'--port','0','--no-browser'],{cwd:gameRoot,stdio:['ignore','pipe','pipe']});
  let settled=false, output="";
  localServer.stdout.setEncoding('utf8');localServer.stderr.setEncoding('utf8');
  localServer.stdout.on('data',chunk=>{
    output+=chunk;
    const match=output.match(/LOCAL_SERVER_URL=(http:\/\/127\.0\.0\.1:\d+\/)/);
    if(match&&!settled){settled=true;resolve(match[1]);}
  });
  localServer.stderr.on('data',chunk=>{if(!settled)output+=chunk;});
  localServer.once('error',error=>{if(!settled){settled=true;reject(error);}});
  localServer.once('exit',code=>{if(!settled){settled=true;reject(new Error('Offline server exited before ready: '+code+' '+output));}});
});

browser=await firefox.launch({headless:false,firefoxUserPrefs:{
  'webgl.disabled':false,'webgl.force-enabled':true,'webgl.allow-software':true,'webgl.enable-webgl2':true,
  'webgl.disable-fail-if-major-performance-caveat':true,'gfx.webrender.all':true,'gfx.webrender.software':true,
  'layers.acceleration.force-enabled':true
}});
const page=await browser.newPage({viewport:{width:1440,height:950}});
const errors=[],remote=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
page.on('request',request=>{
  const url=new URL(request.url());
  if((url.protocol==='http:'||url.protocol==='https:')&&url.hostname!=='127.0.0.1')remote.push(request.url());
});
await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if((url.protocol==='http:'||url.protocol==='https:')&&url.hostname!=='127.0.0.1')return route.abort();
  return route.continue();
});

try{
  await page.goto(serverUrl,{waitUntil:'load'});
  await page.waitForFunction(()=>window.IDOL_GAME_RENDERER_READY===true);
  assert.equal(await page.evaluate(()=>window.crossOriginIsolated),true,'Loopback server must enable COOP/COEP for the threaded WASM runtime.');
  const inventory=await page.evaluate(()=>({
    tts:!!window.IDOL_PIPER,
    models:window.IDOL_PIPER_CATALOG?.models?.map(m=>({id:m.id,speakers:m.speaker_count}))||[],
    defaults:window.IDOL_PIPER_CATALOG?.default_speakers||{},
    sfx:window.IDOL_ASSET_INDEX?.audioFiles?.length||0
  }));
  assert.equal(inventory.tts,true,'The local Piper WASM TTS runtime must be loaded.');
  assert.ok(inventory.models.length>=1,'At least one real English Piper ONNX voice model must be bundled.');
  assert.ok(inventory.models.some(model=>model.speakers>=5),'A five-speaker model is required for the full Chapter 01 cast.');
  assert.equal(Object.keys(inventory.defaults).length,5);
  assert.equal(new Set(Object.values(inventory.defaults)).size,5,'Every named speaker must have a distinct local Piper speaker ID.');
  assert.equal(inventory.sfx,151,'All source-audited CC0 SFX must be bundled.');
  for(const file of [
    'assets/tts/piper-runtime.js',
    'assets/tts/vendor/ort/ort.wasm.min.js',
    'assets/tts/vendor/ort/ort-wasm-simd-threaded.wasm',
    'assets/tts/vendor/ort/ort-wasm-simd-threaded.mjs',
    'assets/tts/vendor/phonemize/piper_phonemize.js',
    'assets/tts/vendor/phonemize/piper_phonemize.wasm',
    'assets/tts/vendor/phonemize/piper_phonemize.data'
  ])assert.ok((await fs.stat(path.join(gameRoot,file))).size>1000,file);
  assert.equal(await fs.access(path.join(gameRoot,'assets/audio/voice')).then(()=>true).catch(()=>false),false,
    'Pre-recorded dialogue voice assets must not exist in the game.');
  const openingShot=path.join(screenshots,'preview-02-home-studio-live-piper.png');
  const evidenceShot=path.join(screenshots,'preview-02-live-piper-evidence.png');
  const waitForVoice=async expected=>{
    try{
      await page.waitForFunction(count=>{
        const state=window.IDOL_GAME_AUDIO_STATE?.();
        return state?.synthesisCount>=count&&state.hasPlayedEvent&&state.duration>0;
      },expected,{timeout:120000});
    }catch(error){
      const diagnostics=await page.evaluate(()=>({
        audio:window.IDOL_GAME_AUDIO_STATE?.()||null,
        piper:window.IDOL_PIPER_DEBUG||null,
        runtimeLoaded:!!window.IDOL_PIPER,
        ortLoaded:!!window.ort,
        phonemizerLoaded:typeof window.createPiperPhonemize==="function"
      }));
      throw new Error("LIVE PIPER DID NOT START; "+JSON.stringify({expected,diagnostics,browserErrors:errors,remoteRequests:remote})+"; "+error.message);
    }
  };
  const advanceAndWait=async expected=>{await page.locator('#next-btn').click();await waitForVoice(expected);};

  await page.locator('#scene-preview-btn').click();
  await waitForVoice(1);
  let audioState=await page.evaluate(()=>window.IDOL_GAME_AUDIO_STATE?.());
  assert.equal(audioState.lineId,'zt_ch01_sc01_l001');
  assert.equal(audioState.generatedPcmInMemory,true);
  assert.ok(audioState.engineCount>=1);
  assert.equal(audioState.audioContextState,'running');
  assert.ok(audioState.status.includes('LIVE PIPER'));
  await page.locator('#stage').screenshot({path:openingShot,animations:'disabled',timeout:30000});

  // Complete all 17 shared lines, including the timestamp evidence gate.
  for(let expected=2;expected<=6;expected++)await advanceAndWait(expected);
  assert.match(await page.locator('#dialogue-text').textContent(),/post details show 00:20/i);
  assert.equal(await page.locator('#next-btn').isDisabled(),true,'Timestamp evidence must gate story progression.');
  assert.equal(await page.locator('#preview-evidence-panel').isVisible(),true);
  await page.locator('#stage').screenshot({path:evidenceShot,animations:'disabled',timeout:30000});
  await page.locator('#preview-record-times-btn').click();
  assert.equal(await page.locator('#next-btn').isDisabled(),false);
  for(let expected=7;expected<=17;expected++)await advanceAndWait(expected);
  assert.equal(await page.locator('#line-count').textContent(),'17 / 24');

  // First branch: record observations, then synthesize every line to the chapter ending.
  await page.locator('#next-btn').click();
  assert.equal(await page.locator('#choice-list').isVisible(),true,'The first-response choice must appear after the group chat.');
  assert.equal(await page.locator('#next-btn').isVisible(),false);
  await page.locator('#choice-list button').nth(0).click();
  await waitForVoice(18);
  for(let expected=19;expected<=24;expected++)await advanceAndWait(expected);
  await page.locator('#next-btn').click();
  assert.match(await page.locator('#chapter-label').textContent(),/CHAPTER 01 · COMPLETE/);
  assert.equal(await page.locator('#line-count').textContent(),'24 / 24');
  assert.equal(await page.locator('#next-btn').textContent(),'REPLAY CHAPTER ↻');

  // Replay the shared route and verify the alternate six-line supervisor ending.
  await page.locator('#next-btn').click();
  await waitForVoice(25);
  for(let expected=26;expected<=30;expected++)await advanceAndWait(expected);
  await page.locator('#preview-record-times-btn').click();
  for(let expected=31;expected<=41;expected++)await advanceAndWait(expected);
  await page.locator('#next-btn').click();
  assert.equal(await page.locator('#choice-list').isVisible(),true);
  await page.locator('#choice-list button').nth(1).click();
  await waitForVoice(42);
  for(let expected=43;expected<=47;expected++)await advanceAndWait(expected);
  await page.locator('#next-btn').click();
  assert.match(await page.locator('#chapter-label').textContent(),/CHAPTER 01 · COMPLETE/);
  assert.equal(await page.locator('#line-count').textContent(),'23 / 23');

  audioState=await page.evaluate(()=>window.IDOL_GAME_AUDIO_STATE?.());
  assert.equal(audioState.synthesisCount,47,'Both complete story paths must synthesize every dialogue line from local text.');
  assert.equal(remote.length,0,'No external HTTP/HTTPS request is allowed.');
  assert.deepEqual(errors,[],'The offline game and actual Piper inference must produce no browser errors.');
  assert.ok((await fs.stat(openingShot)).size>5000);
  assert.ok((await fs.stat(evidenceShot)).size>5000);
  await page.locator('#preview-exit-btn').click();
  assert.equal(await page.locator('#start-screen').isVisible(),true);

  const packageRoot=path.resolve('..','dist/main-game-preview/package');
  const packageDir=path.resolve('..','dist/main-game-preview');
  const packageZip=path.join(packageDir,'IDOL-PINGUIN-GAME-PREVIEW-02.zip');
  await fs.rm(packageDir,{recursive:true,force:true});
  await fs.mkdir(packageRoot,{recursive:true});
  await fs.writeFile(path.join(gameRoot,'PREVIEW-02-README.md'),await fs.readFile(path.join(repoRoot,'docs/GAME_PREVIEW_02_README.md'),'utf8'));
  await fs.writeFile(path.join(gameRoot,'START-HERE.txt'),
    'OFFLINE LIVE PIPER TTS — COMPLETE CHAPTER 01\nRun ./run-game.sh. This starts a loopback-only server and opens your default browser. No internet is used.\nThe chapter contains all scenes, the evidence gate, both choices and both endings.\nDo not open index.html with file:// because browser WASM and ONNX model loading requires the included local server.\n');
  await fs.writeFile(path.join(gameRoot,'THIRD_PARTY_NOTICES.md'),
    '# Third-Party Notices — IDOL PINGUIN Preview 02\n\n' +
    'Three.js: MIT, see assets/vendor/THREE-LICENSE.txt.\n' +
    'Piper phonemizer WASM: @diffusionstudio/piper-wasm 1.0.0, MIT; see assets/tts/source-notices/piper-phonemize/.\n' +
    'ONNX Runtime Web 1.31.1: MIT; see assets/tts/source-notices/onnxruntime-web/.\n' +
    'Piper English ONNX models: model cards and source notices are in assets/tts/source-notices/piper-voices/.\n' +
    'eSpeak-NG data and attribution are listed in assets/tts/TTS-SOURCE-NOTICES.md.\n' +
    'Kenney interface SFX: CC0 1.0; original license and asset manifest are in assets/audio/source-notices/cc0-sfx/.\n' +
    'Game source and story licenses are included separately. No NCS music or online TTS service is included.\n');
  await fs.copyFile(path.join(repoRoot,'LICENSE-CODE.md'),path.join(gameRoot,'LICENSE-CODE.md'));
  await fs.copyFile(path.resolve('node_modules/three/LICENSE'),path.join(gameRoot,'assets/vendor/THREE-LICENSE.txt'));
  await fs.cp(gameRoot,packageRoot,{recursive:true});
  execFileSync('python3',[path.join(repoRoot,'tools/package_live_game_preview.py'),packageRoot,packageZip],{stdio:'inherit'});
  assert.ok((await fs.stat(packageZip)).size>100000000,'Preview ZIP must contain authentic ONNX voices and the local WASM TTS engine.');
  const packed=await fs.readFile(packageZip);
  assert.ok(packed.includes(Buffer.from('piper_phonemize.data')));
  assert.ok(packed.includes(Buffer.from('TTS-SOURCE-NOTICES.md')));
  assert.ok((await fs.stat(packageZip+'.sha256')).size>60);
  console.log('LIVE_PIPER_MAIN_GAME_PREVIEW_PASS',JSON.stringify({
    chapterId:'zt_ch01_impossible_upload',sharedLines:17,firstEndingLines:7,secondEndingLines:6,
    synthesizedLines:47,models:inventory.models,speakers:inventory.defaults,sfx:inventory.sfx,
    loopbackServer:true,remoteRequests:remote.length,errors,screenshots:[openingShot,evidenceShot],archive:packageZip
  }));
}finally{
  if(browser)await browser.close();
  if(localServer)localServer.kill('SIGTERM');
  await fs.rm(testRoot,{recursive:true,force:true});
  await fs.rm(threeTestDir,{recursive:true,force:true});
}
