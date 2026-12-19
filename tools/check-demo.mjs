import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const environmentSource = await readFile(new URL("../src/environment.js", import.meta.url), "utf8");
const music = await readFile(new URL("../src/music.js", import.meta.url), "utf8");
const testCss = await readFile(new URL("../src/menu.css", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../assets/models/character-manifest.json", import.meta.url), "utf8"));

function parseGlb(bytes, label) {
  assert.ok(bytes.length > 1024, label + " must be a substantial GLB model");
  assert.equal(bytes.toString("ascii", 0, 4), "glTF", label + " must have a GLB signature");
  assert.equal(bytes.readUInt32LE(4), 2, label + " must use glTF 2.0");
  assert.equal(bytes.readUInt32LE(8), bytes.length, label + " declared length must match its real file size");
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.toString("ascii", 16, 20), "JSON", label + " must begin with a glTF JSON chunk");
  return JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replaceAll("\\0", "").trim());
}

function assertImage(bytes, label) {
  const png = bytes.length > 8 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a";
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  assert.ok(bytes.length > 256 && (png || jpeg || webp), label + " must be a real image portrait");
}

assert.match(html, /id="world"/, "Full-screen Babylon canvas must be present");
assert.match(html, /id="main-cast"/, "Main cast portrait layer must be present");
assert.match(html, /id="music-toggle"/, "Music control must be present");
assert.match(main, /loadAnimeCampus/, "Main scene must load the real detailed campus GLB");
assert.doesNotMatch(main, /camera\\.alpha\\s*=/, "The main menu camera must stay fixed without orbiting around the scene");
assert.ok(testCss.includes("anime-idle-breathe"), "The main character portraits must have gentle anime idle motion");
assert.ok(testCss.includes("cast-entrance"), "The cast must enter with a cinematic staged reveal");
assert.match(main, /setCharacterPortrait/, "Main character images must use the roster portrait loader");
assert.match(main, /stageImage\.src = imageUrl/, "Main stage and card must use the exact same portrait URL");
assert.match(main, /cardImage\.src = imageUrl/, "Character card must use the shared portrait URL");
assert.doesNotMatch(main, /babylon-vrm-loader|createHumanoidMotionController|loadHumanoid|loadPenguin|idol-penguin\.gltf/, "Old low-detail avatar meshes must not be rendered");
assert.doesNotMatch(main, /SceneLoader\.ImportMeshAsync/, "The main menu must not load substitute character meshes");
assert.match(main, /main-cast-member/, "Main cast selection must be linked to the cards");
assert.match(html, /data-stage-character="idol_penguin"[\s\S]*?🐧/, "The penguin main display must match the card mascot");

assert.ok(environmentSource.includes("komputek-campus.glb"), "The imported outdoor campus model must be used");
assert.ok(environmentSource.includes("anime-classroom.glb"), "The separate stylized anime classroom must be used");
assert.match(environmentSource, /renderOutline = true/, "The environment must have anime ink outlines");
assert.match(environmentSource, /CellMaterial/, "The campus and classroom must use Babylon.js cel shading");
assert.match(environmentSource, /computeHighLevel = true/, "Anime shading must use multi-level light bands");

assert.ok(music.includes("berry-soda-loading-loop.ogg"), "The new upbeat title BGM file must be used");
assert.ok(music.includes("audio.loop = true"), "The BGM must loop continuously");
assert.ok(music.includes("KOMPUTEK THEME"), "The music UI must name the new title theme");
assert.doesNotMatch(music, /AudioContext|createOscillator/, "Synthesized placeholder music must not be used");

assert.equal(manifest.humanoids.length, 4, "Four official character portraits must be defined");
assert.equal(manifest.project_license, "CC0 1.0");
assert.ok(manifest.humanoids.every(item => item.thumbnail_url.startsWith("https://handy.moe/3d/img/")), "Every character card must have an official source portrait");

for (const item of manifest.humanoids) {
  const bytes = await readFile(new URL("../public/models/" + item.id + "-portrait.webp", import.meta.url));
  assertImage(bytes, item.display_name);
}

const campusBytes = await readFile(new URL("../public/environment/komputek-campus.glb", import.meta.url));
const campus = parseGlb(campusBytes, "Komputek full campus");
assert.ok(campus.meshes?.length >= 100, "Full campus must contain the composed 165-mesh school/street environment");

const classroomBytes = await readFile(new URL("../public/environment/anime-classroom.glb", import.meta.url));
const classroom = parseGlb(classroomBytes, "Anime classroom");
assert.ok(classroom.meshes?.length >= 1, "Stylized classroom diorama must contain a real mesh");

const ogg = await readFile(new URL("../public/audio/berry-soda-loading-loop.ogg", import.meta.url));
assert.ok(ogg.length > 250000, "The new title soundtrack must be a real full-length OGG file");
assert.equal(ogg.toString("ascii", 0, 4), "OggS", "The soundtrack must have a valid OGG page signature");
const credits = await readFile(new URL("../public/audio/MUSIC-CREDITS.txt", import.meta.url), "utf8");
assert.ok(credits.includes("Berry Soda Loading"), "The soundtrack credits must name the selected track");
assert.ok(credits.includes("CC0 1.0"), "The selected soundtrack must have track-level CC0 metadata");
assert.ok(credits.includes("120 BPM"), "The soundtrack credits must document the upbeat tempo");

await stat(new URL("../dist/environment/komputek-campus.glb", import.meta.url));
await stat(new URL("../dist/environment/anime-classroom.glb", import.meta.url));
await stat(new URL("../dist/audio/berry-soda-loading-loop.ogg", import.meta.url));
for (const item of manifest.humanoids) {
  await stat(new URL("../dist/models/" + item.id + "-portrait.webp", import.meta.url));
}
console.log("Demo checks passed: detailed 3D campus, exact same main/card portraits, no low-detail character meshes, and upbeat CC0 loop BGM.");
