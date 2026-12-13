// Duskwater — every sound is synthesised with WebAudio; no files, no
// network. A soft pluck for the cast, a hollow gulp for the bite, a
// ratchet while reeling, and a small major arpeggio when a fish lands.

let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  // A whisper of generated reverb: one feedback delay, lake-sized.
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.16;
  const fb = ctx.createGain(); fb.gain.value = 0.22;
  const wet = ctx.createGain(); wet.gain.value = 0.18;
  master.connect(ctx.destination);
  master.connect(delay); delay.connect(fb); fb.connect(delay);
  delay.connect(wet); wet.connect(ctx.destination);
  return true;
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone({ f = 440, f2 = null, t = 0.2, type = 'sine', gain = 0.2, when = 0 }) {
  if (!ensure()) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), start + t);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t);
  osc.connect(g); g.connect(master);
  osc.start(start); osc.stop(start + t + 0.05);
}

function noise({ t = 0.25, gain = 0.15, freq = 900, q = 0.8, when = 0, sweepTo = null }) {
  if (!ensure()) return;
  const start = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * t));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, start + t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(start);
}

export const sfx = {
  // The rod loads, the line sings out, the float kisses the water.
  cast() { noise({ t: 0.35, gain: 0.1, freq: 500, sweepTo: 2400, q: 2 }); },
  plop(good) {
    tone({ f: good ? 520 : 380, f2: 140, t: 0.16, gain: 0.22 });
    noise({ t: 0.12, gain: 0.08, freq: 1200 });
    if (good) tone({ f: 880, t: 0.18, gain: 0.07, when: 0.05 });
  },
  nibble() { tone({ f: 300, f2: 210, t: 0.09, gain: 0.1 }); },
  bite() {
    tone({ f: 190, f2: 70, t: 0.22, type: 'triangle', gain: 0.3 });
    noise({ t: 0.2, gain: 0.16, freq: 700, sweepTo: 300 });
  },
  hook() { tone({ f: 660, f2: 990, t: 0.14, type: 'triangle', gain: 0.18 }); },
  reelClick() { noise({ t: 0.03, gain: 0.05, freq: 2600, q: 4 }); },
  strain(level) { tone({ f: 90 + level * 60, t: 0.12, type: 'sawtooth', gain: 0.03 + level * 0.04 }); },
  splash(big) {
    noise({ t: big ? 0.5 : 0.28, gain: big ? 0.22 : 0.12, freq: 900, sweepTo: 350 });
  },
  snap() {
    noise({ t: 0.08, gain: 0.25, freq: 3400, q: 3 });
    tone({ f: 1400, f2: 300, t: 0.25, gain: 0.1, when: 0.02 });
  },
  slip() { tone({ f: 420, f2: 180, t: 0.3, gain: 0.12 }); },
  landed(rare) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone({ f, t: 0.34, type: 'triangle', gain: 0.16, when: i * 0.09 }));
    noise({ t: 0.4, gain: 0.1, freq: 800, sweepTo: 300 });
  },
  coin() {
    tone({ f: 1175, t: 0.1, gain: 0.12 });
    tone({ f: 1568, t: 0.22, gain: 0.12, when: 0.07 });
  },
  buy() { tone({ f: 784, t: 0.12, type: 'triangle', gain: 0.15 }); tone({ f: 1047, t: 0.2, gain: 0.12, when: 0.08 }); },
  deny() { tone({ f: 196, t: 0.18, type: 'square', gain: 0.06 }); },
  ui() { tone({ f: 740, t: 0.06, gain: 0.06 }); },
  night() { // one soft owl-ish hoot as the light goes
    tone({ f: 392, f2: 330, t: 0.3, gain: 0.07 });
    tone({ f: 392, f2: 311, t: 0.42, gain: 0.07, when: 0.38 });
  },
};

