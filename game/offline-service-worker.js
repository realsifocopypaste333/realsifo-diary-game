"use strict";
const CACHE_NAME = "idol-pinguin-offline-v1";
const MANIFEST_URL = new URL("./offline-assets.json", self.registration.scope).href;
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const response = await fetch(MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Offline manifest unavailable: " + response.status);
    const manifest = await response.json();
    if (!Array.isArray(manifest.assets) || manifest.assets.length < 160) throw new Error("Offline manifest incomplete.");
    const cache = await caches.open(CACHE_NAME);
    await cache.add(MANIFEST_URL);
    const urls = manifest.assets.map(path => new URL(path, self.registration.scope).href);
    await cache.addAll(urls);
    for (const url of urls) if (!(await cache.match(url))) throw new Error("Offline cache verification failed: " + url);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("idol-pinguin-offline-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
async function cachedResponse(request) {
  const cache = await caches.open(CACHE_NAME);
  const response = await cache.match(new Request(request.url, { method: "GET" }));
  if (!response) return null;
  if (request.method === "HEAD") return new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers });
  const range = request.headers.get("range");
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416 });
  const bytes = await response.clone().arrayBuffer();
  const size = bytes.byteLength;
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[1] && match[2] ? Number(match[2]) : size - 1;
  if (start >= size || end < start) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  end = Math.min(end, size - 1);
  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}
self.addEventListener("fetch", event => {
  const request = event.request;
  if (!["GET", "HEAD"].includes(request.method)) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await cachedResponse(request);
    if (cached) return cached;
    try { return await fetch(request); }
    catch (error) {
      if (request.mode === "navigate") {
        const cache = await caches.open(CACHE_NAME);
        const shell = await cache.match(new URL("./index.html", self.registration.scope).href);
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
