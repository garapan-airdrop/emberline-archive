// Emberline Archive — synthesized WebAudio: no audio files, no network.
// A tiny plucked-string / bell synth for UI, cards, hits and rewards.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { dur = .18, type = 'triangle', gain = .16, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + .05);
}

function noise({ dur = .16, gain = .12, freq = 900, delay = 0 } = {}) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
  const g = a.createGain(); g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  click: () => tone(660, { dur: .07, gain: .07 }),
  draw: () => noise({ dur: .09, gain: .05, freq: 2400 }),
  playCard: () => { noise({ dur: .14, gain: .09, freq: 1600 }); tone(523, { dur: .14, gain: .08 }); },
  slash: () => { noise({ dur: .16, gain: .16, freq: 3200 }); tone(220, { dur: .16, type: 'sawtooth', gain: .07, slide: -140 }); },
  burn: () => { noise({ dur: .3, gain: .1, freq: 600 }); tone(180, { dur: .3, type: 'sawtooth', gain: .05, slide: 160 }); },
  block: () => { tone(392, { dur: .16, gain: .1 }); tone(587, { dur: .2, gain: .07, delay: .05 }); },
  hurt: () => tone(160, { dur: .22, type: 'square', gain: .09, slide: -70 }),
  enemyDie: () => { tone(392, { dur: .3, gain: .1, slide: -260 }); noise({ dur: .34, gain: .08, freq: 500, delay: .04 }); },
  coin: () => { tone(988, { dur: .1, gain: .09 }); tone(1319, { dur: .18, gain: .09, delay: .07 }); },
  reward: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: .26, gain: .1, delay: i * .09 })),
  relic: () => [392, 587, 784].forEach((f, i) => tone(f, { dur: .4, type: 'sine', gain: .12, delay: i * .12 })),
  heal: () => [440, 554, 659].forEach((f, i) => tone(f, { dur: .3, type: 'sine', gain: .09, delay: i * .1 })),
  turn: () => tone(440, { dur: .1, gain: .06 }),
  victory: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { dur: .5, gain: .11, delay: i * .14 })),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { dur: .55, type: 'sine', gain: .11, delay: i * .2 })),
};
