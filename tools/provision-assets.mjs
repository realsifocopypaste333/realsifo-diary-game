import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceDir = join(root, "assets", "models");
const publicDir = join(root, "public", "models");
const manifest = JSON.parse(await readFile(join(sourceDir, "character-manifest.json"), "utf8"));
const userAgent = "IDOL-PINGUIN-Demo-Asset-Provisioner/1.0";

await mkdir(publicDir, { recursive: true });

async function isValidImage(path) {
  try {
    const bytes = await readFile(path);
    if (bytes.length < 256) return false;
    const png = bytes.length > 8 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a";
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    return png || jpeg || webp;
  } catch {
    return false;
  }
}

async function download(url, destination, validate, attempts = 5) {
  if (validate && await validate(destination)) {
    console.log("Already provisioned:", destination.split("/").pop());
    return;
  }
  const temp = destination + ".part";
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": userAgent },
        signal: AbortSignal.timeout(180000)
      });
      if (!response.ok || !response.body) throw new Error("HTTP " + response.status);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
      if (validate && !(await validate(temp))) throw new Error("Downloaded asset failed its format check.");
      await rename(temp, destination);
      console.log("Downloaded:", destination.split("/").pop());
      return;
    } catch (error) {
      lastError = error;
      await unlink(temp).catch(() => {});
      if (attempt < attempts) {
        const delay = Math.min(1500 * attempt, 6000);
        console.warn("Retry " + attempt + "/" + attempts + " for " + destination.split("/").pop() + ": " + error.message);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw new Error("Asset download failed after " + attempts + " attempts: " + url + " — " + lastError?.message);
}

// One portrait file is downloaded per character and shared by its card and main-screen display.
for (const item of manifest.humanoids) {
  const filename = item.id + "-portrait.webp";
  await download(item.thumbnail_url, join(publicDir, filename), isValidImage);
  item.thumbnail_file = filename;

  // Remove obsolete low-detail model files so they cannot be used as an accidental fallback.
  await unlink(join(publicDir, item.file)).catch(() => {});
}
await unlink(join(publicDir, manifest.mascot.file)).catch(() => {});
await unlink(join(publicDir, "idol-penguin.bin")).catch(() => {});

const environmentDir = join(root, "public", "environment");
const audioDir = join(root, "public", "audio");
await mkdir(environmentDir, { recursive: true });
await mkdir(audioDir, { recursive: true });
await unlink(join(audioDir, "afterschool-sunbeam-loop.ogg")).catch(() => {});

async function isValidGlb(path, minimumMeshes = 1) {
  try {
    const bytes = await readFile(path);
    if (bytes.length < 1024 || bytes.toString("ascii", 0, 4) !== "glTF") return false;
    if (bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) return false;
    const jsonLength = bytes.readUInt32LE(12);
    if (bytes.toString("ascii", 16, 20) !== "JSON" || jsonLength < 20 || 20 + jsonLength > bytes.length) return false;
    const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
    return document.asset?.version === "2.0" && Array.isArray(document.meshes) && document.meshes.length >= minimumMeshes;
  } catch {
    return false;
  }
}

async function isValidOgg(path) {
  try {
    const bytes = await readFile(path);
    return bytes.length > 250000 && bytes.toString("ascii", 0, 4) === "OggS";
  } catch {
    return false;
  }
}

// Full 3D school-campus environment (46 CC0 models composed into one 165-mesh GLB).
await download(
  "https://cdn.3dassets.dev/assets/30098/v1/model.glb",
  join(environmentDir, "komputek-campus.glb"),
  path => isValidGlb(path, 100)
);

// Stylized anime classroom diorama (CC0 1.0, from Mint).
await download(
  "https://cdn.mint.gg/owned-artifacts/50d73ac3d53def35588dfccb78251099e5034cd4bd5f8917cea062d9a79fe0f8",
  join(environmentDir, "anime-classroom.glb"),
  path => isValidGlb(path, 1)
);

// Brighter Visual Novel Daily title BGM: PM-50, 120 BPM, G major, dialogue-friendly, track-level CC0.
await download(
  "https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm/resolve/main/audio/vn-daily/pm-50-berry-soda-loading-loop.ogg?download=true",
  join(audioDir, "berry-soda-loading-loop.ogg"),
  isValidOgg
);

await writeFile(join(audioDir, "MUSIC-CREDITS.txt"),
  "Berry Soda Loading (PM-50) — Purple Maple (AI王紫楓)\n" +
  "Source: https://bgm.ai-purplemaple.com/\n" +
  "Dataset: https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm\n" +
  "Track file: audio/vn-daily/pm-50-berry-soda-loading-loop.ogg\n" +
  "Genre: Visual Novel Daily · 120 BPM · G Major · dialogue-friendly loop.\n" +
  "Track license: CC0 1.0 Universal (track-level metadata).\n" +
  "The track is AI-assisted (ACE-Step 1.5), curated, loop-engineered and mastered by Purple Maple.\n"
);

await writeFile(join(publicDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const readyFiles = await Promise.all([
  ...manifest.humanoids.map(item => stat(join(publicDir, item.thumbnail_file))),
  stat(join(environmentDir, "komputek-campus.glb")),
  stat(join(environmentDir, "anime-classroom.glb")),
  stat(join(audioDir, "berry-soda-loading-loop.ogg"))
]);
console.log("Asset provisioning complete:", readyFiles.length, "runtime assets (4 shared card portraits, 2 detailed 3D environments and 1 upbeat CC0 title track) are ready.");
