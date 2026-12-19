export class MenuMusic {
  constructor(onStatus = () => {}) {
    this.onStatus = onStatus;
    this.audio = new Audio("./audio/berry-soda-loading-loop.ogg");
    this.audio.loop = true;
    this.audio.preload = "auto";
    this.audio.volume = 0.46;
    this.muted = false;
    this.started = false;
    this.boundUnlock = event => {
      if (event?.target?.closest?.("#music-toggle")) return;
      void this.play();
    };
    this.audio.addEventListener("playing", () => {
      this.started = true;
      this.onStatus(this.muted ? "♪ MUSIC MUTED" : "♪ KOMPUTEK THEME");
      document.removeEventListener("pointerdown", this.boundUnlock);
      document.removeEventListener("keydown", this.boundUnlock);
    });
    this.audio.addEventListener("pause", () => {
      if (!this.muted) this.onStatus("♪ MUSIC PAUSED");
    });
    this.audio.addEventListener("error", () => {
      this.onStatus("♪ MUSIC FILE ERROR");
      console.error("The local Berry Soda Loading OGG could not be decoded.", this.audio.error);
    });
  }

  async play() {
    if (!this.audio) return false;
    try {
      this.audio.muted = this.muted;
      await this.audio.play();
      this.started = true;
      this.onStatus(this.muted ? "♪ MUSIC MUTED" : "♪ KOMPUTEK THEME");
      return true;
    } catch (error) {
      this.onStatus("♪ CLICK TO START MUSIC");
      if (error?.name !== "NotAllowedError") console.warn("Background music failed to start:", error);
      return false;
    }
  }

  async init() {
    this.onStatus("♪ KOMPUTEK THEME · CC0");
    this.audio.load();
    const started = await this.play();
    if (!started) {
      document.addEventListener("pointerdown", this.boundUnlock, { passive: true });
      document.addEventListener("keydown", this.boundUnlock);
    }
  }

  async toggle() {
    if (!this.audio) return false;
    if (this.audio.paused) {
      this.muted = false;
      this.audio.muted = false;
      return this.play();
    }
    this.muted = !this.muted;
    this.audio.muted = this.muted;
    this.onStatus(this.muted ? "♪ MUSIC MUTED" : "♪ KOMPUTEK THEME");
    return !this.muted;
  }

  destroy() {
    document.removeEventListener("pointerdown", this.boundUnlock);
    document.removeEventListener("keydown", this.boundUnlock);
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
    }
    this.audio = null;
  }
}
