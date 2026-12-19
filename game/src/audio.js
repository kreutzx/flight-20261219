// audio.js — procedural sound, no files: engine hum tied to throttle,
// wind rush tied to airspeed, chime on objective, thud on hard landing,
// stall horn. Starts on first key/click (browser autoplay rules).
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx;
      this.engine = c.createOscillator(); this.engine.type = 'sawtooth'; this.engine.frequency.value = 55;
      this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      this.engine.connect(lp).connect(this.engineGain).connect(c.destination); this.engine.start();
      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.wind = c.createBufferSource(); this.wind.buffer = buf; this.wind.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800;
      this.windGain = c.createGain(); this.windGain.gain.value = 0;
      this.wind.connect(bp).connect(this.windGain).connect(c.destination); this.wind.start();
    } catch { this.ctx = null; }
  }
  update(plane) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(48 + plane.throttle * 96 + plane.knots * 0.22, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.015 + plane.throttle * 0.05, t, 0.1);
    this.windGain.gain.setTargetAtTime(this.muted ? 0 : Math.min(0.09, plane.knots / 2400), t, 0.15);
  }
  blip(freq, dur = 0.16, type = 'sine', gain = 0.12) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  objective() { this.blip(880, 0.14); setTimeout(() => this.blip(1318, 0.2), 90); }
  medal() { [659, 880, 1108, 1318].forEach((f, i) => setTimeout(() => this.blip(f, 0.24), i * 110)); }
  thud() { this.blip(64, 0.32, 'triangle', 0.3); }
  horn() { this.blip(392, 0.2, 'square', 0.05); }
  toggle() { this.muted = !this.muted; if (!this.muted) this.ensure(); return this.muted; }
}
