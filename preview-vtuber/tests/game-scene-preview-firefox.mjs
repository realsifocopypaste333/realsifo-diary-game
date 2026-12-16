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
  const canvas=await page.locator('#world').evaluate(el=>({width:el.width,height:el.height}));
  assert.ok(canvas.width>0&&canvas.height>0);
  assert.equal(remote.length,0,'Main game preview must not request remote resources.');
  assert.deepEqual(errors,[],'Main game preview must not produce Firefox errors.');
  assert.ok((await fs.stat(openingShot)).size>5000);
  assert.ok((await fs.stat(evidenceShot)).size>5000);
  console.log('MAIN_GAME_PREVIEW_02_FIREFOX_PASS',JSON.stringify({
    sceneId:'zt_ch01_sc01_studio',dialogueLines:9,requiredEvidenceGate:true,replay:true,
    canvas,remoteRequests:0,errors,screenshots:[openingShot,evidenceShot]
  }));
}finally{
  await browser.close();
  await fs.rm(testRoot,{recursive:true,force:true});
  await fs.rm(threeTestDir,{recursive:true,force:true});
}
