"use strict";
const CACHE_NAME = "idol-pinguin-offline-v2";
const MANIFEST_URL = new URL("./offline-assets.json", self.registration.scope).href;
const PRECACHE_BATCH_SIZE = 3;

async function notifyClients(message) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) client.postMessage(message);
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    try {
      const response = await fetch(MANIFEST_URL, { cache: "no-store" });
      if (!response.ok) throw new Error("Offline manifest unavailable: " + response.status);
      const manifest = await response.json();
      if (manifest.schema !== 1 || manifest.cacheName !== CACHE_NAME ||
          !Array.isArray(manifest.assets) || manifest.assets.length < 160 ||
          manifest.assetCount !== manifest.assets.length) {
        throw new Error("Offline manifest is incomplete or incompatible.");
      }
      const cache = await caches.open(CACHE_NAME);
      await cache.add(MANIFEST_URL);
      const urls = manifest.assets.map(path => {
        if (typeof path !== "string" || !path.startsWith("./") || path.includes("..") || path.includes("://")) {
          throw new Error("Unsafe non-local path in offline manifest: " + path);
        }
        const url = new URL(path, self.registration.scope);
        if (url.origin !== self.location.origin) throw new Error("Offline asset is not same-origin: " + path);
        return url.href;
      });
      await notifyClients({ type: "OFFLINE_CACHE_PROGRESS", completed: 0, total: urls.length });
      for (let offset = 0; offset < urls.length; offset += PRECACHE_BATCH_SIZE) {
        const batch = urls.slice(offset, offset + PRECACHE_BATCH_SIZE);
        await cache.addAll(batch);
        await notifyClients({
          type: "OFFLINE_CACHE_PROGRESS",
          completed: Math.min(offset + batch.length, urls.length),
          total: urls.length,
          lastAsset: batch[batch.length - 1]
        });
      }
      const missing = [];
      for (const url of urls) if (!(await cache.match(url))) missing.push(url);
      if (missing.length) throw new Error("Offline cache verification failed for " + missing.length + " assets.");
      await notifyClients({ type: "OFFLINE_CACHE_COMPLETE", completed: urls.length, total: urls.length });
      await self.skipWaiting();
    } catch (error) {
      await notifyClients({ type: "OFFLINE_CACHE_FAILED", message: String(error && error.message || error) });
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      key.startsWith("idol-pinguin-offline-") && key !== CACHE_NAME
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function cachedResponse(request) {
  const cache = await caches.open(CACHE_NAME);
  const response = await cache.match(new Request(request.url, { method: "GET" }));
  if (!response) return null;
  if (request.method === "HEAD") {
    return new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers });
  }
  const range = request.headers.get("range");
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416 });
  const bytes = await response.clone().arrayBuffer();
  const size = bytes.byteLength;
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[1] && match[2] ? Number(match[2]) : size - 1;
  if (start >= size || end < start) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  }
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
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") {
        const cache = await caches.open(CACHE_NAME);
        const shell = await cache.match(new URL("./index.html", self.registration.scope).href);
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
