import { build } from "esbuild";
import { mkdir, readdir, copyFile, readFile, writeFile } from "node:fs/promises";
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

// Upstream pins multi-speaker inference to speaker zero. Enable the real ONNX sid input.
let patched = 0;
for (const file of await walk(piperDist)) {
  if (!file.endsWith(".js")) continue;
  const source = await readFile(file, "utf8");
  const next = source.replace(/(?:const|let|var)\s+speakerId\s*=\s*0\s*;/g,
    "const speakerId = Number(this.speakerId ?? 0);");
  if (next !== source) {
    await writeFile(file, next);
    patched += 1;
  }
}
if (patched !== 1) {
  throw new Error("Expected exactly one Piper speakerId=0 patch point; found " + patched +
    ". Review the pinned @realtimex/piper-tts-web package before continuing.");
}

const target = path.join(root, "game", "assets", "piper-runtime");
const onnxTarget = path.join(target, "onnx");
await mkdir(onnxTarget, { recursive: true });
await mkdir(path.join(root, "game", "assets", "vendor"), { recursive: true });

const onnxDist = path.join(root, "node_modules", "onnxruntime-web", "dist");
const onnxFiles = (await walk(onnxDist)).filter(file =>
  /^ort-wasm.*\.(?:wasm|mjs)$/.test(path.basename(file))
);
const requiredOnnxFiles = [
  "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
  "ort-wasm-simd-threaded.jsep.mjs"
];
const availableOnnxFiles = new Set(onnxFiles.map(file => path.basename(file)));
for (const name of requiredOnnxFiles) {
  if (!availableOnnxFiles.has(name)) {
    throw new Error("Missing ONNX Runtime Web module/WASM asset: " + name);
  }
}
for (const file of onnxFiles) {
  await copyFile(file, path.join(onnxTarget, path.basename(file)));
}

const piperPackage = path.join(root, "node_modules", "@diffusionstudio", "piper-wasm");
const piperFiles = (await walk(piperPackage)).filter(file =>
  file.endsWith("piper_phonemize.wasm") || file.endsWith("piper_phonemize.data"));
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
console.log("PASS: copied ONNX Runtime Web ESM modules + WASM binaries and Piper phonemizer WASM/data locally.");
