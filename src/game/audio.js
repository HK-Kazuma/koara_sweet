// Web Audio API だけで鳴らす効果音とBGM（音声ファイル不要）
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const PENTA = [0, 2, 4, 7, 9];

// 4小節ループ（C - Am - F - G）
const MELODY = [
  72, 0, 76, 79, 76, 0, 74, 72,
  69, 0, 72, 76, 74, 72, 69, 0,
  65, 69, 72, 0, 74, 76, 74, 72,
  67, 71, 74, 0, 79, 77, 74, 71,
];
const BASS = [48, 45, 41, 43];
const CHORD = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];

class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.fever = false;
    this.timer = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 1;
    this.sfxBus.connect(this.master);
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.gain.value = 0.2;
    this.bgmBus.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02);
  }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  tone({ freq, type = 'sine', dur = 0.15, vol = 0.3, slideTo, attack = 0.005, when = 0, bus }) {
    const c = this.ctx;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise({ dur = 0.2, vol = 0.3, type = 'lowpass', freq = 800, when = 0, bus }) {
    const c = this.ctx;
    const t = c.currentTime + when;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus || this.sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  sfx(name, arg = 0) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'cookie': {
        const i = arg % 15;
        const n = 72 + Math.floor(i / 5) * 12 + PENTA[i % 5];
        this.tone({ freq: midi(n), type: 'sine', dur: 0.12, vol: 0.22, slideTo: midi(n) * 1.04 });
        this.tone({ freq: midi(n + 12), type: 'triangle', dur: 0.08, vol: 0.06 });
        break;
      }
      case 'move':
        this.noise({ dur: 0.05, vol: 0.08, type: 'bandpass', freq: 2200 });
        break;
      case 'hit':
        this.noise({ dur: 0.3, vol: 0.5, type: 'lowpass', freq: 500 });
        this.tone({ freq: 160, type: 'square', dur: 0.25, vol: 0.18, slideTo: 50 });
        break;
      case 'web':
        this.tone({ freq: 420, type: 'sine', dur: 0.35, vol: 0.2, slideTo: 140 });
        this.tone({ freq: 430, type: 'triangle', dur: 0.3, vol: 0.08, slideTo: 150, when: 0.03 });
        break;
      case 'smash':
        this.noise({ dur: 0.18, vol: 0.45, type: 'highpass', freq: 1200 });
        this.tone({ freq: 300, type: 'square', dur: 0.1, vol: 0.1, slideTo: 120 });
        break;
      case 'rescue':
        [72, 76, 79, 84, 88].forEach((n, i) =>
          this.tone({ freq: midi(n), type: 'triangle', dur: 0.25, vol: 0.18, when: i * 0.07 }));
        break;
      case 'power':
        this.tone({ freq: 400, type: 'sine', dur: 0.4, vol: 0.2, slideTo: 1600 });
        this.tone({ freq: 600, type: 'triangle', dur: 0.4, vol: 0.08, slideTo: 2400, when: 0.05 });
        break;
      case 'heart':
        [76, 84].forEach((n, i) => this.tone({ freq: midi(n), type: 'sine', dur: 0.2, vol: 0.22, when: i * 0.09 }));
        break;
      case 'fever':
        [67, 72, 76, 79, 84].forEach((n, i) =>
          this.tone({ freq: midi(n), type: 'square', dur: 0.16, vol: 0.09, when: i * 0.06 }));
        break;
      case 'milestone':
        [79, 84].forEach((n, i) => this.tone({ freq: midi(n), type: 'triangle', dur: 0.35, vol: 0.18, when: i * 0.12 }));
        break;
      case 'over':
        [72, 67, 64, 60].forEach((n, i) =>
          this.tone({ freq: midi(n), type: 'triangle', dur: 0.3, vol: 0.2, when: i * 0.16 }));
        break;
      case 'click':
        this.tone({ freq: 880, type: 'sine', dur: 0.06, vol: 0.12, slideTo: 1200 });
        break;
      default:
        break;
    }
  }

  setFever(on) { this.fever = on; }

  startBgm() {
    if (!this.ctx) return;
    this.stopBgm();
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.12;
    this.timer = setInterval(() => this._schedule(), 25);
  }

  stopBgm() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  _schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const spb = 60 / 116 / 2 / (this.fever ? 1.25 : 1);
    if (this.nextTime < c.currentTime) this.nextTime = c.currentTime + 0.02;
    while (this.nextTime < c.currentTime + 0.12) {
      this._playStep(this.step, this.nextTime - c.currentTime, spb);
      this.nextTime += spb;
      this.step = (this.step + 1) % 32;
    }
  }

  _playStep(s, when, spb) {
    const bar = Math.floor(s / 8);
    const i = s % 8;
    const bus = this.bgmBus;
    const up = this.fever ? 12 : 0;
    const m = MELODY[s];
    if (m) {
      this.tone({ freq: midi(m + up), type: 'triangle', dur: spb * 1.6, vol: 0.32, when, bus });
      this.tone({ freq: midi(m + up) * 2.002, type: 'sine', dur: spb * 0.8, vol: 0.06, when, bus });
    }
    if (i === 0 || i === 4) this.tone({ freq: midi(BASS[bar]), type: 'sine', dur: spb * 1.8, vol: 0.45, when, bus });
    if (i === 6) this.tone({ freq: midi(BASS[bar] + 7), type: 'sine', dur: spb * 0.9, vol: 0.3, when, bus });
    if (i === 2 || i === 6) {
      CHORD[bar].forEach((n) => this.tone({ freq: midi(n), type: 'triangle', dur: spb * 0.7, vol: 0.06, when, bus }));
    }
    if (i % 2 === 1) this.noise({ dur: 0.04, vol: this.fever ? 0.09 : 0.05, type: 'highpass', freq: 6000, when, bus });
  }
}

export const sound = new Sound();
