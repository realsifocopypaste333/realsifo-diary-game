import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { firefox } from 'playwright';

const root = path.resolve('..', 'dist/IDOL-PINGUIN-OFFLINE');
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
  const first = await waitForModel('kael');
  assert.ok(Number(first.morphs) >= 30, 'The first model should expose its facial morphs.');

  for (const key of ['lyra', 'nova', 'shade']) {
    await page.locator('[data-model="' + key + '"]').click();
    await waitForModel(key);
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
  console.log('FIREFOX_FILE_OFFLINE_PASS', JSON.stringify({ entry, firstModel: first.model, modelsLoaded: 4, morphs: first.morphs, canvasSize, remoteRequests: 0 }));
} finally {
  await browser.close();
}
