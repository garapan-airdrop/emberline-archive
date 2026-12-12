// Tiny WebAudio synth: page turns, ember crackles, wax-seal thumps. No audio files.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 1200, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  draw: () => noise(0.09, 0.05, 2400),
  play: () => { noise(0.12, 0.07, 1800); tone(520, 0.08, "triangle", 0.05, 160); },
  hit: () => { noise(0.14, 0.14, 700); tone(150, 0.16, "square", 0.06, -70); },
  block: () => tone(240, 0.14, "triangle", 0.1, -60),
  burn: () => { noise(0.3, 0.1, 900); tone(880, 0.2, "sawtooth", 0.03, -500); },
  hurt: () => tone(190, 0.22, "sawtooth", 0.09, -90),
  gold: () => { tone(1320, 0.09, "sine", 0.07); tone(1760, 0.14, "sine", 0.07, 0, 0.07); },
  heal: () => { tone(523, 0.16, "sine", 0.07); tone(784, 0.22, "sine", 0.07, 0, 0.1); },
  power: () => { tone(392, 0.18, "triangle", 0.09); tone(587, 0.24, "triangle", 0.09, 0, 0.09); },
  death: () => { noise(0.4, 0.12, 500); tone(320, 0.4, "triangle", 0.08, -220); },
  turn: () => tone(440, 0.07, "triangle", 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.09, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.09, 0, i * 0.16)),
  click: () => tone(700, 0.05, "triangle", 0.04),
};
