import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
const source = await readFile(new URL("../game/offline-service-worker.js", import.meta.url), "utf8");
const scope = "https://example.test/game/";
const manifestUrl = new URL("./offline-assets.json", scope).href;
const assets = Array.from({ length: 160 }, (_, i) => "./assets/test-" + i + ".bin");
const manifest = { schema: 1, cacheName: "idol-pinguin-offline-v2", assetCount: assets.length, assets,
  assetSizes: Object.fromEntries(assets.map(path => [path, 12])) };
const store = new Map();
const key = value => typeof value === "string" ? value : value.url;
for (const path of assets) { const url = new URL(path, scope).href; if (path !== assets[73]) store.set(url, new Response("cached")); }
const cache = { async match(request) { return store.get(key(request)) || null; },
  async put(request, response) { store.set(key(request), response.clone()); },
  async delete(request) { return store.delete(key(request)); } };
const listeners = new Map(), clientMessages = [];
let assetFetches = 0;
const fakeSelf = { location: { origin: "https://example.test" }, registration: { scope },
  addEventListener(type, callback) { listeners.set(type, callback); }, async skipWaiting() {},
  clients: { async matchAll() { return [{ postMessage(message) { clientMessages.push(message); } }]; }, async claim() {} } };
async function fakeFetch(input) {
  const url = typeof input === "string" ? input : input.url;
  if (url === manifestUrl) return new Response(JSON.stringify(manifest), { status: 200, headers: { "content-type": "application/json" } });
  if (assets.some(path => new URL(path, scope).href === url)) { assetFetches += 1; return new Response("repaired", { status: 200 }); }
  throw new Error("Unexpected network request: " + url);
}
const context = { self: fakeSelf, caches: { async open() { return cache; }, async keys() { return ["idol-pinguin-offline-v2"]; } },
  fetch: fakeFetch, URL, Request, Response, Headers, Promise, setTimeout, clearTimeout, console };
vm.runInNewContext(source, context, { filename: "offline-service-worker.js" });
const install = { waitUntil(promise) { this.promise = promise; } };
await listeners.get("install")(install); await install.promise;
assert.equal(assetFetches, 1, "worker must fetch only the one missing file, not 159 cached files");
assert.ok(store.has(new URL(assets[73], scope).href), "worker must repair the missing cached asset");
const replies = [];
const repair = { data: { type: "OFFLINE_CACHE_REPAIR", requestId: "cache-reuse-test" },
  source: { postMessage(message) { replies.push(message); } }, waitUntil(promise) { this.promise = promise; } };
await listeners.get("message")(repair); await repair.promise;
assert.equal(assetFetches, 1, "second startup repair must reuse cached files without re-downloading");
assert.ok(replies.some(message => message.type === "OFFLINE_CACHE_REPAIR_COMPLETE" && message.requestId === "cache-reuse-test"));
const done = clientMessages.find(message => message.type === "OFFLINE_CACHE_COMPLETE");
assert.equal(done.reused, 159); assert.equal(done.downloaded, 1);
console.log("PASS: offline service worker repairs only missing assets and reuses cached files on later startup.");
