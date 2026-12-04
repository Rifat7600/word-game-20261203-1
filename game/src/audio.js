// audio.js — synthesized WebAudio sounds for Twin Words.
// No audio files: every sound is an oscillator shaped by an envelope.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  return muted;
}

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, delay = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playKey() {
  tone(620, 0.06, "square", 0.05);
}

export function playFlip() {
  tone(440, 0.09, "triangle", 0.09);
  tone(660, 0.09, "triangle", 0.07, 0.06);
}

export function playGreen() {
  tone(523, 0.12, "sine", 0.1);
  tone(784, 0.14, "sine", 0.1, 0.08);
}

export function playError() {
  tone(160, 0.16, "sawtooth", 0.08);
}

export function playHint() {
  tone(880, 0.1, "sine", 0.09);
  tone(1174, 0.16, "sine", 0.08, 0.09);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, i * 0.11));
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, 0.22, "triangle", 0.09, i * 0.13));
}
