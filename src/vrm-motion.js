import * as BABYLON from "@babylonjs/core";

const SOURCE_TO_VRM_BONE = {
  pelvis: "hips",
  spine_01: "spine",
  spine_02: "chest",
  spine_03: "upperChest",
  neck_01: "neck",
  Head: "head",
  clavicle_l: "leftShoulder",
  upperarm_l: "leftUpperArm",
  lowerarm_l: "leftLowerArm",
  hand_l: "leftHand",
  clavicle_r: "rightShoulder",
  upperarm_r: "rightUpperArm",
  lowerarm_r: "rightLowerArm",
  hand_r: "rightHand",
  thigh_l: "leftUpperLeg",
  calf_l: "leftLowerLeg",
  foot_l: "leftFoot",
  thigh_r: "rightUpperLeg",
  calf_r: "rightLowerLeg",
  foot_r: "rightFoot",
  thumb_01_l: "leftThumbProximal",
  thumb_02_l: "leftThumbIntermediate",
  thumb_03_l: "leftThumbDistal",
  index_01_l: "leftIndexProximal",
  index_02_l: "leftIndexIntermediate",
  index_03_l: "leftIndexDistal",
  middle_01_l: "leftMiddleProximal",
  middle_02_l: "leftMiddleIntermediate",
  middle_03_l: "leftMiddleDistal",
  ring_01_l: "leftRingProximal",
  ring_02_l: "leftRingIntermediate",
  ring_03_l: "leftRingDistal",
  pinky_01_l: "leftLittleProximal",
  pinky_02_l: "leftLittleIntermediate",
  pinky_03_l: "leftLittleDistal",
  thumb_01_r: "rightThumbProximal",
  thumb_02_r: "rightThumbIntermediate",
  thumb_03_r: "rightThumbDistal",
  index_01_r: "rightIndexProximal",
  index_02_r: "rightIndexIntermediate",
  index_03_r: "rightIndexDistal",
  middle_01_r: "rightMiddleProximal",
  middle_02_r: "rightMiddleIntermediate",
  middle_03_r: "rightMiddleDistal",
  ring_01_r: "rightRingProximal",
  ring_02_r: "rightRingIntermediate",
  ring_03_r: "rightRingDistal",
  pinky_01_r: "rightLittleProximal",
  pinky_02_r: "rightLittleIntermediate",
  pinky_03_r: "rightLittleDistal"
};

const CORE_BONES = [
  "hips", "spine", "head",
  "leftUpperArm", "rightUpperArm",
  "leftLowerArm", "rightLowerArm"
];

export const REQUIRED_MOTION_CLIPS = [
  "Idle_Loop",
  "Idle_Talking_Loop",
  "Interact"
];

function quaternionFromNode(node) {
  if (node.rotationQuaternion) return node.rotationQuaternion.clone().normalize();
  return BABYLON.Quaternion.FromEulerAngles(
    node.rotation?.x || 0,
    node.rotation?.y || 0,
    node.rotation?.z || 0
  ).normalize();
}

function quaternionFromValue(value, property) {
  if (value instanceof BABYLON.Quaternion) return value.clone().normalize();
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    if (value.length >= 4 && property === "rotationQuaternion") {
      return new BABYLON.Quaternion(value[0], value[1], value[2], value[3]).normalize();
    }
    if (value.length >= 3) return BABYLON.Quaternion.FromEulerAngles(value[0], value[1], value[2]);
  }
  if (value && typeof value.w === "number") {
    return new BABYLON.Quaternion(value.x, value.y, value.z, value.w).normalize();
  }
  if (value && typeof value.x === "number") {
    return BABYLON.Quaternion.FromEulerAngles(value.x, value.y, value.z);
  }
  return BABYLON.Quaternion.Identity();
}

function inverseUnitQuaternion(value) {
  return new BABYLON.Quaternion(-value.x, -value.y, -value.z, value.w);
}

function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function sampleTrack(track, frame) {
  const keys = track.keys;
  if (keys.length === 1 || frame <= keys[0].frame) return keys[0].value.clone();
  const last = keys[keys.length - 1];
  if (frame >= last.frame) return last.value.clone();

  let low = 0;
  let high = keys.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (keys[middle].frame <= frame) low = middle;
    else high = middle;
  }

  const left = keys[low];
  const right = keys[high];
  const span = Math.max(0.000001, right.frame - left.frame);
  const amount = (frame - left.frame) / span;
  return BABYLON.Quaternion.Slerp(left.value, right.value, amount).normalize();
}

function sampleClip(clip, elapsedSeconds) {
  const looped = ((elapsedSeconds % clip.duration) + clip.duration) % clip.duration;
  const frame = clip.from + looped * clip.fps;
  const pose = new Map();
  for (const [boneName, track] of clip.tracks) {
    pose.set(boneName, sampleTrack(track, frame));
  }
  return pose;
}

function getPresetName(groups, key) {
  const normalized = key.toLowerCase();
  const group = groups.find(entry => String(entry?.presetName || "").toLowerCase() === normalized);
  return group?.presetName || null;
}

/**
 * Converts the selected Quaternius GLB clips into compact source-rest-relative
 * quaternion tracks. The source mannequin is never rendered. This is a one-time
 * import and the result contains only numeric animation keys.
 */
export function buildMotionLibrary(animationGroups) {
  const result = new Map();
  for (const name of REQUIRED_MOTION_CLIPS) {
    const group = animationGroups.find(entry => entry.name === name);
    if (!group) continue;

    const tracks = new Map();
    let lowestFrame = Number.isFinite(group.from) ? group.from : Infinity;
    let highestFrame = Number.isFinite(group.to) ? group.to : -Infinity;
    let frameRate = 30;

    for (const targeted of group.targetedAnimations || []) {
      const sourceNode = targeted.target;
      const sourceName = String(sourceNode?.name || "");
      if (!SOURCE_TO_VRM_BONE[sourceName]) continue;

      const animation = targeted.animation;
      const property = String(animation?.targetProperty || "");
      if (property !== "rotationQuaternion" && property !== "rotation") continue;

      const originalKeys = animation.getKeys?.() || [];
      if (originalKeys.length < 2) continue;

      frameRate = Number(animation.framePerSecond) > 0
        ? Number(animation.framePerSecond)
        : frameRate;
      const sourceRest = quaternionFromNode(sourceNode);
      const sourceInverse = inverseUnitQuaternion(sourceRest);
      const keys = originalKeys.map(key => {
        const sourceValue = quaternionFromValue(key.value, property);
        const delta = sourceInverse.multiply(sourceValue).normalize();
        lowestFrame = Math.min(lowestFrame, Number(key.frame));
        highestFrame = Math.max(highestFrame, Number(key.frame));
        return { frame: Number(key.frame), delta };
      }).filter(key => Number.isFinite(key.frame));

      if (keys.length >= 2) tracks.set(sourceName, keys);
    }

    if (tracks.size < 12 || !Number.isFinite(lowestFrame) || !Number.isFinite(highestFrame)) continue;
    const duration = (highestFrame - lowestFrame) / frameRate;
    if (!(duration > 0.25)) continue;
    result.set(name, {
      name,
      fps: frameRate,
      from: lowestFrame,
      to: highestFrame,
      duration,
      tracks
    });
  }

  return result;
}

/**
 * Retargets the reusable source-rig deltas onto one VRM's rest pose. Each avatar
 * receives independent tracks, so no bone or AnimationGroup is shared at runtime.
 */
export function createVrmMotionDriver(item, manager, library, selectedCharacter) {
  const humanoid = manager.humanoidBone;
  const presetGroups = manager.ext?.blendShapeMaster?.blendShapeGroups || [];
  const morphNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  const targetRest = new Map();
  const targetBones = new Map();
  const clips = new Map();

  for (const [sourceName, targetName] of Object.entries(SOURCE_TO_VRM_BONE)) {
    const node = humanoid[targetName];
    if (!node) continue;
    targetBones.set(targetName, node);
    targetRest.set(targetName, quaternionFromNode(node));
  }

  for (const [clipName, sourceClip] of library) {
    const tracks = new Map();
    for (const [sourceName, sourceKeys] of sourceClip.tracks) {
      const targetName = SOURCE_TO_VRM_BONE[sourceName];
      const rest = targetRest.get(targetName);
      if (!targetName || !rest) continue;
      const keys = sourceKeys.map(key => ({
        frame: key.frame,
        value: rest.multiply(key.delta).normalize()
      }));
      if (keys.length >= 2) tracks.set(targetName, { keys });
    }
    if (tracks.size >= 12) {
      clips.set(clipName, { ...sourceClip, tracks });
    }
  }

  const missingCore = CORE_BONES.filter(name => !targetBones.has(name));
  if (missingCore.length) {
    throw new Error(item.name + " is missing required VRM animation bones: " + missingCore.join(", "));
  }
  if (!clips.has("Idle_Loop")) {
    throw new Error("The CC0 motion library could not retarget an Idle_Loop onto " + item.name + ".");
  }

  const presetName = key => getPresetName(presetGroups, key);
  const customName = pattern => morphNames.find(name => pattern.test(String(name)));
  const blinkName = customName(/blink/i);
  const smileName = customName(/joy|happy|smile|fun/i);
  const setPreset = (key, value) => {
    const name = presetName(key);
    if (name && typeof manager.morphingPreset === "function") {
      manager.morphingPreset(name, Math.max(0, Math.min(1, value)));
    }
  };
  const setBlink = value => {
    if (presetName("blink")) setPreset("blink", value);
    else if (blinkName) manager.morphing(blinkName, Math.max(0, Math.min(1, value)));
  };

  let seed = [...String(item.id)].reduce(
    (sum, char) => (sum * 33 + char.charCodeAt(0)) >>> 0,
    5381
  );
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let nextBlinkAt = 1.0 + random() * 1.6;
  let lastBlinkAt = -1;
  let doubleBlinkAt = -1;
  let gazeFromX = 0;
  let gazeToX = 0;
  let gazeFromY = 0;
  let gazeToY = 0;
  let gazeStart = 0;
  let gazeEnd = 0.5;
  let nextGazeAt = 1.4 + random() * 1.6;

  const clipAt = (name, startTime) => ({ name, startTime, clip: clips.get(name) });
  let active = clipAt("Idle_Loop", 0);
  let transition = null;
  const transitionDuration = 0.68;

  const chooseClip = localTime => {
    const cycle = ((localTime % 30) + 30) % 30;
    // The cast spends most of its time in a quiet authored idle. Conversational
    // and greeting clips are shorter and staggered by each character phase.
    if (clips.has("Idle_Talking_Loop") && cycle > 6.2 && cycle < 11.4) return "Idle_Talking_Loop";
    if (clips.has("Interact") && cycle > 21.0 && cycle < 23.5) return "Interact";
    return "Idle_Loop";
  };

  const applyClipPose = (time, pointerX, pointerY, focus) => {
    // A phase-shifted local clock prevents all five avatars from blinking,
    // talking, and greeting on the same frames.
    const localTime = time + item.phase;
    const desired = chooseClip(localTime);
    if (!transition && desired !== active.name) {
      transition = {
        from: active,
        to: clipAt(desired, localTime),
        startedAt: localTime
      };
    }

    const sampleFor = (clipRef, elapsed) => {
      const pose = sampleClip(clipRef.clip, elapsed);
      if (clipRef.name === "Interact") {
        // The source interaction clip is a broad one-arm gesture. Keep it
        // compact enough for the five-person portrait without changing its
        // timing or making a neighbouring character look pushed aside.
        const gestureWeight = item.id === "idol_penguin" ? 0.52 : 0.58;
        for (const bone of ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"]) {
          const rest = targetRest.get(bone);
          const animated = pose.get(bone);
          if (rest && animated) {
            pose.set(bone, BABYLON.Quaternion.Slerp(rest, animated, gestureWeight).normalize());
          }
        }
      }
      return pose;
    };

    let pose;
    let talking = false;
    let interacting = false;
    if (transition) {
      const blend = smoothstep((localTime - transition.startedAt) / transitionDuration);
      const fromPose = sampleFor(
        transition.from,
        localTime - transition.from.startTime
      );
      const toPose = sampleFor(
        transition.to,
        localTime - transition.to.startTime
      );
      pose = new Map();
      for (const name of targetBones.keys()) {
        const from = fromPose.get(name) || targetRest.get(name);
        const to = toPose.get(name) || targetRest.get(name);
        pose.set(name, BABYLON.Quaternion.Slerp(from, to, blend).normalize());
      }
      talking = transition.to.name === "Idle_Talking_Loop" || transition.from.name === "Idle_Talking_Loop";
      interacting = transition.to.name === "Interact" || transition.from.name === "Interact";
      if (blend >= 1) {
        active = transition.to;
        transition = null;
      }
    } else {
      pose = sampleFor(active, localTime - active.startTime);
      talking = active.name === "Idle_Talking_Loop";
      interacting = active.name === "Interact";
    }

    // Natural eye behaviour is layered over the authored body animation:
    // brief glances away, returns to camera, and a gentle pointer-follow bias.
    if (localTime >= nextGazeAt) {
      gazeFromX = gazeToX;
      gazeFromY = gazeToY;
      const glance = random();
      gazeToX = glance < 0.34 ? 0 : (random() - 0.5) * 0.34;
      gazeToY = glance > 0.82 ? -0.15 : (random() - 0.5) * 0.12;
      gazeStart = localTime;
      gazeEnd = localTime + 0.30 + random() * 0.36;
      nextGazeAt = gazeEnd + 1.35 + random() * 2.45;
    }
    const gazeBlend = smoothstep((localTime - gazeStart) / Math.max(0.001, gazeEnd - gazeStart));
    const naturalGazeX = gazeFromX + (gazeToX - gazeFromX) * gazeBlend;
    const naturalGazeY = gazeFromY + (gazeToY - gazeFromY) * gazeBlend;
    const pointerGain = focus ? 0.22 : 0.11;
    const gazeX = Math.max(-0.30, Math.min(0.30, naturalGazeX + pointerX * pointerGain));
    const gazeY = Math.max(-0.18, Math.min(0.18, naturalGazeY + pointerY * pointerGain * 0.58));

    // Layer sub-degree breathing and posture micro-motion over authored clips.
    // This avoids a frozen mannequin idle without replacing the real mocap pose.
    const idleWeight = interacting ? 0.18 : (talking ? 0.52 : 1.0);
    const breathing = Math.sin(localTime * 1.28 + item.phase * 0.17) * 0.0065 * idleWeight;
    const secondaryBreath = Math.sin(localTime * 2.56 + item.phase * 0.31) * 0.0022 * idleWeight;
    const weightShift = Math.sin(localTime * 0.43 + item.phase * 0.71) * 0.0045 * idleWeight;
    const addMotion = (boneName, x, y, z) => {
      const current = pose.get(boneName);
      if (!current) return;
      pose.set(
        boneName,
        current.multiply(BABYLON.Quaternion.FromEulerAngles(x, y, z)).normalize()
      );
    };
    addMotion("chest", breathing + secondaryBreath, 0, weightShift * 0.35);
    addMotion("upperChest", breathing * 0.42, 0, weightShift * 0.20);
    addMotion("hips", 0, 0, weightShift);
    addMotion("leftHand", 0, 0, Math.sin(localTime * 0.82 + item.phase) * 0.009 * idleWeight);
    addMotion("rightHand", 0, 0, -Math.sin(localTime * 0.82 + item.phase) * 0.009 * idleWeight);

    if (pose.has("head")) {
      const head = pose.get("head");
      const conversationalNod = talking ? Math.sin(localTime * 2.5) * 0.012 : 0;
      const softTilt = Math.sin(localTime * 0.54) * 0.007;
      const yaw = gazeX * (focus ? 0.16 : 0.10);
      const pitch = -gazeY * 0.10 + conversationalNod;
      const gaze = BABYLON.Quaternion.FromEulerAngles(pitch, yaw, softTilt);
      pose.set("head", head.multiply(gaze).normalize());
    }

    for (const [name, node] of targetBones) {
      const target = pose.get(name) || targetRest.get(name);
      if (!node.rotationQuaternion) node.rotationQuaternion = target.clone();
      else node.rotationQuaternion.copyFrom(target);
    }

    setPreset("lookleft", Math.max(0, -gazeX * 0.38));
    setPreset("lookright", Math.max(0, gazeX * 0.38));
    setPreset("lookup", Math.max(0, gazeY * 0.28));
    setPreset("lookdown", Math.max(0, -gazeY * 0.28));

    const blinkEnvelope = startTime => {
      const elapsed = localTime - startTime;
      if (elapsed < 0 || elapsed > 0.19) return 0;
      if (elapsed < 0.075) return smoothstep(elapsed / 0.075);
      return 1 - smoothstep((elapsed - 0.075) / 0.115);
    };
    if (localTime >= nextBlinkAt) {
      lastBlinkAt = localTime;
      doubleBlinkAt = random() < 0.15 ? localTime + 0.26 : -1;
      nextBlinkAt = localTime + (doubleBlinkAt > 0 ? 0.46 : 0) + 2.8 + random() * 2.8;
    }
    setBlink(Math.max(blinkEnvelope(lastBlinkAt), blinkEnvelope(doubleBlinkAt)));

    const smile = talking
      ? 0.12 + 0.045 * Math.sin(localTime * 1.8)
      : (interacting ? 0.18 : 0.045);
    if (presetName("joy")) setPreset("joy", smile);
    else if (smileName) manager.morphing(smileName, smile);

    // A small vowel keeps the authored talking idle visibly conversational;
    // microphone-driven lip-sync is intentionally not simulated here.
    setPreset("a", talking ? 0.04 + 0.025 * Math.sin(localTime * 4.2) : 0.0);
    return {
      talking,
      interacting,
      activeClip: active.name,
      transitioning: Boolean(transition),
      gazeX,
      gazeY
    };
  };

  let lastUpdateTime = null;
  let smoothedPointerX = 0;
  let smoothedPointerY = 0;

  return {
    item,
    manager,
    clips,
    targetBones,
    phase: item.phase,
    mode: "idle",
    update(time, pointerX = 0, pointerY = 0, focus = false) {
      const delta = lastUpdateTime === null ? 0 : Math.max(0, Math.min(0.1, time - lastUpdateTime));
      lastUpdateTime = time;
      const smoothing = 1 - Math.exp(-delta * 5.5);
      smoothedPointerX += (pointerX - smoothedPointerX) * smoothing;
      smoothedPointerY += (pointerY - smoothedPointerY) * smoothing;
      const state = applyClipPose(time, smoothedPointerX, smoothedPointerY, focus);
      this.mode = state.talking ? "talking" : (state.interacting ? "interacting" : state.activeClip);
      return state;
    }
  };
}