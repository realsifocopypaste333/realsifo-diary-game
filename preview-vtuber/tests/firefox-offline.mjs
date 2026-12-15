import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { firefox } from 'playwright';

const root = path.resolve('..', 'dist/IDOL-PINGUIN-OFFLINE');
const entry = pathToFileURL(path.join(root, 'index.html')).href;
const browser = await firefox.launch({ headless: true });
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

try {
  await page.goto(entry, { waitUntil: 'load' });
  await page.waitForFunction(() => window.ZERO_TRACE_DEBUG?.vrmLoaded === true, null, { timeout: 90000 });
  const first = await page.evaluate(() => ({ ...window.ZERO_TRACE_DEBUG }));
  assert.equal(first.model, 'kael');
  assert.ok(Number(first.morphs) >= 30, 'The first model should expose its facial morphs.');

  for (const key of ['lyra', 'nova', 'shade']) {
    await page.locator('[data-model="' + key + '"]').click();
    await page.waitForFunction((expected) => window.ZERO_TRACE_DEBUG?.model === expected && window.ZERO_TRACE_DEBUG?.vrmLoaded === true, key, { timeout: 90000 });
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
