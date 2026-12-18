"use strict";
const CACHE_NAME = "idol-pinguin-offline-v2";
const MANIFEST_URL = new URL("./offline-assets.json", self.registration.scope).href;
const PRECACHE_BATCH_SIZE = 3;
let cacheRepairPromise = null;

async function notifyClients(message) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) client.postMessage(message);
}

async function ensureOfflineCache() {
  if (cacheRepairPromise) return cacheRepairPromise;
  cacheRepairPromise = (async () => {
    const response = await fetch(MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Offline manifest unavailable: " + response.status);
    const manifest = await response.clone().json();
    if (manifest.schema !== 1 || manifest.cacheName !== CACHE_NAME ||
        !Array.isArray(manifest.assets) || manifest.assets.length < 160 ||
        manifest.assetCount !== manifest.assets.length ||
        !manifest.assetSizes || typeof manifest.assetSizes !== "object") {
      throw new Error("Offline manifest is incomplete or incompatible.");
    }
    const cache = await caches.open(CACHE_NAME);
    await cache.put(MANIFEST_URL, response.clone());
    const urls = manifest.assets.map(path => {
      if (typeof path !== "string" || !path.startsWith("./") || path.includes("..") || path.includes("://")) {
        throw new Error("Unsafe non-local path in offline manifest: " + path);
      }
      const url = new URL(path, self.registration.scope);
      if (url.origin !== self.location.origin) throw new Error("Offline asset is not same-origin: " + path);
      if (!Number.isSafeInteger(manifest.assetSizes[path]) || manifest.assetSizes[path] <= 0) {
        throw new Error("Offline manifest has no valid byte size for: " + path);
      }
      return url.href;
    });
    let completed = 0, reused = 0, downloaded = 0;
    await notifyClients({ type: "OFFLINE_CACHE_PROGRESS", completed, reused, downloaded, total: urls.length });
    for (let offset = 0; offset < urls.length; offset += PRECACHE_BATCH_SIZE) {
      const batch = urls.slice(offset, offset + PRECACHE_BATCH_SIZE);
      await Promise.all(batch.map(async url => {
        if (await cache.match(url)) {
          completed += 1;
          reused += 1;
          return;
        }
        let lastError;
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          try {
            const assetResponse = await fetch(url, { cache: "reload" });
            if (!assetResponse.ok || assetResponse.type === "opaque") {
              throw new Error("HTTP " + assetResponse.status + " for " + url);
            }
            await cache.put(url, assetResponse);
            completed += 1;
            downloaded += 1;
            return;
          } catch (error) {
            lastError = error;
            if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 400 * attempt));
          }
        }
        throw new Error("Could not cache " + url + " after 3 attempts: " +
          String(lastError && lastError.message || lastError));
      }));
      await notifyClients({
        type: "OFFLINE_CACHE_PROGRESS",
        completed,
        reused,
        downloaded,
        total: urls.length,
        lastAsset: batch[batch.length - 1]
      });
    }
    const missing = [];
    for (const url of urls) if (!(await cache.match(url))) missing.push(url);
    if (missing.length) throw new Error("Offline cache verification failed for " + missing.length + " assets.");
    await notifyClients({ type: "OFFLINE_CACHE_COMPLETE", completed: urls.length, reused, downloaded, total: urls.length });
    return { total: urls.length, reused, downloaded };
  })();
  try {
    return await cacheRepairPromise;
  } finally {
    cacheRepairPromise = null;
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    try {
      await ensureOfflineCache();
      await self.skipWaiting();
    } catch (error) {
      await notifyClients({ type: "OFFLINE_CACHE_FAILED", message: String(error && error.message || error) });
      throw error;
    }
  })());
});

self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type !== "OFFLINE_CACHE_REPAIR") return;
  event.waitUntil((async () => {
    try {
      const result = await ensureOfflineCache();
      if (event.source) event.source.postMessage({
        type: "OFFLINE_CACHE_REPAIR_COMPLETE",
        requestId: data.requestId,
        total: result.total
      });
    } catch (error) {
      const message = String(error && error.message || error);
      if (event.source) event.source.postMessage({
        type: "OFFLINE_CACHE_REPAIR_FAILED",
        requestId: data.requestId,
        message
      });
      await notifyClients({ type: "OFFLINE_CACHE_FAILED", message });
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
