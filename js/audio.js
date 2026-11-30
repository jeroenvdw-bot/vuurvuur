const MUTE_KEY = "vuurvuur.muted.v1";

export class AudioEngine {
  constructor(audioBytes) {
    this.bytes = audioBytes;
    this.context = null;
    this.master = null;
    this.buffers = {};
    this.ready = false;
    this.spraySource = null;
    this.sprayGain = null;
    this.sprayFilter = null;
    this.sprayActive = false;
    this.muted = localStorage.getItem(MUTE_KEY) === "1";
    this.noiseBuffer = null;
  }

  async unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.52;
      this.master.connect(this.context.destination);
      this.noiseBuffer = this.createNoiseBuffer();
      this.ready = await this.decodeAll();
    }

    if (this.context.state === "suspended") {
      await this.context.resume().catch(() => {});
    }

    if (this.sprayActive) this.startSpraySound();
    return true;
  }

  async decodeAll() {
    const entries = Object.entries(this.bytes || {});
    const decoded = await Promise.all(
      entries.map(async ([key, bytes]) => {
        try {
          const buffer = await this.context.decodeAudioData(bytes.slice(0));
          return [key, buffer];
        } catch {
          return [key, null];
        }
      })
    );
    for (const [key, buffer] of decoded) {
      if (buffer) this.buffers[key] = buffer;
    }
    return Object.keys(this.buffers).length > 0;
  }

  createNoiseBuffer() {
    const seconds = 1.4;
    const buffer = this.context.createBuffer(
      1,
      Math.floor(this.context.sampleRate * seconds),
      this.context.sampleRate
    );
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last;
    }
    return buffer;
  }

  play(name, volume = 0.4, rate = 1) {
    if (!this.context || this.muted) return;
    const buffer = this.buffers[name];
    if (!buffer) return;

    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;

    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.master);
    source.start();

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
  }

  startSpraySound() {
    if (!this.context || this.muted || !this.noiseBuffer || this.spraySource) return;

    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.7;

    const gain = this.context.createGain();
    gain.gain.value = 0.0001;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    gain.gain.setTargetAtTime(0.115, this.context.currentTime, 0.025);

    this.spraySource = source;
    this.sprayFilter = filter;
    this.sprayGain = gain;
  }

  stopSpraySound() {
    if (!this.context || !this.spraySource) return;
    const source = this.spraySource;
    const gain = this.sprayGain;
    const filter = this.sprayFilter;

    this.spraySource = null;
    this.sprayGain = null;
    this.sprayFilter = null;

    if (gain) {
      gain.gain.setTargetAtTime(0.0001, this.context.currentTime, 0.035);
    }
    if (source) {
      try {
        source.stop(this.context.currentTime + 0.22);
      } catch {
        // already stopped
      }
    }
    setTimeout(() => {
      try { source?.disconnect(); } catch { /* noop */ }
      try { gain?.disconnect(); } catch { /* noop */ }
      try { filter?.disconnect(); } catch { /* noop */ }
    }, 320);
  }

  setSpray(active) {
    this.sprayActive = Boolean(active);
    if (this.sprayActive) {
      this.startSpraySound();
    } else {
      this.stopSpraySound();
    }
  }

  updateSpray(aim) {
    if (!this.sprayFilter || !this.context) return;
    const frequency = 980 + Math.abs(aim) * 520;
    this.sprayFilter.frequency.setTargetAtTime(frequency, this.context.currentTime, 0.08);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.52, this.context.currentTime, 0.02);
    }
    if (this.muted) this.stopSpraySound();
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}
