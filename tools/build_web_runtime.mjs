import { build } from "esbuild";
import { mkdir, readdir, copyFile, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const piperDist = path.join(root, "node_modules", "@realtimex", "piper-tts-web", "dist");

async function walk(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await walk(target));
    else found.push(target);
  }
  return found;
}

// Patch pristine Piper builds, and accept the exact already-patched form.
let patched = 0;
let alreadyPatched = 0;
const legacyPattern = /(?:const|let|var)\s+speakerId\s*=\s*0\s*;/g;
const dynamicPattern = /(?:const|let|var)\s+speakerId\s*=\s*Number\(this\.speakerId\s*\?\?\s*0\)\s*;/g;

for (const file of await walk(piperDist)) {
  if (!file.endsWith(".js")) continue;
  const source = await readFile(file, "utf8");
  const legacyCount = [...source.matchAll(legacyPattern)].length;
  const dynamicCount = [...source.matchAll(dynamicPattern)].length;
  if (legacyCount && dynamicCount) throw new Error("Ambiguous Piper speakerId implementation: " + file);
  if (legacyCount) {
    if (legacyCount !== 1) throw new Error("Unexpected Piper speakerId patch count: " + legacyCount);
    await writeFile(file, source.replace(legacyPattern, "const speakerId = Number(this.speakerId ?? 0);"));
    patched += legacyCount;
  } else {
    alreadyPatched += dynamicCount;
  }
}
if (patched + alreadyPatched !== 1) {
  throw new Error("Expected exactly one Piper speakerId implementation; patched=" +
    patched + ", alreadyPatched=" + alreadyPatched);
}
console.log("PASS: Piper multi-speaker support verified.");

// Copy both ONNX Runtime ESM modules and their matching WASM binaries.
const target = path.join(root, "game", "assets", "piper-runtime");
const onnxTarget = path.join(target, "onnx");
await mkdir(onnxTarget, { recursive: true });
await mkdir(path.join(root, "game", "assets", "vendor"), { recursive: true });

const onnxDist = path.join(root, "node_modules", "onnxruntime-web", "dist");
const onnxFiles = await walk(onnxDist);
const requiredOnnxFiles = [
  "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
  "ort-wasm-simd-threaded.jsep.mjs"
];
for (const name of requiredOnnxFiles) {
  const file = onnxFiles.find(candidate => path.basename(candidate) === name);
  if (!file) throw new Error("Missing ONNX Runtime Web asset: " + name);
  await copyFile(file, path.join(onnxTarget, name));
}
console.log("PASS: all four ONNX Runtime ESM/WASM assets copied.");

const piperPackage = path.join(root, "node_modules", "@diffusionstudio", "piper-wasm");
const piperFiles = await walk(piperPackage);
for (const suffix of ["piper_phonemize.wasm", "piper_phonemize.data"]) {
  const file = piperFiles.find(candidate => candidate.endsWith(suffix));
  if (!file) throw new Error("Missing local Piper phonemizer asset: " + suffix);
  await copyFile(file, path.join(target, suffix));
}

await build({
  entryPoints: ["game/game.js"],
  outfile: "game/assets/vendor/game-runtime.js",
  bundle: true,
  minify: true,
  sourcemap: false,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  treeShaking: true,
  legalComments: "eof",
  external: ["fs", "path"],
  logLevel: "info"
});

console.log("PASS: bundled local Babylon.js + VRM loader + browser Piper ONNX runtime.");
console.log("PASS: copied local Piper phonemizer WASM/data.");

// Generate a same-origin precache list after all provisioned runtime assets exist.
const gameRoot = path.join(root, "game");
const offlineManifestPath = path.join(gameRoot, "offline-assets.json");
const offlineFiles = (await walk(gameRoot)).filter(file => file !== offlineManifestPath).sort();
const offlineStats = await Promise.all(offlineFiles.map(file => stat(file)));
const offlineAssets = offlineFiles.map(file => "./" + path.relative(gameRoot, file).split(path.sep).join("/"));
const assetBytes = offlineStats.reduce((total, item) => total + item.size, 0);
const piperOpfsBytes = offlineFiles.reduce((total, file, index) => {
  const name = path.basename(file);
  return total + (name === "en_US-libritts_r-medium.onnx" ||
    name === "en_US-libritts_r-medium.onnx.json" ? offlineStats[index].size : 0);
}, 0);
const requiredStorageBytes = assetBytes + piperOpfsBytes + (32 * 1024 * 1024);
const assetSizes = Object.fromEntries(offlineAssets.map((asset, index) => [asset, offlineStats[index].size]));
await writeFile(offlineManifestPath, JSON.stringify({
  schema: 1, cacheName: "idol-pinguin-offline-v3",
  assetCount: offlineAssets.length, assetBytes, piperOpfsBytes,
  requiredStorageBytes, assetSizes, assets: offlineAssets
}, null, 2) + "\n");
if (offlineAssets.length < 160 || assetBytes <= 100_000_000 ||
    piperOpfsBytes <= 70_000_000 || requiredStorageBytes <= assetBytes + piperOpfsBytes) {
  throw new Error("Offline manifest incomplete or storage estimate invalid.");
}
console.log("PASS: generated offline precache manifest with " + offlineAssets.length +
  " local files (" + (assetBytes / 1048576).toFixed(1) + " MiB cache; " +
  (piperOpfsBytes / 1048576).toFixed(1) + " MiB OPFS; " +
  (requiredStorageBytes / 1048576).toFixed(1) + " MiB estimated total).");