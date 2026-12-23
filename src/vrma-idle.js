const REQUIRED_BONES = [
  "hips", "spine",
  "leftUpperArm", "leftLowerArm", "leftHand",
  "rightUpperArm", "rightLowerArm", "rightHand"
];

let idleManifestPromise = null;

async function loadIdleManifest() {
  if (!idleManifestPromise) {
    idleManifestPromise = fetch("./animations/idle_loop.manifest.json", { cache: "force-cache" })
      .then(async response => {
        if (!response.ok) throw new Error("VRMA idle manifest is missing. Run npm start to provision animation assets.");
        return response.json();
      })
      .catch(error => {
        idleManifestPromise = null;
        throw error;
      });
  }
  return idleManifestPromise;
}

let idleSourceAuditPromise = null;

async function verifyIdleSourceNodeMap(manifest) {
  if (!idleSourceAuditPromise) {
    idleSourceAuditPromise = (async () => {
      const response = await fetch("./animations/idle_loop.vrma", { cache: "force-cache" });
      if (!response.ok) throw new Error("Sourced VRMA idle file is missing from the local animation assets.");
      const bytes = await response.arrayBuffer();
      const view = new DataView(bytes);
      const byteView = new Uint8Array(bytes);

      if (String.fromCharCode(...byteView.subarray(0, 4)) !== "glTF" ||
          view.getUint32(4, true) !== 2 ||
          view.getUint32(8, true) !== bytes.byteLength) {
        throw new Error("Sourced VRMA idle has an invalid GLB 2.0 header or declared length.");
      }
      const jsonLength = view.getUint32(12, true);
      if (String.fromCharCode(...byteView.subarray(16, 20)) !== "JSON" ||
          20 + jsonLength > bytes.byteLength) {
        throw new Error("Sourced VRMA idle has an invalid JSON chunk.");
      }

      const sourceDocument = JSON.parse(
        new TextDecoder().decode(byteView.subarray(20, 20 + jsonLength)).trim()
      );
      const sourceExtension = sourceDocument.extensions?.VRMC_vrm_animation;
      if (sourceDocument.asset?.version !== "2.0" ||
          !sourceDocument.extensionsUsed?.includes("VRMC_vrm_animation") ||
          sourceExtension?.specVersion !== "1.0") {
        throw new Error("Sourced idle is not a VRMC_vrm_animation 1.0 binary.");
      }

      for (const [boneName, record] of Object.entries(manifest.source_bones)) {
        const extensionNode = sourceExtension.humanoid?.humanBones?.[boneName]?.node;
        const sourceNodeName = sourceDocument.nodes?.[record.node_index]?.name;
        if (extensionNode !== record.node_index || sourceNodeName !== record.node_name) {
          throw new Error(
            "VRMA source node index/name mismatch for " + boneName +
            ": expected #" + record.node_index + " " + record.node_name
          );
        }
      }
    })().catch(error => {
      idleSourceAuditPromise = null;
      throw error;
    });
  }
  return idleSourceAuditPromise;
}

function identityQuaternion(BABYLON) {
  return new BABYLON.Quaternion(0, 0, 0, 1);
}

function localQuaternion(BABYLON, node) {
  if (node.rotationQuaternion) return node.rotationQuaternion.clone();
  return node.rotation.toQuaternion();
}

function worldQuaternion(BABYLON, node) {
  const scale = new BABYLON.Vector3();
  const rotation = new BABYLON.Quaternion();
  const position = new BABYLON.Vector3();
  node.computeWorldMatrix(true);
  node.getWorldMatrix().decompose(scale, rotation, position);
  return rotation;
}

function transformToSlotSpace(BABYLON, node, slotInverse) {
  node.computeWorldMatrix(true);
  return BABYLON.Vector3.TransformCoordinates(node.getAbsolutePosition(), slotInverse);
}

/**
 * Load the pixiv ChatVRM VRMA idle and retarget normalized humanoid
 * rotations onto the currently selected VRM 0.x avatar.
 *
 * Retarget equations follow VRMC_vrm_animation 1.0 and the normalized-rig
 * implementation in h-yanagawa/babylon-vrm:
 * sourceNormalized = sourceParentWorld * sourceAnimatedLocal * inverse(sourceBoneWorldRest)
 * targetLocal = inverse(targetParentWorldRest) * normalized
 *               * targetParentWorldRest * targetBoneLocalRest
 */
export async function createVrmaIdleRetargeter(BABYLON, scene, slot, manager, avatarName, vrmSpecVersion = "0.0") {
  const humanoidBone = manager?.humanoidBone;
  const targetIsVrm0 = String(vrmSpecVersion).startsWith("0");
  let container = null;
  let normalizedRoot = null;
  let animationGroup = null;

  try {
    const manifest = await loadIdleManifest();
    await verifyIdleSourceNodeMap(manifest);
    const sourceBoneEntries = Object.entries(manifest.source_bones);
    const sourceNodeByName = new Map();

    // A .vrma file is a glTF 2.0 binary. Select the generic glTF loader
    // explicitly because Babylon 5.19 does not register ".vrma" itself.
    container = await BABYLON.SceneLoader.LoadAssetContainerAsync(
      "./animations/",
      "idle_loop.vrma",
      scene,
      undefined,
      ".glb"
    );
    container.addAllToScene();

    animationGroup = (container.animationGroups || []).find(group =>
      Array.isArray(group.targetedAnimations) && group.targetedAnimations.length > 0
    );
    if (!animationGroup) {
      throw new Error("The VRMA file loaded, but Babylon did not create its animation group.");
    }
    animationGroup.stop();

    for (const [boneName, record] of sourceBoneEntries) {
      const matches = (container.transformNodes || []).filter(node =>
        node.name === record.node_name
      );
      if (matches.length !== 1) {
        throw new Error(
          "VRMA source node is ambiguous for " + boneName +
          " (verified node #" + record.node_index + ", " + record.node_name +
          "): found " + matches.length
        );
      }
      const sourceNode = matches[0];
      const hasTrack = animationGroup.targetedAnimations.some(entry => entry.target === sourceNode);
      if (!hasTrack) throw new Error("VRMA is missing its mapped animation track for " + boneName);
      sourceNodeByName.set(boneName, sourceNode);
    }

    const commonBones = new Set(
      sourceBoneEntries
        .map(([boneName]) => boneName)
        .filter(boneName => humanoidBone?.[boneName] &&
          typeof humanoidBone[boneName].getWorldMatrix === "function")
    );
    for (const boneName of REQUIRED_BONES) {
      if (!commonBones.has(boneName)) {
        throw new Error(avatarName + " has no mapped " + boneName + " bone required by the VRMA idle.");
      }
    }

    const sourceRestWorldRotation = new Map();
    for (const boneName of commonBones) {
      const sourceNode = sourceNodeByName.get(boneName);
      sourceNode.computeWorldMatrix(true);
      sourceRestWorldRotation.set(boneName, worldQuaternion(BABYLON, sourceNode));
    }

    const sourceHips = sourceNodeByName.get("hips");
    const sourceHipsRestPosition = sourceHips.getAbsolutePosition().clone();
    if (!Number.isFinite(sourceHipsRestPosition.y) || sourceHipsRestPosition.y <= 0.001) {
      throw new Error("The VRMA hips rest height is invalid; refusing unsafe translation retargeting.");
    }
    let sourceHipsParentWorld = BABYLON.Matrix.Identity();
    if (sourceHips.parent && typeof sourceHips.parent.getWorldMatrix === "function") {
      sourceHips.parent.computeWorldMatrix(true);
      sourceHipsParentWorld = sourceHips.parent.getWorldMatrix().clone();
    }
    const sourceHipsParentRotation = sourceHips.parent &&
      typeof sourceHips.parent.getWorldMatrix === "function"
      ? worldQuaternion(BABYLON, sourceHips.parent)
      : identityQuaternion(BABYLON);

    const sourceParentWorldRotation = new Map();
    for (const boneName of commonBones) {
      // VRMA source rigs may insert non-humanoid helper nodes between mapped
      // bones (for example torso_1 / torso_3). The normalized-local formula
      // requires W * inverse(L) = the ACTUAL immediate parent's rest-world
      // rotation. Using the nearest mapped humanoid ancestor drops those
      // helper transforms and can leave the destination avatar in T-pose.
      const sourceNode = sourceNodeByName.get(boneName);
      const sourceParent = sourceNode.parent;
      const parentRotation = sourceParent &&
        typeof sourceParent.getWorldMatrix === "function"
        ? worldQuaternion(BABYLON, sourceParent)
        : identityQuaternion(BABYLON);
      sourceParentWorldRotation.set(boneName, parentRotation.clone());
    }

    // Capture the destination avatar's rest rig after it has been scaled
    // and attached to its stage slot. All normalized nodes are slot-local.
    slot.computeWorldMatrix(true);
    const slotInverse = slot.getWorldMatrix().clone();
    slotInverse.invert();

    const targetRestPosition = new Map();
    const targetRestLocalRotation = new Map();
    const targetParentRestWorldRotation = new Map();
    const targetNodes = new Map();

    for (const boneName of commonBones) {
      const targetNode = humanoidBone[boneName];
      targetNodes.set(boneName, targetNode);
      targetRestPosition.set(boneName, transformToSlotSpace(BABYLON, targetNode, slotInverse));
      targetRestLocalRotation.set(boneName, localQuaternion(BABYLON, targetNode));

      const rawParent = targetNode.parent;
      const parentRestRotation = rawParent && typeof rawParent.getWorldMatrix === "function"
        ? worldQuaternion(BABYLON, rawParent)
        : identityQuaternion(BABYLON);
      targetParentRestWorldRotation.set(boneName, parentRestRotation);
    }

    normalizedRoot = new BABYLON.TransformNode(
      "VRMA-Normalized-Rig-" + avatarName.replace(/[^a-z0-9_-]/gi, "-"),
      scene
    );
    normalizedRoot.parent = slot;
    normalizedRoot.position.set(0, 0, 0);
    normalizedRoot.rotationQuaternion = identityQuaternion(BABYLON);
    normalizedRoot.scaling.set(1, 1, 1);

    const normalizedNodes = new Map();
    const creating = new Set();

    const createNormalizedBone = boneName => {
      if (normalizedNodes.has(boneName)) return normalizedNodes.get(boneName);
      if (creating.has(boneName)) throw new Error("Cycle in humanoid parent map at " + boneName);
      creating.add(boneName);

      const parentName = nearestHumanoidParent(boneName, commonBones, manifest.humanoid_parent_map);
      const parentNode = parentName ? createNormalizedBone(parentName) : normalizedRoot;
      const node = new BABYLON.TransformNode(
        "VRMA-Normalized-" + avatarName + "-" + boneName,
        scene
      );
      node.parent = parentNode;
      node.rotationQuaternion = identityQuaternion(BABYLON);
      node.position.copyFrom(targetRestPosition.get(boneName));
      if (parentName) node.position.subtractInPlace(targetRestPosition.get(parentName));

      normalizedNodes.set(boneName, node);
      creating.delete(boneName);
      return node;
    };

    for (const boneName of commonBones) createNormalizedBone(boneName);

    const targetHipsPosition = targetRestPosition.get("hips");
    if (!targetHipsPosition || targetHipsPosition.y <= 0.001) {
      throw new Error(avatarName + " has an invalid normalized hips height.");
    }
    const hipsTranslationScale = targetHipsPosition.y / sourceHipsRestPosition.y;
    if (!Number.isFinite(hipsTranslationScale) || hipsTranslationScale <= 0) {
      throw new Error("VRMA hips translation scale is invalid.");
    }

    const sourceWorldInverseRotation = new Map();
    const targetParentInverseRotation = new Map();
    for (const boneName of commonBones) {
      const sourceInverse = sourceRestWorldRotation.get(boneName).clone();
      sourceInverse.invertInPlace();
      sourceWorldInverseRotation.set(boneName, sourceInverse);

      const targetInverse = targetParentRestWorldRotation.get(boneName).clone();
      targetInverse.invertInPlace();
      targetParentInverseRotation.set(boneName, targetInverse);

      const targetNode = targetNodes.get(boneName);
      targetNode.rotationQuaternion = targetRestLocalRotation.get(boneName).clone();
    }

    const scratchA = new BABYLON.Quaternion();
    const scratchB = new BABYLON.Quaternion();
    const targetRotation = new BABYLON.Quaternion();
    const sourceHipsPosition = new BABYLON.Vector3();
    const hipsWorldPosition = new BABYLON.Vector3();
    const parentInverseMatrix = new BABYLON.Matrix();

    const availableMorphNames = new Set(
      typeof manager?.getMorphingList === "function" ? manager.getMorphingList() : []
    );
    const sourceBlendShapeGroups = manager?.ext?.blendShapeMaster?.blendShapeGroups || [];
    const blinkGroup = sourceBlendShapeGroups.find(group =>
      String(group.presetName || "").toLowerCase() === "blink" &&
      availableMorphNames.has(group.name)
    ) || sourceBlendShapeGroups.find(group =>
      /blink/i.test(String(group.name || "")) && availableMorphNames.has(group.name)
    );
    if (!blinkGroup || typeof manager?.morphing !== "function") {
      throw new Error(avatarName + " has no callable authored Blink blendshape.");
    }

    const gazePresets = ["lookleft", "lookright", "lookup", "lookdown"];
    const gazeGroups = sourceBlendShapeGroups.filter(group =>
      gazePresets.includes(String(group.presetName || "").toLowerCase()) &&
      availableMorphNames.has(group.name)
    );
    let faceClock = 0;
    let nextBlinkAt = 2.6 + Math.random() * 2.2;
    let blinkStart = -1;
    let blinkDuration = 0.14;
    let nextGazeAt = 4.8 + Math.random() * 3.0;
    let gazeStart = -1;
    let activeGaze = null;
    let gazeDuration = 1.35;
    let gazePeak = 0.22;
    let lastGazeIndex = -1;

    const smoothStep = value => {
      const t = Math.max(0, Math.min(1, value));
      return t * t * (3 - 2 * t);
    };

    const updateFace = deltaSeconds => {
      faceClock += deltaSeconds;
      if (blinkStart < 0 && faceClock >= nextBlinkAt) {
        blinkStart = faceClock;
        blinkDuration = 0.12 + Math.random() * 0.045;
        nextBlinkAt = faceClock + 2.7 + Math.random() * 3.2;
      }

      let blinkWeight = 0;
      if (blinkStart >= 0) {
        const progress = (faceClock - blinkStart) / blinkDuration;
        if (progress < 0.32) blinkWeight = smoothStep(progress / 0.32);
        else if (progress < 0.57) blinkWeight = 1;
        else blinkWeight = 1 - smoothStep((progress - 0.57) / 0.43);
        if (progress >= 1) {
          blinkWeight = 0;
          blinkStart = -1;
        }
      }
      manager.morphing(blinkGroup.name, blinkWeight);

      if (gazeGroups.length > 0) {
        if (gazeStart < 0 && faceClock >= nextGazeAt) {
          let index = Math.floor(Math.random() * gazeGroups.length);
          if (gazeGroups.length > 1 && index === lastGazeIndex) {
            index = (index + 1) % gazeGroups.length;
          }
          lastGazeIndex = index;
          activeGaze = gazeGroups[index];
          gazeStart = faceClock;
          gazeDuration = 1.1 + Math.random() * 0.9;
          gazePeak = 0.16 + Math.random() * 0.10;
          nextGazeAt = faceClock + 5.0 + Math.random() * 4.2;
        }

        let gazeWeight = 0;
        if (gazeStart >= 0) {
          const elapsed = faceClock - gazeStart;
          if (elapsed < 0.22) gazeWeight = gazePeak * smoothStep(elapsed / 0.22);
          else if (elapsed < gazeDuration - 0.24) gazeWeight = gazePeak;
          else gazeWeight = gazePeak * (1 - smoothStep((elapsed - (gazeDuration - 0.24)) / 0.24));
          if (elapsed >= gazeDuration) {
            gazeWeight = 0;
            gazeStart = -1;
            activeGaze = null;
          }
        }
        for (const group of gazeGroups) {
          manager.morphing(group.name, group === activeGaze ? gazeWeight : 0);
        }
      }
    };

    const update = () => {
      // Source pose -> normalized local humanoid rotations.
      for (const boneName of commonBones) {
        const sourceNode = sourceNodeByName.get(boneName);
        const sourceLocal = localQuaternion(BABYLON, sourceNode);
        const parentWorld = sourceParentWorldRotation.get(boneName);
        const boneWorldInverse = sourceWorldInverseRotation.get(boneName);
        const normalizedNode = normalizedNodes.get(boneName);

        parentWorld.multiplyToRef(sourceLocal, scratchA);
        scratchA.multiplyToRef(boneWorldInverse, scratchB);
        // Pixiv's VRM 0.x compatibility conversion mirrors X and Z
        // quaternion components after VRMA humanoid normalization.
        if (targetIsVrm0) {
          scratchB.x *= -1;
          scratchB.z *= -1;
        }
        normalizedNode.rotationQuaternion.copyFrom(scratchB);
      }

      // Scale source hips translation by the destination/source rest hips-height ratio.
      BABYLON.Vector3.TransformCoordinatesToRef(
        sourceHips.position,
        sourceHipsParentWorld,
        sourceHipsPosition
      );
      // VRM 0.x's VRMA compatibility mapping also mirrors X and Z translation.
      if (targetIsVrm0) {
        sourceHipsPosition.x *= -1;
        sourceHipsPosition.z *= -1;
      }
      const normalizedHips = normalizedNodes.get("hips");
      normalizedHips.position.copyFrom(sourceHipsPosition).scaleInPlace(hipsTranslationScale);

      // Normalized pose -> each destination bone's captured raw rest pose.
      for (const boneName of commonBones) {
        const normalizedRotation = normalizedNodes.get(boneName).rotationQuaternion;
        const parentInverse = targetParentInverseRotation.get(boneName);
        const parentRest = targetParentRestWorldRotation.get(boneName);
        const boneRest = targetRestLocalRotation.get(boneName);
        const targetNode = targetNodes.get(boneName);

        normalizedRotation.multiplyToRef(parentRest, scratchA);
        parentInverse.multiplyToRef(scratchA, scratchB);
        scratchB.multiplyToRef(boneRest, targetRotation);
        targetNode.rotationQuaternion.copyFrom(targetRotation);
      }

      // Convert normalized hips world position back to the real raw hips parent's local space.
      normalizedHips.computeWorldMatrix(true);
      hipsWorldPosition.copyFrom(normalizedHips.getAbsolutePosition());
      const rawHips = targetNodes.get("hips");
      const rawHipsParent = rawHips.parent;
      if (rawHipsParent && typeof rawHipsParent.getWorldMatrix === "function") {
        rawHipsParent.computeWorldMatrix(true);
        rawHipsParent.getWorldMatrix().invertToRef(parentInverseMatrix);
        BABYLON.Vector3.TransformCoordinatesToRef(hipsWorldPosition, parentInverseMatrix, rawHips.position);
      } else {
        rawHips.position.copyFrom(hipsWorldPosition);
      }

      const faceDeltaSeconds = Math.min(Math.max(scene.getEngine().getDeltaTime() / 1000, 0), 0.05);
      updateFace(faceDeltaSeconds);
    };

    animationGroup.play(true);
    animationGroup.goToFrame(0);
    update();

    const leftArmAngle = 2 * Math.acos(Math.min(
      1, Math.abs(normalizedNodes.get("leftUpperArm").rotationQuaternion.w)
    ));
    const rightArmAngle = 2 * Math.acos(Math.min(
      1, Math.abs(normalizedNodes.get("rightUpperArm").rotationQuaternion.w)
    ));
    if (leftArmAngle < 0.65 || rightArmAngle < 0.65) {
      throw new Error("The VRMA first pose failed the anti-T-pose upper-arm safety check.");
    }

    console.info("VRMA idle retarget active:", {
      avatar: avatarName,
      durationSeconds: manifest.duration_seconds,
      animatedBones: commonBones.size,
      leftUpperArmRadians: Number(leftArmAngle.toFixed(3)),
      rightUpperArmRadians: Number(rightArmAngle.toFixed(3)),
      hipsTranslationScale: Number(hipsTranslationScale.toFixed(5)),
      targetVrmSpecVersion: vrmSpecVersion,
      vrm0CoordinateConversion: targetIsVrm0
    });

    return {
      update,
      dispose() {
        animationGroup?.stop();
        container?.dispose();
        normalizedRoot?.dispose(false, true);
        animationGroup = null;
        container = null;
        normalizedRoot = null;
      }
    };
  } catch (error) {
    animationGroup?.stop();
    container?.dispose();
    normalizedRoot?.dispose(false, true);
    throw error;
  }
}
