import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../assets/models/character-manifest.json", import.meta.url), "utf8"));
const penguinPath = new URL("../public/models/idol-penguin.gltf", import.meta.url);
const penguin = JSON.parse(await readFile(penguinPath, "utf8"));

assert.match(html, /id="world"/, "Babylon canvas must be present");
assert.match(html, /id="music-toggle"/, "Music control must be present");
assert.match(main, /autoLoadCharacters\(\)/, "3D cast must auto-load");
assert.match(main, /SceneLoader\.ImportMeshAsync/, "Babylon loader must import real model files");
assert.match(main, /babylon-vrm-loader|vrmManagers/, "VRM loader manager must be used");
assert.match(music, /startScheduler/, "Music sequencer must have a scheduler");
assert.match(music, /kick\(/, "Music must contain a kick drum part");
assert.match(music, /snare\(/, "Music must contain a snare part");
assert.equal(manifest.humanoids.length, 4, "Four CC0 VRM preview sources must be defined");
assert.equal(manifest.mascot.file, "idol-penguin.gltf");
assert.equal(penguin.asset?.version, "2.0");
assert.ok(penguin.nodes?.[0]?.children?.length >= 5, "Penguin parts must share one root node");
assert.ok(penguin.meshes?.length >= 5, "Custom penguin must contain multiple mesh parts");
assert.ok(penguin.meshes.every(mesh => mesh.primitives?.length), "Every penguin material group must have renderable primitives");
await stat(penguinPath);
console.log("Demo checks passed: Babylon canvas, auto-load path, layered music, CC0 manifest and generated 3D penguin glTF.");
