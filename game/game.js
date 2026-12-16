/* IDOL PINGUIN — offline 3D visual novel runtime.
 * Original meshes, scenes, dialogue presentation and procedural music.
 * Three.js is vendored separately by the offline package builder (MIT).
 * This runtime never performs network requests or executes host commands.
 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defaultSettings = { music: true, sfx: true, speed: "normal", reducedMotion: !!reduceMotion };
  let settings = { ...defaultSettings };
  let state = {
    chapter: 0, line: 0, backlog: [], flags: {}, choicePending: false, ended: false, started: false,
    auto: false, skip: false, textTimer: null, audioStarted: false
  };
  let audioContext = null, musicTimer = null, musicStep = 0, lastSound = 0;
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
  // Exactly one complete, replayable chapter for the demo branch.
  // The 24-page source script remains preserved as source material.
  const chapters = [
    {
      title:"THE MESSAGE AT 08:13",
      location:"KOMPUTEK SCHOOL COURTYARD",
      time:"MONDAY · 08:13 AM",
      set:"courtyard",
      cast:["shila","handoko","penguin"],
      scenes:[
        {at:0,title:"THE MORNING REHEARSAL",location:"KOMPUTEK SCHOOL COURTYARD",time:"MONDAY · 08:13 AM",set:"courtyard",cast:["shila","handoko","penguin"]},
        {at:8,title:"A QUIET PLACE TO TALK",location:"COURTYARD GARDEN",time:"MONDAY · 08:19 AM",set:"courtyard",cast:["shila","realsifo","silvia","handoko"]},
        {at:17,title:"CHECK THE FACTS",location:"KOMPUTEK COMPUTER LAB",time:"MONDAY · 08:34 AM",set:"lab",cast:["shila","realsifo","silvia","handoko"]},
        {at:26,title:"A PROMISE TO SHARE SAFELY",location:"SCHOOL AUDITORIUM",time:"MONDAY · 02:10 PM",set:"auditorium",cast:["shila","realsifo","silvia","handoko","penguin"]}
      ],
      lines:[
        ["Narrator","Monday morning at Komputek School. The auditorium is being prepared for the student showcase, and Shila is rehearsing one last time."],
        ["Shila","Mic check. Camera ready. And the penguin mascot is definitely stealing the show.","happy"],
        ["Handoko","I heard that. Idol Penguin has a very strict no-autographs-before-lunch policy."],
        ["Narrator","Shila's phone vibrates. A security notification appears above a message from an account she does not recognize."],
        ["Phone","A sign-in attempt to your account was blocked.","worried"],
        ["Shila","That wasn't me. And this account just sent me a photo I never sent to them.","worried"],
        ["Unknown account","Nice view outside your classroom. Still at Komputek?"],
        ["Shila","How do they know where I am? I feel like someone is watching me.","worried"],
        ["Narrator","The message includes a link and a cropped image from one of Shila's public posts. She does not open the link."],
        ["Realsifo","Good call. Don't reply, don't open that link, and don't forward the message to a group chat."],
        ["Silvia","Keep the message details privately. Note the time and preserve the original notification without exposing it to more people."],
        ["Shila","I'm scared they might share something personal. I don't know what to do first.","worried"],
        ["Realsifo","You don't have to decide alone. We can ask a trusted school staff member to help us handle this safely."],
        ["Shila","Thank you. I want someone I trust with me.","relieved"],
        ["Silvia","We'll stick to what we know. A blocked sign-in is not proof that anyone got into the account."],
        ["Handoko","And we are not going to play detective or accuse somebody based on a weird message."],
        ["Shila","Okay. Let's check the account using its official settings, not the link in that message.","focused"],
        ["Narrator","In the computer lab, Realsifo types the service's known address directly. Silvia sits beside Shila while Handoko writes a checklist."],
        ["Realsifo","The activity page shows a blocked attempt and no unfamiliar successful session in the recent list."],
        ["Silvia","That is useful evidence, but it still doesn't tell us who sent the message or how they found the photo."],
        ["Shila","I did post a rehearsal picture yesterday. I added the school location sticker without thinking."],
        ["Silvia","That public detail may have revealed more than you intended. We should remove location tags and limit who can see future posts."],
        ["Realsifo","Let's secure the account: change any reused password to a long, unique one, enable two-step verification, review sessions, and revoke apps you no longer use."],
        ["Handoko","Penguin checklist: no reused passwords, no mystery links, and no location sticker on public posts."],
        ["Shila","And if the messages keep coming?","curious"],
        ["Silvia","Save each message privately, block and report the account, and tell a trusted adult or the school's safeguarding contact. Get urgent local help if anyone is in immediate danger."],
        ["Narrator","By afternoon, the rehearsal lights glow over the auditorium. Shila has taken the first steps and decides to turn the lesson into something useful."],
        ["Shila","I want to explain what I learned without showing anyone the private messages, the photo, or my location.","happy"],
        ["Realsifo","A clear guide can help people pause before they click a suspicious link or share too much."],
        ["Silvia","Keep it practical. No names, no screenshots, and no claims about who was responsible."],
        ["Handoko","The headline is ready: PAUSE. CHECK. PROTECT. I made the penguin a tiny clipboard."],
        ["Shila","How should we share the advice with our school?","curious"],
        ["Shila","I don't need to identify the sender to protect my accounts, ask for help, and choose what I share.","relieved"],
        ["Everyone","PAUSE. CHECK. PROTECT!","happy"],
        ["Narrator","Shila's privacy incident is not solved by a dramatic guess. She has preserved the evidence, used official security settings, asked for support, and kept other people's information private."]
      ],
      choices:[
        {
          id:"trusted-support",at:12,prompt:"What should Shila do before checking the account?",
          options:[
            {label:"Ask the school counselor to join",detail:"Bring in a trusted adult straight away.",flag:"adult-support",reply:"Let's ask Ms. Amina to sit with us. I don't want to handle a threatening message alone."},
            {label:"Have her friends stay beside her",detail:"Keep trusted friends close while asking for help.",flag:"friend-support",reply:"Please stay with me while I tell Ms. Amina. I feel safer with people I trust beside me."}
          ]
        },
        {
          id:"sharing-plan",at:31,prompt:"How should the friends share what they learned?",
          options:[
            {label:"Publish an anonymous safety checklist",detail:"A short guide with no screenshots or personal details.",flag:"public-checklist",reply:"Let's publish a short checklist. No screenshots, names, account details, or location information."},
            {label:"Host a small privacy workshop",detail:"A quieter session where classmates can ask questions.",flag:"small-workshop",reply:"Let's start with a small workshop where classmates can ask questions safely and privately."}
          ]
        }
      ],
      endings:{
        "public-checklist":"ENDING · THE OPEN CHECKLIST — The anonymous PAUSE. CHECK. PROTECT. guide is placed on the school noticeboard. Students can use it without seeing Shila's private messages or knowing who contacted her.",
        "small-workshop":"ENDING · THE QUIET WORKSHOP — The friends host a small session with a trusted staff member. Classmates learn how to check account activity and ask for help without exposing anyone's private information."
      }
    }
  ];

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
  }

  function initThree() {
    const canvas = $("world");
    if (!window.THREE) { fallbackMode = true; canvas.style.display = "none"; $("stage").style.background = "linear-gradient(135deg,#263c59,#e5bdaf 65%,#e4d8bd)"; return; }
    try {
      world = new THREE.Scene();
      world.background = new THREE.Color(0xb3c8d5);
      world.fog = new THREE.Fog(0xb3c8d5, 13, 31);
      camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
      camera.position.set(0, 2.8, 10.8); camera.lookAt(0, 1.35, 0);
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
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
    const groundColors={courtyard:0x9db59c,classroom:0xb7aa98,lab:0x9fa9b0,home:0x987e70,studio:0x33394c,workshop:0xb8a99a,auditorium:0x625c78,booth:0x8eaaa3,rooftop:0x626c83};
    const skyColors={courtyard:0xb9d8e8,classroom:0xc3c4c9,lab:0x8495a9,home:0x43506b,studio:0x303b54,workshop:0x9caab4,auditorium:0x39435e,booth:0xa8c9c0,rooftop:0xf0a783};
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
        m.mouth.scale.x+=(expr.mouth-m.mouth.scale.x)*.09;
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
  function startMusic() {
    if(!audioContext||musicTimer)return;
    const progressions=[[196,246.94,293.66],[174.61,220,261.63],[146.83,185,220],[164.81,207.65,246.94]];
    const bpm=86,beat=60/bpm;
    const tick=()=>{
      if(!settings.music||!audioContext)return;
      const chord=progressions[Math.floor(musicStep/8)%progressions.length];
      const offset=(musicStep%8)*beat;
      chord.forEach((f,i)=>tone(f*(i===2?2:1),beat*3.5,"sine",.009,0));
      const motif=[392,440,493.88,587.33,493.88,440,392,329.63];
      tone(motif[musicStep%motif.length],.55,"triangle",.012,0);
      musicStep++;
    };
    tick();musicTimer=setInterval(tick,beat*1000);
  }
  function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}}
  function playSfx(kind="click") {
    if(!settings.sfx)return;
    const now=Date.now();if(now-lastSound<70)return;lastSound=now;
    const files=window.IDOL_ASSET_INDEX&&window.IDOL_ASSET_INDEX.audioFiles||[];
    let regex=kind==="success"?/(success|confirm|complete|accept)/i:kind==="back"?/(back|cancel|close)/i:/(click|select|tap|switch|button)/i;
    const choice=files.find(f=>regex.test(f))||files.find(f=>/\.ogg$/i.test(f));
    if(choice){const a=new Audio("assets/audio/sfx/"+choice);a.volume=kind==="success"?.38:.24;a.play().catch(()=>{});}
    else if(audioContext){tone(kind==="success"?660:kind==="back"?260:420,.08,"triangle",.03);}
  }

  function currentChapter(){return chapters[0];}
  function currentScene(){
    const scenes=currentChapter().scenes||[];
    let active=scenes[0]||currentChapter();
    scenes.forEach(scene=>{if(scene.at<=state.line)active=scene;});
    return active;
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
    model.expressionTarget=poses[mood]||poses.neutral;
  }
  function updateUI() {
    const c=currentChapter(),scene=currentScene(),line=c.lines[Math.min(state.line,c.lines.length-1)];
    $("chapter-label").textContent="CHAPTER 01 · "+c.title;
    $("scene-location").textContent=scene.location;
    $("scene-time").textContent=scene.time;
    $("scene-tag").textContent=scene.title;
    $("speaker-label").textContent=line[0].toUpperCase();
    $("line-count").textContent="LINE "+String(state.line+1).padStart(2,"0")+" / "+String(c.lines.length).padStart(2,"0");
    $("dialogue-text").textContent=line[1];
    $("screen-reader-live").textContent=line[0]+": "+line[1];
    $("story-progress").style.width=((state.line+1)/c.lines.length*100)+"%";
    $("linux-lab-btn").classList.add("hidden");
    $("dialogue-hint").textContent=state.auto?"AUTO MODE · CLICK TO PAUSE":state.skip?"SKIPPING READ LINES · CLICK TO STOP":"CLICK THE STORY OR PRESS ENTER TO CONTINUE";
    const name=line[0].toLowerCase();
    const speakerId=name.includes("shila")?"shila":name.includes("realsifo")?"realsifo":name.includes("silvia")?"silvia":name.includes("handoko")?"handoko":name.includes("penguin")?"penguin":null;
    Object.entries(characterGroups).forEach(([id,m])=>{
      const speaking=id===speakerId;
      m.root.userData.targetScale=speaking?1.055:1;
      applyExpression(m,speaking?(line[2]||"neutral"):"neutral");
      if(speaking)targetCameraX=m.root.position.x*.22;
    });
    cameraTargetY=line[2]==="worried"?1.55:1.35;
    $("linux-card").classList.add("hidden");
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
    state.choicePending=true;
    state.auto=false;state.skip=false;
    $("auto-btn").setAttribute("aria-pressed","false");
    $("skip-btn").classList.remove("active");
    $("choice-list").innerHTML="";
    $("choice-list").classList.remove("hidden");
    $("dialogue-hint").textContent=choice.prompt;
    $("next-btn").classList.add("hidden");
    choice.options.forEach(opt=>{
      const b=document.createElement("button");b.className="choice-btn";
      const t=document.createElement("span");t.textContent=opt.label;
      const sm=document.createElement("small");sm.textContent=opt.detail;
      b.append(t,sm);
      b.addEventListener("click",()=>{
        state.flags[choice.id]=opt.flag;
        state.flags["choice:"+choice.id]=true;
        state.choicePending=false;
        $("choice-list").classList.add("hidden");
        $("next-btn").classList.remove("hidden");
        const line=["Shila",opt.reply||"I'll take that step with my friends.","relieved"];
        appendBacklog(line);
        $("speaker-label").textContent=line[0].toUpperCase();
        $("dialogue-text").textContent=line[1];
        $("screen-reader-live").textContent=line[0]+": "+line[1];
        $("dialogue-hint").textContent="CHOICE SAVED · CONTINUE THE CHAPTER";
        Object.values(characterGroups).forEach(m=>{m.root.userData.targetScale=m.id==="shila"?1.055:1;});
        applyExpression(characterGroups.shila,"relieved");
        playSfx("success");showToast("Choice saved to this chapter's local journal.");
        saveProgressQuietly();
      });
      $("choice-list").append(b);
    });
  }
  function nextLine() {
    if(state.choicePending || state.ended)return;
    const c=currentChapter();
    const pending=(c.choices||[]).find(choice=>choice.at===state.line&&!state.flags["choice:"+choice.id]);
    if(pending){showChoice(pending);return;}
    if(state.line<c.lines.length-1){
      appendBacklog(c.lines[state.line]);
      state.line++;
      const scene=currentScene();
      if((c.scenes||[]).some(item=>item.at===state.line)){
        buildStage(scene.set);
        arrangeCharacters(scene.cast,null);
        playSfx("success");
      }else playSfx("click");
      updateUI();
      return;
    }
    appendBacklog(c.lines[state.line]);
    showEnding();
  }
  function showEnding() {
    const c=currentChapter();
    const ending=c.endings[state.flags["sharing-plan"]]||"ENDING · A SAFER TOMORROW — Shila and her friends leave the stage with a practical plan and a promise to look after one another.";
    $("chapter-label").textContent="CHAPTER 01 · COMPLETE";
    $("speaker-label").textContent="IDOL PENGUIN";
    $("dialogue-text").textContent=ending+"  Thank you for playing this one-chapter story.";
    $("screen-reader-live").textContent=ending;
    $("line-count").textContent=String(c.lines.length).padStart(2,"0")+" / "+String(c.lines.length).padStart(2,"0")+" · COMPLETE";
    $("story-progress").style.width="100%";
    $("dialogue-hint").textContent="ONE CHAPTER COMPLETE · YOUR CHOICES ARE SAVED LOCALLY";
    $("choice-list").classList.add("hidden");
    $("next-btn").classList.remove("hidden");
    $("next-btn").textContent="PLAY CHAPTER AGAIN ↻";
    state.ended=true;
    state.auto=false;state.skip=false;
    $("auto-btn").setAttribute("aria-pressed","false");
    stopMusic();playSfx("success");
    saveProgressQuietly();
  }
  function goToStart() {
    $("start-screen").classList.remove("hidden");
    state.chapter=0;state.line=0;state.backlog=[];state.flags={};
    state.choicePending=false;state.ended=false;state.started=false;state.auto=false;state.skip=false;
    $("choice-list").classList.add("hidden");
    $("next-btn").textContent="NEXT →";
    const scene=currentScene();
    buildStage(scene.set);arrangeCharacters(scene.cast,null);updateUI();
  }
  function startGame(continueGame=false) {
    startAudio();$("start-screen").classList.add("hidden");
    state.started=true;
    if(continueGame)loadProgress();
    else {
      state.chapter=0;state.line=0;state.backlog=[];state.flags={};
      state.ended=false;state.choicePending=false;
    }
    const scene=currentScene();
    buildStage(scene.set);arrangeCharacters(scene.cast,null);
    $("scene-tag").textContent=scene.title;
    $("next-btn").textContent="NEXT →";
    updateUI();
    if(state.ended)showEnding();
    playSfx("success");
  }
  function saveProgressQuietly() {
    if(!state.started)return;
    try {
      const c=currentChapter();
      const line=state.ended?c.lines.length-1:Math.min(state.line,c.lines.length-1);
      localStorage.setItem("idol-penguin-demo-chapter-save-v1",JSON.stringify({
        version:1,line,backlog:state.backlog,flags:state.flags,ended:state.ended
      }));
      $("save-indicator").textContent="LOCAL SAVE READY";
    } catch (_) { $("save-indicator").textContent="SESSION ONLY"; }
  }
  function loadProgress() {
    try {
      const data=JSON.parse(localStorage.getItem("idol-penguin-demo-chapter-save-v1")||"null");
      if(data && data.version===1 && Number.isInteger(data.line)){
        const c=currentChapter();
        state.ended=!!data.ended;
        state.chapter=0;
        state.line=state.ended?c.lines.length-1:Math.max(0,Math.min(data.line,c.lines.length-1));
        state.backlog=Array.isArray(data.backlog)?data.backlog:[];
        state.flags=data.flags&&typeof data.flags==="object"?data.flags:{};
        state.choicePending=false;
        showToast("Your Chapter 01 progress was restored.");
        return true;
      }
    }catch(_){}
    showToast("No saved Chapter 01 progress was found in this browser.");
    return false;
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
    if(state.ended){stopMusic();goToStart();playSfx("success");return;}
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
    $("text-speed").addEventListener("change",e=>{settings.speed=e.target.value;saveSettings();});
    $("motion-toggle").addEventListener("change",e=>{settings.reducedMotion=e.target.checked;saveSettings();});
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"){document.querySelectorAll(".modal").forEach(m=>m.classList.add("hidden"));$("history-panel").classList.add("hidden");return;}
      if(["Enter"," "].includes(e.key) && !e.target.matches("button,select,input,textarea")){e.preventDefault();advance();}
      if(e.key==="ArrowRight" && !state.choicePending)advance();
    });
    try { $("continue-btn").hidden=!localStorage.getItem("idol-penguin-demo-chapter-save-v1"); } catch (_) { $("continue-btn").hidden=true; }
  }

  function init(){
    loadSettings();initThree();setupEvents();arrangeCharacters(["shila"],null);updateUI();
    $("chapter-label").textContent="CHAPTER 01 · THE SIGNAL";
    window.addEventListener("error",e=>{if(e.message)console.warn("IDOL PINGUIN runtime:",e.message);});
  }
  init();
})();