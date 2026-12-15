import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { firefox } from 'playwright';

const root = path.resolve('..', 'dist/IDOL-PINGUIN-OFFLINE');
const screenshotRoot = path.resolve('..', 'dist/vtuber-firefox-screenshots');
await fs.mkdir(screenshotRoot, { recursive: true });
const entry = pathToFileURL(path.join(root, 'index.html')).href;
const browser = await firefox.launch({
  headless: false,
  firefoxUserPrefs: {
    'webgl.disabled': false,
    'webgl.force-enabled': true,
    'webgl.allow-software': true,
    'webgl.enable-webgl2': true,
    'webgl.disable-fail-if-major-performance-caveat': true,
    'gfx.webrender.all': true,
    'gfx.webrender.software': true,
    'layers.acceleration.force-enabled': true,
  },
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const remoteRequests = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('request', (request) => {
  if (/^https?:/i.test(request.url())) remoteRequests.push(request.url());
});
await page.route(/^https?:\/\//, (route) => route.abort());

async function waitForModel(key) {
  try {
    await page.waitForFunction((expected) => {
      const state = window.ZERO_TRACE_DEBUG;
      return state && state.model === expected && state.status !== 'loading';
    }, key, { timeout: 30000 });
  } catch (error) {
    const state = await page.evaluate(() => ({
      debug: window.ZERO_TRACE_DEBUG || null,
      status: document.getElementById('model-status')?.textContent,
      loading: document.getElementById('loading-detail')?.textContent,
      stageError: document.getElementById('stage-error')?.textContent,
      stageErrorHidden: document.getElementById('stage-error')?.hidden,
      title: document.title,
    }));
    throw new Error('Model ' + key + ' did not finish loading: ' + JSON.stringify(state) + '; console=' + errors.join(' | ') + '; ' + error.message);
  }
  const state = await page.evaluate(() => ({ ...window.ZERO_TRACE_DEBUG }));
  assert.equal(state.vrmLoaded, true, 'VRM load failed: ' + JSON.stringify(state) + '; console=' + errors.join(' | '));
  return state;
}

try {
  await page.goto(entry, { waitUntil: 'load' });
  const modelKeys = ['kael', 'lyra', 'nova', 'shade'];
  const first = await waitForModel('kael');
  assert.ok(Number(first.morphs) >= 30, 'The first model should expose its facial morphs.');
  const renderReports = [];
  async function captureModel(key, state) {
    assert.equal(state.pose?.applied, true, key + ' must load with the relaxed humanoid showcase pose: ' + JSON.stringify(state.pose));
    assert.ok(state.pose.leftDropMeters > 0.08, key + ' left arm must be visibly lowered: ' + JSON.stringify(state.pose));
    assert.ok(state.pose.rightDropMeters > 0.08, key + ' right arm must be visibly lowered: ' + JSON.stringify(state.pose));
    assert.ok(state.frame?.heightFraction > 0.60 && state.frame.heightFraction < 0.95,
      key + ' must be fitted cleanly in the full-body stage: ' + JSON.stringify(state.frame));
    await page.locator('#view-full').click();
    await page.waitForTimeout(700);
    const screenshotPath = path.join(screenshotRoot, key + '-full-body.png');
    await page.locator('#stage').screenshot({ path: screenshotPath, animations: 'disabled', timeout: 30000 });
    const pixels = await page.evaluate(() => {
      const canvas = document.getElementById('stage-canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) throw new Error('WebGL context is unavailable during render-pixel validation.');
      const width = canvas.width, height = canvas.height;
      const rgba = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      let bright = 0, chromatic = 0, visible = 0;
      const x0 = Math.floor(width * 0.18), x1 = Math.ceil(width * 0.82);
      const y0 = Math.floor(height * 0.04), y1 = Math.ceil(height * 0.96);
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const offset = (y * width + x) * 4;
          const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2];
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (luma > 72) bright += 1;
          if (luma > 48 && Math.max(r, g, b) - Math.min(r, g, b) > 28) chromatic += 1;
          if (rgba[offset + 3] > 8) visible += 1;
        }
      }
      const sampled = (x1 - x0) * (y1 - y0);
      return {
        width, height,
        centerBrightRatio: bright / sampled,
        centerChromaticRatio: chromatic / sampled,
        centerVisibleRatio: visible / sampled,
      };
    });
    assert.ok(pixels.centerBrightRatio > 0.025, key + ' rendered too dark/black or the model is not visible: ' + JSON.stringify(pixels));
    assert.ok(pixels.centerVisibleRatio > 0.10, key + ' has too few visible pixels in the model canvas: ' + JSON.stringify(pixels));
    await page.locator('#view-face').click();
    await page.waitForFunction(() => window.ZERO_TRACE_DEBUG?.view === 'face');
    await page.waitForTimeout(350);
    const faceScreenshotPath = path.join(screenshotRoot, key + '-face.png');
    await page.locator('#stage').screenshot({ path: faceScreenshotPath, animations: 'disabled', timeout: 30000 });
    const faceScreenshotBytes = (await fs.stat(faceScreenshotPath)).size;
    assert.ok(faceScreenshotBytes > 5000, key + ' face close-up screenshot should contain a rendered model.');
    await page.locator('#view-full').click();
    await page.waitForFunction(() => window.ZERO_TRACE_DEBUG?.view === 'full');
    renderReports.push({
      model: key, path: screenshotPath, facePath: faceScreenshotPath,
      vrmLoaded: state.vrmLoaded, morphs: state.morphs,
      screenshotBytes: (await fs.stat(screenshotPath)).size,
      faceScreenshotBytes, pose: state.pose, frame: state.frame, ...pixels
    });
  }
  await captureModel('kael', first);

  for (const key of modelKeys.slice(1)) {
    await page.locator('[data-model="' + key + '"]').click();
    const state = await waitForModel(key);
    await captureModel(key, state);
  }

  await page.locator('[data-expression="happy"]').click();
  await page.waitForFunction(() => window.ZERO_TRACE_DEBUG?.expression === 'happy');
  await page.locator('[data-viseme="A"]').click();
  await page.waitForFunction(() => window.ZERO_TRACE_DEBUG?.expression === 'viseme A');
  await page.locator('#view-face').click();
  assert.ok(await page.locator('#view-face').evaluate((el) => el.classList.contains('active')));

  const canvasSize = await page.locator('#stage-canvas').evaluate((canvas) => ({ width: canvas.width, height: canvas.height }));
  assert.ok(canvasSize.width > 0 && canvasSize.height > 0, '3D canvas must be rendered.');
  assert.equal(remoteRequests.length, 0, 'Offline preview must not request network resources.');
  assert.deepEqual(errors, [], 'Firefox console must not report runtime errors.');
  assert.ok(renderReports.length === 4 && renderReports.every((item) => item.faceScreenshotBytes > 5000),
    'Every source VRM must pass both full-body and face close-up visual capture.');
  console.log('FIREFOX_FILE_OFFLINE_PASS', JSON.stringify({
    entry, firstModel: first.model, modelsLoaded: 4, morphs: first.morphs,
    canvasSize, renderReports, remoteRequests: 0,
    visualChecks: ['relaxed-arm-pose', 'full-body-camera-fit', 'face-close-up', 'offline-file-loading']
  }));
} finally {
  await browser.close();
}
