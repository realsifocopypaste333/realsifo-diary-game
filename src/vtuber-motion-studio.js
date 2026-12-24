const CONTROL_GROUPS = [
  {
    title: "HEAD & NECK",
    controls: [
      { id: "headYaw", label: "Head turn", bone: "head", axis: "yaw", min: -35, max: 35 },
      { id: "headPitch", label: "Head tilt", bone: "head", axis: "pitch", min: -25, max: 25 },
      { id: "headRoll", label: "Head roll", bone: "head", axis: "roll", min: -20, max: 20 },
      { id: "neckYaw", label: "Neck turn", bone: "neck", axis: "yaw", min: -20, max: 20 },
      { id: "neckPitch", label: "Neck nod", bone: "neck", axis: "pitch", min: -18, max: 18 }
    ]
  },
  {
    title: "TORSO",
    controls: [
      { id: "chestLean", label: "Chest lean", bone: "chest", axis: "pitch", min: -18, max: 18 },
      { id: "chestTwist", label: "Chest twist", bone: "chest", axis: "yaw", min: -22, max: 22 },
      { id: "chestSway", label: "Chest sway", bone: "chest", axis: "roll", min: -14, max: 14 },
      { id: "hipsSway", label: "Hip sway", bone: "hips", axis: "roll", min: -12, max: 12 }
    ]
  },
  {
    title: "ARMS & HANDS",
    controls: [
      { id: "leftShoulder", label: "Left arm lift", bone: "leftUpperArm", axis: "roll", sign: 1, min: -90, max: 90 },
      { id: "leftElbow", label: "Left elbow bend", bone: "leftLowerArm", axis: "pitch", min: -120, max: 120 },
      { id: "leftWrist", label: "Left wrist", bone: "leftHand", axis: "roll", min: -55, max: 55 },
      { id: "rightShoulder", label: "Right arm lift", bone: "rightUpperArm", axis: "roll", sign: -1, min: -90, max: 90 },
      { id: "rightElbow", label: "Right elbow bend", bone: "rightLowerArm", axis: "pitch", sign: -1, min: -120, max: 120 },
      { id: "rightWrist", label: "Right wrist", bone: "rightHand", axis: "roll", sign: -1, min: -55, max: 55 }
    ]
  }
];

const PRESETS = [
  { id: "idle", label: "Natural idle", note: "VRMA idle + subtle pose", icon: "◌" },
  { id: "wave", label: "Friendly wave", note: "Arm wave with head follow", icon: "✋" },
  { id: "talk", label: "Presenter talk", note: "Small hand beats and nods", icon: "◖" },
  { id: "think", label: "Thinking", note: "Head tilt and hand-to-chin pose", icon: "◇" },
  { id: "excited", label: "Excited", note: "Open shoulders and upbeat bounce", icon: "✦" },
  { id: "bow", label: "Respectful bow", note: "Controlled upper-body bow", icon: "⌄" },
  { id: "dance", label: "Pop dance loop", note: "Rhythmic shoulders and arms", icon: "♫" }
];

const LOOK_CATEGORIES = [
  { id: "outfit", label: "OUTFIT & CLOTHING" },
  { id: "hair", label: "HAIR COLOUR" },
  { id: "eyes", label: "EYE MATERIALS" },
  { id: "accessories", label: "ACCESSORIES" },
  { id: "other", label: "OTHER MATERIALS" }
];
const DEFAULT_LOOK_TINTS = Object.freeze({
  outfit: "#ffffff",
  hair: "#ffffff",
  eyes: "#ffffff",
  accessories: "#ffffff",
  other: "#ffffff"
});
const LOOK_PRESETS = [
  { id: "original", label: "Original", colors: { ...DEFAULT_LOOK_TINTS } },
  { id: "stage", label: "Stage Blue", colors: { outfit: "#86c9f2", hair: "#ffffff", eyes: "#b9eaff", accessories: "#f5d17b", other: "#ffffff" } },
  { id: "rose", label: "Rose Idol", colors: { outfit: "#e8a7c8", hair: "#fff2f8", eyes: "#f1b7d2", accessories: "#f8d991", other: "#fff8fc" } },
  { id: "midnight", label: "Midnight", colors: { outfit: "#596487", hair: "#b9b1d0", eyes: "#91d9f0", accessories: "#d9b86d", other: "#d9e3f1" } },
  { id: "pearl", label: "Pearl", colors: { outfit: "#dce5ed", hair: "#ded9cf", eyes: "#b8e4f2", accessories: "#e9d7a4", other: "#f1f5f8" } }
];
const ZERO_POSE = Object.fromEntries(CONTROL_GROUPS.flatMap(group => group.controls.map(control => [control.id, 0])));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = value => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const interpolate = (a, b, t) => a + (b - a) * t;
const radians = value => value * Math.PI / 180;

function presetPose(name, time) {
  const wave = Math.sin(time * 5.2);
  const beat = Math.sin(time * 3.4);
  const pulse = Math.sin(time * 6.4);
  switch (name) {
    case "wave":
      return {
        headYaw: 5 + Math.sin(time * 1.8) * 5,
        headRoll: -4,
        leftShoulder: 58,
        leftElbow: 54 + wave * 18,
        leftWrist: 18 + wave * 28,
        chestSway: Math.sin(time * 2.6) * 2
      };
    case "talk":
      return {
        headPitch: Math.sin(time * 3.0) * 3,
        headYaw: Math.sin(time * 1.6) * 4,
        chestLean: Math.sin(time * 2.2) * 2,
        rightShoulder: -18 + Math.sin(time * 2.0) * 8,
        rightElbow: -34 + Math.sin(time * 3.7) * 12,
        leftShoulder: 10 + Math.sin(time * 2.6 + 1) * 6,
        leftElbow: 18 + Math.sin(time * 3.1 + 1) * 10
      };
    case "think":
      return {
        headPitch: -7,
        headRoll: 10 + Math.sin(time * 1.2) * 1.5,
        headYaw: -8,
        chestLean: -2,
        rightShoulder: -26,
        rightElbow: -88,
        rightWrist: -12
      };
    case "excited":
      return {
        headPitch: -3 + Math.sin(time * 3.5) * 2,
        headYaw: Math.sin(time * 2.0) * 5,
        leftShoulder: 62 + pulse * 7,
        rightShoulder: -62 - pulse * 7,
        leftElbow: 26 + Math.max(0, pulse) * 18,
        rightElbow: -26 - Math.max(0, pulse) * 18,
        chestLean: -3 + Math.sin(time * 6.4) * 2.5,
        chestSway: Math.sin(time * 3.2) * 4
      };
    case "bow":
      return {
        headPitch: 17,
        neckPitch: 8,
        chestLean: 23 + Math.sin(time * 2.0) * 1.5,
        chestSway: Math.sin(time * 1.2) * 1.5,
        leftShoulder: 8,
        rightShoulder: -8
      };
    case "dance":
      return {
        headYaw: Math.sin(time * 2.2) * 12,
        headRoll: Math.sin(time * 4.4) * 5,
        chestLean: Math.sin(time * 3.2) * 7,
        chestTwist: Math.sin(time * 2.0) * 12,
        chestSway: Math.sin(time * 3.2 + 1) * 9,
        leftShoulder: 30 + beat * 28,
        rightShoulder: -30 - Math.sin(time * 3.4 + 1) * 28,
        leftElbow: 24 + beat * 18,
        rightElbow: -24 - Math.sin(time * 3.4 + 1) * 18,
        leftWrist: Math.sin(time * 5.0) * 22,
        rightWrist: -Math.sin(time * 5.0 + 1) * 22
      };
    default:
      return {};
  }
}

export function createVtuberMotionStudio(BABYLON, options = {}) {
  const getAvatar = options.getAvatar || (() => null);
  const notify = options.notify || (() => {});
  const trigger = document.querySelector("#motion-studio-toggle");
  if (!trigger) {
    return { setAvatar() {}, update() {}, destroy() {} };
  }

  const panel = document.createElement("aside");
  panel.className = "motion-studio-panel";
  panel.id = "motion-studio-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "VTuber VBOX professional motion studio");
  panel.innerHTML = [
    '<div class="motion-studio-head">',
      '<div><span class="motion-eyebrow">IDOL PINGUIN · CREATOR TOOLS</span><h2>VTUBE VBOX <em>PRO</em></h2><p data-studio-avatar>Waiting for 3D avatar…</p></div>',
      '<button class="motion-close" type="button" data-action="close" aria-label="Close motion studio">×</button>',
    '</div>',
    '<div class="motion-studio-tabs" role="tablist" aria-label="Motion studio sections">',
      '<button type="button" role="tab" aria-selected="true" data-tab="pose">POSE</button>',
      '<button type="button" role="tab" aria-selected="false" data-tab="face">FACE</button>',
      '<button type="button" role="tab" aria-selected="false" data-tab="motion">MOTION</button>',
      '<button type="button" role="tab" aria-selected="false" data-tab="timeline">TIMELINE</button>',
      '<button type="button" role="tab" aria-selected="false" data-tab="looks">LOOKS</button>',
    '</div>',
    '<div class="motion-studio-body">',
      '<section class="motion-tab-page active" data-page="pose"><div class="motion-section-title"><div><b>Live rig controls</b><small>Offsets are applied to the selected VRM after its base idle pose.</small></div><button class="motion-small-button" type="button" data-action="reset-pose">RESET</button></div><div data-pose-controls></div></section>',
      '<section class="motion-tab-page" data-page="face" hidden><div class="motion-section-title"><div><b>Expressions & gaze</b><small>Only blendshapes supported by the active VRM are shown.</small></div><button class="motion-small-button" type="button" data-action="reset-face">RESET</button></div><div class="motion-expression-presets" data-expression-presets></div><label class="motion-toggle-row"><span>Natural blink & eye glances</span><input type="checkbox" data-auto-face checked><i></i></label><div class="motion-face-grid" data-face-controls></div></section>',
      '<section class="motion-tab-page" data-page="motion" hidden><div class="motion-section-title"><div><b>Performance library</b><small>Looping motion layers blend over the sourced VRMA idle.</small></div><button class="motion-small-button" type="button" data-action="stop-motion">STOP</button></div><div class="motion-preset-grid" data-motion-presets></div><div class="motion-control-card"><label><span>Motion strength <output data-strength-output>70%</output></span><input type="range" min="0" max="100" value="70" data-strength></label><label><span>Playback speed <output data-speed-output>1.00×</output></span><input type="range" min="25" max="200" value="100" data-speed></label></div><p class="motion-status" data-motion-status>Natural VRMA idle is active.</p></section>',
      '<section class="motion-tab-page" data-page="timeline" hidden><div class="motion-section-title"><div><b>Motion timeline</b><small>Capture poses, keyframe them, then replay or export a reusable motion.</small></div><span class="motion-frame-count" data-frame-count>0 KEYS</span></div><div class="motion-timeline-toolbar"><button type="button" data-action="record">● RECORD</button><button type="button" data-action="add-key">＋ KEY</button><button type="button" data-action="play-timeline">▶ PLAY</button><button type="button" data-action="stop-timeline">■ STOP</button></div><div class="motion-timeline-list" data-timeline-list><p>No keyframes yet. Add a pose key to begin.</p></div><div class="motion-timeline-toolbar secondary"><button type="button" data-action="save">SAVE</button><button type="button" data-action="load">LOAD</button><button type="button" data-action="export">EXPORT JSON</button><button type="button" data-action="import">IMPORT JSON</button><input type="file" accept="application/json,.json" data-import-file hidden></div><p class="motion-status" data-timeline-status>Timeline stays in this browser until exported.</p></section>',
      '<section class="motion-tab-page" data-page="looks" hidden><div class="motion-section-title"><div><b>Wardrobe & visual identity</b><small>Recolour editable materials on this VRM: outfit, hair, eyes and accessories. Original model geometry is preserved.</small></div><button class="motion-small-button" type="button" data-action="reset-look">RESET</button></div><div class="motion-look-presets" data-look-presets></div><div class="motion-look-groups" data-look-groups></div><p class="motion-status" data-look-status>Select a character to inspect its editable materials.</p></section>',
    '</div>',
    '<div class="motion-studio-footer"><span class="motion-live-dot"></span><span data-live-status>NO AVATAR</span><span class="motion-studio-foot-right">BABYLON.JS · VRM RIG</span></div>'
  ].join("");

  document.body.append(panel);
  const $ = selector => panel.querySelector(selector);
  const poseRoot = $("[data-pose-controls]");
  const faceRoot = $("[data-face-controls]");
  const presetRoot = $("[data-motion-presets]");
  const expressionPresetRoot = $("[data-expression-presets]");
  const timelineRoot = $("[data-timeline-list]");
  const frameCount = $("[data-frame-count]");
  const avatarLabel = $("[data-studio-avatar]");
  const liveStatus = $("[data-live-status]");
  const motionStatus = $("[data-motion-status]");
  const timelineStatus = $("[data-timeline-status]");
  const autoFaceToggle = $("[data-auto-face]");
  const strengthInput = $("[data-strength]");
  const speedInput = $("[data-speed]");
  const importInput = $("[data-import-file]");
  const lookPresetRoot = $("[data-look-presets]");
  const lookGroupsRoot = $("[data-look-groups]");
  const lookStatus = $("[data-look-status]");

  const manualPose = { ...ZERO_POSE };
  let activeAvatar = null;
  const profilePrefix = "idol-pinguin-vbox-profile-v1:";
  let expressionGroups = [];
  let faceValues = new Map();
  let lookTints = { ...DEFAULT_LOOK_TINTS };
  const lookMaterialBase = new WeakMap();
  let activePreset = "idle";
  let presetTime = 0;
  let presetStrength = 0.7;
  let presetSpeed = 1;
  let presetFrom = {};
  let presetBlendTime = 0.5;
  let presetBlendElapsed = 0.5;
  let currentPresetPose = {};
  let timelineFrames = [];
  let timelinePlaying = false;
  let timelineRecording = false;
  let timelineClock = 0;
  let recordClock = 0;
  let recordAccumulator = 0;
  let timelineSample = null;
  let destroyed = false;

  function makeSlider(parent, control) {
    const label = document.createElement("label");
    label.className = "motion-range-control";
    label.dataset.control = control.id;
    const title = document.createElement("span");
    title.className = "motion-range-title";
    const name = document.createElement("b");
    name.textContent = control.label;
    const output = document.createElement("output");
    output.textContent = "0°";
    title.append(name, output);
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(control.min);
    input.max = String(control.max);
    input.step = "1";
    input.value = "0";
    input.addEventListener("input", () => {
      manualPose[control.id] = Number(input.value);
      output.textContent = input.value + "°";
      saveAvatarProfile();
    });
    label.append(title, input);
    parent.append(label);
    return { label, input, output, control };
  }

  const sliderControls = new Map();
  for (const group of CONTROL_GROUPS) {
    const section = document.createElement("section");
    section.className = "motion-control-group";
    const heading = document.createElement("h3");
    heading.textContent = group.title;
    section.append(heading);
    for (const control of group.controls) {
      sliderControls.set(control.id, makeSlider(section, control));
    }
    poseRoot.append(section);
  }

  function selectTab(tabName) {
    panel.querySelectorAll("[data-tab]").forEach(button => {
      const selected = button.dataset.tab === tabName;
      button.setAttribute("aria-selected", String(selected));
    });
    panel.querySelectorAll("[data-page]").forEach(page => {
      const selected = page.dataset.page === tabName;
      page.hidden = !selected;
      page.classList.toggle("active", selected);
    });
  }
  panel.querySelectorAll("[data-tab]").forEach(button => {
    button.addEventListener("click", () => selectTab(button.dataset.tab));
  });

  function setOpen(open) {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    trigger.classList.toggle("active", open);
    if (open && !activeAvatar) notify("Pilih salah satu kartu VTuber untuk mengaktifkan kontrol gerak.");
  }
  trigger.addEventListener("click", () => setOpen(panel.hidden));
  panel.querySelector('[data-action="close"]').addEventListener("click", () => setOpen(false));
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
      trigger.focus();
    }
  });

  function renderPresets() {
    for (const preset of PRESETS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "motion-preset-card";
      button.dataset.preset = preset.id;
      const icon = document.createElement("span");
      icon.className = "motion-preset-icon";
      icon.textContent = preset.icon;
      const copy = document.createElement("span");
      const title = document.createElement("b");
      title.textContent = preset.label;
      const note = document.createElement("small");
      note.textContent = preset.note;
      copy.append(title, note);
      button.append(icon, copy);
      button.addEventListener("click", () => startPreset(preset.id));
      presetRoot.append(button);
    }
  }

  function startPreset(name) {
    presetFrom = { ...currentPresetPose };
    activePreset = name;
    presetTime = 0;
    presetBlendElapsed = 0;
    presetRoot.querySelectorAll("[data-preset]").forEach(button => {
      button.classList.toggle("active", button.dataset.preset === name);
    });
    motionStatus.textContent = name === "idle"
      ? "Sourced VRMA idle is active; manual pose controls remain available."
      : PRESETS.find(item => item.id === name).label + " is blending in.";
  }
  renderPresets();

  function groupPreset(group) {
    return String(group.presetName || "").toLowerCase().replace(/[^a-z]/g, "");
  }
  function labelForGroup(group) {
    return String(group.presetName || group.name || "Expression")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function refreshExpressionControls(avatar) {
    faceRoot.replaceChildren();
    expressionPresetRoot.replaceChildren();
    faceValues = new Map();
    const manager = avatar?.manager;
    const names = new Set(typeof manager?.getMorphingList === "function" ? manager.getMorphingList() : []);
    expressionGroups = (manager?.ext?.blendShapeMaster?.blendShapeGroups || [])
      .filter(group => group?.name && names.has(group.name) && Array.isArray(group.binds) && group.binds.length > 0);
    const supportedNames = new Set(expressionGroups.map(group => group.name));
    for (const name of [...faceValues.keys()]) if (!supportedNames.has(name)) faceValues.delete(name);

    const quick = [
      { id: "neutral", label: "Neutral" },
      { id: "joy", label: "Joy" },
      { id: "fun", label: "Fun" },
      { id: "sorrow", label: "Sad" },
      { id: "angry", label: "Angry" },
      { id: "surprised", label: "Surprised" }
    ];
    for (const item of quick) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.addEventListener("click", () => applyExpressionPreset(item.id));
      expressionPresetRoot.append(button);
    }

    const fragment = document.createDocumentFragment();
    for (const group of expressionGroups) {
      const item = document.createElement("label");
      item.className = "motion-face-control";
      const title = document.createElement("span");
      title.textContent = labelForGroup(group);
      const output = document.createElement("output");
      output.textContent = "AUTO";
      const range = document.createElement("input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      const initialValue = faceValues.get(group.name);
      range.value = initialValue == null ? "0" : String(Math.round(initialValue * 100));
      output.textContent = initialValue == null ? "AUTO" : range.value + "%";
      range.step = "1";
      range.addEventListener("input", () => {
        const value = Number(range.value) / 100;
        faceValues.set(group.name, value);
        output.textContent = range.value + "%";
        if (activeAvatar?.manager?.morphing) activeAvatar.manager.morphing(group.name, value);
        saveAvatarProfile();
      });
      const titleRow = document.createElement("div");
      titleRow.className = "motion-face-title";
      titleRow.append(title, output);
      item.append(titleRow, range);
      fragment.append(item);
    }
    faceRoot.append(fragment);
    if (!expressionGroups.length) {
      const message = document.createElement("p");
      message.className = "motion-empty";
      message.textContent = "No editable facial blendshapes were reported by this VRM.";
      faceRoot.append(message);
    }
  }

  function applyExpressionPreset(preset) {
    if (!activeAvatar?.manager?.morphing) {
      notify("Belum ada avatar 3D aktif.");
      return;
    }
    const map = {
      joy: ["joy", "happy"],
      fun: ["fun", "relaxed"],
      sorrow: ["sorrow", "sad"],
      angry: ["angry"],
      surprised: ["surprised"]
    };
    faceValues = new Map();
    for (const group of expressionGroups) {
      const type = groupPreset(group);
      if (["blink", "lookleft", "lookright", "lookup", "lookdown"].includes(type)) continue;
      const aliases = map[preset] || [];
      const selected = preset !== "neutral" && aliases.some(alias =>
        type === alias || type.includes(alias) || String(group.name).toLowerCase().includes(alias)
      );
      faceValues.set(group.name, selected ? 1 : 0);
      activeAvatar.manager.morphing(group.name, selected ? 1 : 0);
    }
    refreshFaceSliderValues();
    saveAvatarProfile();
    notify("Ekspresi " + preset + " diterapkan pada " + (activeAvatar.item?.name || "avatar") + ".");
  }

  function refreshFaceSliderValues() {
    const controls = [...faceRoot.querySelectorAll(".motion-face-control")];
    controls.forEach((control, index) => {
      const group = expressionGroups[index];
      const value = faceValues.get(group?.name);
      const range = control.querySelector("input");
      const output = control.querySelector("output");
      range.value = value == null ? "0" : String(Math.round(value * 100));
      output.textContent = value == null ? "AUTO" : range.value + "%";
    });
  }

  function resetFace() {
    if (activeAvatar?.manager?.morphing) {
      for (const group of expressionGroups) {
        activeAvatar.manager.morphing(group.name, 0);
      }
    }
    faceValues.clear();
    refreshFaceSliderValues();
    saveAvatarProfile();
    notify("Ekspresi manual dilepas; blink dan gaze otomatis kembali.");
  }

  function resetPose() {
    for (const control of CONTROL_GROUPS.flatMap(group => group.controls)) {
      manualPose[control.id] = 0;
      const slider = sliderControls.get(control.id);
      slider.input.value = "0";
      slider.output.textContent = "0°";
    }
    saveAvatarProfile();
    startPreset("idle");
  }

  function expressionSnapshot() {
    return Object.fromEntries([...faceValues.entries()]);
  }
  function poseSnapshot() {
    return { ...manualPose };
  }
  function captureKeyframe() {
    return { duration: 0.8, pose: poseSnapshot(), face: expressionSnapshot() };
  }
  function renderTimeline() {
    timelineRoot.replaceChildren();
    frameCount.textContent = timelineFrames.length + (timelineFrames.length === 1 ? " KEY" : " KEYS");
    if (!timelineFrames.length) {
      const empty = document.createElement("p");
      empty.textContent = "No keyframes yet. Add a pose key to begin.";
      timelineRoot.append(empty);
      return;
    }
    timelineFrames.forEach((frame, index) => {
      const row = document.createElement("div");
      row.className = "motion-key-row";
      const info = document.createElement("span");
      info.textContent = "KEY " + String(index + 1).padStart(2, "0") + " · " + Number(frame.duration || 0.8).toFixed(1) + "s";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove keyframe " + (index + 1));
      remove.addEventListener("click", () => {
        timelineFrames.splice(index, 1);
        renderTimeline();
      });
      row.append(info, remove);
      timelineRoot.append(row);
    });
  }
  function addKeyframe() {
    timelineFrames.push(captureKeyframe());
    renderTimeline();
    timelineStatus.textContent = "Keyframe " + timelineFrames.length + " added.";
  }
  function stopTimeline() {
    timelinePlaying = false;
    timelineRecording = false;
    timelineAccumulatorReset();
    timelineSample = null;
    $("[data-action='record']").classList.remove("recording");
    $("[data-action='play-timeline']").classList.remove("active");
    timelineStatus.textContent = "Timeline stopped.";
  }
  function timelineAccumulatorReset() {
    recordAccumulator = 0;
    recordClock = 0;
  }
  function startRecording() {
    if (timelineRecording) {
      timelineRecording = false;
      $("[data-action='record']").classList.remove("recording");
      timelineStatus.textContent = timelineFrames.length + " keyframes captured.";
      return;
    }
    timelinePlaying = false;
    timelineRecording = true;
    timelineAccumulatorReset();
    timelineFrames = [];
    $("[data-action='record']").classList.add("recording");
    $("[data-action='play-timeline']").classList.remove("active");
    timelineStatus.textContent = "Recording pose and face values at 2 keys per second…";
  }
  function startTimelinePlayback() {
    if (!timelineFrames.length) {
      notify("Tambahkan keyframe dulu sebelum memutar timeline.");
      return;
    }
    timelineRecording = false;
    timelinePlaying = true;
    timelineClock = 0;
    timelineSample = null;
    $("[data-action='record']").classList.remove("recording");
    $("[data-action='play-timeline']").classList.add("active");
    timelineStatus.textContent = "Playing " + timelineFrames.length + " keyframes in a loop.";
  }
  function sampleTimeline(deltaSeconds) {
    if (!timelineFrames.length) return null;
    const total = timelineFrames.reduce((sum, frame) => sum + Math.max(0.1, Number(frame.duration) || 0.8), 0);
    if (total <= 0) return timelineFrames[0];
    timelineClock = (timelineClock + deltaSeconds) % total;
    let index = 0;
    let local = timelineClock;
    while (index < timelineFrames.length - 1) {
      const duration = Math.max(0.1, Number(timelineFrames[index].duration) || 0.8);
      if (local <= duration) break;
      local -= duration;
      index += 1;
    }
    const nextIndex = (index + 1) % timelineFrames.length;
    const current = timelineFrames[index];
    const next = timelineFrames[nextIndex];
    const amount = smooth(local / Math.max(0.1, Number(current.duration) || 0.8));
    const pose = {};
    for (const control of CONTROL_GROUPS.flatMap(group => group.controls)) {
      pose[control.id] = interpolate(Number(current.pose?.[control.id]) || 0, Number(next.pose?.[control.id]) || 0, amount);
    }
    const face = {};
    const faceNames = new Set([...Object.keys(current.face || {}), ...Object.keys(next.face || {})]);
    for (const name of faceNames) face[name] = interpolate(Number(current.face?.[name]) || 0, Number(next.face?.[name]) || 0, amount);
    return { pose, face };
  }

  function saveTimeline() {
    try {
      localStorage.setItem("idol-pinguin-vbox-timeline-v1", JSON.stringify({ version: 1, frames: timelineFrames }));
      timelineStatus.textContent = "Timeline saved in this browser.";
    } catch (error) {
      timelineStatus.textContent = "Could not save timeline: " + error.message;
    }
  }
  function loadTimeline() {
    try {
      const raw = localStorage.getItem("idol-pinguin-vbox-timeline-v1");
      if (!raw) {
        timelineStatus.textContent = "No saved timeline found in this browser.";
        return;
      }
      const data = JSON.parse(raw);
      if (data.version !== 1 || !Array.isArray(data.frames) || data.frames.length > 500) throw new Error("Unsupported or oversized timeline.");
      timelineFrames = data.frames.map(frame => sanitizeFrame(frame));
      renderTimeline();
      timelineStatus.textContent = "Loaded " + timelineFrames.length + " keyframes.";
    } catch (error) {
      timelineStatus.textContent = "Timeline load failed: " + error.message;
    }
  }
  function sanitizeFrame(frame) {
    const pose = {};
    for (const control of CONTROL_GROUPS.flatMap(group => group.controls)) {
      pose[control.id] = clamp(Number(frame.pose?.[control.id]) || 0, control.min, control.max);
    }
    const face = {};
    for (const [name, value] of Object.entries(frame.face || {})) {
      if (typeof name === "string" && name.length < 128) face[name] = clamp(Number(value) || 0, 0, 1);
    }
    return { duration: clamp(Number(frame.duration) || 0.8, 0.1, 15), pose, face };
  }
  function exportTimeline() {
    if (!timelineFrames.length) {
      notify("Timeline masih kosong.");
      return;
    }
    const blob = new Blob([JSON.stringify({ app: "IDOL PINGUIN VTUBE VBOX", version: 1, frames: timelineFrames }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "idol-pinguin-vbox-motion.json";
    link.click();
    URL.revokeObjectURL(url);
    timelineStatus.textContent = "Motion JSON exported.";
  }
  function importTimeline(file) {
    if (!file) return;
    file.text().then(text => {
      const data = JSON.parse(text);
      if (data.version !== 1 || !Array.isArray(data.frames) || data.frames.length > 500) throw new Error("Invalid VBOX motion file.");
      timelineFrames = data.frames.map(frame => sanitizeFrame(frame));
      renderTimeline();
      timelineStatus.textContent = "Imported " + timelineFrames.length + " keyframes.";
    }).catch(error => {
      timelineStatus.textContent = "Import failed: " + error.message;
    }).finally(() => {
      importInput.value = "";
    });
  }

  panel.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => {
      switch (button.dataset.action) {
        case "reset-pose": resetPose(); break;
        case "reset-face": resetFace(); break;
        case "reset-look": resetLook(); break;
        case "stop-motion": startPreset("idle"); break;
        case "record": startRecording(); break;
        case "add-key": addKeyframe(); break;
        case "play-timeline": startTimelinePlayback(); break;
        case "stop-timeline": stopTimeline(); break;
        case "save": saveTimeline(); break;
        case "load": loadTimeline(); break;
        case "export": exportTimeline(); break;
        case "import": importInput.click(); break;
      }
    });
  });
  renderLookPresets();
  importInput.addEventListener("change", () => importTimeline(importInput.files?.[0]));
  strengthInput.addEventListener("input", () => {
    presetStrength = Number(strengthInput.value) / 100;
    $("[data-strength-output]").textContent = strengthInput.value + "%";
  });
  speedInput.addEventListener("input", () => {
    presetSpeed = Number(speedInput.value) / 100;
    $("[data-speed-output]").textContent = presetSpeed.toFixed(2) + "×";
  });

  function classifyLookMaterial(record) {
    const descriptor = [record?.material?.name, ...(record?.hints || [])].join(" ").toLowerCase();
    if (/skin|flesh|body_?00_?skin/i.test(descriptor)) return null;
    if (/(accessory|ribbon|bow|pin|jewel|jewelry|button|ornament|crest|necklace|earring|glasses|hat|cap|crown)/i.test(descriptor)) return "accessories";
    if (/(eyeiris|eyewhite|eyehighlight|eyeextra|iris|pupil)/i.test(descriptor)) return "eyes";
    if (/(hair|bangs|fringe|ponytail|twintail)/i.test(descriptor)) return "hair";
    if (/(eyeline|eyelash|lash|brow|face|mouth)/i.test(descriptor)) return null;
    if (/(coat|dress|shirt|cloth|skirt|shoe|boot|glove|uniform|jacket|pants|trouser|suit|blazer|sleeve|tie|collar|sock|vest|hoodie|outfit|clothing|tops|bottoms)/i.test(descriptor)) return "outfit";
    return "other";
  }

  function colorCopy(value) {
    return value && Number.isFinite(value.r) && Number.isFinite(value.g) && Number.isFinite(value.b)
      ? new BABYLON.Color3(value.r, value.g, value.b)
      : null;
  }

  function lookRecords(avatar) {
    return avatar?.slot?.metadata?.stageMaterialRecords || [];
  }

  function applyLookTints(avatar = activeAvatar) {
    if (!avatar) return;
    for (const record of lookRecords(avatar)) {
      const category = classifyLookMaterial(record);
      const material = record.material;
      if (!category || !material || material.isDisposed?.()) continue;
      let base = lookMaterialBase.get(material);
      if (!base) {
        base = {
          diffuseColor: colorCopy(material.diffuseColor),
          albedoColor: colorCopy(material.albedoColor),
          shadeColor: colorCopy(material.shadeColor)
        };
        lookMaterialBase.set(material, base);
      }
      const tint = BABYLON.Color3.FromHexString(lookTints[category] || "#ffffff");
      for (const key of ["diffuseColor", "albedoColor", "shadeColor"]) {
        if (!base[key] || !material[key]) continue;
        material[key] = new BABYLON.Color3(
          base[key].r * tint.r,
          base[key].g * tint.g,
          base[key].b * tint.b
        );
      }
    }
  }

  function renderLookPresets() {
    lookPresetRoot.replaceChildren();
    for (const preset of LOOK_PRESETS) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = preset.label;
      button.dataset.lookPreset = preset.id;
      button.addEventListener("click", () => applyLookPreset(preset));
      lookPresetRoot.append(button);
    }
  }

  function applyLookPreset(preset) {
    if (!activeAvatar) {
      notify("Pilih kartu karakter lebih dulu untuk mengubah tampilannya.");
      return;
    }
    lookTints = { ...DEFAULT_LOOK_TINTS, ...preset.colors };
    applyLookTints(activeAvatar);
    renderLookControls(activeAvatar);
    saveAvatarProfile();
    lookStatus.textContent = preset.label + " applied · saved for " + (activeAvatar.item?.name || activeAvatar.item?.id) + ".";
  }

  function renderLookControls(avatar) {
    lookGroupsRoot.replaceChildren();
    const records = lookRecords(avatar);
    const grouped = new Map(LOOK_CATEGORIES.map(category => [category.id, []]));
    for (const record of records) {
      const category = classifyLookMaterial(record);
      if (!category || !grouped.has(category)) continue;
      grouped.get(category).push(record);
    }
    const available = LOOK_CATEGORIES.filter(category => grouped.get(category.id).length > 0);
    if (!avatar || !available.length) {
      const empty = document.createElement("p");
      empty.className = "motion-empty";
      empty.textContent = avatar
        ? "This VRM has no non-skin material slots that can be safely recoloured."
        : "Select a character card to inspect its editable materials.";
      lookGroupsRoot.append(empty);
      lookStatus.textContent = "No editable appearance controls are active.";
      return;
    }

    for (const category of available) {
      const row = document.createElement("label");
      row.className = "motion-look-row";
      const copy = document.createElement("span");
      copy.className = "motion-look-copy";
      const name = document.createElement("b");
      name.textContent = category.label;
      const materials = grouped.get(category.id);
      const details = document.createElement("small");
      const names = [...new Set(materials.map(record => String(record.material?.name || record.hints?.[0] || "VRM material")))];
      details.textContent = materials.length + " slot(s) · " + names.slice(0, 3).join(", ") + (names.length > 3 ? ", +" + (names.length - 3) : "");
      copy.append(name, details);
      const input = document.createElement("input");
      input.type = "color";
      input.className = "motion-look-swatch";
      input.value = lookTints[category.id] || "#ffffff";
      input.setAttribute("aria-label", "Tint " + category.label);
      input.disabled = !avatar;
      input.addEventListener("input", () => {
        lookTints[category.id] = input.value.toLowerCase();
        applyLookTints(activeAvatar);
        lookStatus.textContent = category.label + " updated · changes are saved per character.";
        saveAvatarProfile();
      });
      row.append(copy, input);
      lookGroupsRoot.append(row);
    }
    const total = available.reduce((sum, category) => sum + grouped.get(category.id).length, 0);
    lookStatus.textContent = total + " editable material slot(s) · original textures and geometry retained.";
  }

  function resetLook() {
    lookTints = { ...DEFAULT_LOOK_TINTS };
    applyLookTints(activeAvatar);
    renderLookControls(activeAvatar);
    saveAvatarProfile();
    lookStatus.textContent = "Original material colours restored for this character.";
  }

  function saveAvatarProfile() {
    const id = activeAvatar?.item?.id;
    if (!id) return;
    try {
      const pose = {};
      for (const group of CONTROL_GROUPS) for (const control of group.controls) pose[control.id] = clamp(Number(manualPose[control.id]) || 0, control.min, control.max);
      localStorage.setItem(profilePrefix + id, JSON.stringify({
        version: 1,
        pose,
        face: Object.fromEntries(faceValues.entries()),
        appearance: { ...lookTints }
      }));
    } catch (error) {
      timelineStatus.textContent = "Profile storage unavailable: " + error.message;
    }
  }

  function loadAvatarProfile(avatar) {
    Object.assign(manualPose, ZERO_POSE);
    faceValues = new Map();
    lookTints = { ...DEFAULT_LOOK_TINTS };
    const id = avatar?.item?.id;
    if (!id) return;
    try {
      const raw = localStorage.getItem(profilePrefix + id);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.version !== 1) return;
      for (const group of CONTROL_GROUPS) for (const control of group.controls) {
        manualPose[control.id] = clamp(Number(data.pose?.[control.id]) || 0, control.min, control.max);
      }
      for (const [name, value] of Object.entries(data.face || {})) {
        if (typeof name === "string" && name.length < 128) faceValues.set(name, clamp(Number(value) || 0, 0, 1));
      }
      for (const category of LOOK_CATEGORIES) {
        const value = data.appearance?.[category.id];
        if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) lookTints[category.id] = value.toLowerCase();
      }
    } catch (error) {
      console.warn("VTUBE VBOX profile could not be loaded:", error);
    }
  }

  function syncPoseSliderValues() {
    for (const group of CONTROL_GROUPS) for (const control of group.controls) {
      const slider = sliderControls.get(control.id);
      const value = Number(manualPose[control.id]) || 0;
      slider.input.value = String(value);
      slider.output.textContent = value + "°";
    }
  }

  function setAvatar(avatar) {
    if (activeAvatar) saveAvatarProfile();
    activeAvatar = avatar || null;
    loadAvatarProfile(activeAvatar);
    syncPoseSliderValues();
    startPreset("idle");
    avatarLabel.textContent = activeAvatar
      ? (activeAvatar.item?.display_name || activeAvatar.item?.name || "Selected VTuber") + " · LIVE 3D RIG"
      : "Select a character card to connect its 3D rig.";
    liveStatus.textContent = activeAvatar ? "LIVE · " + (activeAvatar.item?.name || activeAvatar.item?.id || "AVATAR").toUpperCase() : "NO AVATAR";
    panel.classList.toggle("has-avatar", Boolean(activeAvatar));
    for (const [id, slider] of sliderControls) {
      slider.input.disabled = !activeAvatar || !activeAvatar.manager?.humanoidBone?.[slider.control.bone];
      slider.label.classList.toggle("unavailable", Boolean(activeAvatar) && slider.input.disabled);
    }
    refreshExpressionControls(activeAvatar);
    applyLookTints(activeAvatar);
    renderLookControls(activeAvatar);
    if (!activeAvatar) stopTimeline();
  }

  function applyPose(avatar, pose) {
    const humanoid = avatar?.manager?.humanoidBone;
    if (!humanoid) return;
    const offsets = new Map();
    for (const group of CONTROL_GROUPS) {
      for (const control of group.controls) {
        const value = Number(pose[control.id]) || 0;
        if (Math.abs(value) < 0.001) continue;
        const boneOffsets = offsets.get(control.bone) || { yaw: 0, pitch: 0, roll: 0 };
        boneOffsets[control.axis] += value * (control.sign || 1);
        offsets.set(control.bone, boneOffsets);
      }
    }
    for (const [boneName, value] of offsets) {
      const node = humanoid[boneName];
      if (!node) continue;
      const base = node.rotationQuaternion
        ? node.rotationQuaternion.clone()
        : BABYLON.Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
      const delta = BABYLON.Quaternion.RotationYawPitchRoll(
        radians(value.yaw), radians(value.pitch), radians(value.roll)
      );
      const result = base.multiply(delta);
      if (!node.rotationQuaternion) node.rotationQuaternion = BABYLON.Quaternion.Identity();
      node.rotationQuaternion.copyFrom(result);
      node.computeWorldMatrix?.(true);
    }
  }

  function update(deltaSeconds, avatar = getAvatar()) {
    if (destroyed || !avatar?.manager) return;
    const dt = clamp(Number(deltaSeconds) || 0, 0, 0.05);

    let pose = {};
    let face = null;
    if (timelinePlaying) {
      timelineSample = sampleTimeline(dt);
      pose = timelineSample?.pose || {};
      face = timelineSample?.face || {};
    } else {
      if (activePreset !== "idle") presetTime += dt * presetSpeed;
      presetBlendElapsed = Math.min(presetBlendTime, presetBlendElapsed + dt);
      const raw = presetPose(activePreset, presetTime);
      const blend = smooth(presetBlendElapsed / presetBlendTime);
      for (const id of Object.keys({ ...presetFrom, ...raw })) {
        pose[id] = interpolate(Number(presetFrom[id]) || 0, Number(raw[id]) || 0, blend) * presetStrength;
      }
      currentPresetPose = { ...pose };
      for (const control of CONTROL_GROUPS.flatMap(group => group.controls)) {
        pose[control.id] = (Number(pose[control.id]) || 0) + (Number(manualPose[control.id]) || 0);
      }
      face = Object.fromEntries(faceValues.entries());
    }

    if (timelineRecording) {
      recordAccumulator += dt;
      recordClock += dt;
      if (recordAccumulator >= 0.5) {
        const captured = { ...pose };
        timelineFrames.push({ duration: Math.max(0.1, recordClock), pose: captured, face: expressionSnapshot() });
        recordAccumulator = 0;
        recordClock = 0;
        renderTimeline();
      }
    }

    applyPose(avatar, pose);
    const manager = avatar.manager;
    if (!autoFaceToggle.checked && manager.morphing) {
      for (const group of expressionGroups) {
        if (["blink", "lookleft", "lookright", "lookup", "lookdown"].includes(groupPreset(group))) {
          manager.morphing(group.name, 0);
        }
      }
    }
    if (face && manager.morphing) {
      for (const [name, weight] of Object.entries(face)) {
        if (expressionGroups.some(group => group.name === name)) manager.morphing(name, clamp(Number(weight) || 0, 0, 1));
      }
    }
  }

  function destroy() {
    destroyed = true;
    panel.remove();
    trigger.classList.remove("active");
    trigger.setAttribute("aria-expanded", "false");
  }

  return {
    setAvatar,
    update,
    destroy,
    open: () => setOpen(true),
    close: () => setOpen(false)
  };
}
