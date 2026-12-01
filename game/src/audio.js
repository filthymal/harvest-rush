// audio.js — procedural Web Audio synth, structured as a tiny mixing
// graph (audio-design skill): Master <- Music bus, SFX bus, UI bus.
// Repeated effects get small random pitch/volume offsets so they never
// sound stamped out, and big moments duck the music bus briefly.
export const AudioSynth = {
  ctx: null, muted: false, musicOn: false, nextNote: 0, step: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.85; this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 1.0; this.sfxBus.connect(this.master);
      this.startMusic();
    } catch (e) { this.ctx = null; }
  },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  vary(base, spread) { return base * (1 + (Math.random() * 2 - 1) * spread); },
  env(gain, t, peak, dur) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  },
  tone(freqA, freqB, type, dur, vol, delay = 0, bus = null) {
    if (!this.ctx || this.muted) return;
    const t = this.now() + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freqA, t);
    if (freqB !== freqA) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    this.env(g, t, vol, dur);
    o.connect(g); g.connect(bus || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, filterFreq, type = 'lowpass', delay = 0, sweepTo = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.now() + delay, len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = this.ctx.createGain(); this.env(g, t, vol, dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start(t); src.stop(t + dur + 0.05);
  },
  duck(seconds = 0.35) {
    if (!this.ctx || !this.musicBus) return;
    const t = this.now(), g = this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.35, t + 0.03);
    g.linearRampToValueAtTime(0.85, t + seconds);
  },
  thud()    { this.tone(this.vary(130, 0.06), 45, 'sine', 0.14, 0.5); this.noise(0.08, 0.2, 500); },
  pop()     { this.tone(this.vary(540, 0.05), 940, 'square', 0.09, 0.15); },
  splash()  { this.noise(0.28, 0.28, this.vary(1600, 0.1), 'bandpass', 0, 500); this.tone(300, 140, 'sine', 0.2, 0.06); },
  whoosh()  { this.noise(0.18, 0.22, 700, 'bandpass', 0, 2600); },
  bark()    { this.tone(340, 180, 'square', 0.09, 0.2); this.tone(360, 190, 'square', 0.1, 0.2, 0.13); },
  coin()    { this.tone(1318, 1318, 'sine', 0.09, 0.18); this.tone(1760, 1760, 'sine', 0.22, 0.18, 0.07); },
  register(){ this.duck(0.5); this.coin(); this.noise(0.05, 0.12, 3000, 'highpass', 0.02); this.tone(2093, 2093, 'sine', 0.3, 0.13, 0.16); },
  error()   { this.tone(160, 120, 'sawtooth', 0.16, 0.13); },
  buy()     { this.coin(); this.tone(1046, 1568, 'triangle', 0.14, 0.15, 0.05); },
  rooster() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 'triangle', 0.16, 0.17, i * 0.11)); },
  ripe()    { this.tone(1568, 1568, 'sine', 0.12, 0.07); this.tone(2093, 2093, 'sine', 0.16, 0.05, 0.06); },
  harvest(combo) {
    const scale = [523, 587, 659, 784, 880, 1046, 1174, 1318, 1568, 1760];
    const base = scale[Math.max(0, Math.min(combo - 1, scale.length - 1))];
    this.tone(base, base, 'triangle', 0.16, 0.21);
    this.tone(base * 1.5, base * 1.5, 'sine', 0.2, 0.11, 0.05);
  },
  // cozy marimba loop on the music bus: pentatonic melody + soft bass
  startMusic() {
    if (this.musicOn || !this.ctx) return;
    this.musicOn = true;
    const melody = [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 587, 659, 440, 0, 0, 0,
                    523, 0, 659, 784, 880, 0, 784, 659, 587, 0, 659, 587, 523, 0, 0, 0];
    const bass = [131, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0, 98, 0, 0, 0,
                  131, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0, 131, 0, 0, 0];
    const stepDur = 60 / 112 / 2;
    this.nextNote = this.now() + 0.1;
    setInterval(() => {
      if (!this.ctx) return;
      if (this.muted) { this.nextNote = Math.max(this.nextNote, this.now()); return; }
      while (this.nextNote < this.now() + 0.25) {
        const i = this.step % 32, delay = Math.max(0, this.nextNote - this.now());
        if (melody[i]) this.tone(melody[i], melody[i], 'triangle', 0.32, 0.05, delay, this.musicBus);
        if (bass[i]) this.tone(bass[i], bass[i], 'sine', 0.5, 0.045, delay, this.musicBus);
        this.nextNote += stepDur; this.step++;
      }
    }, 90);
  }
};
