import * as BABYLON from "@babylonjs/core";

const ANIMATED_BONES = ["hips", "spine", "chest", "upperChest", "neck", "head"];
const REQUIRED_BONES = ["hips", "spine", "head"];

function restRotation(node) {
  if (node.rotationQuaternion) return node.rotationQuaternion.clone().normalize();
  return BABYLON.Quaternion.FromEulerAngles(
    node.rotation?.x || 0, node.rotation?.y || 0, node.rotation?.z || 0
  ).normalize();
}
function smoothstep(value) {
  const amount = Math.max(0, Math.min(1, value));
  return amount * amount * (3 - 2 * amount);
}
function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

/**
 * Original procedural VTuber idle motion. No imported animation clips are
 * sampled or retargeted. Every frame is built from this avatar's own captured
 * VRM rest pose. Arms and hands are never written by this controller.
 */
export function createVrmMotionDriver(item, manager) {
  const humanoid = manager?.humanoidBone;
  if (!humanoid) throw new Error("A VRM humanoid bone map is required for procedural motion.");

  const targetBones = new Map();
  const targetRest = new Map();
  for (const name of ANIMATED_BONES) {
    const node = humanoid[name];
    if (!node) continue;
    targetBones.set(name, node);
    targetRest.set(name, restRotation(node));
  }
  const missing = REQUIRED_BONES.filter(name => !targetBones.has(name));
  if (missing.length) {
    throw new Error(item.name + " is missing required VRM motion bones: " + missing.join(", "));
  }

  const presetGroups = manager.ext?.blendShapeMaster?.blendShapeGroups || [];
  const morphNames = typeof manager.getMorphingList === "function" ? manager.getMorphingList() : [];
  const presetName = key => {
    const normalized = key.toLowerCase();
    return presetGroups.find(group =>
      String(group?.presetName || "").toLowerCase() === normalized
    )?.presetName || null;
  };
  const customBlinkName = morphNames.find(name => /blink/i.test(String(name)));
  const setPreset = (key, value) => {
    const name = presetName(key);
    if (name && typeof manager.morphingPreset === "function") {
      manager.morphingPreset(name, clamp(value, 0, 1));
    }
  };
  const setBlink = value => {
    if (presetName("blink")) setPreset("blink", value);
    else if (customBlinkName && typeof manager.morphing === "function") {
      manager.morphing(customBlinkName, clamp(value, 0, 1));
    }
  };

  let seed = [...String(item.id || item.name || "vtuber")].reduce(
    (value, character) => (value * 33 + character.charCodeAt(0)) >>> 0, 5381
  );
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const phase = Number(item.phase) || 0;
  let lastTime = null;
  let pointerX = 0;
  let pointerY = 0;
  let gazeFromX = 0;
  let gazeFromY = 0;
  let gazeToX = 0;
  let gazeToY = 0;
  let gazeStartedAt = 0;
  let gazeEndsAt = 0.7;
  let nextGazeAt = 1.8 + random() * 1.8;
  let blinkStartedAt = -10;
  let secondBlinkAt = -10;
  let nextBlinkAt = 2.0 + random() * 2.5;

  const writeBone = (name, pitch = 0, yaw = 0, roll = 0) => {
    const node = targetBones.get(name);
    const rest = targetRest.get(name);
    if (!node || !rest) return;
    const offset = BABYLON.Quaternion.FromEulerAngles(pitch, yaw, roll);
    const target = rest.multiply(offset).normalize();
    if (!node.rotationQuaternion) node.rotationQuaternion = target;
    else node.rotationQuaternion.copyFrom(target);
  };
  const blinkEnvelope = (time, start) => {
    const elapsed = time - start;
    if (elapsed < 0 || elapsed > 0.18) return 0;
    if (elapsed < 0.065) return smoothstep(elapsed / 0.065);
    return 1 - smoothstep((elapsed - 0.065) / 0.115);
  };

  return {
    item, manager, targetBones, targetRest, mode: "natural-idle",
    update(time, rawPointerX = 0, rawPointerY = 0, focus = false) {
      const delta = lastTime === null ? 0 : clamp(time - lastTime, 0, 0.1);
      lastTime = time;
      const pointerSmoothing = 1 - Math.exp(-delta * 4.2);
      pointerX += (clamp(rawPointerX, -1, 1) - pointerX) * pointerSmoothing;
      pointerY += (clamp(rawPointerY, -1, 1) - pointerY) * pointerSmoothing;

      const localTime = time + phase;
      // Rounded inhale/exhale moves the rib cage, not the whole body.
      const breathWave = 0.5 - 0.5 * Math.cos((localTime / 4.25) * Math.PI * 2);
      const slowSway =
        Math.sin(localTime * 0.31 + phase * 0.23) * 0.006 +
        Math.sin(localTime * 0.17 + 1.1) * 0.0025;
      const tinyPostureSettle = Math.sin(localTime * 0.47 + phase * 0.6) * 0.0025;

      // Independent counter-rotations stop the torso feeling like one rigid bob.
      writeBone("hips", 0, 0, slowSway);
      writeBone("spine", 0.003 + breathWave * 0.006, 0, -slowSway * 0.52);
      writeBone("chest", 0.002 + breathWave * 0.011, 0, -slowSway * 0.70);
      writeBone("upperChest", breathWave * 0.006, 0, -slowSway * 0.25);
      writeBone("neck", tinyPostureSettle, 0, Math.sin(localTime * 0.29) * 0.002);

      // Glances happen occasionally, glide into place and then hold briefly.
      if (localTime >= nextGazeAt) {
        const progress = smoothstep(
          (localTime - gazeStartedAt) / Math.max(0.001, gazeEndsAt - gazeStartedAt)
        );
        gazeFromX += (gazeToX - gazeFromX) * progress;
        gazeFromY += (gazeToY - gazeFromY) * progress;
        const glance = random();
        gazeToX = glance < 0.38 ? 0 : (random() - 0.5) * 0.22;
        gazeToY = glance > 0.84 ? -0.09 : (random() - 0.5) * 0.08;
        gazeStartedAt = localTime;
        gazeEndsAt = localTime + 0.42 + random() * 0.45;
        nextGazeAt = gazeEndsAt + 2.1 + random() * 3.1;
      }
      const gazeBlend = smoothstep(
        (localTime - gazeStartedAt) / Math.max(0.001, gazeEndsAt - gazeStartedAt)
      );
      const naturalGazeX = gazeFromX + (gazeToX - gazeFromX) * gazeBlend;
      const naturalGazeY = gazeFromY + (gazeToY - gazeFromY) * gazeBlend;
      const gazeX = clamp(naturalGazeX + pointerX * (focus ? 0.035 : 0.012), -0.16, 0.16);
      const gazeY = clamp(naturalGazeY + pointerY * (focus ? 0.022 : 0.008), -0.09, 0.09);
      const headPitch = Math.sin(localTime * 0.41 + phase * 0.4) * 0.004 - gazeY * 0.16;
      const headYaw = Math.sin(localTime * 0.23 + phase) * 0.003 + gazeX * 0.20;
      const headRoll = Math.sin(localTime * 0.19 + phase * 0.7) * 0.0025;
      writeBone("head", headPitch, headYaw, headRoll);

      setPreset("lookleft", Math.max(0, -gazeX / 0.16));
      setPreset("lookright", Math.max(0, gazeX / 0.16));
      setPreset("lookup", Math.max(0, gazeY / 0.09));
      setPreset("lookdown", Math.max(0, -gazeY / 0.09));

      if (localTime >= nextBlinkAt) {
        blinkStartedAt = localTime;
        secondBlinkAt = random() < 0.12 ? localTime + 0.27 : -10;
        nextBlinkAt = localTime + 3.0 + random() * 2.7 + (secondBlinkAt > 0 ? 0.35 : 0);
      }
      setBlink(Math.max(
        blinkEnvelope(localTime, blinkStartedAt),
        blinkEnvelope(localTime, secondBlinkAt)
      ));

      return {
        mode: "natural-idle", activeClip: "procedural-natural-idle",
        transitioning: false, talking: false, greeting: false,
        listening: false, delighted: false, breathing: breathWave, gazeX, gazeY
      };
    }
  };
}
