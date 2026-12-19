import { build } from "esbuild";
import { cp, mkdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildPenguinModel } from "./build-penguin.mjs";

const dist = new URL("../dist/", import.meta.url);
const publicModels = new URL("../public/models/", import.meta.url);
const publicEnvironment = new URL("../public/environment/", import.meta.url);
const publicAudio = new URL("../public/audio/", import.meta.url);
const mascotPath = fileURLToPath(new URL("../public/models/idol-penguin.gltf", import.meta.url));
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await mkdir(publicModels, { recursive: true });
await mkdir(publicEnvironment, { recursive: true });
await mkdir(publicAudio, { recursive: true });

try {
  await stat(mascotPath);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await buildPenguinModel(mascotPath);
}

await build({
  entryPoints: [new URL("../src/main.js", import.meta.url).pathname],
  outfile: new URL("../dist/app.js", import.meta.url).pathname,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  sourcemap: true,
  minify: false,
  logLevel: "info"
});
await cp(new URL("../index.html", import.meta.url), new URL("../dist/index.html", import.meta.url));
await cp(new URL("../src/menu.css", import.meta.url), new URL("../dist/menu.css", import.meta.url));
await cp(publicModels, new URL("../dist/models/", import.meta.url), { recursive: true });
await cp(publicEnvironment, new URL("../dist/environment/", import.meta.url), { recursive: true });
await cp(publicAudio, new URL("../dist/audio/", import.meta.url), { recursive: true });
console.log("Built IDOL PINGUIN Babylon.js menu with full 3D campus, anime classroom and local soundtrack.");
