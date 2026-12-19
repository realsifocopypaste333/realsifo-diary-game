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

// Preserve each model's lowered rest pose. Imported motion and procedural
// gestures can move the arms only slightly away from the relaxed position.
const RELAXED_ARM_BONE_INFLUENCE = new Map([
  ["leftShoulder", 0.24], ["rightShoulder", 0.24],
  ["leftUpperArm", 0.12], ["rightUpperArm", 0.12],
  ["leftLowerArm", 0.16], ["rightLowerArm", 0.16],
  ["leftHand", 0.18], ["rightHand", 0.18]
]);

export const REQUIRED_MOTION_CLIPS = [
  "Idle_Loop",
  "Idle_Talking_Loop"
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
  if (track.interpolation === "STEP") return left.value.clone();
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
      const targetName = sourceClip.humanoidTracks ? sourceName : SOURCE_TO_VRM_BONE[sourceName];
      const rest = targetRest.get(targetName);
      if (!targetName || !rest) continue;
      const keys = sourceKeys.map(key => ({
        frame: key.frame,
        value: rest.multiply(key.delta).normalize()
      }));
      if (keys.length >= 2) tracks.set(targetName, {
        keys,
        interpolation: sourceClip.interpolation || "LINEAR"
      });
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

  // Use a small chest-level hand gesture rather than an overhead wave.
  const gestureSide = item.id === "silvia" || item.id === "idol_penguin" ? "left" : "right";
  const talkSide = gestureSide === "right" ? "left" : "right";
  const clamp = value => Math.max(0, Math.min(1, value));
  const eventPulse = (time, start, rise, hold, fall) =>
    clamp(smoothstep((time - start) / rise) *
      (1 - smoothstep((time - start - rise - hold) / fall)));
  const eventSeries = (time, events, rise, hold, fall) => {
    let peak = 0;
    for (const start of events) peak = Math.max(peak, eventPulse(time, start, rise, hold, fall));
    return peak;
  };

  const chooseClip = localTime => {
    const cycle = ((localTime % 42) + 42) % 42;
    // The demo loads only Idle_Loop, so its normal runtime stays calm. Keep an
    // optional restrained talking transition for future callers that explicitly
    // provide the dedicated conversational clip.
    if (clips.has("Idle_Talking_Loop") && cycle > 9.0 && cycle < 15.6) return "Idle_Talking_Loop";
    return "Idle_Loop";
  };

  const applyClipPose = (time, pointerX, pointerY, focus) => {
    const localTime = time + item.phase;
    const cycle = ((localTime % 42) + 42) % 42;
    const greeting = eventPulse(cycle, 22.0, 0.70, 0.65, 0.90);
    const listening = eventPulse(cycle, 16.8, 0.75, 1.5, 0.85);
    const delighted = eventPulse(cycle, 38.2, 0.40, 0.55, 0.65);
    const desired = chooseClip(localTime);

    if (!transition && desired !== active.name) {
      transition = {
        from: active,
        to: clipAt(desired, localTime),
        startedAt: localTime
      };
    }

    const sampleFor = (clipRef, elapsed) => {
      const sampled = sampleClip(clipRef.clip, elapsed);
      const weights = {
        Idle_Talking_Loop: 0.52,
        Idle_Loop: 0.86
      };
      const weight = weights[clipRef.name];
      if (!weight) return sampled;
      for (const [boneName, animated] of sampled) {
        const rest = targetRest.get(boneName);
        if (!rest) continue;
        const relaxedArmInfluence = RELAXED_ARM_BONE_INFLUENCE.get(boneName);
        const amount = relaxedArmInfluence === undefined
          ? weight
          : Math.min(relaxedArmInfluence, weight * 0.22);
        sampled.set(boneName, BABYLON.Quaternion.Slerp(rest, animated, amount).normalize());
      }
      return sampled;
    };

    let pose;
    let talking = false;
    if (transition) {
      const blend = smoothstep((localTime - transition.startedAt) / transitionDuration);
      const fromPose = sampleFor(transition.from, localTime - transition.from.startTime);
      const toPose = sampleFor(transition.to, localTime - transition.to.startTime);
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
      pose = sampleFor(active, localTime - active.startTime);
      talking = active.name === "Idle_Talking_Loop";
    }

    // Random-looking but deterministic event schedules create natural pauses:
    // tiny changes happen, settle, and happen again rather than oscillating every frame.
    talking = talking || (cycle > 9.0 && cycle < 15.6);
    const idleWeight = talking ? 0.40 : 1 - listening * 0.10;
    const breathPeriod = 3.35 + 0.18 * Math.sin(item.phase * 0.37);
    const breathPhase = (localTime / breathPeriod) * Math.PI * 2;
    const inhale = Math.sin(breathPhase - 0.65);
    const heldBreath = Math.pow(Math.max(0, Math.sin(breathPhase + 0.12)), 3);
    const breathing = (0.006 + 0.006 * inhale + 0.003 * heldBreath) * idleWeight;

    const weightA = eventSeries(cycle, [1.6 + item.phase * 0.09, 7.8 + item.phase * 0.06, 27.0], 0.8, 1.2, 1.1);
    const weightB = eventSeries(cycle, [4.6 + item.phase * 0.04, 29.0], 0.9, 1.0, 1.2);
    const weightShift = (weightA - weightB * 0.76) * 0.012 * idleWeight;

    const talkingNod = eventSeries(cycle, [9.85, 11.05, 12.9, 14.1], 0.10, 0.04, 0.30);
    const listeningNod = eventSeries(cycle, [17.5, 19.0], 0.13, 0.06, 0.34);
    const headSettle = eventSeries(cycle, [3.0 + item.phase * 0.06, 25.8, 35.5], 0.14, 0.10, 0.36);
    const addMotion = (boneName, x, y, z) => {
      const current = pose.get(boneName) || targetRest.get(boneName);
      if (!current) return;
      const delta = BABYLON.Quaternion.FromEulerAngles(x, y, z);
      pose.set(boneName, current.multiply(delta).normalize());
    };

    // Breathing comes from the chest/ribcage; a small counter-motion in the
    // upper chest and hips makes the torso feel weighted rather than bobbing.
    addMotion("spine", breathing * 0.38, 0, -weightShift * 0.22);
    addMotion("chest", breathing, 0, weightShift * 0.36);
    addMotion("upperChest", breathing * 0.46, 0, weightShift * 0.18);
    addMotion("hips", 0, 0, weightShift);
    addMotion("leftShoulder", 0, 0, Math.sin(breathPhase + 0.3) * 0.006 * idleWeight);
    addMotion("rightShoulder", 0, 0, -Math.sin(breathPhase + 0.3) * 0.006 * idleWeight);

    // Listen: lean in a little, then give two small acknowledgement nods.
    addMotion("spine", -0.020 * listening, 0, 0);
    addMotion("chest", -0.014 * listening, 0, 0);
    addMotion("neck", 0.018 * listening + 0.055 * listeningNod, 0, 0);
    addMotion("head", 0.022 * listening + 0.075 * listeningNod, 0, 0.025 * listening);

    // Conversation uses irregular micro-nods and compact hand beats. Arms stay
    // close to the torso so the adjacent cast members retain separate silhouettes.
    addMotion("neck", 0.034 * talkingNod, 0, 0);
    addMotion("head", 0.078 * talkingNod, 0.012 * Math.sin(cycle * 1.2) * Number(talking), 0.018 * talking);
    const talkGestureBeat = eventSeries(cycle, [10.8, 13.6], 0.18, 0.08, 0.34) * Number(talking);
    addMotion(talkSide + "UpperArm", -0.012 * talkGestureBeat, 0, (talkSide === "right" ? -0.055 : 0.055) * talkGestureBeat);
    addMotion(talkSide + "LowerArm", -0.075 * talkGestureBeat, 0, (talkSide === "right" ? 0.018 : -0.018) * talkGestureBeat);
    addMotion(talkSide + "Hand", 0, 0, 0.018 * Math.sin(localTime * 2.4) * talkGestureBeat);

    // A quiet greeting near the chest; no arm lift or fast wrist waving.
    const greetingBeat = Math.sin((cycle - 22.0) * 2.8) * greeting;
    addMotion(gestureSide + "Shoulder", 0, 0, (gestureSide === "right" ? -0.025 : 0.025) * greeting);
    addMotion(gestureSide + "UpperArm", -0.012 * greeting, 0, (gestureSide === "right" ? -0.075 : 0.075) * greeting);
    addMotion(gestureSide + "LowerArm", -0.055 * greeting, 0, 0.012 * greeting);
    addMotion(gestureSide + "Hand", 0, 0, 0.045 * greetingBeat);

    // A small happy shoulder response, keeping both elbows beside the torso.
    addMotion("leftUpperArm", -0.012 * delighted, 0, 0.055 * delighted);
    addMotion("rightUpperArm", -0.012 * delighted, 0, -0.055 * delighted);
    addMotion("leftLowerArm", -0.045 * delighted, 0, -0.018 * delighted);
    addMotion("rightLowerArm", -0.045 * delighted, 0, 0.018 * delighted);

    // Final arm damping runs after all gestures, returning elbows and hands
    // toward the character's own lowered rest pose.
    for (const [boneName, influence] of RELAXED_ARM_BONE_INFLUENCE) {
      const rest = targetRest.get(boneName);
      const current = pose.get(boneName);
      if (!rest || !current) continue;
      pose.set(boneName, BABYLON.Quaternion.Slerp(rest, current, influence).normalize());
    }

    // Slight head settling after every gesture; no full yaw/spin.
    addMotion("head", 0.018 * headSettle, 0, 0.016 * headSettle);

    // Gaze has its own relaxed schedule: glance, hold briefly, then return.
    if (localTime >= nextGazeAt) {
      gazeFromX = gazeToX;
      gazeFromY = gazeToY;
      const glance = random();
      gazeToX = glance < 0.34 ? 0 : (random() - 0.5) * 0.30;
      gazeToY = glance > 0.82 ? -0.12 : (random() - 0.5) * 0.10;
      gazeStart = localTime;
      gazeEnd = localTime + 0.34 + random() * 0.42;
      nextGazeAt = gazeEnd + 1.7 + random() * 2.8;
    }
    const gazeBlend = smoothstep((localTime - gazeStart) / Math.max(0.001, gazeEnd - gazeStart));
    const naturalGazeX = gazeFromX + (gazeToX - gazeFromX) * gazeBlend;
    const naturalGazeY = gazeFromY + (gazeToY - gazeFromY) * gazeBlend;
    const pointerGain = focus ? 0.22 : 0.10;
    const gazeX = Math.max(-0.28, Math.min(0.28, naturalGazeX + pointerX * pointerGain));
    const gazeY = Math.max(-0.16, Math.min(0.16, naturalGazeY + pointerY * pointerGain * 0.58));
    if (pose.has("head")) {
      const head = pose.get("head");
      const yaw = gazeX * (focus ? 0.14 : 0.09);
      const pitch = -gazeY * 0.085;
      pose.set("head", head.multiply(BABYLON.Quaternion.FromEulerAngles(pitch, yaw, 0)).normalize());
    }

    for (const [name, node] of targetBones) {
      const target = pose.get(name) || targetRest.get(name);
      if (!node.rotationQuaternion) node.rotationQuaternion = target.clone();
      else node.rotationQuaternion.copyFrom(target);
    }

    setPreset("lookleft", Math.max(0, -gazeX * 0.40));
    setPreset("lookright", Math.max(0, gazeX * 0.40));
    setPreset("lookup", Math.max(0, gazeY * 0.30));
    setPreset("lookdown", Math.max(0, -gazeY * 0.30));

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
      ? 0.085 + 0.035 * Math.sin(localTime * 1.3)
      : (greeting > 0.05 || delighted > 0.05
        ? 0.12
        : (listening > 0.05 ? 0.075 : 0.035));
    if (presetName("joy")) setPreset("joy", smile);
    else if (smileName) manager.morphing(smileName, smile);
    setPreset("a", talking ? 0.025 + 0.018 * Math.sin(localTime * 3.7) : 0.0);

    return {
      talking,
      greeting: greeting > 0.05,
      listening: listening > 0.05,
      delighted: delighted > 0.05,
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
      this.mode = state.talking
        ? "talking"
        : (state.greeting ? "greeting" : (state.listening ? "listening" : (state.delighted ? "delighted" : state.activeClip)));
      return state;
    }
  };
}