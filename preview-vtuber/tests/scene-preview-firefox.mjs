import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { firefox } from 'playwright';

const root = path.resolve('..', 'dist/IDOL-PINGUIN-OFFLINE');
const screenshots = path.resolve('..', 'dist/vtuber-firefox-screenshots');
await fs.mkdir(screenshots,{recursive:true});
const entry = pathToFileURL(path.join(root,'scene-preview.html')).href;
const browser = await firefox.launch({headless:false,firefoxUserPrefs:{
  'webgl.disabled':false,'webgl.force-enabled':true,'webgl.allow-software':true,
  'webgl.enable-webgl2':true,'webgl.disable-fail-if-major-performance-caveat':true,
  'gfx.webrender.all':true,'gfx.webrender.software':true,'layers.acceleration.force-enabled':true
}});
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],remote=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
page.on('request',request=>{if(/^https?:/i.test(request.url()))remote.push(request.url());});
await page.route(url => url.protocol === 'http:' || url.protocol === 'https:', route => route.abort());
try{
  await page.goto(entry,{waitUntil:'load'});
  await page.waitForFunction(()=>window.ZERO_TRACE_SCENE_DEBUG?.ready===true);
  await page.waitForFunction(()=>window.ZERO_TRACE_DEBUG?.vrmLoaded===true,null,{timeout:30000});
  assert.match(await page.locator('#scene-line').textContent(),/One last export/);
  const openingShot=path.join(screenshots,'scene-01-opening.png');
  await page.locator('#stage').screenshot({path:openingShot,animations:'disabled',timeout:30000});
  for(let i=0;i<5;i++) await page.locator('#scene-next').click();
  await page.waitForFunction(()=>window.ZERO_TRACE_SCENE_DEBUG?.index===5);
  assert.match(await page.locator('#scene-line').textContent(),/post details show 00:20/i);
  assert.equal(await page.locator('#scene-next').isDisabled(),true);
  assert.equal(await page.locator('#scene-evidence').isVisible(),true);
  const evidenceShot=path.join(screenshots,'scene-01-timestamp-evidence.png');
  await page.locator('#stage').screenshot({path:evidenceShot,animations:'disabled',timeout:30000});
  await page.locator('#scene-inspect').click();
  assert.equal(await page.locator('#scene-next').isDisabled(),false);
  assert.match(await page.locator('#scene-evidence-result').textContent(),/seven minutes ahead/i);
  while(!(await page.locator('#scene-endcard').isVisible())) await page.locator('#scene-next').click();
  assert.match(await page.locator('#scene-line').textContent(),/First I need to know/i);
  assert.equal(await page.locator('#scene-next').textContent(),'REPLAY SCENE');
  await page.locator('#scene-next').click();
  assert.match(await page.locator('#scene-line').textContent(),/One last export/);
  assert.equal(remote.length,0,'Scene preview must not request remote resources.');
  assert.deepEqual(errors,[],'Scene preview must not produce Firefox console errors.');
  assert.ok((await fs.stat(openingShot)).size>5000);
  assert.ok((await fs.stat(evidenceShot)).size>5000);
  const canvas=await page.locator('#stage-canvas').evaluate(el=>({width:el.width,height:el.height}));
  assert.ok(canvas.width>0&&canvas.height>0);
  console.log('FIREFOX_SCENE_PREVIEW_PASS',JSON.stringify({
    sceneId:await page.evaluate(()=>window.ZERO_TRACE_SCENE_DEBUG.sceneId),
    model:await page.evaluate(()=>window.ZERO_TRACE_DEBUG.model),
    modelLoaded:true,dialogueLines:9,timestampInspectionRequired:true,replay:true,
    canvas,remoteRequests:0,errors,screenshots:[openingShot,evidenceShot]
  }));
}finally{await browser.close();}
