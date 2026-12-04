// Synthesized sound for Nusantara Drift: no audio files, everything is
// built with WebAudio oscillators at run time. Silent until the pilot's
// first key or click, and safe to call before any gesture (headless runs
// simply stay quiet).
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    thrustOsc: null,
    thrustGain: null,
    padNodes: null,
    muted: false,
    lastScanTick: 0,
  };
  return audio;
}

function ensureContext(audio) {
  if (audio.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio(audio) {
  if (!ensureContext(audio)) return;
  if (audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
  startAmbientPad(audio);
}

function startAmbientPad(audio) {
  if (!audio.ctx || audio.padNodes) return;
  try {
    const padGain = audio.ctx.createGain();
    padGain.gain.value = 0.05;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    padGain.connect(filter);
    filter.connect(audio.master);
    const notes = [110, 164.81, 220, 277.18];
    const oscillators = notes.map((freq, i) => {
      const osc = audio.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = i * 3 - 4;
      osc.connect(padGain);
      osc.start();
      return osc;
    });
    const lfo = audio.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = audio.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();
    audio.padNodes = { oscillators, lfo, padGain };
  } catch {
    audio.padNodes = null;
  }
}

export function setThrustSound(audio, on) {
  if (!audio.ctx || audio.muted) {
    if (audio.thrustGain) audio.thrustGain.gain.value = 0;
    return;
  }
  try {
    if (!audio.thrustOsc) {
      audio.thrustOsc = audio.ctx.createOscillator();
      audio.thrustOsc.type = 'sawtooth';
      audio.thrustOsc.frequency.value = 58;
      audio.thrustGain = audio.ctx.createGain();
      audio.thrustGain.gain.value = 0;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      audio.thrustOsc.connect(audio.thrustGain);
      audio.thrustGain.connect(filter);
      filter.connect(audio.master);
      audio.thrustOsc.start();
    }
    const target = on ? 0.09 : 0;
    audio.thrustGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
  } catch {
    // Sound is garnish: a failed node never stops the game.
  }
}

function blip(audio, freq, seconds, type, volume, when = 0) {
  if (!audio.ctx || audio.muted) return;
  try {
    const t = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  } catch {
    // Ignore audio failures.
  }
}

export function playScanTick(audio, missionTime) {
  if (missionTime - audio.lastScanTick < 0.28) return;
  audio.lastScanTick = missionTime;
  blip(audio, 880, 0.07, 'square', 0.05);
}

export function playDiscovery(audio) {
  blip(audio, 523.25, 0.35, 'sine', 0.12);
  blip(audio, 659.25, 0.35, 'sine', 0.12, 0.12);
  blip(audio, 783.99, 0.5, 'sine', 0.12, 0.24);
}

export function playHarvest(audio) {
  blip(audio, 392, 0.18, 'triangle', 0.1);
  blip(audio, 587.33, 0.22, 'triangle', 0.1, 0.09);
}

export function playAlarm(audio) {
  blip(audio, 220, 0.22, 'square', 0.07);
  blip(audio, 174, 0.3, 'square', 0.07, 0.2);
}

export function playWin(audio) {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    blip(audio, freq, 0.6, 'sine', 0.12, i * 0.16);
  });
}

export function playLose(audio) {
  [392, 311.13, 233.08].forEach((freq, i) => {
    blip(audio, freq, 0.7, 'triangle', 0.1, i * 0.22);
  });
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
  if (muted) setThrustSound(audio, false);
}
