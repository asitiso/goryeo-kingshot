class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmRunning = false;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled) return null;
    return this.ensureCtx();
  }

  /** Soft Goryeo-inspired pentatonic Gayageum / Geomungo plucked ambient BGM */
  private playPluck(ctx: AudioContext, freq: number, when: number, duration: number, volume: number, isBass = false) {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = isBass ? 'triangle' : 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    harm.frequency.setValueAtTime(freq * 2, when);

    // Subtle Korean sigimsae (시김새) gentle pitch settle
    osc.frequency.exponentialRampToValueAtTime(freq * 1.003, when + 0.08);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.25);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBass ? 520 : 1450, when);
    filter.frequency.exponentialRampToValueAtTime(isBass ? 220 : 480, when + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(isBass ? 0.12 : 0.22, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + duration);

    osc.connect(filter);
    harm.connect(harmGain).connect(filter);
    filter.connect(gain).connect(ctx.destination);

    osc.start(when);
    harm.start(when);
    osc.stop(when + duration + 0.04);
    harm.stop(when + duration + 0.04);
  }

  private playSoftBuk(ctx: AudioContext, when: number, volume: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.26);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(when);
    osc.stop(when + 0.32);
  }

  public startBgm() {
    if (!this.bgmEnabled || !this.enabled || typeof window === 'undefined') return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.bgmRunning) return;
    this.bgmRunning = true;

    // Goryeo Pyeongjo pentatonic (D4, E4, G4, A4, B4, D5, E5) — calm noble court melody
    const melody: (number | null)[] = [
      293.66, null, 329.63, 392.0,
      440.0, null, 392.0, 329.63,
      293.66, 392.0, 440.0, 493.88,
      587.33, null, 493.88, 440.0,
      392.0, null, 440.0, 493.88,
      440.0, 392.0, 329.63, null,
      293.66, 329.63, 392.0, null,
      329.63, null, 293.66, null,
    ];
    // Geomungo bass drone notes
    const bass: (number | null)[] = [
      146.83, null, null, null,
      196.0, null, null, null,
      146.83, null, null, null,
      220.0, null, null, null,
      196.0, null, null, null,
      164.81, null, null, null,
      146.83, null, null, null,
      146.83, null, null, null,
    ];

    const stepMs = 460;
    const tick = () => {
      if (!this.bgmRunning || !this.bgmEnabled || !this.enabled) return;
      const c = this.ensureCtx();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime + 0.02;
      const idx = this.bgmStep % melody.length;
      const note = melody[idx];
      const bNote = bass[idx];
      if (note) {
        this.playPluck(c, note, now, 1.15, 0.036, false);
      }
      if (bNote) {
        this.playPluck(c, bNote, now, 1.7, 0.032, true);
      }
      if (idx % 8 === 0) {
        this.playSoftBuk(c, now, 0.05);
      } else if (idx % 8 === 5) {
        this.playSoftBuk(c, now, 0.024);
      }
      this.bgmStep = (this.bgmStep + 1) % melody.length;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, stepMs);
  }

  public stopBgm() {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public setBgmEnabled(on: boolean) {
    this.bgmEnabled = on;
    if (on && this.enabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) {
      this.stopBgm();
    } else if (this.bgmEnabled) {
      this.startBgm();
    }
  }

  /** Light mobile haptic tap feedback */
  public haptic(ms = 8) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(ms); } catch { /* ignore */ }
    }
  }

  public tap() {
    this.haptic(8);
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  /** Korean Buk (북소리) war drum */
  public drum() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  /** Bow twang */
  public bow() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Sword clash */
  public sword() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Gunpowder / Cannon boom (최무선·정지 화포) */
  public cannon() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.35;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.1));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  /** Coin / Eunbyeong clink */
  public coin() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.11, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.18);
    });
  }

  /** Power-Up celebratory chime */
  public powerUp() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.1, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  /** Building / Hero upgrade chime */
  public upgrade() {
    this.build();
    this.coin();
  }

  /** Construction / Upgrade hammer */
  public build() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.12].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now + offset);
      osc.frequency.exponentialRampToValueAtTime(120, now + offset + 0.09);
      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    });
  }

  /** Victory fanfare (Korean pentatonic) */
  public victory() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 440, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.14, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.36);
    });
  }

  /** Skill activation chime */
  public skill() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.13, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.26);
    });
  }

  /** Ascending Korean pentatonic chime for Kingshot swipe-to-harvest combo */
  public harvestChime(comboIndex = 0) {
    this.haptic(10);
    const ctx = this.getCtx();
    if (!ctx) return;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, comboIndex))];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.05);
    overtone.frequency.setValueAtTime(freq * 2, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    oGain.gain.setValueAtTime(0.05, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    overtone.connect(oGain).connect(ctx.destination);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.25);
    overtone.stop(now + 0.18);
  }

  /** Warm wooden pop when opening Kingshot radial building action ring */
  public ringOpen() {
    this.haptic(10);
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.075);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

export const sound = new SoundEngine();
