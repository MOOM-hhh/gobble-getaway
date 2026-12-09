// Procedural Web Audio API Thanksgiving sound engine: comic turkey gobbles, knife whooshes, oven sizzles & banjo pulse.

export function createThanksgivingSoundEngine() {
  let ctx = null;
  let output = null;
  let muted = false;
  let beatAccum = 0;
  let stepIndex = 0;

  const BANJO_NOTES = [293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 440.0];

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      output = ctx.createGain();
      output.connect(ctx.destination);
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(output);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function playTurkeyGobble(excited = false) {
    const base = excited ? 520 : 410;
    playTone(base, base * 1.35, 0.09, 'triangle', 0.11);
    playTone(base * 1.2, base * 0.82, 0.11, 'triangle', 0.1, 0.065);
  }

  function playFarmerAlertHorn() {
    playTone(185, 275, 0.18, 'sawtooth', 0.09);
  }

  function playKnifeWhoosh() {
    playTone(920, 210, 0.13, 'sine', 0.07);
  }

  function playOvenSizzle() {
    playTone(145, 72, 0.24, 'sawtooth', 0.08);
  }

  function playPickupChime() {
    playTone(587.33, 880, 0.12, 'triangle', 0.09);
  }

  function playCaughtThud() {
    playTone(240, 68, 0.32, 'square', 0.12);
  }

  function playVictoryFanfare() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((note, index) => {
      playTone(note, note * 1.02, 0.2, 'triangle', 0.11, index * 0.095);
    });
  }

  function updateBanjoKitchenMusic(dt, stageIndex, active) {
    if (!active || muted || !ctx || ctx.state !== 'running') return;
    const tempo = 0.2 - stageIndex * 0.024;
    beatAccum += dt;
    if (beatAccum >= tempo) {
      beatAccum -= tempo;
      const freq = BANJO_NOTES[stepIndex % BANJO_NOTES.length] * (stageIndex === 3 ? 1.12 : 1);
      stepIndex += 1;
      playTone(freq, freq * 0.99, 0.085, 'triangle', 0.032);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (output) output.gain.setValueAtTime(muted ? 0 : 1, ctx.currentTime);
    return muted;
  }

  return {
    ensureContext,
    playTurkeyGobble,
    playFarmerAlertHorn,
    playKnifeWhoosh,
    playOvenSizzle,
    playPickupChime,
    playCaughtThud,
    playVictoryFanfare,
    updateBanjoKitchenMusic,
    toggleMute,
    isMuted: () => muted,
  };
}
