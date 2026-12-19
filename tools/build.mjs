import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = new URL("../dist/", import.meta.url);
const publicModels = new URL("../public/models/", import.meta.url);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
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
try {
  await cp(publicModels, new URL("../dist/models/", import.meta.url), { recursive: true });
  console.log("Copied all locally provisioned 3D models and portraits.");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  console.warn("3D models are not provisioned yet. Run npm start to download them automatically.");
}
console.log("Built IDOL PINGUIN Babylon.js menu in dist/.");
