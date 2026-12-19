const MIDI = midi => 440 * Math.pow(2, (midi - 69) / 12);

export class MenuMusic {
  constructor(onStatus = () => {}) {
    this.onStatus = onStatus;
    this.context = null;
    this.master = null;
    this.music = null;
    this.reverb = null;
    this.started = false;
    this.muted = false;
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
    this.stepSeconds = 60 / 112 / 2;
    this.noise = null;
    this.boundUnlock = (event) => {
      if (event?.target?.closest?.("#music-toggle")) return;
      void this.unlock();
    };
  }

  createAudioGraph() {
    if (this.context) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio is not supported by this browser.");
    const ctx = new AudioContextClass();
    const master = ctx.createGain();
    const music = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    const convolver = ctx.createConvolver();
    const wet = ctx.createGain();
    const dry = ctx.createGain();

    master.gain.value = 0.82;
    music.gain.value = 0.64;
    dry.gain.value = 0.82;
    wet.gain.value = 0.22;
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.24;

    const impulseLength = Math.floor(ctx.sampleRate * 2.3);
    const impulse = ctx.createBuffer(2, impulseLength, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < impulseLength; i++) {
        const decay = Math.pow(1 - i / impulseLength, 3.1);
        data[i] = (Math.random() * 2 - 1) * decay * 0.42;
      }
    }
    convolver.buffer = impulse;

    music.connect(dry);
    dry.connect(master);
    music.connect(convolver);
    convolver.connect(wet);
    wet.connect(master);
    master.connect(compressor);
    compressor.connect(ctx.destination);

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const noiseData = noise.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

    this.context = ctx;
    this.master = master;
    this.music = music;
    this.reverb = convolver;
    this.noise = noise;
  }

  envelope(gain, time, attack, decay, peak) {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + Math.max(0.005, attack));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + Math.max(0.02, decay));
  }

  tone(frequency, time, duration, options = {}) {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = options.type || "triangle";
    osc.frequency.setValueAtTime(frequency, time);
    if (options.detune) osc.detune.setValueAtTime(options.detune, time);
    filter.type = options.filter || "lowpass";
    filter.frequency.setValueAtTime(options.cutoff || 4800, time);
    filter.Q.value = options.q || 0.45;
    this.envelope(gain, time, options.attack || 0.012, duration, options.volume || 0.08);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    osc.start(time);
    osc.stop(time + duration + (options.release || 0.08));
  }

  pad(chord, time) {
    chord.forEach((midi, index) => {
      this.tone(MIDI(midi), time, 1.65, { type: "sawtooth", volume: 0.025, attack: 0.34, cutoff: 1250, detune: index % 2 ? -5 : 5, release: 0.5 });
      this.tone(MIDI(midi + 12), time, 1.35, { type: "triangle", volume: 0.012, attack: 0.38, cutoff: 1900, release: 0.4 });
    });
  }

  pluck(midi, time) {
    this.tone(MIDI(midi), time, 0.23, { type: "triangle", volume: 0.055, attack: 0.004, cutoff: 5600, release: 0.06 });
    this.tone(MIDI(midi + 12), time + 0.002, 0.12, { type: "sine", volume: 0.014, attack: 0.003, cutoff: 7200, release: 0.03 });
  }

  bass(midi, time) {
    this.tone(MIDI(midi), time, 0.32, { type: "triangle", volume: 0.105, attack: 0.014, cutoff: 430, q: 0.7, release: 0.08 });
  }

  lead(midi, time) {
    this.tone(MIDI(midi), time, 0.34, { type: "triangle", volume: 0.052, attack: 0.018, cutoff: 3400, release: 0.12 });
    this.tone(MIDI(midi + 12), time, 0.23, { type: "sine", volume: 0.012, attack: 0.025, cutoff: 5200, release: 0.08 });
  }

  kick(time) {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(142, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.34, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.music);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  snare(time) {
    const ctx = this.context;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = 1850;
    filter.Q.value = 0.75;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.105, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    source.start(time);
    source.stop(time + 0.19);
    this.tone(MIDI(48), time, 0.065, { type: "sine", volume: 0.038, attack: 0.004, cutoff: 700 });
  }

  hat(time, open = false) {
    const ctx = this.context;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "highpass";
    filter.frequency.value = open ? 7200 : 8900;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(open ? 0.024 : 0.013, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + (open ? 0.13 : 0.045));
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    source.start(time);
    source.stop(time + (open ? 0.14 : 0.05));
  }

  scheduleStep(step, time) {
    const chords = [
      { bass: 38, notes: [62, 66, 69, 73] }, // Dmaj7
      { bass: 33, notes: [57, 61, 64, 69] }, // A
      { bass: 35, notes: [59, 62, 66, 69] }, // Bm7
      { bass: 31, notes: [55, 59, 62, 66] }, // G
      { bass: 38, notes: [62, 66, 69, 74] },
      { bass: 33, notes: [57, 61, 64, 69] },
      { bass: 31, notes: [55, 59, 62, 66] },
      { bass: 33, notes: [57, 61, 64, 69] },
      { bass: 35, notes: [59, 62, 66, 69] },
      { bass: 30, notes: [54, 57, 61, 66] }, // F#m
      { bass: 31, notes: [55, 59, 62, 66] },
      { bass: 38, notes: [62, 66, 69, 73] },
      { bass: 40, notes: [64, 67, 71, 74] }, // Em7
      { bass: 31, notes: [55, 59, 62, 66] },
      { bass: 33, notes: [57, 61, 64, 69] },
      { bass: 33, notes: [57, 61, 64, 69] }
    ];
    const melody = [
      [74, null, 78, null, 81, 78, 76, null],
      [73, null, 76, 78, 81, null, 78, null],
      [78, null, 81, null, 85, 83, 81, null],
      [79, null, 78, null, 74, null, 71, null],
      [74, null, 78, null, 81, 83, 85, null],
      [85, null, 83, null, 81, 78, 76, null],
      [79, null, 78, null, 74, 76, 79, null],
      [81, null, 78, null, 76, null, 73, null],
      [78, null, 81, null, 83, 85, 86, null],
      [85, null, 83, null, 81, null, 78, null],
      [79, null, 83, null, 86, 83, 81, null],
      [78, null, 76, null, 74, null, 78, null],
      [76, null, 79, null, 83, null, 81, null],
      [79, null, 83, null, 86, 85, 83, null],
      [81, null, 78, null, 76, null, 73, null],
      [81, null, 85, null, 83, 81, 78, null]
    ];
    const bar = Math.floor(step / 8) % chords.length;
    const beat = step % 8;
    const chord = chords[bar];

    if (beat === 0) this.pad(chord.notes, time);
    const arpeggio = [0, 2, 1, 2, 3, 2, 1, 2];
    this.pluck(chord.notes[arpeggio[beat]] + 12, time);
    if (beat === 0 || beat === 4) this.bass(chord.bass + (beat === 4 ? 7 : 0), time);
    if (beat === 0 || beat === 4) this.kick(time);
    if (beat === 2 || beat === 6) this.snare(time);
    this.hat(time, beat === 6);
    if (melody[bar][beat] !== null) this.lead(melody[bar][beat], time);
  }

  startScheduler() {
    if (this.started) return;
    this.started = true;
    this.step = 0;
    this.nextTime = this.context.currentTime + 0.08;
    const loop = () => {
      if (!this.context || this.context.state !== "running") {
        this.started = false;
        this.onStatus("♪ AUDIO PAUSED");
        return;
      }
      const horizon = this.context.currentTime + 0.18;
      while (this.nextTime < horizon) {
        this.scheduleStep(this.step, this.nextTime);
        this.nextTime += this.stepSeconds;
        this.step = (this.step + 1) % (16 * 8);
      }
      this.timer = window.setTimeout(loop, 25);
    };
    loop();
    this.onStatus(this.muted ? "♪ MUSIC MUTED" : "♪ ORIGINAL BGM ON");
  }

  async unlock() {
    try {
      this.createAudioGraph();
      if (this.context.state !== "running") await this.context.resume();
      if (this.context.state === "running") this.startScheduler();
      return this.context.state === "running";
    } catch (error) {
      this.onStatus("♪ AUDIO UNAVAILABLE");
      console.warn("Menu music could not start:", error);
      return false;
    }
  }

  async init() {
    try {
      this.createAudioGraph();
      await this.context.resume();
      if (this.context.state === "running") {
        this.startScheduler();
      } else {
        this.onStatus("♪ BGM READY · CLICK TO START");
      }
    } catch (error) {
      this.onStatus("♪ BGM READY · CLICK TO START");
      console.info("Browser autoplay policy requires a user gesture:", error);
    }
    document.addEventListener("pointerdown", this.boundUnlock, { passive: true });
    document.addEventListener("keydown", this.boundUnlock);
  }

  async toggle() {
    if (!this.started) {
      const ready = await this.unlock();
      if (!ready) return false;
      this.muted = false;
      this.music.gain.setTargetAtTime(0.64, this.context.currentTime, 0.08);
      this.onStatus("♪ ORIGINAL BGM ON");
      return true;
    }
    this.muted = !this.muted;
    if (this.music && this.context.state === "running") {
      const now = this.context.currentTime;
      this.music.gain.cancelScheduledValues(now);
      this.music.gain.setTargetAtTime(this.muted ? 0 : 0.64, now, 0.08);
    }
    this.onStatus(this.muted ? "♪ MUSIC MUTED" : "♪ ORIGINAL BGM ON");
    return !this.muted;
  }

  destroy() {
    if (this.timer) clearTimeout(this.timer);
    if (this.context && this.context.state !== "closed") this.context.close();
  }
}
