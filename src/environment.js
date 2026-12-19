const BUILDINGS = [
  { file: "japanese-school-building.glb", name: "Komputek Main School", x: 0, z: -35, height: 16, yaw: 0 },
  { file: "modern-university-building.glb", name: "University Science Wing", x: -31, z: -36, height: 16, yaw: -0.18 },
  { file: "college-building.glb", name: "Komputek Grand Hall", x: 31, z: -37, height: 18, yaw: 0.18 },
  { file: "red-brick-schoolhouse.glb", name: "Arts and Language Faculty", x: -31, z: -72, height: 16, yaw: 0.08 }
];

function renderBounds(BABYLON, meshes) {
  let min = new BABYLON.Vector3(Infinity, Infinity, Infinity);
  let max = new BABYLON.Vector3(-Infinity, -Infinity, -Infinity);
  for (const mesh of meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.computeWorldMatrix(true);
    const bounds = mesh.getBoundingInfo().boundingBox;
    min = BABYLON.Vector3.Minimize(min, bounds.minimumWorld);
    max = BABYLON.Vector3.Maximize(max, bounds.maximumWorld);
  }
  if (!Number.isFinite(min.y) || !Number.isFinite(max.y) || max.y - min.y < 0.01) {
    throw new Error("Campus GLB contains no measurable mesh geometry.");
  }
  return { min, max, size: max.subtract(min) };
}

function makeSurface(BABYLON, scene, name, width, depth, x, z, color, options = {}, parent = null) {
  const mesh = BABYLON.MeshBuilder.CreateGround(name, {
    width, height: depth, subdivisions: 1
  }, scene);
  mesh.position.set(x, options.y ?? 0.015, z);
  if (parent) mesh.parent = parent;
  const mat = new BABYLON.StandardMaterial(name + "-material", scene);
  mat.diffuseColor = BABYLON.Color3.FromHexString(color);
  mat.specularColor = new BABYLON.Color3(0.08, 0.08, 0.08);
  mat.specularPower = 16;
  mat.backFaceCulling = false;
  if (options.alpha !== undefined) mat.alpha = options.alpha;
  mesh.material = mat;
  mesh.receiveShadows = true;
  return mesh;
}

function makeGroundTexture(BABYLON, scene) {
  const texture = new BABYLON.DynamicTexture("komputek-landscape-texture", { width: 2048, height: 2048 }, scene, false);
  const ctx = texture.getContext();
  ctx.fillStyle = "#536d50";
  ctx.fillRect(0, 0, 2048, 2048);

  let seed = 712367;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 24000; i += 1) {
    const shade = Math.floor(48 + random() * 30);
    const alpha = 0.05 + random() * 0.12;
    ctx.fillStyle = "rgba(" + shade + "," + (shade + 22) + "," + (shade - 10) + "," + alpha + ")";
    const x = random() * 2048, y = random() * 2048, radius = 1 + random() * 7;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.7, radius, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft planted beds and lawn variation keep the large landscape from reading as a flat color.
  for (let i = 0; i < 80; i += 1) {
    const x = random() * 2048, y = random() * 2048;
    const radius = 22 + random() * 90;
    const gradient = ctx.createRadialGradient(x, y, 1, x, y, radius);
    gradient.addColorStop(0, "rgba(112,139,79,.28)");
    gradient.addColorStop(1, "rgba(112,139,79,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  texture.update(false);
  texture.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
  texture.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  return texture;
}

function addPathMarkings(BABYLON, scene, campusRoot) {
  const lineMaterial = new BABYLON.StandardMaterial("campus-walkway-markings", scene);
  lineMaterial.diffuseColor = BABYLON.Color3.FromHexString("#e7e4d7");
  lineMaterial.emissiveColor = new BABYLON.Color3(0.045, 0.04, 0.03);
  const markings = [];
  for (let i = -5; i <= 5; i += 1) {
    const x = i * 2.4;
    const stripe = BABYLON.MeshBuilder.CreateGround("campus-crosswalk-" + i, {
      width: 1.05, height: 5.8, subdivisions: 1
    }, scene);
    stripe.position.set(x, 0.055, 17);
    stripe.parent = campusRoot;
    stripe.material = lineMaterial;
    markings.push(stripe);
  }
  return markings;
}

function importRoot(imported) {
  return imported.transformNodes?.find(node => node.name === "__root__")
    || imported.meshes?.find(mesh => !mesh.parent)
    || imported.transformNodes?.[0]
    || null;
}

async function addBuilding(BABYLON, scene, campusRoot, spec) {
  const imported = await BABYLON.SceneLoader.ImportMeshAsync(
    "", "./environment/", spec.file, scene
  );
  const root = importRoot(imported);
  if (!root) throw new Error("Missing root node for " + spec.file);
  const bounds = renderBounds(BABYLON, imported.meshes);
  const scale = spec.height / bounds.size.y;
  const slot = new BABYLON.TransformNode(spec.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "-slot", scene);
  slot.parent = campusRoot;
  root.parent = slot;
  slot.scaling.setAll(scale);
  slot.position.set(spec.x, -bounds.min.y * scale, spec.z);
  slot.rotation.y = spec.yaw || 0;

  for (const mesh of imported.meshes || []) {
    if (!mesh?.getTotalVertices?.() || mesh.getTotalVertices() === 0) continue;
    mesh.receiveShadows = true;
    mesh.isPickable = false;
    // Preserve the original PBR material and embedded textures from the CC0 source model.
    if (mesh.material) {
      mesh.material.backFaceCulling = false;
      if ("roughness" in mesh.material) mesh.material.roughness = Math.max(0.56, mesh.material.roughness || 0.7);
    }
    scene.metadata?.shadowGenerator?.addShadowCaster(mesh, false);
  }
  console.info("Campus building loaded:", spec.name, "height:", spec.height, "m", "triangles:", imported.meshes.reduce((n, m) => n + (m.getTotalIndices?.() || 0) / 3, 0));
  return { root, slot, imported, spec };
}

async function addMapleTrees(BABYLON, scene, campusRoot, positions) {
  const imported = await BABYLON.SceneLoader.ImportMeshAsync(
    "", "./environment/", "japanese-maple-tree.glb", scene
  );
  const sourceRoot = importRoot(imported);
  if (!sourceRoot) throw new Error("The Japanese Maple Tree GLB has no root node.");
  const bounds = renderBounds(BABYLON, imported.meshes);
  const scale = 7.2 / bounds.size.y;
  const slots = [];

  for (let i = 0; i < positions.length; i += 1) {
    const slot = new BABYLON.TransformNode("campus-maple-tree-slot-" + i, scene);
    slot.parent = campusRoot;
    if (i === 0) {
      sourceRoot.parent = slot;
    } else {
      const cloned = sourceRoot.clone("campus-maple-tree-model-" + i, slot, false);
      if (!cloned) throw new Error("Could not clone Japanese Maple Tree model.");
    }
    slot.scaling.setAll(scale);
    slot.position.set(positions[i][0], -bounds.min.y * scale, positions[i][1]);
    slot.rotation.y = positions[i][2] || 0;
    slots.push(slot);
  }
  for (const slot of slots) {
    const descendants = [slot, ...slot.getChildMeshes(false)];
    for (const node of descendants) {
      if (node?.getTotalVertices?.() > 0) {
        node.receiveShadows = true;
        node.isPickable = false;
        scene.metadata?.shadowGenerator?.addShadowCaster(node, false);
      }
    }
  }
  return { imported, slots };
}

export async function loadAnimeCampus(BABYLON, scene) {
  const campusRoot = new BABYLON.TransformNode("komputek-grand-campus-root", scene);
  // The VRM0 front-facing camera looks from -Z. Move the whole campus behind
  // the cast so the characters stand in front of the actual school buildings.
  campusRoot.position.z = 90;

  // A broad 180 m × 150 m landscaped site with a textured lawn, large paved arrival
  // court, road network and tiled pedestrian spine. Architecture is imported GLB,
  // not rebuilt from box primitives.
  const lawn = BABYLON.MeshBuilder.CreateGround("grand-campus-landscape", {
    width: 180, height: 150, subdivisions: 1
  }, scene);
  lawn.parent = campusRoot;
  lawn.position.set(0, 0, -29);
  const groundMaterial = new BABYLON.StandardMaterial("grand-campus-ground-material", scene);
  groundMaterial.diffuseTexture = makeGroundTexture(BABYLON, scene);
  groundMaterial.diffuseColor = BABYLON.Color3.White();
  groundMaterial.specularColor = new BABYLON.Color3(0.04, 0.05, 0.035);
  groundMaterial.specularPower = 8;
  groundMaterial.backFaceCulling = false;
  lawn.material = groundMaterial;
  lawn.receiveShadows = true;

  makeSurface(BABYLON, scene, "main-campus-arrival-road", 170, 10, 0, 28, "#343c43", {}, campusRoot);
  makeSurface(BABYLON, scene, "west-campus-road", 11, 104, -69, -29, "#343c43", {}, campusRoot);
  makeSurface(BABYLON, scene, "east-campus-road", 11, 104, 69, -29, "#343c43", {}, campusRoot);
  makeSurface(BABYLON, scene, "grand-entrance-plaza", 66, 26, 0, 6, "#aaa99d", { y: 0.035 }, campusRoot);
  makeSurface(BABYLON, scene, "central-pedestrian-spine", 9, 52, 0, -19, "#c4c3b8", { y: 0.04 }, campusRoot);
  makeSurface(BABYLON, scene, "north-campus-quad", 48, 22, 0, -48, "#6d8360", { y: 0.025 }, campusRoot);
  makeSurface(BABYLON, scene, "west-courtyard", 24, 19, -42, -18, "#a7a69b", { y: 0.032 }, campusRoot);
  makeSurface(BABYLON, scene, "east-courtyard", 24, 19, 42, -18, "#a7a69b", { y: 0.032 }, campusRoot);
  addPathMarkings(BABYLON, scene, campusRoot);

  const buildings = [];
  for (const spec of BUILDINGS) {
    buildings.push(await addBuilding(BABYLON, scene, campusRoot, spec));
  }

  const treePositions = [];
  for (let i = 0; i < 9; i += 1) {
    const x = -78 + i * 19.5;
    treePositions.push([x, 15, (i % 2 ? -0.12 : 0.12)]);
    treePositions.push([x, -71, (i % 2 ? 0.12 : -0.12)]);
  }
  for (const x of [-72, -60, -49, 49, 60, 72]) {
    treePositions.push([x, -27, x < 0 ? 0.2 : -0.2]);
  }
  const trees = await addMapleTrees(BABYLON, scene, campusRoot, treePositions);

  console.info(
    "Loaded detailed Komputek grand campus:",
    buildings.length, "distinct architectural models;",
    trees.slots.length, "detailed Japanese maple trees;",
    "landscape: 180m × 150m."
  );

  return {
    root: campusRoot,
    buildings,
    trees: trees.slots,
    size: { width: 180, depth: 150 },
    importedAssets: [...buildings.map(b => b.imported), trees.imported]
  };
}
