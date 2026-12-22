import { createWriteStream } from "node:fs";
import { copyFile, mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceDir = join(root, "assets", "models");
const publicDir = join(root, "public", "models");
const environmentDir = join(root, "public", "environment");
const audioDir = join(root, "public", "audio");
const animationSourceDir = join(root, "assets", "animations");
const animationDir = join(root, "public", "animations");
const manifest = JSON.parse(await readFile(join(sourceDir, "character-manifest.json"), "utf8"));
const campusManifest = JSON.parse(await readFile(join(root, "assets", "environment", "campus-assets.json"), "utf8"));
const userAgent = "IDOL-PINGUIN-Demo-Asset-Provisioner/2.0";

await Promise.all([
  mkdir(publicDir, { recursive: true }),
  mkdir(environmentDir, { recursive: true }),
  mkdir(audioDir, { recursive: true }),
  mkdir(animationDir, { recursive: true })
]);

// This MIT-licensed VRMA file is checked into the repository with its provenance.
// The Babylon.js runtime loads this clip and retargets it onto the selected VRM humanoid.
await Promise.all([
  copyFile(
    join(animationSourceDir, "idle_loop.vrma"),
    join(animationDir, "idle_loop.vrma")
  ),
  copyFile(
    join(animationSourceDir, "idle_loop.manifest.json"),
    join(animationDir, "idle_loop.manifest.json")
  )
]);
console.log("Provisioned sourced VRMA idle clip and its verified humanoid map.");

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
      if (validate && !(await validate(temp))) throw new Error("Downloaded asset failed format/detail validation.");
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

async function isValidImage(path) {
  try {
    const bytes = await readFile(path);
    const png = bytes.length > 8 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a";
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    return bytes.length > 256 && (png || jpeg || webp);
  } catch {
    return false;
  }
}

async function isValidVrm(path) {
  try {
    const bytes = await readFile(path);
    if (bytes.length < 500000 || bytes.toString("ascii", 0, 4) !== "glTF") return false;
    if (bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) return false;
    const jsonLength = bytes.readUInt32LE(12);
    if (bytes.toString("ascii", 16, 20) !== "JSON" || 20 + jsonLength > bytes.length) return false;
    const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
    const vrm = document.extensions?.VRM;
    if (document.asset?.version !== "2.0" || !vrm || !Array.isArray(document.skins) || !document.skins.length) return false;

    // A VTuber avatar needs mapped humanoid bones, vertex skin weights and facial
    // blendshapes—not merely a GLB file with an arbitrary skin attached.
    const humanBones = vrm.humanoid?.humanBones;
    if (!Array.isArray(humanBones)) return false;
    const mappedBones = new Set(humanBones.map(entry => entry?.bone).filter(Boolean));
    const requiredBones = ["hips", "spine", "head", "leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm", "leftHand", "rightHand", "leftUpperLeg", "rightUpperLeg"];
    if (!requiredBones.every(name => mappedBones.has(name))) return false;

    const hasWeightedGeometry = (document.meshes || []).some(mesh =>
      (mesh.primitives || []).some(primitive =>
        Number.isInteger(primitive.attributes?.JOINTS_0) &&
        Number.isInteger(primitive.attributes?.WEIGHTS_0)
      )
    );
    if (!hasWeightedGeometry || !document.skins.some(skin => (skin.joints || []).length >= 15)) return false;

    const groups = vrm.blendShapeMaster?.blendShapeGroups || [];
    const hasBlink = groups.some(group =>
      /blink/i.test(String(group.presetName || "") + " " + String(group.name || "")) &&
      Array.isArray(group.binds) && group.binds.length > 0
    );
    return hasBlink;
  } catch {
    return false;
  }
}

async function inspectVrmMaterials(path, label) {
  const bytes = await readFile(path);
  if (bytes.toString("ascii", 0, 4) !== "glTF" || bytes.readUInt32LE(4) !== 2) {
    throw new Error("Cannot inspect materials in an invalid VRM: " + path);
  }
  const jsonLength = bytes.readUInt32LE(12);
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  const vrm = document.extensions?.VRM;
  const properties = new Map((vrm?.materialProperties || []).map(property => [String(property.name || ""), property]));
  const usage = new Map();
  for (const node of document.nodes || []) {
    if (!Number.isInteger(node.mesh)) continue;
    const mesh = document.meshes?.[node.mesh];
    for (const primitive of mesh?.primitives || []) {
      if (!Number.isInteger(primitive.material)) continue;
      const names = usage.get(primitive.material) || new Set();
      names.add(String(node.name || mesh.name || "unnamed mesh"));
      usage.set(primitive.material, names);
    }
  }

  const binHeaderOffset = 20 + jsonLength;
  const binStart = binHeaderOffset + 8;
  const imageFacts = imageIndex => {
    const image = document.images?.[imageIndex];
    if (!image) return null;
    if (!Number.isInteger(image.bufferView)) return {
      name: image.name || null,
      mimeType: image.mimeType || null,
      external: true,
      width: null,
      height: null
    };
    const view = document.bufferViews?.[image.bufferView];
    if (!view) return null;
    const offset = binStart + (view.byteOffset || 0);
    const length = view.byteLength || 0;
    const signature = bytes.toString("ascii", offset, Math.min(offset + 12, bytes.length));
    let width = null;
    let height = null;
    if (signature.startsWith("PNG") || bytes.toString("hex", offset, offset + 8) === "89504e470d0a1a0a") {
      width = bytes.readUInt32BE(offset + 16);
      height = bytes.readUInt32BE(offset + 20);
    } else if (bytes[offset] === 0xff && bytes[offset + 1] === 0xd8) {
      let cursor = offset + 2;
      const end = Math.min(offset + length, bytes.length);
      while (cursor + 9 < end) {
        if (bytes[cursor] !== 0xff) { cursor += 1; continue; }
        const marker = bytes[cursor + 1];
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) { cursor += 2; continue; }
        const segmentLength = bytes.readUInt16BE(cursor + 2);
        if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
          height = bytes.readUInt16BE(cursor + 5);
          width = bytes.readUInt16BE(cursor + 7);
          break;
        }
        if (segmentLength < 2) break;
        cursor += 2 + segmentLength;
      }
    }
    return {
      name: image.name || null,
      mimeType: image.mimeType || null,
      external: false,
      width,
      height,
      bytes: length
    };
  };
  const records = (document.materials || []).map((material, index) => {
    const vrmProperty = properties.get(String(material.name || ""));
    const baseColor = material.pbrMetallicRoughness?.baseColorFactor || null;
    const mainTexture = vrmProperty?.textureProperties?._MainTex ??
      material.pbrMetallicRoughness?.baseColorTexture?.index ?? null;
    const imageIndex = Number.isInteger(mainTexture)
      ? document.textures?.[mainTexture]?.source
      : null;
    return {
      index,
      name: String(material.name || "material-" + index),
      shader: vrmProperty?.shader || "glTF/PBR",
      color: vrmProperty?.vectorProperties?._Color || baseColor,
      shadeColor: vrmProperty?.vectorProperties?._ShadeColor || null,
      receiveShadow: vrmProperty?.floatProperties?._ReceiveShadowRate ?? null,
      emission: vrmProperty?.vectorProperties?._EmissionColor || null,
      mainTexture,
      image: Number.isInteger(imageIndex) ? imageFacts(imageIndex) : null,
      usedBy: [...(usage.get(index) || [])]
    };
  });
  const candidates = records.filter(record =>
    /skin|face|body|flesh|head|hand|neck|肌|顔|皮膚/i.test(record.name + " " + record.usedBy.join(" "))
  );
  console.log("[VRM RAW MATERIAL AUDIT]", label, JSON.stringify({
    materialCount: records.length,
    mtoonCount: records.filter(record => record.shader === "VRM/MToon").length,
    candidates,
    allMaterials: records
  }));
  return records;
}

async function inspectGlb(path) {
  const bytes = await readFile(path);
  if (bytes.length < 500000 || bytes.toString("ascii", 0, 4) !== "glTF") {
    throw new Error("GLB is missing or too small: " + path);
  }
  if (bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) {
    throw new Error("GLB header/version/length is invalid: " + path);
  }
  const jsonLength = bytes.readUInt32LE(12);
  if (bytes.toString("ascii", 16, 20) !== "JSON" || 20 + jsonLength > bytes.length) {
    throw new Error("GLB JSON chunk is invalid: " + path);
  }
  const document = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength).replace(/[\\0\\t\\r\\n ]+$/g, ""));
  if (document.asset?.version !== "2.0" || !Array.isArray(document.meshes) || document.meshes.length < 1) {
    throw new Error("GLB does not contain glTF 2.0 mesh geometry: " + path);
  }
  let triangles = 0;
  for (const mesh of document.meshes) {
    for (const primitive of mesh.primitives || []) {
      if (Number.isInteger(primitive.indices)) {
        triangles += Math.floor((document.accessors?.[primitive.indices]?.count || 0) / 3);
      } else {
        triangles += Math.floor((document.accessors?.[primitive.attributes?.POSITION]?.count || 0) / 3);
      }
    }
  }
  return { bytes: bytes.length, triangles, meshes: document.meshes.length, textures: document.textures?.length || 0 };
}

async function isValidDetailedGlb(path, asset) {
  try {
    const facts = await inspectGlb(path);
    return facts.bytes >= asset.minimum_bytes && facts.triangles >= asset.triangles * 0.85 &&
      facts.textures >= 1;
  } catch {
    return false;
  }
}

// Four existing lead characters: keep official portrait files for the bottom cards,
// and restore their corresponding rigged VRM models for the large main 3D stage.
for (const item of manifest.humanoids) {
  const modelPath = join(publicDir, item.file);
  await download(item.model_url, modelPath, isValidVrm);
  await inspectVrmMaterials(modelPath, item.display_name);
  const filename = item.id + "-portrait.webp";
  await download(item.thumbnail_url, join(publicDir, filename), isValidImage);
  item.thumbnail_file = filename;
}

// The mascot is a different, fully authored feminine anime VRM character
// (Darkness). Keep the exact matching official model preview for its card.
const mascotModelPath = join(publicDir, manifest.mascot.file);
await download(manifest.mascot.model_url, mascotModelPath, isValidVrm);
await inspectVrmMaterials(mascotModelPath, manifest.mascot.display_name);
const mascotPortrait = manifest.mascot.thumbnail_file || (manifest.mascot.id + "-portrait.webp");
await download(manifest.mascot.thumbnail_url, join(publicDir, mascotPortrait), isValidImage);
manifest.mascot.thumbnail_file = mascotPortrait;

// Remove every superseded mascot model so an old cached avatar cannot return.

// Remove the old generated penguin animal mesh and stale image-only main-cast fallbacks.
for (const obsolete of ["idol-penguin.gltf", "idol-penguin.bin", "penguin-girl-base.vrm", "penguin-vita.vrm", "penguin-victoria.vrm", "idol_penguin-portrait.webp", "idol_penguin-victoria-portrait.webp"]) {
  await unlink(join(publicDir, obsolete)).catch(() => {});
}

// Replace the former small campus pack with a complete campus assembled from
// separate realistic, textured CC0 school/university building and landscape models.
for (const asset of campusManifest.assets) {
  const path = join(environmentDir, asset.file);
  await download(asset.url, path, file => isValidDetailedGlb(file, asset));
  const facts = await inspectGlb(path);
  console.log(
    "Validated campus asset:", asset.display_name,
    "|", facts.triangles, "triangles |", facts.meshes, "meshes |", facts.textures, "textures"
  );
}

// Remove the previous 165-mesh small-campus scene and classroom diorama so they
// cannot silently reappear as fallback assets.
for (const obsolete of ["komputek-campus.glb", "anime-classroom.glb"]) {
  await unlink(join(environmentDir, obsolete)).catch(() => {});
}
await writeFile(join(environmentDir, "manifest.json"), JSON.stringify(campusManifest, null, 2) + "\n");

// Keep the current licensed title soundtrack unchanged.
await unlink(join(audioDir, "afterschool-sunbeam-loop.ogg")).catch(() => {});
// Download the pinned CC0 title soundtrack on clean CI builds and fresh installs.
await download(
  "https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm/resolve/main/audio/vn-daily/pm-50-berry-soda-loading-loop.ogg?download=true",
  join(audioDir, "berry-soda-loading-loop.ogg"),
  async path => {
    try {
      const bytes = await readFile(path);
      return bytes.length > 250000 && bytes.toString("ascii", 0, 4) === "OggS";
    } catch {
      return false;
    }
  }
);
await writeFile(join(audioDir, "MUSIC-CREDITS.txt"),
  "Berry Soda Loading (PM-50) — Purple Maple (AI王紫楓)\\n" +
  "Source: https://bgm.ai-purplemaple.com/\\n" +
  "Dataset: https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm\\n" +
  "Track file: audio/vn-daily/pm-50-berry-soda-loading-loop.ogg\\n" +
  "Genre: Visual Novel Daily · 120 BPM · G Major · dialogue-friendly loop.\\n" +
  "Track license: CC0 1.0 Universal (track-level metadata).\\n" +
  "AI-assisted (ACE-Step 1.5), curated, loop-engineered and mastered by Purple Maple.\\n"
);

await writeFile(join(publicDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const required = [
  ...manifest.humanoids.flatMap(item => [
    stat(join(publicDir, item.file)),
    stat(join(publicDir, item.thumbnail_file))
  ]),
  stat(join(publicDir, manifest.mascot.file)),
  stat(join(publicDir, manifest.mascot.thumbnail_file)),
  ...campusManifest.assets.map(asset => stat(join(environmentDir, asset.file))),
  stat(join(audioDir, "berry-soda-loading-loop.ogg")),
  stat(join(animationDir, "idle_loop.vrma")),
  stat(join(animationDir, "idle_loop.manifest.json"))
];
const readyFiles = await Promise.all(required);
console.log(
  "Asset provisioning complete:", readyFiles.length,
  "runtime files: 5 rigged VRM characters, 5 matching roster portraits,",
  campusManifest.assets.length, "detailed campus/environment models, VRMA idle and title music."
);
