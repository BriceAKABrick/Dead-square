// Sound: real recordings from src/data/sounds.js, with synthesised bells, chimes and arcs.

let ac;

let nb;

let master;

let amb;

const BUF = {};

const loadS = () => {
  if (loadS.on || typeof SOUNDS == 'undefined') return;
  loadS.on = 1;
  for (const k in SOUNDS) {
    const b = atob(SOUNDS[k]);
    const u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    ac.decodeAudioData(
      u.buffer,
      x => {
        const d = x.getChannelData(0);
        let i = 0;
        while (i < d.length && abs(d[i]) < 0.03) i++;
        BUF[k] = { b: x, o: max(0, i / x.sampleRate - 0.0015) };
      },
      () => {},
    );
  }
};

const audio = () => {
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = sv.sound ? 0.7 : 0;
    const cp = ac.createDynamicsCompressor();
    cp.threshold.value = -14;
    cp.knee.value = 10;
    cp.ratio.value = 7;
    cp.attack.value = 0.002;
    cp.release.value = 0.12;
    master.connect(cp).connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const w = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    w.buffer = nb;
    w.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 380;
    f.Q.value = 0.8;
    g.gain.value = 0.05;
    w.connect(f).connect(g).connect(master);
    w.start();
    amb = ac.createGain();
    amb.gain.value = 0;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 210;
    for (const q of [55, 55.4, 82.6, 110.3]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = q;
      o.connect(lp);
      o.start();
    }
    lp.connect(amb).connect(master);
    loadS();
  } catch {
    ac = null;
  }
};

const play = (k, v = 1, r = 1, at = 0, pos) => {
  const B = BUF[k];
  if (!ac || !sv.sound || !B) return null;
  const s = ac.createBufferSource();
  const g = ac.createGain();
  s.buffer = B.b;
  s.playbackRate.value = r;
  g.gain.value = v;
  let n = s.connect(g);
  if (pos) {
    const dx = pos[0] - P.x;
    const dz = pos[1] - P.z;
    const d = hypot(dx, dz);
    g.gain.value = v / (1 + (d / 8) ** 1.7);
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = clamp(-sin(atan2(dx, dz) - P.yaw) * min(1, d / 3), -0.8, 0.8);
      n = n.connect(p);
    }
  }
  n.connect(master);
  s.start(ac.currentTime + at, B.o);
  return g;
};

const noise = (f0, f1, t, v, ty = 'lowpass', at = 0) => {
  if (!ac || !sv.sound) return;
  const T = ac.currentTime + at;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = nb;
  s.loop = true;
  f.type = ty;
  f.frequency.setValueAtTime(f0, T);
  f.frequency.exponentialRampToValueAtTime(f1, T + t);
  g.gain.setValueAtTime(v, T);
  g.gain.exponentialRampToValueAtTime(0.001, T + t);
  s.connect(f).connect(g).connect(master);
  s.start(T, Math.random() * 0.5);
  s.stop(T + t);
};

const tone = (a, b, t, v, ty = 'sine', at = 0) => {
  if (!ac || !sv.sound) return;
  const T = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = ty;
  o.frequency.setValueAtTime(a, T);
  o.frequency.exponentialRampToValueAtTime(b, T + t);
  g.gain.setValueAtTime(0.0001, T);
  g.gain.exponentialRampToValueAtTime(v, T + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, T + t);
  o.connect(g).connect(master);
  o.start(T);
  o.stop(T + t);
};

const chime = (f, at = 0, v = 0.16, t = 0.7) => {
  tone(f, f, t, v, 'sine', at);
  tone(f * 2.76, f * 2.76, t * 0.35, v * 0.35, 'sine', at);
  tone(f * 5.4, f * 5.4, t * 0.15, v * 0.18, 'sine', at);
};

const tune = (n, step = 0.11, v = 0.15, t = 0.6) =>
  n.forEach((k, i) => k != null && chime(440 * 2 ** (k / 12), i * step, v, t));

// takes per gun, volume, does an echo tail follow (automatic guns)
const VO = [
  [2, 0.85],
  [4, 0.62, 't1'],
  [2, 1.1],
  [2, 0.85, 't3'],
  [4, 0.85, 't4'],
  [2, 0.8],
];

let vk = 0;

let lastG;

let lastT;

let grT = 0;

const pickS = (n, k) => n + '_' + ((1 + R(k)) | 0);

const SND = {
  shot: (i, late = 0, forged) => {
    const [n, v, tl] = VO[i];
    const B = BUF['g' + i + '_1'];
    if (!B) {
      const h = [1, 0.7, 1.5, 1.05, 1.1, 1][i];
      noise(3800 / h, 300, 0.13 * h + 0.05, 0.6 * h);
      tone(170 / h, 45, 0.12 * h, 0.5 * h);
      return;
    }
    vk = (vk + 1 + (n > 2 ? R(n - 1) | 0 : 0)) % n;
    const t = ac.currentTime + late;
    if (tl) {
      lastG?.gain.setTargetAtTime(0, t + 0.012, 0.018);
      lastT?.gain.setTargetAtTime(0, t, 0.02);
    }
    lastG = play(`g${i}_${vk + 1}`, v, R(0.975, 1.025), late);
    if (tl) lastT = play(tl, v * 0.8, R(0.96, 1.04), late + 0.05);
    if (i == 2) {
      play('pump', 0.55, 1.05, late + 0.2);
    }
    if (i == 5 || forged) {
      tone(i == 5 ? 1500 : 900, 160, 0.26, 0.13, 'sawtooth', late);
      noise(5000, 900, 0.16, 0.12, 'highpass', late);
    }
  },
  reload: (i, d) => {
    if (i == 2) {
      const n = 5;
      for (let k = 0; k < n; k++) play(pickS('shell', 2), 0.75, R(0.94, 1.06), d * (0.05 + k * 0.16));
      play('pump', 0.75, 1, d - 0.36);
    } else play(i == 0 || i == 5 ? 'relp' : 'rel', i == 0 || i == 5 ? 0.95 : 1.1, clamp(1.32 / d, 0.6, 2.2));
  },
  hit: () => noise(1400, 300, 0.045, 0.16),
  kill: () => {
    tone(1250, 900, 0.05, 0.12, 'square');
    tone(1900, 1500, 0.07, 0.08, 'square', 0.03);
  },
  head: p => {
    play('thud', 0.7, R(1, 1.25), 0, p);
    noise(2400, 240, 0.12, 0.3);
    tone(1650, 1400, 0.1, 0.12, 'square');
  },
  groan: z => {
    if (!ac || ac.currentTime < grT) return;
    grT = ac.currentTime + 0.22;
    play(pickS('groan', 6), 0.95, vr(z), 0, [z.x, z.z]);
  },
  snarl: z => play(pickS('snarl', 6), 0.95, vr(z), 0, [z.x, z.z]),
  die: z => play(pickS('die', 4), 0.75, vr(z), 0, [z.x, z.z]),
  crack: p => {
    play('thud', 0.9, R(1.5, 1.9), 0, p);
    const v = 1 / (1 + (hypot(p[0] - P.x, p[1] - P.z) / 8) ** 1.7);
    noise(2600, 300, 0.16, 0.45 * v, 'bandpass');
    noise(900, 200, 0.09, 0.4 * v, 'bandpass', 0.05);
  },
  hammer: () => {
    play('thud', 0.7, 2.1);
    play('thud', 0.6, 2.3, 0.13);
    chime(2300, 0, 0.05, 0.12);
    chime(2500, 0.13, 0.05, 0.12);
  },
  boom: p => {
    play(pickS('boom', 2), 1.5, R(0.85, 1.05), 0, p);
    noise(700, 40, 0.8, 0.5);
    tone(100, 26, 0.7, 0.7);
  },
  hurt: () => {
    play('thud', 0.9, 0.8);
    tone(150, 70, 0.2, 0.35);
  },
  load: () => play('swap', 0.6),
  dry: () => play('dry', 0.9),
  get: () => {
    chime(660);
    chime(990, 0.08);
  },
  step: () => play(pickS('step', 4), 0.2, R(0.9, 1.1)),
  dash: () => noise(500, 2600, 0.2, 0.32, 'bandpass'),
  buy: () => {
    noise(6000, 5000, 0.03, 0.3, 'bandpass');
    chime(1318, 0.03, 0.18, 0.4);
    chime(1760, 0.1, 0.2, 0.6);
  },
  coin: () => chime(1760, 0, 0.05, 0.18),
  bell: (n = 1) => {
    for (let i = 0; i < n; i++)
      for (const [k, v] of [
        [1, 0.4],
        [2.02, 0.2],
        [2.76, 0.16],
        [5.4, 0.06],
      ])
        tone(196 * k, 195 * k, 2.6 / k + 0.5, v, 'sine', i * 1.1);
  },
  scream: () => {
    for (let i = 0; i < 3; i++) play(pickS('snarl', 6), 1, 1.5 + i * 0.12, i * 0.13);
    tone(500, 1500, 0.35, 0.14, 'sawtooth');
    tone(1500, 420, 0.9, 0.14, 'sawtooth', 0.3);
  },
  no: () => tone(160, 120, 0.15, 0.25, 'square'),
  ice: () => {
    for (let i = 0; i < 7; i++) chime(R(1800, 4200), i * 0.03, 0.07, 0.3);
    noise(7000, 3000, 0.5, 0.2, 'highpass');
  },
  zap: () => {
    tone(1400, 200, 0.12, 0.08, 'sawtooth');
    noise(6000, 1500, 0.1, 0.1, 'highpass');
  },
  jingle: p => {
    const d = hypot(p[0] - P.x, p[1] - P.z);
    for (let i = 0; i < 3; i++) chime(R(3200, 3700), i * 0.07, 0.05 / (1 + d / 14), 0.16);
  },
};

const vr = z =>
  ({ brute: 0.66, pop: 0.78, bride: 1.5, loot: 0.9 })[z.kind] ||
  [1, 0.9, 1.12, 0.84, 1.05][z.seed % 5] * (z.kind == 'run' ? 1.12 : 1);
