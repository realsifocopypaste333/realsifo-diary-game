import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
const dist = new URL("../dist/", import.meta.url);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await build({
  entryPoints: [new URL("../src/main.js", import.meta.url).pathname],
  outfile: new URL("../dist/app.js", import.meta.url).pathname,
  bundle: true, format: "esm", platform: "browser", target: ["es2020"],
  sourcemap: true, minify: false, logLevel: "info"
});
await cp(new URL("../index.html", import.meta.url), new URL("../dist/index.html", import.meta.url));
await cp(new URL("../src/menu.css", import.meta.url), new URL("../dist/menu.css", import.meta.url));
console.log("Built IDOL PINGUIN Babylon.js menu in dist/.");
