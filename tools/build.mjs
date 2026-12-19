import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const publicModels = new URL("../public/models/", import.meta.url);
const publicEnvironment = new URL("../public/environment/", import.meta.url);
const publicAudio = new URL("../public/audio/", import.meta.url);
const publicMotions = new URL("../public/motions/", import.meta.url);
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
await cp(publicMotions, new URL("../dist/motions/", import.meta.url), { recursive: true });
console.log("Built IDOL PINGUIN Babylon.js menu with detailed 3D campus, shared card/main character portraits, retargeted CC0 VRM motion library and local title soundtrack.");
