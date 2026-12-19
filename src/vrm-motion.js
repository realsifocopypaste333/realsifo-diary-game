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

  const chooseClip = time => {
    const cycle = ((time + item.phase) % 30 + 30) % 30;
    if (clips.has("Idle_Talking_Loop") && cycle > 6.2 && cycle < 11.7) return "Idle_Talking_Loop";
    if (clips.has("Interact") && cycle > 20.8 && cycle < 23.4) return "Interact";
    return "Idle_Loop";
  };

  const applyClipPose = (time, pointerX, pointerY, focus) => {
    const desired = chooseClip(time);
    if (!transition && desired !== active.name) {
      transition = {
        from: active,
        to: clipAt(desired, time),
        startedAt: time
      };
    }

    let pose;
    let talking = false;
    if (transition) {
      const blend = smoothstep((time - transition.startedAt) / transitionDuration);
      const fromPose = sampleClip(
        transition.from.clip,
        time - transition.from.startTime
      );
      const toPose = sampleClip(
        transition.to.clip,
        time - transition.to.startTime
      );
      pose = new Map();
      for (const name of targetBones.keys()) {
        const from = fromPose.get(name) || targetRest.get(name);
        const to = toPose.get(name) || targetRest.get(name);
        pose.set(name, BABYLON.Quaternion.Slerp(from, to, blend).normalize());
      }
      talking = transition.to.name === "Idle_Talking_Loop" || transition.from.name === "Idle_Talking_Loop";
      if (blend >= 1) {
        active = transition.to;
        transition = null;
      }
    } else {
      pose = sampleClip(active.clip, time - active.startTime);
      talking = active.name === "Idle_Talking_Loop";
    }

    // VRM's authored animation is the body motion; only a few degrees of
    // procedurally damped gaze are added after retargeting to preserve focus.
    if (pose.has("head")) {
      const head = pose.get("head");
      const yaw = Math.max(-0.12, Math.min(0.12, pointerX * (focus ? 0.045 : 0.024)));
      const pitch = Math.max(-0.08, Math.min(0.08, pointerY * (focus ? 0.032 : 0.018)));
      const gaze = BABYLON.Quaternion.FromEulerAngles(-pitch, yaw, 0);
      pose.set("head", head.multiply(gaze).normalize());
    }

    for (const [name, node] of targetBones) {
      const target = pose.get(name) || targetRest.get(name);
      if (!node.rotationQuaternion) node.rotationQuaternion = target.clone();
      else node.rotationQuaternion.copyFrom(target);
    }

    setPreset("lookleft", Math.max(0, -pointerX * 0.3));
    setPreset("lookright", Math.max(0, pointerX * 0.3));
    setPreset("lookup", Math.max(0, pointerY * 0.2));
    setPreset("lookdown", Math.max(0, -pointerY * 0.2));

    const blinkEnvelope = start => {
      const elapsed = time - start;
      if (elapsed < 0 || elapsed > 0.19) return 0;
      if (elapsed < 0.075) return smoothstep(elapsed / 0.075);
      return 1 - smoothstep((elapsed - 0.075) / 0.115);
    };
    if (time >= nextBlinkAt) {
      lastBlinkAt = time;
      doubleBlinkAt = random() < 0.15 ? time + 0.26 : -1;
      nextBlinkAt = time + (doubleBlinkAt > 0 ? 0.46 : 0) + 2.8 + random() * 2.8;
    }
    setBlink(Math.max(blinkEnvelope(lastBlinkAt), blinkEnvelope(doubleBlinkAt)));

    const smile = talking ? 0.11 + 0.08 * Math.sin(time * 1.8 + item.phase) : 0.035;
    if (presetName("joy")) setPreset("joy", smile);
    else if (smileName) manager.morphing(smileName, smile);

    // A tiny A vowel gives the talking loop a living mouth without pretending
    // to be microphone-driven lip-sync.
    setPreset("a", talking ? 0.045 + 0.025 * Math.sin(time * 4.2 + item.phase) : 0.0);
    return { talking, activeClip: active.name, transitioning: Boolean(transition) };
  };

  return {
    item,
    manager,
    clips,
    targetBones,
    phase: item.phase,
    mode: "idle",
    update(time, pointerX = 0, pointerY = 0, focus = false) {
      const state = applyClipPose(time, pointerX, pointerY, focus);
      this.mode = state.talking ? "talking" : state.activeClip;
      return state;
    }
  };
}