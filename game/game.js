/* IDOL PINGUIN — offline 3D visual novel runtime.
 * Original meshes, scenes, dialogue presentation and procedural music.
 * Three.js is vendored separately by the offline package builder (MIT).
 * This runtime never performs network requests or executes host commands.
 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defaultSettings = { music: true, sfx: true, voice: true, voiceVolume: 0.85, voiceSpeed: 1.0, shilaModel: "", shilaSpeaker: null, narratorModel: "", narratorSpeaker: null, speed: "normal", reducedMotion: !!reduceMotion };
  let settings = { ...defaultSettings };
  let state = {
    chapter: 0, line: 0, backlog: [], flags: {}, choicePending: false, ended: false, started: false,
    auto: false, skip: false, textTimer: null, audioStarted: false,
    previewOnly: false, previewEvidenceInspected: false
  };
  let audioContext = null, musicTimer = null, musicStep = 0, lastSound = 0;
  let voiceSource = null, voiceGain = null, activeVoiceLineId = null, activeVoiceEntry = null;
  let voicePlayedEvent = false, voiceGeneration = 0, voiceStartedAt = 0, voiceDuration = 0, ttsSynthesisCount = 0;
  let lastVoiceRequestKey = null;
  const piperEngines = new Map();
  let piperCatalog = window.IDOL_PIPER_CATALOG || null;
  let world = null, renderer = null, camera = null, sceneGroup = null, characterGroups = {};
  let activeCharacters = [], pointerX = 0, targetCameraX = 0, cameraTargetZ = 10.8, cameraTargetY = 1.35, lastFrame = 0;
  let clock = null, fallbackMode = false;

  const cast = {
    shila: { name: "Shila", hair: 0x26243c, hairAccent: 0x56c7b8, skin: 0xf0c3a7, iris: 0x8162bc, jacket: 0xf2eee8, accent: 0xd97790, skirt: 0x293753, kind: "human", silhouette: "long" },
    realsifo: { name: "Realsifo", hair: 0x202c45, hairAccent: 0x44bda9, skin: 0xdcae91, iris: 0x4e9c9b, jacket: 0xdfe8e8, accent: 0x42a99a, skirt: 0x25334d, kind: "human", silhouette: "short" },
    silvia: { name: "Silvia", hair: 0xaaa9c8, hairAccent: 0xe6e8f5, skin: 0xf0cdb2, iris: 0x5d7fab, jacket: 0xe9edf5, accent: 0x7294c8, skirt: 0x33415f, kind: "human", silhouette: "bob" },
    handoko: { name: "Handoko", hair: 0x8e563d, hairAccent: 0xe3a45b, skin: 0xdcae91, iris: 0x94612f, jacket: 0xe9e2d3, accent: 0xe49b4d, skirt: 0x46536a, kind: "human", silhouette: "spiky" },
    penguin: { name: "Idol Penguin", kind: "penguin" }
  };

  const linuxImages = {
    debian: { src: "assets/images/linux/debian-11-gnome-desktop.png", title: "Debian 11 with GNOME desktop", credit: "Граймс · Wikimedia Commons · CC BY-SA 4.0 · 15 August 2021. Historical Debian 11 screenshot." },
    terminal: { src: "assets/images/linux/gnome-terminal-archival.png", title: "GNOME Terminal archival screenshot", credit: "The GNOME Project / Commons author record · GPL-2.0-or-later · September 2007. Archival image; old root shell visible." },
    libreoffice: { src: "assets/images/linux/libreoffice-writer-calc-impress-draw.png", title: "LibreOffice Writer, Calc, Impress and Draw", credit: "The Document Foundation · Wikimedia Commons · GPL-2.0-or-later · 15 March 2017." },
    krita: { src: "assets/images/linux/krita-screenshot.png", title: "Krita screenshot", credit: "KDE · Wikimedia Commons · GPL-3.0-or-later · 7 July 2019." },
    gimp: { src: "assets/images/linux/gimp-screenshot.png", title: "GIMP running on GNU/Linux", credit: "HeWhoE · Wikimedia Commons · CC BY-SA 3.0 · Commons summary 5 November 2012; revision 29 October 2014." },
    inkscape: { src: "assets/images/linux/inkscape-user-interface.png", title: "Inkscape User Interface", credit: "Vwanweb · Wikimedia Commons · CC BY-SA 4.0 · 11 August 2016." }
  };

  // Story beats are adapted from the repository's 24-page English script.
  // Choice points change the player's journal flags, never the safety-critical facts.
  const chapters = [
    { title:"THE STAGE", location:"KOMPUTEK AUDITORIUM", time:"A PROMISE BEGINS", set:"auditorium", cast:["shila","realsifo","silvia","handoko","penguin"], lines:[
      ["Narrator","Every great change begins with a question. For Shila, it began with a notification she did not expect."],
      ["Shila","Welcome, everyone. This is a story about friendship, digital freedom, and the courage to ask for help.","happy"],
      ["Narrator","But before the lights rise on the final stage, we must return to the morning when everything changed."]
    ]},
    { title:"KOMPUTEK SCHOOL", location:"SCHOOL GATE & COURTYARD", time:"MONDAY · 08:10 AM", set:"courtyard", cast:["shila"], lines:[
      ["Narrator","Komputek School is alive with morning chatter. Students cross the courtyard beneath the soft gold light."],
      ["Student","Morning, Shila! Your performance at the school event was amazing!"],
      ["Shila","Thank you! I'm glad you enjoyed it.","happy"],
      ["Phone","A new device is trying to sign in to your account.","worried"]
    ]},
    { title:"A STRANGE NOTIFICATION", location:"CLASSROOM", time:"MONDAY · 08:25 AM", set:"classroom", cast:["shila"], lines:[
      ["Narrator","Shila checks her phone. A photo she has never posted has appeared on an unfamiliar account."],
      ["Unknown message","We know where you are."],
      ["Unknown message","That photo you took earlier looks great."],
      ["Shila","They know my location, too…","worried"]
    ]},
    { title:"ASKING FOR HELP", location:"SCHOOL COURTYARD", time:"MONDAY · 10:15 AM", set:"courtyard", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Handoko","If my computer gets slow again, I'm blaming digital ghosts."],
      ["Silvia","Or maybe the thirty browser tabs you keep open."],
      ["Handoko","That's not too many. That's research!"],
      ["Shila","Realsifo, could I talk to you? I'm having a serious privacy problem.","worried"]
    ], choice:{ at:3, prompt:"How should Shila begin?", options:[
      {label:"Explain what happened calmly",detail:"Share only the essential facts.",flag:"calm"},
      {label:"Ask a trusted friend to stay nearby",detail:"She does not have to face this alone.",flag:"support"}
    ]}},
    { title:"LISTENING FIRST", location:"QUIET COURTYARD", time:"MONDAY · 10:20 AM", set:"courtyard", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Realsifo","You did the right thing by telling us. You don't have to deal with this alone.","kind"],
      ["Silvia","Don't blame yourself. Privacy incidents can happen for many different reasons."],
      ["Handoko","We'll check things calmly. Let's not hit a mysterious 'delete everything' button."],
      ["Realsifo","Preserve evidence. If someone threatens you or shares private images, tell a trusted adult and the appropriate authorities."]
    ]},
    { title:"SECURE THE ACCOUNTS", location:"COMPUTER LAB", time:"MONDAY · 11:00 AM", set:"lab", cast:["shila","realsifo","silvia"], lines:[
      ["Realsifo","Before investigating the network, let's secure your accounts first."],
      ["Silvia","Use long, unique passwords. A trustworthy password manager can help."],
      ["Shila","And two-step verification?","curious"],
      ["Silvia","Enable it wherever possible. Keep recovery codes somewhere safe, and sign out sessions you don't recognize."]
    ], choice:{ at:3, prompt:"Choose Shila's first action:", options:[
      {label:"Secure the email account first",detail:"Email often controls account recovery.",flag:"email-first"},
      {label:"Review every active session",detail:"Find and remove unknown devices.",flag:"sessions-first"}
    ]}},
    { title:"CHECK THE DEVICES", location:"COMPUTER LAB", time:"MONDAY · 11:30 AM", set:"lab", cast:["shila","silvia","realsifo","handoko"], lines:[
      ["Silvia","Why does this flashlight app need your location?"],
      ["Shila","I never paid attention to that section. I'll revoke permissions it doesn't need."],
      ["Realsifo","Keep your operating system and applications updated. Remove software you don't recognize."],
      ["Handoko","And don't install mystery apps promising a million followers overnight."]
    ]},
    { title:"THE HOME NETWORK", location:"NETWORK LEARNING ROOM", time:"TUESDAY · 03:00 PM", set:"lab", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Realsifo","A router supported by OpenWrt can offer more control, if the exact hardware model is supported."],
      ["Shila","So installing it makes everything secure immediately?","curious"],
      ["Silvia","No. Good software still needs careful configuration, strong administrator passwords, and updates."],
      ["Handoko","I still vote for the penguin-shaped router."]
    ]},
    { title:"TOOLS, NOT MAGIC", location:"NETWORK LAB", time:"TUESDAY · 03:40 PM", set:"lab", cast:["shila","realsifo","silvia"], lines:[
      ["Realsifo","AdGuard Home can block many advertising and tracking domains across a network."],
      ["Silvia","A VPN encrypts traffic between your device and its provider. It is not an invisibility cloak."],
      ["Shila","And Tor and I2P?","curious"],
      ["Realsifo","They have different designs. Choose tools according to your needs, not because a list says to install everything."]
    ]},
    { title:"A GNU/LINUX LAPTOP", location:"COMPUTER LAB", time:"WEDNESDAY · 09:00 AM", set:"lab", cast:["shila","realsifo","silvia","handoko"], image:"debian", lines:[
      ["Realsifo","Let's explore a GNU/Linux distribution that fits the way you use your laptop."],
      ["Shila","Do I have to erase my old operating system right away?","curious"],
      ["Silvia","No. Try a live USB or virtual machine first. Back up important files before changing partitions."],
      ["Handoko","One step for learning, one step for backups. No data-loss drama."]
    ]},
    { title:"THE WORLD OF FREE SOFTWARE", location:"CREATIVE WORKSHOP", time:"WEDNESDAY · 10:00 AM", set:"workshop", cast:["shila","realsifo","silvia","handoko"], image:"libreoffice", lines:[
      ["Silvia","For documents, try LibreOffice. For browsing, compare Firefox and other free browsers."],
      ["Realsifo","For creative work, there are GIMP, Krita, Inkscape, darktable, and Blender."],
      ["Shila","There are so many choices!","happy"],
      ["Handoko","And this is only chapter one of the application encyclopedia."]
    ]},
    { title:"CREATIVITY WITHOUT LIMITS", location:"DIGITAL ART STUDIO", time:"WEDNESDAY · 01:30 PM", set:"studio", cast:["shila","realsifo","silvia","handoko"], image:"krita", lines:[
      ["Shila","A new layer, a brush, a little color… I can make my own illustrations!","happy"],
      ["Silvia","Remember that shared photos may contain metadata, including location information."],
      ["Realsifo","Inkscape is excellent for vector illustrations. Blender can create 3D artwork."],
      ["Handoko","I made a penguin model! It looks like a potato wearing glasses."]
    ]},
    { title:"VIDEO, MUSIC & BROADCASTING", location:"RECORDING STUDIO", time:"THURSDAY · 09:20 AM", set:"studio", cast:["shila","realsifo","silvia","handoko"], image:"gimp", lines:[
      ["Shila","VLC, mpv, and SMPlayer give us different ways to play media."],
      ["Handoko","For editing, explore Kdenlive and OpenShot. For broadcasting, OBS Studio is widely used."],
      ["Silvia","Check every screen before recording. Private information should never appear in a public video."],
      ["Shila","I could make a video series about privacy and free software!","happy"]
    ]},
    { title:"COMMUNICATION & STORAGE", location:"SELF-HOSTING WORKSHOP", time:"THURSDAY · 01:15 PM", set:"home", cast:["shila","realsifo","silvia","handoko"], image:"terminal", lines:[
      ["Realsifo","Element and Jami are communication tools worth exploring."],
      ["Silvia","Nextcloud can synchronize files, but your server still needs updates, access controls, and backups."],
      ["Shila","So self-hosting does not make files safe automatically."],
      ["Handoko","And Jellyfin can organize a personal media library. Movie night, anyone?"]
    ]},
    { title:"SHARING WITH THE COMMUNITY", location:"COMMUNITY MEDIA ROOM", time:"FRIDAY · 11:00 AM", set:"workshop", cast:["shila","realsifo","silvia","handoko"], image:"inkscape", lines:[
      ["Shila","PeerTube lets communities host and share videos across independent servers."],
      ["Silvia","Mastodon and Pixelfed connect communities in different ways. Read each server's rules."],
      ["Handoko","For gaming on Linux, explore Steam with Proton, Lutris, Bottles, and Wine. Compatibility varies."],
      ["Shila","I can create, share, and learn while protecting my privacy."]
    ]},
    { title:"A NEW PLAN", location:"CLASSROOM", time:"FRIDAY · 02:30 PM", set:"classroom", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Realsifo","Let's make a plan: secure accounts, review devices, then learn the home network."],
      ["Shila","I'll think more carefully before sharing personal information."],
      ["Silvia","And if someone threatens you, preserve evidence and ask for help."],
      ["Handoko","The penguin is now the official checklist supervisor."]
    ]},
    { title:"A NIGHT OF UPDATES", location:"SHILA'S HOME", time:"FRIDAY · 08:40 PM", set:"home", cast:["shila","penguin"], lines:[
      ["Narrator","At home with her family, Shila changes important passwords and reviews account recovery."],
      ["Shila","This app doesn't need my location. I'm turning that permission off."],
      ["Narrator","She backs up important photos and documents to a safe place."],
      ["Shila","Protecting privacy isn't about pressing one magical button.","relieved"]
    ]},
    { title:"A FEW WEEKS LATER", location:"KOMPUTEK SCHOOL", time:"A FEW WEEKS LATER · 08:10 AM", set:"courtyard", cast:["shila","realsifo","silvia"], lines:[
      ["Narrator","A few weeks pass. Shila continues to learn and build safer habits."],
      ["Phone","An unfamiliar sign-in attempt was blocked."],
      ["Shila","I'm glad I enabled two-step verification.","relieved"],
      ["Silvia","If you see signs of real access, secure the account again and review recovery options."]
    ]},
    { title:"SHILA'S PROMISE", location:"SCHOOL STUDIO", time:"MONDAY · 01:00 PM", set:"studio", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Shila","Hello, everyone! Greetings from the world of FOSS and GNU/Linux!","happy"],
      ["Shila","FOSS means Free and Open Source Software. Depending on its license, users may use, study, modify, and share it."],
      ["Shila","Open development does not make every security problem disappear. It gives us meaningful choices."],
      ["Realsifo","That was a great explanation."]
    ]},
    { title:"THE BIRTH OF IDOL PENGUIN", location:"KOMPUTEK COURTYARD", time:"FRIDAY · 04:00 PM", set:"courtyard", cast:["shila","realsifo","silvia","handoko","penguin"], lines:[
      ["Narrator","Shila's video reaches students who want to learn about privacy and free software."],
      ["Handoko","With this badge, you are officially Idol Penguin!","happy"],
      ["Shila","Who made that official?"],
      ["Silvia","Was it the Penguin Committee?"],
      ["Handoko","The meeting was very efficient."]
    ]},
    { title:"THE KOMPUTEK STAGE", location:"SCHOOL AUDITORIUM", time:"COMMUNITY DAY · 10:00 AM", set:"auditorium", cast:["shila","realsifo","silvia","handoko","penguin"], lines:[
      ["Shila","I used to feel afraid because I thought my personal data was not safe."],
      ["Shila","My friends helped me understand that security starts with good habits and knowledge."],
      ["Shila","Understand. Check. Protect. Share wisely.","happy"],
      ["Audience","Long live Idol Penguin!"]
    ]},
    { title:"A GROWING MOVEMENT", location:"FOSS COMMUNITY BOOTH", time:"COMMUNITY DAY · 11:30 AM", set:"booth", cast:["shila","realsifo","silvia","handoko","penguin"], lines:[
      ["Student","I want to try GNU/Linux. Where should I begin?"],
      ["Realsifo","Start with your needs, choose a distribution that fits, and back up your files."],
      ["Silvia","Keep recovery codes somewhere safe."],
      ["Handoko","Free penguin stickers! Security consultations are not open yet. I'm still learning."]
    ]},
    { title:"A MESSAGE FOR EVERYONE", location:"SCHOOL ROOFTOP", time:"SUNSET", set:"rooftop", cast:["shila","realsifo","silvia","handoko"], lines:[
      ["Shila","I used to think I had to face everything by myself."],
      ["Realsifo","Technology can be complicated. That's why learning together matters."],
      ["Silvia","No single tool solves every problem. Good habits and supportive people matter."],
      ["Handoko","And remember to rest. Tired people click the wrong link."]
    ]},
    { title:"THE PROMISE CONTINUES", location:"KOMPUTEK AUDITORIUM", time:"THE FINAL SCENE", set:"auditorium", cast:["shila","realsifo","silvia","handoko","penguin"], lines:[
      ["Narrator","With courage, knowledge, and support, Shila becomes a voice for digital freedom."],
      ["Shila","Our privacy matters. Learn about your tools, protect your accounts, and help one another.","happy"],
      ["Everyone","Greetings from FOSS and GNU/Linux!","happy"],
      ["Narrator","Use software wisely. Check licenses and service policies. Keep learning, keep sharing, and protect your privacy."]
    ]}
  ];

  const previewEmotionMap = {tired:"neutral",neutral:"neutral",curious:"curious",tense:"worried",confused:"curious",afraid:"worried",focused:"focused",careful:"focused",alert:"worried",measured:"focused",uneasy:"worried",worried:"worried",reassuring:"kind",determined:"focused",encouraging:"kind",approving:"relieved",relieved:"relieved",quiet:"neutral",mysterious:"curious",resolved:"relieved"};
  const previewSpeakerNames = {shila:"Shila",realsifo:"Realsifo",silvia:"Silvia",handoko:"Handoko",narrator:"Narrator"};
  const previewChapter = (() => {
    const data=window.IDOL_SCENE_PREVIEW;
    if(!data||!Array.isArray(data.scenes)||data.scenes.length<4)return null;
    const toLine=line=>[previewSpeakerNames[line.speaker]||line.speaker,line.text,previewEmotionMap[line.emotion]||"neutral",line.line_id,line.speaker];
    const commonScenes=data.scenes.slice(0,2);
    const commonLines=commonScenes.flatMap(scene=>scene.lines.map(toLine));
    const branches=data.scenes.slice(2).map(scene=>({...scene,lines:scene.lines.map(toLine)}));
    const segments=[];
    let offset=0;
    for(const scene of commonScenes){segments.push({start:offset,end:offset+scene.lines.length-1,scene});offset+=scene.lines.length;}
    const maxLines=commonLines.length+Math.max(...branches.map(branch=>branch.lines.length));
    return {
      title:data.chapter_title.toUpperCase(),location:"SHILA'S HOME STUDIO",time:"00:13 · LATE NIGHT",
      set:data.set||"homeStudio",cast:data.cast||["shila","realsifo","silvia","handoko"],
      lines:commonLines,commonLines,branches,segments,commonSegments:segments.slice(),
      choice:{at:commonLines.length-1,prompt:data.choice.prompt,options:data.choice.options.map(option=>({label:option.text,detail:option.option_id,flag:option.option_id,target:option.target,flags:option.flags}))},
      maxLines,totalLines:maxLines
    };
  })();

  const linuxLessons = [
    ["pwd","Prints the current working directory.","Bash builtin (also commonly provided by GNU Coreutils).","https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html"],
    ["ls -lah","Lists files, including hidden entries, in long and human-readable form.","GNU Coreutils.","https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html"],
    ["uname -srmo","Displays kernel and system identity fields.","GNU Coreutils.","https://www.gnu.org/software/coreutils/manual/html_node/uname-invocation.html"],
    ["cat /etc/os-release","Prints the operating-system identification file when present.","GNU Coreutils cat; os-release is a separate specification.","https://www.gnu.org/software/coreutils/manual/html_node/cat-invocation.html"],
    ["df -h","Shows filesystem space usage in human-readable units.","GNU Coreutils.","https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html"],
    ["free -h","Shows memory and swap usage.","procps / procps-ng, not GNU Coreutils.","https://manpages.debian.org/bookworm/procps/free.1.en.html"],
    ["lsblk -f","Lists block devices and filesystem information.","util-linux.","https://manpages.debian.org/bookworm/util-linux/lsblk.8.en.html"],
    ["ip -brief address","Displays network interface addresses in brief form.","iproute2.","https://manpages.debian.org/bookworm/iproute2/ip.8.en.html"],
    ["systemctl --failed","Lists failed systemd units.","systemd.","https://manpages.debian.org/bookworm/systemd/systemctl.1.en.html"],
    ["journalctl -b -p warning..alert","Displays current-boot journal entries at warning severity or higher.","systemd.","https://manpages.debian.org/bookworm/systemd/journalctl.1.en.html"],
    ["apt search godot","Searches package metadata for package names and descriptions.","Debian APT, not GNU Coreutils.","https://manpages.debian.org/bookworm/apt/apt.8.en.html"]
  ];

  function showToast(message) {
    const el = $("toast"); if (!el) return;
    el.textContent = message; el.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => el.classList.remove("show"), 2100);
  }

  function saveSettings() {
    try { localStorage.setItem("idol-penguin-settings", JSON.stringify(settings)); } catch (_) {}
  }
  function loadSettings() {
    try { const v = JSON.parse(localStorage.getItem("idol-penguin-settings") || "null"); if (v) settings = { ...settings, ...v }; } catch (_) {}
    $("music-toggle").checked = !!settings.music; $("sfx-toggle").checked = !!settings.sfx;
    $("text-speed").value = settings.speed || "normal"; $("motion-toggle").checked = !!settings.reducedMotion;
    $("voice-toggle").checked = settings.voice !== false;
    $("voice-volume").value = String(Math.round(Math.max(0,Math.min(1,Number(settings.voiceVolume ?? 0.85)))*100));
    $("voice-speed").value = String(Math.round(Math.max(0.75,Math.min(1.35,Number(settings.voiceSpeed ?? 1.0)))*100));
    populatePiperVoiceControls();
  }

  function initThree() {
    const canvas = $("world");
    window.IDOL_GAME_RENDERER_READY = false;
    if (!window.THREE) { fallbackMode = true; canvas.style.display = "none"; $("stage").style.background = "linear-gradient(135deg,#263c59,#e5bdaf 65%,#e4d8bd)"; return; }
    try {
      world = new THREE.Scene();
      world.background = new THREE.Color(0xb3c8d5);
      world.fog = new THREE.Fog(0xb3c8d5, 13, 31);
      camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
      camera.position.set(0, 2.8, 10.8); camera.lookAt(0, 1.35, 0);
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
      window.IDOL_GAME_RENDERER_READY = true;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.setSize(canvas.clientWidth || 960, canvas.clientHeight || 540, false);
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      if ("toneMapping" in renderer) renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const ambient = new THREE.HemisphereLight(0xfff1dc, 0x65778e, 2.0); world.add(ambient);
      const key = new THREE.DirectionalLight(0xffe5be, 3.0); key.position.set(-4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024,1024); world.add(key);
      const rim = new THREE.DirectionalLight(0x93c9df, 1.25); rim.position.set(5, 4, -5); world.add(rim);
      sceneGroup = new THREE.Group(); world.add(sceneGroup);
      clock = new THREE.Clock();
      buildCharacterModels();
      buildStage("courtyard");
      window.addEventListener("resize", resizeThree);
      canvas.addEventListener("pointermove", (e) => { const r=canvas.getBoundingClientRect(); pointerX=((e.clientX-r.left)/r.width-.5)*.48; });
      requestAnimationFrame(renderLoop);
    } catch (err) {
      fallbackMode = true; canvas.style.display = "none";
      $("stage").style.background = "linear-gradient(135deg,#263c59,#e5bdaf 65%,#e4d8bd)";
      showToast("3D graphics unavailable — story mode remains active.");
    }
  }

  function resizeThree() {
    if (!renderer || !camera) return;
    const c=$("world"), w=Math.max(320,c.clientWidth), h=Math.max(240,c.clientHeight);
    renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: null });
  function mesh(parent, geometry, material, x=0,y=0,z=0, cast=true) {
    const m=new THREE.Mesh(geometry,material); m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m;
  }
  function sphere(parent, material, pos, scale, geo=[24,18]) {
    const m=mesh(parent,new THREE.SphereGeometry(1,geo[0],geo[1]),material,...pos);
    m.scale.set(...scale); return m;
  }
  function cylinder(parent, material, top, bottom, height, pos, radial=16) {
    const m=mesh(parent,new THREE.CylinderGeometry(top,bottom,height,radial),material,...pos); return m;
  }
  function link(parent, material, a, b, radius=.075) {
    const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), dir=new THREE.Vector3().subVectors(vb,va);
    const m=mesh(parent,new THREE.CylinderGeometry(radius,radius,dir.length(),12),material);
    m.position.copy(va).add(vb).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()); return m;
  }
  function addBox(parent, color, x,y,z, sx,sy,sz, radius=false) {
    const matl=toon(color); const m=mesh(parent,new THREE.BoxGeometry(sx,sy,sz),matl,x,y,z); return m;
  }

  function makeHuman(id, spec) {
    const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
    const skin=toon(spec.skin), hair=toon(spec.hair), accent=toon(spec.hairAccent), jacket=toon(spec.jacket), trim=toon(spec.accent), dark=toon(spec.skirt);
    const white=toon(0xfff9ec), iris=toon(spec.iris), pupil=toon(0x17233a), shoe=toon(0x27314b);
    // Legs and polished school shoes.
    link(body,dark,[-.18,.92,0],[-.2,.22,.02],.105); link(body,dark,[.18,.92,0],[.2,.22,.02],.105);
    sphere(body,shoe,[-.2,.15,.12],[.17,.09,.28]); sphere(body,shoe,[.2,.15,.12],[.17,.09,.28]);
    // Pleated skirt/trousers silhouette and uniform torso.
    cylinder(body,dark,.37,.3,.62,[0,1.18,0],14);
    const torso=cylinder(body,jacket,.36,.47,.86,[0,1.58,0],18);
    sphere(body,white,[0,1.91,.01],[.23,.14,.26]);
    // Collar and signature ribbon/tie.
    const collar1=mesh(body,new THREE.ConeGeometry(.13,.24,4),white,-.15,1.93,.17); collar1.rotation.z=.45;
    const collar2=mesh(body,new THREE.ConeGeometry(.13,.24,4),white,.15,1.93,.17); collar2.rotation.z=-.45;
    sphere(body,trim,[0,1.8,.265],[.105,.16,.055]);
    // Arms, hands, head and neck.
    cylinder(body,skin,.13,.13,.18,[0,2.02,0],12);
    const arms=[];
    for (const side of [-1,1]) {
      const pivot=new THREE.Group(); pivot.position.set(side*.39,1.87,0); body.add(pivot);
      link(pivot,jacket,[0,0,0],[side*.08,-.39,.02],.105);
      link(pivot,skin,[side*.08,-.39,.02],[side*.14,-.69,.08],.075);
      sphere(pivot,skin,[side*.14,-.73,.09],[.095,.11,.09]);
      arms.push(pivot);
    }
    const head=new THREE.Group(); head.position.set(0,2.36,.015); body.add(head);
    sphere(head,skin,[0,0,0],[.44,.5,.39],[32,24]);
    sphere(head,hair,[0,.29,-.03],[.49,.31,.43],[28,18]);
    // Stable hair silhouettes with character-specific fringe.
    if(spec.silhouette==="long"){
      sphere(head,hair,[-.37,-.08,-.02],[.16,.53,.25]); sphere(head,hair,[.37,-.08,-.02],[.16,.53,.25]);
      for(let i=0;i<5;i++){const b=sphere(head,hair,[-.32+i*.16,.22+Math.sin(i)*.05,.31],[.13,.24,.16]);b.rotation.z=(i-2)*-.14;}
    } else if(spec.silhouette==="bob"){
      sphere(head,hair,[-.39,-.14,-.02],[.17,.36,.28]); sphere(head,hair,[.39,-.14,-.02],[.17,.36,.28]);
      for(let i=0;i<4;i++){const b=sphere(head,hair,[-.26+i*.17,.27,.31],[.15,.2,.14]);b.rotation.z=(i-1.5)*-.1;}
    } else if(spec.silhouette==="spiky"){
      for(let i=0;i<7;i++){const b=mesh(head,new THREE.ConeGeometry(.13,.43,6),hair,-.3+i*.1,.38+Math.sin(i*1.8)*.09,-.02);b.rotation.z=(i-3)*-.17;}
      sphere(head,hair,[0,-.08,-.03],[.45,.28,.38]);
    } else {
      for(let i=0;i<5;i++){const b=sphere(head,hair,[-.3+i*.15,.26+Math.sin(i*1.3)*.04,.31],[.14,.23,.15]);b.rotation.z=(i-2)*-.12;}
    }
    // Hair accent clip / strand is a fixed identity marker.
    sphere(head,accent,[.28,.31,.27],[.1,.16,.055]);
    // Large anime eyes, pupils and sparkle.
    const eyes=[];
    for(const side of [-1,1]){
      const eyeGroup=new THREE.Group(); eyeGroup.position.set(side*.17,-.055,.342); head.add(eyeGroup);
      sphere(eyeGroup,white,[0,0,0],[.115,.155,.045],[20,16]);
      sphere(eyeGroup,iris,[0,-.015,.039],[.072,.108,.028],[20,16]);
      sphere(eyeGroup,pupil,[0,-.025,.061],[.038,.07,.02],[16,12]);
      sphere(eyeGroup,white,[-.022,.035,.083],[.022,.028,.012],[12,10]);
      eyes.push(eyeGroup);
    }
    const brows=[];
    for(const side of [-1,1]){const brow=mesh(head,new THREE.CapsuleGeometry(.018,.13,2,6),hair,side*.17,.13,.35);brow.rotation.z=side*.12;brows.push(brow);}
    const mouth=mesh(head,new THREE.TorusGeometry(.065,.012,6,18,Math.PI),toon(0x854f59),0,-.21,.355); mouth.rotation.z=Math.PI;
    const blush1=sphere(head,trim,[-.25,-.14,.315],[.07,.035,.014]); blush1.material=toon(0xe8a0a5);
    const blush2=sphere(head,trim,[.25,-.14,.315],[.07,.035,.014]); blush2.material=toon(0xe8a0a5);
    // Realsifo's round glasses: a visual signature independent of pose.
    if(id==="realsifo"){
      for(const side of [-1,1]){
        const ring=mesh(head,new THREE.TorusGeometry(.13,.012,6,22),toon(0x40566a),side*.17,-.055,.405); ring.scale.set(1,.92,.45);
      }
      link(head,toon(0x40566a),[-.04,-.055,.405],[.04,-.055,.405],.012);
    }
    return {root,body,head,eyes,brows,mouth,arms,blush:[blush1,blush2],id,phase:Math.random()*6,baseY:0,blinkAt:0,blink:0};
  }

  function makePenguin() {
    const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
    const black=toon(0x26334b), white=toon(0xf4f1e9), orange=toon(0xe9a64b), gold=toon(0xf0d28b);
    sphere(body,black,[0,.8,0],[.55,.76,.42],[28,20]);
    sphere(body,white,[0,.74,.375],[.39,.54,.1],[24,18]);
    sphere(body,black,[0,1.48,.02],[.43,.41,.37],[24,18]);
    for(const side of [-1,1]){
      sphere(body,white,[side*.15,1.5,.345],[.095,.13,.035]);
      sphere(body,black,[side*.15,1.49,.38],[.042,.07,.02]);
      const wing=sphere(body,black,[side*.52,.85,0],[.16,.4,.2]);wing.rotation.z=side*.28;
    }
    const beak=mesh(body,new THREE.ConeGeometry(.13,.2,5),orange,0,1.35,.43);beak.rotation.x=Math.PI/2;
    sphere(body,orange,[-.22,.14,.03],[.2,.08,.28]);sphere(body,orange,[.22,.14,.03],[.2,.08,.28]);
    const cape=mesh(body,new THREE.ConeGeometry(.55,.65,5),gold,0,.65,-.38);cape.rotation.x=Math.PI/2;cape.scale.set(1,.55,1);
    return {root,body,head:body,eyes:[],arms:[],id:"penguin",phase:1.4,baseY:0,blinkAt:0,blink:0};
  }

  function buildCharacterModels() {
    Object.entries(cast).forEach(([id,spec]) => {
      characterGroups[id]=id==="penguin"?makePenguin():makeHuman(id,spec);
      characterGroups[id].root.visible=false; world.add(characterGroups[id].root);
    });
  }

  function clearGroup(group) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    group.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : (object.material ? [object.material] : []);
      list.forEach((material) => {
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value && value.isTexture) textures.add(value);
        });
      });
    });
    group.clear();
    textures.forEach((texture) => texture.dispose());
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }
  function buildStage(name) {
    if(!sceneGroup)return;
    clearGroup(sceneGroup);
    const groundColors={courtyard:0x9db59c,classroom:0xb7aa98,lab:0x9fa9b0,home:0x987e70,homeStudio:0x4a3d3c,studio:0x33394c,workshop:0xb8a99a,auditorium:0x625c78,booth:0x8eaaa3,rooftop:0x626c83};
    const skyColors={courtyard:0xb9d8e8,classroom:0xc3c4c9,lab:0x8495a9,home:0x43506b,homeStudio:0x273b55,studio:0x303b54,workshop:0x9caab4,auditorium:0x39435e,booth:0xa8c9c0,rooftop:0xf0a783};
    const ground=mesh(sceneGroup,new THREE.PlaneGeometry(42,32),toon(groundColors[name]||0x9db59c),0,0,0,false);ground.rotation.x=-Math.PI/2;
    const horizon=mesh(sceneGroup,new THREE.PlaneGeometry(42,16),toon(skyColors[name]||0xb9d8e8),0,7.5,-10,false);
    const wall=(x,y,z,sx,sy,sz,color)=>addBox(sceneGroup,color,x,y,z,sx,sy,sz);
    const windowGrid=(parent,x,y,z,cols=5,rows=2,color=0x75a7b6)=>{
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        wall(x+(c-(cols-1)/2)*1.25,y+r*1.05,z,.88,.76,.05,color);
        wall(x+(c-(cols-1)/2)*1.25,y+r*1.05,z+.035,.05,.8,.035,0xe6e0cf);
      }
    };
    const tree=(x,z)=>{
      cylinder(sceneGroup,toon(0x76594b),.16,.2,1.45,[x,.72,z],9);
      sphere(sceneGroup,toon(0x477d6d),[x,1.85,z],[.75,.95,.7],[14,10]);
      sphere(sceneGroup,toon(0x5d9678),[x-.42,2.1,z+.08],[.52,.62,.52],[12,9]);
    };
    const desk=(x,z)=>{
      wall(x,.82,z,1.45,.1,.82,0x8b725f);wall(x,.4,z-.3,.08,.8,.08,0x705b4f);wall(x,.4,z+.3,.08,.8,.08,0x705b4f);
    };
    if(name==="courtyard"){
      wall(0,2.6,-8,17,5.2,.6,0xc7c3b4);wall(0,5.2,-8,17,.25,.72,0x647d91);windowGrid(sceneGroup,0,2.65,-7.65,8,2,0x779daf);
      wall(-6,1.1,-4,.2,2.1,.3,0xead9bb);wall(6,1.1,-4,.2,2.1,.3,0xead9bb);
      [-7,-4.5,4.4,7].forEach((x,i)=>tree(x,-2+(i%2)));
      for(let x=-5;x<=5;x+=2.5)wall(x,.035,2,1.8,.03,5,0xbed0b2);
      wall(0,.55,1.8,2.5,.12,.5,0x896e58);wall(-.9,.35,1.8,.1,.4,.1,0x6d594b);wall(.9,.35,1.8,.1,.4,.1,0x6d594b);
    } else if(name==="classroom"||name==="lab"){
      wall(0,3,-5,17,6,.45,name==="lab"?0x647789:0xd3c9b9);
      windowGrid(sceneGroup,-5,2.3,-4.72,3,2,name==="lab"?0x4a758d:0x82afbe);
      wall(2.8,2.15,-4.68,4.4,1.7,.12,0x2a3f56);
      for(let z=-2;z<=2;z+=1.8)for(let x=-4.3;x<=4.3;x+=2.4)desk(x,z);
      if(name==="lab"){
        for(let x=-4.3;x<=4.3;x+=2.4){
          wall(x,1.55,-1.5,.92,.58,.08,0x27354d);wall(x,1.58,-1.43,.78,.44,.03,0x71b6bd);
        }
        wall(0,1.1,-3.9,2.7,1.8,.18,0x34475d);
      }
    } else if(name==="home"){
      wall(0,3,-5,14,6,.5,0x6c5960);wall(-4,2.7,-4.7,3.2,2.5,.08,0x9bc5c3);wall(-4,2.7,-4.62,.08,2.6,.06,0xe7d8c8);
      wall(2.4,1.25,-1.6,3.8,.15,1.8,0x795b4b);wall(2.4,.65,-1.6,.15,1.2,.15,0x59473f);
      cylinder(sceneGroup,toon(0xf2c780),.08,.06,.45,[3.7,1.55,-1.5],12);
      sphere(sceneGroup,toon(0xf2c780),[3.7,1.82,-1.5],[.15,.15,.15]);
      wall(-1,1.1,-2.2,2.3,1.4,.12,0x31445b);
    } else if(name==="homeStudio"){
      wall(0,3,-5,18,6,.48,0x26364d);
      wall(-4.1,2.65,-4.72,3.25,2.35,.08,0x4b7895);
      wall(-4.1,3.83,-4.66,3.32,.07,.12,0xc4d0d6);wall(-4.1,1.48,-4.66,3.32,.07,.12,0xc4d0d6);
      wall(-5.72,2.65,-4.66,.07,2.35,.12,0xc4d0d6);wall(-2.48,2.65,-4.66,.07,2.35,.12,0xc4d0d6);
      wall(-4.1,2.65,-4.62,.05,2.25,.08,0xb5c4d0);wall(-4.1,2.65,-4.62,3.15,.05,.08,0xb5c4d0);
      for(const [x,y,w] of [[-5.1,3.1,.12],[-4.4,2.2,.18],[-3.5,3.45,.12],[-3.05,2.65,.10]])wall(x,y,-4.56,w,.035,.025,0x7ed1e4);
      wall(-2.45,.86,-.75,3.15,.14,1.05,0x735442);
      wall(-3.82,.43,-.74,.12,.82,.16,0x513d36);wall(-1.08,.43,-.74,.12,.82,.16,0x513d36);
      wall(-2.72,1.65,-1.18,1.22,.82,.10,0x172438);wall(-2.72,1.65,-1.115,1.08,.68,.025,0x174563);
      for(let i=0;i<5;i++)wall(-3.08+(i%2)*.12,1.88-i*.105,-1.095,.52+(i%2)*.13,.025,.015,i===0?0xf0c88b:0x65c9df);
      wall(-2.72,1.19,-1.18,.25,.17,.12,0x60748b);
      wall(-1.38,1.0,-.28,.22,.035,.36,0x101725);wall(-1.38,1.022,-.28,.17,.008,.29,0x60c4d8);wall(-1.38,1.03,-.16,.05,.008,.018,0xf0c88b);
      cylinder(sceneGroup,toon(0x9b8062),.16,.18,.06,[-3.85,.98,-.48],20);
      cylinder(sceneGroup,toon(0x8d775e),.025,.035,.5,[-3.85,1.25,-.48],12);
      const lamp=mesh(sceneGroup,new THREE.CylinderGeometry(.11,.25,.22,20,1,true),toon(0xf4c58b),-3.9,1.62,-.48);lamp.rotation.z=-.18;
      const warmLight=new THREE.PointLight(0xffc58f,1.7,5.2);warmLight.position.set(-3.7,1.72,.15);sceneGroup.add(warmLight);
      const screenLight=new THREE.PointLight(0x65bde1,1.35,5.4);screenLight.position.set(-2.6,1.8,-.1);sceneGroup.add(screenLight);
      wall(4.5,2.25,-4.65,2.2,3.9,.28,0x32435a);
      wall(4.5,3.35,-4.45,1.9,.08,.35,0x8b6c58);wall(4.5,2.35,-4.45,1.9,.08,.35,0x8b6c58);wall(4.5,1.35,-4.45,1.9,.08,.35,0x8b6c58);
    } else if(name==="studio"||name==="workshop"){
      wall(0,3,-5,16,6,.5,name==="studio"?0x29384f:0xb9b5ac);
      wall(0,2,-4.68,5.2,2.7,.12,0x344a62);
      for(let x=-5;x<=5;x+=2.5){wall(x,1.2,-1.8,.12,2.4,.12,0x6d6772);}
      wall(-3,.95,-1.5,2.2,.1,1.1,0x6f5d53);wall(3,.95,-1.5,2.2,.1,1.1,0x6f5d53);
      if(name==="studio"){
        wall(-3,2,-1.7,.8,1.2,.12,0xf4dba8);wall(3,2,-1.7,.8,1.2,.12,0xf4dba8);
        cylinder(sceneGroup,toon(0x26364b),.05,.05,1.5,[0,1.3,1.6],12);
        sphere(sceneGroup,toon(0x27344d),[0,2.15,1.6],[.28,.2,.24]);
      }
    } else if(name==="auditorium"||name==="booth"){
      wall(0,2.7,-6,18,5.4,.45,0x313956);wall(0,2.6,-5.7,8,3.5,.15,0x6d557c);
      wall(0,.35,-2.6,13,.7,3.2,0x795c6f);wall(0,1.1,-2.6,11,.12,2.4,0xc7a777);
      for(let row=0;row<3;row++)for(let x=-6;x<=6;x+=2.1){wall(x,.45+row*.12,1.5+row*1.25,1.35,.5,.75,0x455471);}
      if(name==="booth"){for(let x=-4;x<=4;x+=2){desk(x,.2);wall(x,1.35,.2,1.4,.85,.06,0x6c9b91);}}
    } else if(name==="rooftop"){
      wall(0,2.1,-5,16,4.2,.25,0x65748a);
      wall(-7,.8,0,.25,1.6,12,0x9aa5b4);wall(7,.8,0,.25,1.6,12,0x9aa5b4);wall(0,.8,-5,.25,1.6,.25,0x9aa5b4);
      for(let i=0;i<9;i++){const h=.7+(i%4)*.55;wall(-8+i*2.0,h/2,-10,.8,h,1.5,0x59677d);}
      wall(0,.55,1.2,2.9,.12,.5,0x856d62);
    }
    // Soft, storybook clouds and warm sun; geometry remains local and deterministic.
    const cloudMat=toon(0xf5eee0);
    for(let i=0;i<5;i++){
      const c=new THREE.Group();c.position.set(-8+i*4.1,5.5+(i%2)*.8,-8);sceneGroup.add(c);
      sphere(c,cloudMat,[0,0,0],[1.05,.3,.4],[12,8]);sphere(c,cloudMat,[-.65,.05,0],[.55,.28,.38],[12,8]);sphere(c,cloudMat,[.55,.08,0],[.62,.34,.42],[12,8]);
    }
    const sun=mesh(sceneGroup,new THREE.SphereGeometry(.55,18,14),toon(name==="rooftop"?0xffd4a1:0xffedc1),[-7,6,-9][0],6,-9,false);
    sun.material=toon(name==="rooftop"?0xffb37e:0xffe4ab);
    world.background=new THREE.Color(skyColors[name]||0xb9d8e8);
    if(world.fog)world.fog.color.setHex(skyColors[name]||0xb9d8e8);
  }

  function arrangeCharacters(ids, speaker) {
    activeCharacters=ids.slice();
    Object.entries(characterGroups).forEach(([id,model])=>{model.root.visible=ids.includes(id);});
    const gap=ids.length>=5?1.45:ids.length===4?1.7:ids.length===3?2:2.5;
    ids.forEach((id,i)=>{
      const model=characterGroups[id];if(!model)return;
      const x=(i-(ids.length-1)/2)*gap;
      model.root.position.set(x,id==="penguin"?0.1:0, id==="penguin"?-.5:0);
      model.baseScale=id==="penguin"?.74:1;
      model.root.scale.setScalar(model.baseScale);
      model.root.rotation.y=0;
      model.baseY=model.root.position.y;
      model.root.userData.targetScale= id===speaker?1.045:1;
      cameraTargetZ=ids.length>=4?11.5:ids.length===3?10.3:9.2;
    });
  }

  function renderLoop(time) {
    requestAnimationFrame(renderLoop);
    if(!renderer||!world)return;
    const dt=Math.min(.05,(time-lastFrame)/1000||.016);lastFrame=time;
    const t=clock?clock.elapsedTime:time/1000;
    if(camera){camera.position.x+=(targetCameraX+pointerX-camera.position.x)*.025;camera.position.z+=(cameraTargetZ-camera.position.z)*.025;camera.lookAt(targetCameraX*.55,cameraTargetY,0);}
    activeCharacters.forEach(id=>{
      const m=characterGroups[id];if(!m)return;
      const bob=settings.reducedMotion?0:Math.sin(t*1.55+m.phase)*.035;
      m.root.position.y=m.baseY+bob;
      const s=(m.baseScale||1)*(m.root.userData.targetScale||1);
      m.root.scale.x+=(s-m.root.scale.x)*.06;
      m.root.scale.y+=(s-m.root.scale.y)*.06;
      m.root.scale.z+=(s-m.root.scale.z)*.06;
      if(m.id!=="penguin"&&m.head){
        const expr=m.expressionTarget||{tilt:0,mouth:1,brow:0,arms:0};
        m.head.rotation.z+=(expr.tilt-m.head.rotation.z)*.09;
        let speechOpen=0;
        if(activeVoiceEntry&&activeVoiceEntry.speaker===id&&voiceSource&&audioContext){
          const elapsed=Math.max(0,(audioContext.currentTime-voiceStartedAt)*1000);
          const frame=Math.floor(elapsed/(activeVoiceEntry.frame_ms||50));
          speechOpen=activeVoiceEntry.mouth?.[Math.min(frame,(activeVoiceEntry.mouth?.length||1)-1)]||0;
          if(elapsed>=voiceDuration) speechOpen=0;
        }
        const mouthTarget=expr.mouth+speechOpen*.48;
        m.mouth.scale.x+=(mouthTarget-m.mouth.scale.x)*.18;
        m.brows.forEach((b,i)=>{
          const target=expr.brow*(i===0?-1:1);
          b.rotation.z+=(target-b.rotation.z)*.09;
        });
        m.arms.forEach((arm,i)=>{
          const target=expr.arms*(i===0?1:-1);
          arm.rotation.z+=(target-arm.rotation.z)*.08;
        });
        if(!m.blinkAt)m.blinkAt=t+2.5+Math.random()*2.5;
        if(t>m.blinkAt){m.blink=.12;m.blinkAt=t+3+Math.random()*3;}
        if(m.blink>0){m.blink=Math.max(0,m.blink-dt*2.2);m.eyes.forEach(e=>e.scale.y=1-m.blink);}
      }
    });
    renderer.render(world,camera);
  }

  function startAudio() {
    if(state.audioStarted)return;
    state.audioStarted=true;
    try{audioContext=new (window.AudioContext||window.webkitAudioContext)();if(audioContext.state==="suspended")audioContext.resume();}catch(_){audioContext=null;}
    if(settings.music)startMusic();
  }
  function tone(freq,duration=.5,type="sine",volume=.025,when=0) {
    if(!audioContext)return;
    const now=audioContext.currentTime+when, osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,now);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.07);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+duration+.03);
  }
  let activeMusicCue = "zt_mystery_pulse_intro";
  const musicArrangements = {
    zt_mystery_pulse_intro: {
      bpm:86,
      progressions:[[196,246.94,293.66],[174.61,220,261.63],[146.83,185,220],[164.81,207.65,246.94]],
      motif:[392,440,493.88,587.33,493.88,440,392,329.63]
    },
    zt_mystery_pulse_low: {
      bpm:72,
      progressions:[[146.83,174.61,220],[130.81,155.56,196],[123.47,146.83,185],[130.81,164.81,196]],
      motif:[293.66,329.63,349.23,329.63,293.66,261.63,246.94,261.63]
    },
    zt_mystery_resolve_note: {
      bpm:82,
      progressions:[[174.61,220,261.63],[196,246.94,293.66],[164.81,207.65,246.94],[196,246.94,329.63]],
      motif:[392,493.88,587.33,659.25,587.33,493.88,440,392]
    }
  };
  function setMusicCue(cue){
    if(!cue||cue===activeMusicCue)return;
    activeMusicCue=cue;
    musicStep=0;
    if(musicTimer){stopMusic();startMusic();}
  }
  function startMusic() {
    if(!audioContext||musicTimer)return;
    const arrangement=musicArrangements[activeMusicCue]||musicArrangements.zt_mystery_pulse_intro;
    const progressions=arrangement.progressions,bpm=arrangement.bpm,beat=60/bpm,motif=arrangement.motif;
    const tick=()=>{
      if(!settings.music||!audioContext)return;
      const chord=progressions[Math.floor(musicStep/8)%progressions.length];
      chord.forEach((f,i)=>tone(f*(i===2?2:1),beat*3.5,"sine",.009,0));
      tone(motif[musicStep%motif.length],.55,"triangle",.012,0);
      musicStep++;
    };
    tick();musicTimer=setInterval(tick,beat*1000);
  }
  function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}}
  function playSceneCues(cues,sceneId){
    if(!settings.sfx||!Array.isArray(cues)||!cues.length)return;
    const files=window.IDOL_ASSET_INDEX&&window.IDOL_ASSET_INDEX.audioFiles||[];
    const patterns={
      phone_single_notification:/(notification|alert|message|ring|bell)/i,
      phone_soft_haptic:/(vibration|buzz|haptic|soft.?tap|pop)/i,
      secure_message_arrival:/(notification|message|inbox|receive|pop)/i,
      notebook_page_soft:/(paper|page|book|flip|writing|pencil)/i
    };
    cues.forEach((cue,index)=>{
      const pattern=patterns[cue]||/(click|select|tap|switch|button)/i;
      const choice=files.find(file=>pattern.test(file));
      if(choice){
        const audio=new Audio("assets/audio/sfx/"+choice);
        audio.volume=.27;audio.play().catch(()=>{});
      }else if(audioContext){
        const base=sceneId==="zt_ch01_sc01_studio"?560:sceneId==="zt_ch01_sc02_group_chat"?480:640;
        tone(base-index*75,.12,"sine",.022);
      }
    });
  }
  function playSfx(kind="click") {
    if(!settings.sfx)return;
    const now=Date.now();if(now-lastSound<70)return;lastSound=now;
    const files=window.IDOL_ASSET_INDEX&&window.IDOL_ASSET_INDEX.audioFiles||[];
    let regex=kind==="success"?/(success|confirm|complete|accept)/i:kind==="back"?/(back|cancel|close)/i:/(click|select|tap|switch|button)/i;
    const choice=files.find(f=>regex.test(f))||files.find(f=>/\.ogg$/i.test(f));
    if(choice){const a=new Audio("assets/audio/sfx/"+choice);a.volume=kind==="success"?.38:.24;a.play().catch(()=>{});}
    else if(audioContext){tone(kind==="success"?660:kind==="back"?260:420,.08,"triangle",.03);}
  }

  function populatePiperVoiceControls() {
    if(!piperCatalog||!Array.isArray(piperCatalog.models)||!piperCatalog.models.length){
      $("tts-engine-status").textContent="Local Piper voice catalogue is unavailable.";return;
    }
    const findModel=id=>piperCatalog.models.find(model=>model.id===id)||piperCatalog.models[0];
    for(const character of ["shila","realsifo","silvia","handoko","narrator"]){
      const modelSelect=$(character+"-voice-model"),speakerSelect=$(character+"-voice-speaker");
      const modelKey=character+"Model",speakerKey=character+"Speaker";
      const selectedModel=findModel(settings[modelKey]||piperCatalog.default_model);
      settings[modelKey]=selectedModel.id;
      modelSelect.replaceChildren();
      piperCatalog.models.forEach(model=>modelSelect.add(new Option(model.label,model.id)));
      modelSelect.value=selectedModel.id;
      const fillSpeakers=()=>{
        const model=findModel(modelSelect.value);speakerSelect.replaceChildren();
        (model.speakers||[]).forEach(speaker=>speakerSelect.add(new Option(speaker.name+" · #"+speaker.id,String(speaker.id))));
        let id=settings[speakerKey];
        if(id===null||id===undefined||!(model.speakers||[]).some(s=>s.id===Number(id))){
          id=(piperCatalog.default_speakers||{})[character]??model.speakers?.[0]?.id??0;
        }
        speakerSelect.value=String(id);settings[modelKey]=model.id;settings[speakerKey]=Number(speakerSelect.value);
      };
      fillSpeakers();
      modelSelect.addEventListener("change",()=>{
        settings[modelKey]=modelSelect.value;settings[speakerKey]=null;fillSpeakers();saveSettings();
        if(state.previewOnly)playDialogueVoice(currentDialogueLine(),true);
      });
      speakerSelect.addEventListener("change",()=>{
        settings[speakerKey]=Number(speakerSelect.value);saveSettings();
        if(state.previewOnly)playDialogueVoice(currentDialogueLine(),true);
      });
    }
    $("tts-engine-status").textContent=piperCatalog.models.length+" English Piper model(s) bundled locally · "+
      piperCatalog.models.reduce((count,model)=>count+(model.speaker_count||0),0)+" speaker choices. Models load on first use.";
  }
  function currentDialogueLine(){
    const chapter=currentChapter();return chapter.lines[Math.min(state.line,chapter.lines.length-1)];
  }
  function setVoiceStatus(message){const label=$("voice-status");if(label)label.textContent=message;}
  function stopVoice(status){
    voiceGeneration++;
    if(voiceSource){try{voiceSource.stop();}catch(_){};try{voiceSource.disconnect();}catch(_){};}
    if(voiceGain){try{voiceGain.disconnect();}catch(_){};}
    voiceSource=null;voiceGain=null;activeVoiceLineId=null;activeVoiceEntry=null;voicePlayedEvent=false;voiceStartedAt=0;voiceDuration=0;
    setVoiceStatus(status||(state.previewOnly&&settings.voice?"LIVE PIPER TTS READY":"VOICE OFF"));
  }
  async function ensurePiperEngine(modelId){
    if(!piperCatalog||!window.IDOL_PIPER)throw new Error("The bundled Piper VITS/WASM runtime is missing.");
    const model=piperCatalog.models.find(item=>item.id===modelId);
    if(!model)throw new Error("The selected local Piper model is not in the voice catalogue: "+modelId);
    if(piperEngines.has(modelId))return piperEngines.get(modelId);
    setVoiceStatus("LOADING PIPER MODEL · "+model.id.toUpperCase());
    const engine=await window.IDOL_PIPER.createEngine(model,(loaded,total)=>{
      const pct=total>0?Math.round(loaded*100/total):0;setVoiceStatus("LOADING LOCAL MODEL · "+pct+"%");
    });
    piperEngines.set(modelId,engine);return engine;
  }
  function makeMouthEnvelope(samples,sampleRate){
    const frameMs=50,windowSize=Math.max(1,Math.round(sampleRate*frameMs/1000)),mouth=[];
    for(let start=0;start<samples.length;start+=windowSize){
      let sum=0,count=Math.min(windowSize,samples.length-start);
      for(let i=0;i<count;i++){const value=samples[start+i];sum+=value*value;}
      const rms=Math.sqrt(sum/Math.max(1,count));mouth.push(Math.max(0,Math.min(1,(rms-0.012)*3.1)));
    }
    return {frame_ms:frameMs,mouth};
  }
  async function playDialogueVoice(line,force=false){
    if(!state.previewOnly||!line||settings.voice===false){setVoiceStatus("VOICE OFF");return;}
    const lineId=line[3]||("preview-line-"+state.line),speaker=line[4]||"narrator";
    const modelId=settings[speaker+"Model"]||piperCatalog?.default_model;
    const speakerId=Number(settings[speaker+"Speaker"]??piperCatalog?.default_speakers?.[speaker]??0);
    const requestKey=[lineId,modelId,speakerId,Number(settings.voiceSpeed??1.0)].join("|");
    if(!force&&lastVoiceRequestKey===requestKey)return;
    lastVoiceRequestKey=requestKey;
    stopVoice("PREPARING LIVE PIPER TTS");
    const token=voiceGeneration;
    activeVoiceLineId=lineId;
    try{
      startAudio();if(audioContext&&audioContext.state==="suspended")await audioContext.resume();
      if(token!==voiceGeneration)return;
      const engine=await ensurePiperEngine(modelId);if(token!==voiceGeneration)return;
      setVoiceStatus("GENERATING SPEECH FROM TEXT · "+speaker.toUpperCase());
      const result=await engine.synthesize(line[1],{speakerId,lengthScale:Number(settings.voiceSpeed??1.0)});
      if(token!==voiceGeneration)return;
      const samples=result.samples,sampleRate=result.sampleRate;
      if(!samples||!samples.length)throw new Error("Piper generated an empty waveform.");
      const buffer=audioContext.createBuffer(1,samples.length,sampleRate);buffer.getChannelData(0).set(samples);
      const source=audioContext.createBufferSource(),gain=audioContext.createGain();
      source.buffer=buffer;gain.gain.value=Math.max(0,Math.min(1,Number(settings.voiceVolume??0.85)));
      source.connect(gain);gain.connect(audioContext.destination);
      source.onended=()=>{if(token===voiceGeneration){voiceSource=null;voiceGain=null;activeVoiceEntry=null;setVoiceStatus("LIVE PIPER TTS READY");}};
      voiceSource=source;voiceGain=gain;voiceStartedAt=audioContext.currentTime;voiceDuration=samples.length/sampleRate;
      activeVoiceEntry={speaker,...makeMouthEnvelope(samples,sampleRate)};
      source.start();voicePlayedEvent=true;ttsSynthesisCount++;
      setVoiceStatus("LIVE PIPER · PLAYING · "+speaker.toUpperCase());
    }catch(error){
      if(token!==voiceGeneration)return;
      if(window.IDOL_PIPER_DEBUG)window.IDOL_PIPER_DEBUG.lastError=String(error?.stack||error);
      console.error("Local Piper TTS error:",error);
      setVoiceStatus("LOCAL PIPER ERROR · "+String(error?.message||error).slice(0,84));
      showToast("Offline Piper TTS failed: "+String(error?.message||error).slice(0,110));
    }
  }

  function currentChapter(){
    if(state.previewOnly && previewChapter) return previewChapter;
    return chapters[Math.min(state.chapter,chapters.length-1)];
  }
  function applyExpression(model, mood="neutral") {
    if(!model || model.id==="penguin")return;
    const poses={
      neutral:{tilt:0,mouth:1,brow:0,arms:0},
      happy:{tilt:-.025,mouth:1.25,brow:.035,arms:-.13},
      worried:{tilt:.075,mouth:.78,brow:-.08,arms:.12},
      curious:{tilt:-.065,mouth:.88,brow:.095,arms:-.055},
      kind:{tilt:-.02,mouth:1.12,brow:.025,arms:-.045},
      relieved:{tilt:0,mouth:1.2,brow:.065,arms:-.085},
      focused:{tilt:.018,mouth:.86,brow:-.025,arms:.035}
    };
    model.expressionTarget=poses[poses[mood]?mood:"neutral"];
  }
  function updateUI() {
    const c=currentChapter(),line=c.lines[Math.min(state.line,c.lines.length-1)];
    const preview=!!state.previewOnly;
    const displayedTotal=preview?(c.totalLines||c.lines.length):c.lines.length;
    const segment=preview?(c.segments||[]).find(item=>state.line>=item.start&&state.line<=item.end):null;
    if(preview&&segment&&c.activeSceneId!==segment.scene.scene_id){
      c.activeSceneId=segment.scene.scene_id;
      const sceneCast=segment.scene.scene_id==="zt_ch01_sc01_studio"?["shila"]:c.cast;
      arrangeCharacters(sceneCast,line[4]||"shila");
      setMusicCue(segment.scene.music_cue);
      playSceneCues(segment.scene.sfx_cues,segment.scene.scene_id);
    }
    $("chapter-label").textContent=preview?"PREVIEW 02 · CHAPTER 01 · "+c.title:String(state.chapter+1).padStart(2,"0")+" / 24 · "+c.title;
    $("scene-location").textContent=segment?(segment.scene.location_id||"SHILA'S HOME STUDIO").replaceAll("_"," ").toUpperCase():c.location;
    $("scene-time").textContent=segment?segment.scene.time+" · LATE NIGHT":c.time;
    if(preview&&segment)$("scene-tag").textContent=segment.scene.scene_id.replace("zt_ch01_","").replaceAll("_"," ").toUpperCase();
    $("speaker-label").textContent=line[0].toUpperCase();
    $("line-count").textContent=preview?String(state.line+1).padStart(2,"0")+" / "+String(displayedTotal).padStart(2,"0"):String(state.chapter+1).padStart(2,"0")+" / 24";
    $("dialogue-text").textContent=line[1];$("screen-reader-live").textContent=line[0]+": "+line[1];
    playDialogueVoice(line);
    $("story-progress").style.width=preview?((state.line+1)/displayedTotal*100)+"%":((state.chapter+(state.line+1)/displayedTotal)/chapters.length*100)+"%";
    $("linux-lab-btn").classList.toggle("hidden",preview||!(state.chapter>=9&&state.chapter<=14));
    $("auto-btn").classList.remove("hidden");$("skip-btn").classList.remove("hidden");$("backlog-btn").classList.remove("hidden");
    const evidenceBlocked=preview&&state.line===5&&!state.previewEvidenceInspected;
    if(evidenceBlocked){state.auto=false;state.skip=false;clearTimeout(state.textTimer);$("auto-btn").setAttribute("aria-pressed","false");$("skip-btn").classList.remove("active");}
    $("dialogue-hint").textContent=evidenceBlocked?"RECORD THE TWO TIMES BEFORE CONTINUING":state.auto?"AUTO MODE · CLICK TO PAUSE":state.skip?"SKIPPING READ LINES · CLICK TO STOP":preview?"CHAPTER PREVIEW · ENTER OR NEXT TO CONTINUE":"CLICK THE STORY OR PRESS ENTER TO CONTINUE";
    $("preview-evidence-panel").classList.toggle("hidden",!(preview&&state.line===5));
    $("preview-exit-btn").classList.toggle("hidden",!preview);
    $("preview-evidence-status").textContent=state.previewEvidenceInspected?"RECORDED · SERVICE DISPLAY 00:20 / DEVICE CLOCK 00:13 · ORIGIN NOT ESTABLISHED":"UNVERIFIED · COMPARE THE TWO DISPLAYED TIMES";
    $("preview-record-times-btn").disabled=!preview||state.previewEvidenceInspected;
    $("next-btn").disabled=evidenceBlocked;$("next-mini").disabled=evidenceBlocked;
    $("save-btn").classList.toggle("hidden",preview);
    const name=line[0].toLowerCase();
    const speakerId=name.includes("shila")?"shila":name.includes("realsifo")?"realsifo":name.includes("silvia")?"silvia":name.includes("handoko")?"handoko":name.includes("penguin")?"penguin":null;
    Object.entries(characterGroups).forEach(([id,m])=>{
      const speaking=id===speakerId;m.root.userData.targetScale=speaking?1.055:1;
      applyExpression(m,speaking?(line[2]||"neutral"):"neutral");
      if(speaking)targetCameraX=m.root.position.x*.22;
    });
    cameraTargetY=line[2]==="worried"?1.55:line[2]==="curious"?1.48:1.35;
    if(c.image&&state.line===0)showLinuxImage(c.image);
    if(!c.image||state.line===c.lines.length-1){if(!c.image)$("linux-card").classList.add("hidden");}
    saveProgressQuietly();
  }
  function showLinuxImage(key) {
    const item=linuxImages[key];if(!item)return;
    $("linux-image").src=item.src;$("linux-image").alt=item.title;
    $("linux-caption").textContent=item.title+" — "+item.credit;
    $("linux-card").classList.remove("hidden");
  }
  function appendBacklog(line) {
    if(!line)return;
    state.backlog.push({chapter:state.chapter+1,speaker:line[0],text:line[1]});
    if(state.backlog.length>160)state.backlog.shift();
  }
  function renderBacklog(){
    const list=$("history-list");list.innerHTML="";
    state.backlog.slice().reverse().forEach(item=>{
      const d=document.createElement("div");d.className="history-item";
      const b=document.createElement("b");b.textContent="CHAPTER "+String(item.chapter).padStart(2,"0")+" · "+item.speaker.toUpperCase();
      const p=document.createElement("p");p.textContent=item.text;d.append(b,p);list.append(d);
    });
    $("history-panel").classList.remove("hidden");
  }
  function showChoice(choice) {
    state.choicePending=true;state.auto=false;$("auto-btn").setAttribute("aria-pressed","false");
    $("choice-list").innerHTML="";$("choice-list").classList.remove("hidden");
    $("dialogue-hint").textContent=choice.prompt;$("next-btn").classList.add("hidden");
    choice.options.forEach(opt=>{
      const b=document.createElement("button");b.className="choice-btn";
      const t=document.createElement("span");t.textContent=opt.label;
      const sm=document.createElement("small");sm.textContent=opt.detail||"Choose this story path";
      b.append(t,sm);b.addEventListener("click",()=>{
        if(state.previewOnly){
          const current=currentChapter();appendBacklog(current.lines[state.line]);
          const branch=previewChapter.branches.find(item=>item.scene_id===opt.target);
          if(!branch){showToast("This story branch is unavailable.");return;}
          Object.assign(state.flags,opt.flags||{});state.flags[opt.flag]=true;
          previewChapter.lines=[...previewChapter.commonLines,...branch.lines];
          previewChapter.choice=null;
          const start=previewChapter.commonLines.length;
          previewChapter.segments=[...previewChapter.commonSegments,{start,end:previewChapter.lines.length-1,scene:branch}];
          previewChapter.totalLines=previewChapter.lines.length;previewChapter.activeSceneId=null;
          state.line=start;state.choicePending=false;
          $("choice-list").classList.add("hidden");$("next-btn").classList.remove("hidden");
          $("scene-tag").textContent=branch.scene_id.replace("zt_ch01_","").replaceAll("_"," ").toUpperCase();
          updateUI();playSfx("success");showToast("Your Chapter 01 choice has been recorded.");return;
        }
        state.flags[opt.flag]=true;state.choicePending=false;
        $("choice-list").classList.add("hidden");$("next-btn").classList.remove("hidden");
        const line=["Shila",opt.flag==="support"?"I'm glad I asked someone I trust to stay with me.":opt.flag==="email-first"?"I'll secure my email first, because it helps me recover other accounts.":opt.flag==="sessions-first"?"I'll review active sessions and remove devices I do not recognize.":"I'll explain what happened and share only the details needed to get help.","relieved"];
        appendBacklog(line);$("speaker-label").textContent=line[0].toUpperCase();$("dialogue-text").textContent=line[1];
        playSfx("success");showToast("Choice recorded in your local story journal.");saveProgressQuietly();
      });$("choice-list").append(b);
    });
  }
  function nextLine(force=false) {
    if(state.choicePending)return;
    if(state.chapter>=chapters.length&&!state.previewOnly){showEnding();return;}
    const c=currentChapter();
    if(state.previewOnly&&state.line===5&&!state.previewEvidenceInspected){showToast("Compare the 00:20 service timestamp with the 00:13 device clock first.");return;}
    const choice=c.choice;
    if(choice&&state.line===choice.at&&!state.flags["choice-"+state.chapter]){state.flags["choice-"+state.chapter]=true;showChoice(choice);return;}
    if(state.line<c.lines.length-1){
      appendBacklog(c.lines[state.line]);state.line++;updateUI();playSfx("click");
      if(state.line===c.lines.length-1)$("dialogue-hint").textContent=state.previewOnly?"CHAPTER 01 · FINAL LINE":"END OF CHAPTER · CONTINUE";
      return;
    }
    appendBacklog(c.lines[state.line]);
    if(state.previewOnly){finishScenePreview();return;}
    state.chapter++;state.line=0;
    if(state.chapter>=chapters.length){showEnding();return;}
    const n=currentChapter();buildStage(n.set);arrangeCharacters(n.cast,null);
    $("scene-tag").textContent=n.title+" · "+(n.location||"");updateUI();playSfx("success");
  }
  function finishScenePreview(){
    state.ended=true;state.auto=false;state.skip=false;state.choicePending=false;clearTimeout(state.textTimer);stopVoice();stopMusic();
    $("chapter-label").textContent="CHAPTER 01 · COMPLETE";
    $("line-count").textContent=String(previewChapter.lines.length).padStart(2,"0")+" / "+String(previewChapter.lines.length).padStart(2,"0");
    $("story-progress").style.width="100%";
    $("dialogue-hint").textContent="THE IMPOSSIBLE UPLOAD · CHAPTER COMPLETE · REPLAY TO EXPERIENCE IT AGAIN";
    $("next-btn").disabled=false;$("next-mini").disabled=false;$("next-btn").textContent="REPLAY CHAPTER ↻";
    $("preview-evidence-panel").classList.add("hidden");$("choice-list").classList.add("hidden");playSfx("success");
  }
  function startScenePreview(){
    stopVoice();
    if(!previewChapter){showToast("The scene preview script is unavailable.");return;}
    clearTimeout(state.textTimer);stopMusic();
    state.previewOnly=true;state.previewEvidenceInspected=false;state.chapter=0;state.line=0;lastVoiceRequestKey=null;
    state.backlog=[];state.flags={};state.choicePending=false;state.ended=false;state.started=true;state.auto=false;state.skip=false;
    startAudio();if(settings.music)startMusic();$("start-screen").classList.add("hidden");$("choice-list").classList.add("hidden");
    $("auto-btn").setAttribute("aria-pressed","false");$("skip-btn").classList.remove("active");
    $("next-btn").classList.remove("hidden");$("preview-evidence-panel").classList.add("hidden");
    $("next-btn").textContent="NEXT →";$("next-btn").disabled=false;$("next-mini").disabled=false;
    previewChapter.lines=previewChapter.commonLines.slice();previewChapter.choice={at:previewChapter.commonLines.length-1,prompt:window.IDOL_SCENE_PREVIEW.choice.prompt,options:window.IDOL_SCENE_PREVIEW.choice.options.map(option=>({label:option.text,detail:option.option_id,flag:option.option_id,target:option.target,flags:option.flags}))};
    previewChapter.segments=previewChapter.commonSegments.slice();previewChapter.totalLines=previewChapter.maxLines;previewChapter.activeSceneId=null;
    buildStage(previewChapter.set);arrangeCharacters(previewChapter.cast,"shila");
    $("scene-tag").textContent="SCENE 01 · THE IMPOSSIBLE UPLOAD";updateUI();playSfx("success");
  }
  function showEnding() {
    $("chapter-label").textContent="24 / 24 · THE END";
    $("speaker-label").textContent="IDOL PINGUIN";
    $("dialogue-text").textContent="Thank you for sharing this journey. Keep learning, keep creating, and look after one another.";
    $("line-count").textContent="24 / 24";$("story-progress").style.width="100%";
    $("dialogue-hint").textContent="THE STORY IS COMPLETE";
    state.ended=true;$("next-btn").textContent="PLAY AGAIN ↻";
    state.auto=false;state.skip=false;stopMusic();playSfx("success");
    saveProgressQuietly();
  }
  function goToStart() {
    stopVoice("VOICE OFF");
    $("start-screen").classList.remove("hidden");
    state.chapter=0;state.line=0;state.backlog=[];state.flags={};state.ended=false;state.started=false;
    state.previewOnly=false;state.previewEvidenceInspected=false;lastVoiceRequestKey=null;
    $("preview-evidence-panel").classList.add("hidden");$("save-btn").classList.remove("hidden");
    $("auto-btn").classList.remove("hidden");$("skip-btn").classList.remove("hidden");$("backlog-btn").classList.remove("hidden");
    $("next-btn").disabled=false;$("next-mini").disabled=false;
    $("next-btn").textContent="NEXT →";buildStage("courtyard");arrangeCharacters(["shila"],null);updateUI();
  }
  function startGame(continueGame=false) {
    stopVoice("VOICE OFF");
    state.previewOnly=false;state.previewEvidenceInspected=false;
    $("preview-evidence-panel").classList.add("hidden");$("save-btn").classList.remove("hidden");
    $("auto-btn").classList.remove("hidden");$("skip-btn").classList.remove("hidden");$("backlog-btn").classList.remove("hidden");
    startAudio();if(settings.music)startMusic();$("start-screen").classList.add("hidden");
    state.started=true;
    if(continueGame)loadProgress();
    else {state.chapter=0;state.line=0;state.backlog=[];state.flags={};state.ended=false;}
    const c=currentChapter();buildStage(c.set);arrangeCharacters(c.cast,null);$("scene-tag").textContent=c.title;
    $("next-btn").disabled=false;$("next-mini").disabled=false;
    $("next-btn").textContent="NEXT →";updateUI();if(state.ended)showEnding();playSfx("success");
  }
  function saveProgressQuietly() {
    if(!state.started||state.previewOnly)return;
    try {
      const chapter=state.ended?chapters.length-1:state.chapter;
      const line=state.ended?chapters[chapter].lines.length-1:state.line;
      localStorage.setItem("idol-penguin-save",JSON.stringify({chapter,line,backlog:state.backlog,flags:state.flags,ended:state.ended}));
      $("save-indicator").textContent="LOCAL SAVE READY";
    } catch (_) { $("save-indicator").textContent="SESSION ONLY"; }
  }
  function loadProgress() {
    try {
      const data=JSON.parse(localStorage.getItem("idol-penguin-save")||"null");
      if(data && Number.isInteger(data.chapter) && data.chapter>=0 && data.chapter<=chapters.length){
        state.ended=!!data.ended || data.chapter>=chapters.length;
        state.chapter=state.ended?chapters.length-1:Math.min(data.chapter,chapters.length-1);
        state.line=state.ended?chapters[state.chapter].lines.length-1:Math.max(0,Math.min(data.line||0,chapters[state.chapter].lines.length-1));
        state.backlog=Array.isArray(data.backlog)?data.backlog:[];state.flags=data.flags||{};
        showToast("Your local story progress was restored.");return true;
      }
    }catch(_){}
    showToast("No saved journey was found on this browser.");return false;
  }
  function openModal(id){$(id).classList.remove("hidden");}
  function closeModal(id){$(id).classList.add("hidden");}
  function toggleAuto(){
    state.auto=!state.auto;state.skip=false;$("auto-btn").setAttribute("aria-pressed",String(state.auto));
    $("skip-btn").classList.remove("active");playSfx("click");
    if(state.auto){autoLoop();}else clearTimeout(state.textTimer);
  }
  function autoLoop(){
    clearTimeout(state.textTimer);
    if(!state.auto||state.choicePending||$("start-screen").classList.contains("hidden")===false)return;
    state.textTimer=setTimeout(()=>{nextLine();if(state.auto)autoLoop();},settings.speed==="slow"?5200:settings.speed==="fast"?2100:3400);
  }
  function toggleSkip(){
    state.skip=!state.skip;state.auto=false;$("auto-btn").setAttribute("aria-pressed","false");playSfx("click");
    $("dialogue-hint").textContent=state.skip?"SKIP MODE · CLICK AGAIN TO STOP":"CLICK THE STORY OR PRESS ENTER TO CONTINUE";
    if(state.skip)skipLoop();else clearTimeout(state.textTimer);
  }
  function skipLoop(){
    clearTimeout(state.textTimer);if(!state.skip||state.choicePending)return;
    state.textTimer=setTimeout(()=>{nextLine();if(state.skip)skipLoop();},260);
  }
  function advance(){
    if(state.ended){
      if(state.previewOnly){startScenePreview();return;}
      stopMusic();goToStart();playSfx("success");return;
    }
    if($("start-screen").classList.contains("hidden")===false){startGame(false);return;}
    if(state.auto){state.auto=false;$("auto-btn").setAttribute("aria-pressed","false");}
    if(state.skip){state.skip=false;}
    nextLine();
  }
  function showTerminalLesson(){
    const wrap=document.createElement("div");wrap.className="terminal-overlay";
    wrap.innerHTML='<div class="terminal-card"><div class="terminal-top"><span>● ● ● &nbsp; SAFE GNU/LINUX TERMINAL LAB</span><button class="terminal-close" aria-label="Close">×</button></div><p class="terminal-note">SIMULATED OUTPUT · NO COMMAND IS RUN ON YOUR COMPUTER</p><div class="terminal-body"><div class="terminal-prompt">student@komputek:~$ <span id="terminal-command">pwd</span></div><pre id="terminal-output">/home/student</pre></div><div class="terminal-command-list"></div><div class="terminal-meta" id="terminal-meta"></div></div>';
    document.body.append(wrap);
    const commands=[
      ["pwd","/home/student","Prints the current working directory.","Bash builtin / GNU Coreutils implementation"],
      ["ls -lah","drwxr-xr-x  5 student student 4.0K Documents\n-rw-r--r--  1 student student 2.1K notes.txt\ndrwxr-xr-x  3 student student 4.0K Pictures","Lists entries, including hidden files, with long and human-readable formatting.","GNU Coreutils"],
      ["uname -srmo","Linux 6.x.x x86_64 GNU/Linux","Displays kernel name, release, machine, and operating-system fields.","GNU Coreutils"],
      ["cat /etc/os-release",'PRETTY_NAME="Debian GNU/Linux"\nID=debian\nVERSION_CODENAME=stable',"Prints the distribution identification file, when present. Example values are illustrative.","GNU Coreutils cat + os-release specification"],
      ["df -h","Filesystem      Size  Used Avail Use% Mounted on\n/dev/example    120G   48G   66G  43% /","Displays filesystem space. Device names and values here are fictional teaching data.","GNU Coreutils"],
      ["free -h","               total        used        free\nMem:           8.0Gi       2.1Gi       4.8Gi\nSwap:          2.0Gi          0B       2.0Gi","Displays memory and swap. Values here are fictional teaching data.","procps / procps-ng"],
      ["lsblk -f","NAME   FSTYPE LABEL UUID  MOUNTPOINTS\nvda\n└─vda1 ext4         demo  /","Lists block devices and filesystem information. Example device is fictional.","util-linux"],
      ["ip -brief address","lo       UNKNOWN 127.0.0.1/8 ::1/128\neth0     UP      192.0.2.20/24","Displays network interface addresses. The documentation address is illustrative.","iproute2"],
      ["systemctl --failed","UNIT LOAD ACTIVE SUB DESCRIPTION\n0 loaded units listed.","Lists systemd units in a failed state. This is illustrative output.","systemd"],
      ["journalctl -b -p warning..alert","-- Boot journal excerpt (illustrative) --\nNo host journal is accessed by this training panel.","Shows current-boot journal entries at warning severity or higher.","systemd"],
      ["apt search godot","Sorting... Done\nFull Text Search...\ngodot - Free and open-source game engine","Searches package metadata. Availability depends on distribution repositories.","Debian APT"]
    ];
    const list=wrap.querySelector(".terminal-command-list"),cmd=wrap.querySelector("#terminal-command"),out=wrap.querySelector("#terminal-output"),meta=wrap.querySelector("#terminal-meta");
    const render=(i)=>{const c=commands[i];cmd.textContent=c[0];out.textContent=c[1];meta.textContent=c[2]+"  ·  "+c[3];list.querySelectorAll("button").forEach((b,j)=>b.classList.toggle("selected",j===i));};
    commands.forEach((c,i)=>{const b=document.createElement("button");b.textContent=c[0];b.addEventListener("click",()=>{render(i);playSfx("click");});list.append(b);});
    render(0);wrap.querySelector(".terminal-close").addEventListener("click",()=>wrap.remove());
  }

  function setupEvents(){
    $("start-btn").addEventListener("click",()=>startGame(false));
    $("continue-btn").addEventListener("click",()=>startGame(true));
    $("scene-preview-btn").addEventListener("click",startScenePreview);
    $("preview-exit-btn").addEventListener("click",()=>{
      state.auto=false;state.skip=false;clearTimeout(state.textTimer);stopMusic();
      goToStart();playSfx("success");
    });
    $("preview-record-times-btn").addEventListener("click",()=>{
      if(!state.previewOnly||state.line!==5)return;
      state.previewEvidenceInspected=true;updateUI();playSfx("success");
      showToast("The two displayed times are recorded. The clip's origin remains unknown.");
    });
    $("next-btn").addEventListener("click",()=>advance());$("next-mini").addEventListener("click",()=>advance());
    $("dialogue-panel").addEventListener("click",(e)=>{if(e.target.closest("button")||e.target.closest(".choice-list"))return;advance();});
    $("auto-btn").addEventListener("click",toggleAuto);$("skip-btn").addEventListener("click",toggleSkip);
    $("history-btn").addEventListener("click",renderBacklog);$("backlog-btn").addEventListener("click",renderBacklog);
    $("save-btn").addEventListener("click",()=>{saveProgressQuietly();showToast("Progress saved locally in this browser.");playSfx("success");});
    $("settings-btn").addEventListener("click",()=>openModal("settings-modal"));
    $("credits-btn").addEventListener("click",()=>openModal("credits-modal"));
    $("linux-card-close").addEventListener("click",()=>$("linux-card").classList.add("hidden"));
    document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
    document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.add("hidden");}));
    $("music-toggle").addEventListener("change",e=>{settings.music=e.target.checked;saveSettings();if(settings.music){startAudio();startMusic();}else stopMusic();});
    $("sfx-toggle").addEventListener("change",e=>{settings.sfx=e.target.checked;saveSettings();});
    $("voice-toggle").addEventListener("change",e=>{
      settings.voice=e.target.checked;saveSettings();
      if(settings.voice&&state.previewOnly)playDialogueVoice(currentDialogueLine(),true);
      else stopVoice("VOICE OFF");
    });
    $("voice-volume").addEventListener("input",e=>{
      settings.voiceVolume=Math.max(0,Math.min(1,Number(e.target.value)/100));
      if(voiceGain)voiceGain.gain.value=settings.voiceVolume;saveSettings();
    });
    $("voice-speed").addEventListener("input",e=>{
      settings.voiceSpeed=Math.max(0.75,Math.min(1.35,Number(e.target.value)/100));saveSettings();
    });
    $("voice-replay-btn").addEventListener("click",()=>{if(state.previewOnly)playDialogueVoice(currentDialogueLine(),true);});
    $("voice-stop-btn").addEventListener("click",()=>stopVoice("VOICE STOPPED"));
    $("text-speed").addEventListener("change",e=>{settings.speed=e.target.value;saveSettings();});
    $("motion-toggle").addEventListener("change",e=>{settings.reducedMotion=e.target.checked;saveSettings();});
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"){document.querySelectorAll(".modal").forEach(m=>m.classList.add("hidden"));$("history-panel").classList.add("hidden");return;}
      if(["Enter"," "].includes(e.key) && !e.target.matches("button,select,input,textarea")){e.preventDefault();advance();}
      if(e.key==="ArrowRight" && !state.choicePending)advance();
    });
    try { $("continue-btn").hidden=!localStorage.getItem("idol-penguin-save"); } catch (_) { $("continue-btn").hidden=true; }
  }

  function init(){
    window.IDOL_GAME_AUDIO_STATE=()=>({
      lineId:activeVoiceLineId,
      hasPlayedEvent:voicePlayedEvent,
      playing:!!voiceSource,
      currentTime:audioContext&&voiceSource?Math.max(0,audioContext.currentTime-voiceStartedAt):0,
      duration:voiceDuration,
      audioContextState:audioContext?.state||"unavailable",
      status:$("voice-status")?.textContent||"",
      synthesisCount:ttsSynthesisCount,
      engineCount:piperEngines.size,
      generatedPcmInMemory:!!activeVoiceEntry,
      mouthFrames:activeVoiceEntry?.mouth?.length||0,
      ttsDiagnostics:window.IDOL_PIPER_DEBUG||null
    });
    loadSettings();initThree();setupEvents();arrangeCharacters(["shila"],null);updateUI();
    $("chapter-label").textContent="PROLOGUE";
    if(!previewChapter)$("scene-preview-btn").disabled=true;
    window.addEventListener("error",e=>{if(e.message)console.warn("IDOL PINGUIN runtime:",e.message);});
  }
  init();
})();