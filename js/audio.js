// =========================================================================
// 1. RETRO ARCADE AUDIO ENGINE (Web Audio API)
// =========================================================================
const AudioEngine = {
  ctx: null,
  muted: false,
  noiseBuffer: null,
  bassStep: 0,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  buildNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  tone(freq, dur, type = 'square', vol = 0.09, endFreq = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  },

  noise(dur = 0.16, vol = 0.12, filterFreq = 900) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur);
  },

  shoot(weapon = 'laser') {
    if (weapon === 'spread') {
      this.tone(760, 0.09, 'square', 0.075, 220);
      this.tone(980, 0.07, 'triangle', 0.05, 340);
    } else if (weapon === 'rapid') {
      this.tone(1120, 0.055, 'square', 0.065, 380);
    } else if (weapon === 'twin') {
      this.tone(900, 0.08, 'square', 0.07, 260);
      this.tone(680, 0.08, 'sawtooth', 0.045, 200);
    } else {
      this.tone(880, 0.09, 'square', 0.08, 220);
    }
  },

  enemyShoot() {
    this.tone(360, 0.09, 'sawtooth', 0.045, 130);
  },

  enemyHit() {
    this.tone(310, 0.05, 'square', 0.06, 170);
  },

  enemyExplode(big = false) {
    this.noise(big ? 0.24 : 0.14, big ? 0.14 : 0.1, big ? 1100 : 850);
    this.tone(big ? 190 : 240, big ? 0.2 : 0.11, 'square', 0.075, 52);
  },

  firework() {
    // Festive retro firework pop + twinkling chiptune crackles
    this.noise(0.18, 0.13, 1800);
    this.tone(260, 0.14, 'triangle', 0.09, 95);
    [880, 1175, 1397, 1760, 1568].forEach((freq, i) => {
      setTimeout(() => {
        this.tone(freq, 0.09, 'triangle', 0.06, freq * 0.84);
      }, 55 + i * 48);
    });
    setTimeout(() => this.noise(0.14, 0.06, 2600), 120);
  },

  playerExplode() {
    this.noise(0.42, 0.19, 750);
    this.tone(180, 0.36, 'sawtooth', 0.12, 36);
    setTimeout(() => this.tone(110, 0.25, 'square', 0.09, 32), 110);
  },

  shieldBlock() {
    this.tone(520, 0.11, 'triangle', 0.1, 880);
    setTimeout(() => this.tone(380, 0.1, 'square', 0.06, 220), 45);
  },

  powerup() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.085, 'square', 0.075, freq * 1.06), i * 50);
    });
  },

  extraLife() {
    [587, 740, 880, 1175, 1480].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.11, 'square', 0.085), i * 65);
    });
  },

  saucerPulse() {
    this.tone(520, 0.13, 'triangle', 0.05, 690);
    setTimeout(() => this.tone(690, 0.13, 'triangle', 0.05, 500), 120);
  },

  // Classic 1978 Space Invaders 4-note marching bass thump
  marchNote() {
    const notes = [92.5, 82.41, 73.42, 65.41];
    const freq = notes[this.bassStep % notes.length];
    this.bassStep++;
    this.tone(freq, 0.095, 'triangle', 0.085, freq * 0.88);
  },

  waveClear() {
    [440, 554, 659, 880].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.14, 'square', 0.085), i * 85);
    });
  },

  gameOver() {
    [392, 349, 311, 261, 196].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.18, 'sawtooth', 0.085, freq * 0.92), i * 125);
    });
  }
};
