import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceDir = join(root, "assets", "models");
const publicDir = join(root, "public", "models");
const manifest = JSON.parse(await readFile(join(sourceDir, "character-manifest.json"), "utf8"));
const userAgent = "IDOL-PINGUIN-Demo-Asset-Provisioner/1.0";

await mkdir(publicDir, { recursive: true });

async function isValidVrm(path) {
  try {
    const handle = await readFile(path);
    if (handle.length < 512 || handle.toString("ascii", 0, 4) !== "glTF") return false;
    const version = handle.readUInt32LE(4);
    const declaredLength = handle.readUInt32LE(8);
    const chunkLength = handle.readUInt32LE(12);
    if (version !== 2 || declaredLength !== handle.length || handle.toString("ascii", 16, 20) !== "JSON") return false;
    if (chunkLength <= 0 || 20 + chunkLength > handle.length) return false;
    const json = JSON.parse(handle.toString("utf8", 20, 20 + chunkLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
    return Boolean(json.asset && json.asset.version);
  } catch {
    return false;
  }
}

async function download(url, destination, validate) {
  if (validate && await validate(destination)) {
    console.log("Already provisioned:", destination.split("/").pop());
    return;
  }
  const temp = destination + ".part";
  const response = await fetch(url, { headers: { "User-Agent": userAgent }, signal: AbortSignal.timeout(180000) });
  if (!response.ok || !response.body) throw new Error("Asset download failed (" + response.status + "): " + url);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
  if (validate && !(await validate(temp))) {
    throw new Error("Downloaded asset failed its format check: " + url);
  }
  await rename(temp, destination);
  console.log("Downloaded:", destination.split("/").pop());
}

for (const item of manifest.humanoids) {
  const target = join(publicDir, item.file);
  await download(item.model_url, target, isValidVrm);

  try {
    const thumbnailResponse = await fetch(item.thumbnail_url, {
      headers: { "User-Agent": userAgent },
      signal: AbortSignal.timeout(45000)
    });
    if (thumbnailResponse.ok) {
      const type = (thumbnailResponse.headers.get("content-type") || "").toLowerCase();
      const extension = type.includes("webp") ? ".webp" : type.includes("jpeg") ? ".jpg" : ".png";
      const filename = item.id + "-portrait" + extension;
      const destination = join(publicDir, filename);
      const bytes = Buffer.from(await thumbnailResponse.arrayBuffer());
      if (bytes.length > 256 && type.startsWith("image/")) {
        await writeFile(destination, bytes);
        item.thumbnail_file = filename;
      }
    }
  } catch (error) {
    console.warn("Portrait thumbnail unavailable for " + item.id + ": " + error.message);
  }
}

const compressedMascot = await readFile(join(sourceDir, "idol-penguin.gltf.gz.b64"), "utf8");
const mascotBytes = gunzipSync(Buffer.from(compressedMascot.trim(), "base64"));
const mascotJson = JSON.parse(mascotBytes.toString("utf8"));
if (mascotJson.asset?.version !== "2.0" || !Array.isArray(mascotJson.meshes) || mascotJson.meshes.length < 10) {
  throw new Error("The custom Idol Penguin glTF asset failed its validation check.");
}
await writeFile(join(publicDir, manifest.mascot.file), JSON.stringify(mascotJson));
await writeFile(join(publicDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const files = await Promise.all([...manifest.humanoids.map(item => stat(join(publicDir, item.file))), stat(join(publicDir, manifest.mascot.file))]);
console.log("3D asset provisioning complete:", files.length, "models ready in public/models/.");
