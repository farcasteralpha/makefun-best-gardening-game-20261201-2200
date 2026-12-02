// Taman Musim — audio: every sound is synthesized with WebAudio, no files.
// A tiny helper builds short tones and a filtered noise burst for water.
export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, freq) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  plant() { this.tone(180, 0.12, 'sine', 0.22, 0, 90); this.noise(0.08, 0.08, 900); }
  water() { this.noise(0.35, 0.16, 1600); this.tone(620, 0.3, 'sine', 0.06, 0, 300); }
  harvest() { this.tone(523, 0.1, 'triangle', 0.2); this.tone(659, 0.1, 'triangle', 0.2, 0.09); this.tone(784, 0.16, 'triangle', 0.22, 0.18); }
  coin() { this.tone(988, 0.09, 'square', 0.07); this.tone(1319, 0.14, 'square', 0.07, 0.07); }
  error() { this.tone(140, 0.18, 'sawtooth', 0.12, 0, 90); }
  pest() { this.tone(880, 0.08, 'square', 0.08, 0, 440); this.tone(880, 0.08, 'square', 0.08, 0.1, 440); }
  day() { this.tone(392, 0.14, 'triangle', 0.18); this.tone(523, 0.14, 'triangle', 0.18, 0.12); this.tone(659, 0.22, 'triangle', 0.18, 0.24); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.2, i * 0.13)); }
  click() { this.tone(700, 0.05, 'sine', 0.1); }
}
