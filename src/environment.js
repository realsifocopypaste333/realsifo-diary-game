import { CellMaterial } from "@babylonjs/materials/cell/cellMaterial";

export async function loadAnimeCampus(BABYLON, scene, camera) {
  const environmentRoot = new BABYLON.TransformNode("komputek-anime-campus-root", scene);
  const meshes = [];
  const swayTargets = [];
  const toonMaterials = new Map();
  const shadeMaterials = (mesh) => {
    const source = mesh.material;
    if (!source || source.alpha < 0.995 || source.opacityTexture) return;
    let toon = toonMaterials.get(source.uniqueId);
    if (!toon) {
      toon = new CellMaterial("anime-cell-" + source.name, scene);
      toon.diffuseColor = (source.albedoColor || source.diffuseColor || BABYLON.Color3.White()).clone();
      toon.diffuseTexture = source.albedoTexture || source.diffuseTexture || null;
      toon.computeHighLevel = true;
      toon.maxSimultaneousLights = 2;
      toon.backFaceCulling = false;
      toon.specularColor = BABYLON.Color3.Black();
      toonMaterials.set(source.uniqueId, toon);
    }
    mesh.material = toon;
  };
  const outlineColor = BABYLON.Color3.FromHexString("#21345b");

  const campus = await BABYLON.SceneLoader.ImportMeshAsync(
    "",
    "./environment/",
    "komputek-campus.glb",
    scene
  );
  const campusRoot = campus.meshes.find(mesh => mesh.name === "__root__")
    || campus.meshes.find(mesh => !mesh.parent);
  if (!campusRoot) throw new Error("The CC0 campus GLB has no root mesh.");

  campusRoot.parent = environmentRoot;
  environmentRoot.scaling.setAll(1.12);
  environmentRoot.position.set(0, -0.08, -4.0);

  for (const mesh of campus.meshes) {
    if (!mesh || !mesh.getTotalVertices || mesh.getTotalVertices() === 0) continue;
    meshes.push(mesh);
    mesh.receiveShadows = true;
    mesh.renderOutline = true;
    mesh.outlineColor = outlineColor;
    mesh.outlineWidth = 0.0065;

    const mat = mesh.material;
    shadeMaterials(mesh);
    if (mat) {
      mat.backFaceCulling = false;
      if (mat.albedoColor) {
        mat.albedoColor = BABYLON.Color3.Lerp(mat.albedoColor, BABYLON.Color3.White(), 0.12);
      }
      if ("roughness" in mat) mat.roughness = Math.max(0.58, mat.roughness || 0.72);
      if ("metallic" in mat) mat.metallic = Math.min(0.08, mat.metallic || 0);
    }
    if (/sakura|cherry|tree|blossom|foliage/i.test(mesh.name)) {
      swayTargets.push({ mesh, base: mesh.rotation.z, phase: swayTargets.length * 0.73 });
    }
  }

  // A separately authored stylized anime classroom diorama gives the campus a
  // close-up, readable cutaway interior rather than an empty facade.
  const classroom = await BABYLON.SceneLoader.ImportMeshAsync(
    "",
    "./environment/",
    "anime-classroom.glb",
    scene
  );
  const classroomRoot = classroom.meshes.find(mesh => mesh.name === "__root__")
    || classroom.meshes.find(mesh => !mesh.parent);
  if (classroomRoot) {
    const classroomPivot = new BABYLON.TransformNode("anime-classroom-display-pivot", scene);
    classroomRoot.parent = classroomPivot;
    classroomPivot.scaling.setAll(2.55);
    classroomPivot.position.set(8.4, 0.0, -7.2);
    classroomPivot.rotation.y = -0.22;
    classroom.meshes.forEach(mesh => {
      if (!mesh || !mesh.getTotalVertices || mesh.getTotalVertices() === 0) return;
      mesh.renderOutline = true;
      mesh.outlineColor = BABYLON.Color3.FromHexString("#27335b");
      mesh.outlineWidth = 0.009;
      mesh.receiveShadows = true;
      shadeMaterials(mesh);
    });
  }

  // Animate door/window clips authored into the environment GLB where present.
  const environmentClips = [...(campus.animationGroups || []), ...(classroom.animationGroups || [])];
  for (const group of environmentClips) {
    if (/open|swing|slide|wind/i.test(group.name)) group.start(true);
  }

  if (camera) {
    camera.setTarget(new BABYLON.Vector3(0, 4.3, -0.8));
    camera.radius = 22.2;
  }

  console.info(
    "Loaded anime campus with cel shading:",
    meshes.length,
    "environment meshes;",
    environmentClips.length,
    "authored environment clips."
  );

  return {
    root: environmentRoot,
    meshes,
    swayTargets,
    animationGroups: environmentClips,
    toonMaterials: toonMaterials.size
  };
}
