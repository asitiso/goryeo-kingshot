/**
 * Lightweight zero-dependency Medieval Web Audio SFX synthesizer for 킹샷 고려 (v20).
 * Respects the global soundEnabled mute toggle and never throws in headless or suspended AudioContext environments.
 */

let sfxEnabled = true;
let sharedCtx: AudioContext | null = null;

export function setSoundEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return sfxEnabled;
}

function getAudioCtx(): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      sharedCtx = new Ctx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/** Crisp warm wooden button tap */
export function playWoodClick(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(2.4, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // Ignore audio errors
  }
}

/** Pleasant twin-chime on resource harvest, shop buy, or reward claim */
export function playCoinChime(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [1174.66, 1760.0]; // D6 -> A6
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.24);

      overGain.gain.setValueAtTime(0.035, start);
      overGain.gain.exponentialRampToValueAtTime(0.0005, start + 0.14);

      osc.connect(gain).connect(ctx.destination);
      overtone.connect(overGain).connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.26);
      overtone.stop(start + 0.16);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Metallic smithing clang on hero/governor gear & forgehammer upgrade */
export function playAnvilClang(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const partials = [
      { freq: 880, dur: 0.28, amp: 0.11, type: 'triangle' as OscillatorType },
      { freq: 1385, dur: 0.22, amp: 0.08, type: 'sine' as OscillatorType },
      { freq: 2140, dur: 0.16, amp: 0.06, type: 'square' as OscillatorType },
      { freq: 3120, dur: 0.09, amp: 0.04, type: 'sine' as OscillatorType },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq * 1.03, now);
      osc.frequency.exponentialRampToValueAtTime(p.freq, now + 0.03);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);

      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.dur + 0.02);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Wooden peg tick during Hero Roulette spin */
export function playWheelTick(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(4.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  } catch {
    // Ignore audio errors
  }
}

/** Bright medieval horn triad on SSR recruit, victory, or building completion */
export function playFanfare(): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { freq: 293.66, start: 0.0, dur: 0.16 },   // D4
      { freq: 369.99, start: 0.11, dur: 0.16 },  // F#4
      { freq: 440.0, start: 0.22, dur: 0.18 },   // A4
      { freq: 587.33, start: 0.34, dur: 0.44 },  // D5
    ];

    notes.forEach((n) => {
      const t = now + n.start;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, t);
      osc2.frequency.setValueAtTime(n.freq * 2, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, t);
      filter.frequency.exponentialRampToValueAtTime(880, t + n.dur);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + n.dur);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(ctx.destination);

      osc.start(t);
      osc2.start(t);
      osc.stop(t + n.dur + 0.03);
      osc2.stop(t + n.dur + 0.03);
    });
  } catch {
    // Ignore audio errors
  }
}
