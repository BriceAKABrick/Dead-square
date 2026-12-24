// Drawing people: a 17-bone skeleton posed in code. drawZ = zombies, drawP = player.

const jt = GL.jt;

const mm = GL.mm;

const bx = (M, x, y, z, a, b, c, col, e = 0) => GL.bx(M, x, y, z, a, b, c, col, e > 0 ? e * 0.32 : e);

const S35 = 0.5736;

const C35 = 0.8192;

const aa = (x, y, z, a) => {
  const c = cos(a);
  const s = sin(a);
  const t = 1 - c;
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    0,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    0,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
    0,
  ];
};

const fromTo = (a, b) => {
  const l = hypot(...b) || 1;
  b = b.map(v => v / l);
  const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const s = hypot(...v);
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return s < 1e-5 ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] : aa(v[0] / s, v[1] / s, v[2] / s, atan2(s, c));
};

const at = (R, p) => {
  const q = [...R];
  q[3] = p[0];
  q[7] = p[1];
  q[11] = p[2];
  return q;
};

const tp = (M, p) => [0, 4, 8].map(i => M[i] * p[0] + M[i + 1] * p[1] + M[i + 2] * p[2] + M[i + 3]);

// p: lean,twist,hip,sway, head[x,y,z], jaw, legs[[thigh,knee]..], arms[[swing,out,elbow,roll] or {ik,pole}..]
const pose = (J, p) => {
  const o = new Array(17);
  const d = (a, b) => [J[a][0] - J[b][0], J[a][1] - J[b][1], J[a][2] - J[b][2]];
  const k = (P, i, q, rx, ry, rz) => (o[i] = jt(o[P], ...d(i, q), rx, ry, rz));
  const ln = p.lean || 0;
  const h = p.head || [0, 0, 0];
  o[0] = jt(null, p.sway || 0, J[0][1], J[0][2], ln * 0.25, p.hip || 0, p.roll || 0);
  k(0, 1, 0, ln * 0.3, (p.twist || 0) * 0.5, -(p.roll || 0) * 0.8);
  k(1, 2, 1, ln * 0.45, (p.twist || 0) * 0.5, p.crook || 0);
  k(2, 3, 2, h[0] * 0.4 - ln * 0.45, h[1] * 0.4, h[2] * 0.4);
  k(3, 4, 3, h[0] * 0.6 - ln * 0.3, h[1] * 0.6, h[2] * 0.6);
  if (p.jaw) o[4] = mm(o[4], aa(1, 0, 0, p.jaw));
  [0, 1].forEach(i => {
    const s = i ? -1 : 1;
    const b = 11 + i * 3;
    const [t, n] = p.legs[i];
    k(0, b, 0, t - ln * 0.25, 0, s * (p.wide || 0.02));
    k(b, b + 1, b, n, 0, 0);
    k(b + 1, b + 2, b + 1, clamp(-(t + n) * 0.75, -0.6, 0.7), 0, 0);
  });
  let ft = 9;
  for (const i of [13, 16]) {
    const y = tp(o[i], [0, -0.09, 0.0])[1];
    const y2 = tp(o[i], [0, -0.07, 0.13])[1];
    ft = min(ft, y, y2 + 0.005);
  }
  if (!p.free) for (let i = 0; i < 17; i++) if (o[i]) o[i][7] -= ft;
  [0, 1].forEach(i => {
    const s = i ? -1 : 1;
    const b = 5 + i * 3;
    const a = p.arms[i];
    const w = [-C35, -s * S35, 0];
    if (a.ik) {
      const S = tp(o[2], d(b, 2));
      const l1 = 0.29;
      const l2 = 0.26;
      const T = a.ik;
      let D = [T[0] - S[0], T[1] - S[1], T[2] - S[2]];
      let L = hypot(...D);
      const m = min(L, l1 + l2 - 0.004);
      D = D.map(v => v / L);
      const x = (l1 * l1 - l2 * l2 + m * m) / (2 * m);
      const y = Math.sqrt(max(0, l1 * l1 - x * x));
      let q = a.pole;
      const t = q[0] * D[0] + q[1] * D[1] + q[2] * D[2];
      q = [q[0] - t * D[0], q[1] - t * D[1], q[2] - t * D[2]];
      const Q = hypot(...q) || 1;
      const E = [0, 1, 2].map(j => S[j] + D[j] * x + (q[j] / Q) * y);
      const H = [0, 1, 2].map(j => S[j] + D[j] * m);
      const u = [S35 * s, -C35, 0];
      o[b] = at(
        fromTo(
          u,
          E.map((v, j) => v - S[j]),
        ),
        S,
      );
      o[b + 1] = at(
        fromTo(
          u,
          H.map((v, j) => v - E[j]),
        ),
        E,
      );
      o[b + 2] = mm(at(o[b + 1], H), aa(...w, a.curl || 0));
    } else {
      k(2, b, 2, 0, 0, 0);
      o[b] = mm(
        o[b],
        mm(aa(0, 1, 0, s * (a[3] || 0)), mm(aa(1, 0, 0, a[0]), aa(0, 0, 1, s * (-0.611 + a[1])))),
      );
      k(b, b + 1, b, 0, 0, 0);
      o[b + 1] = mm(o[b + 1], aa(...w, a[2]));
      k(b + 1, b + 2, b + 1, 0, 0, 0);
      o[b + 2] = mm(o[b + 2], aa(...w, a[4] ?? 0.25));
    }
  });
  return o;
};

const skin = (name, W0, o, x) => {
  const J = GL.models[name].J;
  const B = new Float32Array(204);
  for (let i = 0; i < 17; i++) {
    const M = mm(W0, o[i]);
    const j = J[i];
    for (let r = 0; r < 3; r++) {
      const q = r * 4;
      B[i * 12 + q] = M[q];
      B[i * 12 + q + 1] = M[q + 1];
      B[i * 12 + q + 2] = M[q + 2];
      B[i * 12 + q + 3] = M[q + 3] - M[q] * j[0] - M[q + 1] * j[1] - M[q + 2] * j[2];
    }
  }
  GL.skin({ m: name, b: B, ...x });
};

const SKN = ['#8f9880', '#9a917c', '#7f8c82', '#a08c78'].map(hex);

const SHR = ['#6e3029', '#36495f', '#666253', '#7d6b42', '#43574a', '#4d4159', '#98907f', '#34393f'].map(hex);

const PNT = ['#34456a', '#574a3e', '#3c3d45', '#6a5a40'].map(hex);

const HRC = ['#1c1613', '#4a3420', '#77716a'].map(hex);

const tint = (...a) => new Float32Array(a.flat());

const OUT = [
  ['man', '#6e3029', '#c9b98f', 3],
  ['parka', '#3d4a3a', '#2a3328', 0],
  ['woman', '#6d2a35', '#d8cfc0', 2],
  ['worker', '#7a2f22', '#1c1c1e', 1],
  ['suit', '#2c3038', '#2c3038', 0],
  ['man', '#4b5a63', '#4b5a63', 0],
  ['santa', '#8c1a1a', '#8c1a1a', 0],
  ['worker', '#5a5f38', '#2e3420', 5],
  ['woman', '#38536b', '#e4ddcb', 1],
  ['parka', '#6b2d24', '#331512', 0],
  ['man', '#1f4a38', '#c23a2c', 2],
  ['worker', '#c8791e', '#d8d8cc', 4],
  ['suit', '#4a3c2e', '#4a3c2e', 0],
  ['woman', '#8a8574', '#8a8574', 0],
  ['parka', '#33425c', '#1c2433', 0],
  ['man', '#8f8a78', '#4a2a22', 1],
].map(o => [o[0], hex(o[1]), hex(o[2]), o[3]]);

const ICE = tint([0.5, 0.68, 0.85], [0.46, 0.62, 0.8], [0.62, 0.8, 0.95], [0.7, 0.85, 1], [0.5, 0.68, 0.85]);

const stepL = (ph, A, K) => [-A * sin(ph), 0.12 + K * max(0, cos(ph)) ** 1.4];

const drawZ = z => {
  const n = z.seed;
  const kd = z.kind;
  const run = kd == 'run' || kd == 'loot';
  const br = kd == 'bride';
  const bt = kd == 'brute';
  const pp = kd == 'pop';
  const V0 = OUT[n % OUT.length];
  const m =
    kd == 'loot'
      ? 'santa'
      : run
        ? n % 5 == 1
          ? 'woman'
          : 'runner'
        : bt
          ? 'brute'
          : pp
            ? 'pop'
            : br
              ? 'bride'
              : V0[0];
  const hm =
    run || bt || pp || br || /parka|santa|woman/.test(m)
      ? m
      : ['man', 'worker', 'suit', 'man', 'runner'][(n >> 2) % 5];
  const s = z.K.s * (1 + (((n * 7) % 11) - 5) * 0.008);
  const t = z.t + n;
  const w = sin(t * 1.7) * 0.12;
  // attack: k runs 0 to 1. Pull back first, then whip through. am picks right, left, both or a grab.
  const ak = z.sw > 0 ? 1 - z.sw / SWING : 0;
  const swing = ak
    ? ak < 0.45
      ? -0.45 * sin((ak / 0.45) * PI * 0.5)
      : -0.45 + 1.45 * ((ak - 0.45) / 0.55) ** 0.7
    : 0;
  const at = max(0, swing);
  const gait = kd == 'walk' ? z.gait || 0 : 0;
  const hit = max(0, z.hit);
  const mv = z.mv ? 1 : 0.15;
  const ph = z.ph * (run ? 1 : 1);
  const limp = run || bt || gait > 1 ? 1 : (gait ? 0.75 : 0.45) + (n % 5) * (gait ? 0.05 : 0.13);
  const A = run ? 0.95 : bt ? 0.45 : [0.42, 0.66, 0.92][gait];
  const KN = run ? 1.5 : [0.65, 1.0, 1.4][gait];
  const L = [stepL(ph, A * mv, KN), stepL(ph + PI, A * limp * mv, KN * limp)];
  const sd = n % 2 ? 1 : -1;
  let P0 = {
    lean:
      (run ? 0.55 : bt ? 0.34 : pp ? -0.05 : [0.22, 0.34, 0.48][gait] + (n % 4) * 0.05) + at * 0.22 - hit * 3,
    twist:
      sin(ph) * (run ? 0.3 : 0.14 + gait * 0.07) + w * 0.5 + (z.am < 2 ? swing * (z.am ? 0.7 : -0.7) : 0),
    hip: -sin(ph) * 0.1,
    sway: sin(ph) * (run ? 0.02 : 0.045),
    roll: sin(ph) * 0.05,
    crook: sd * (run ? 0.04 : 0.11),
    head: [
      (run ? -0.25 : 0.08) + w * 0.6 - hit * 2,
      w + sd * 0.1,
      sd * (0.18 + (n % 3) * 0.1) + sin(t * 0.9) * 0.06,
    ],
    jaw: 0.12 + 0.1 * abs(sin(t * 1.3)) + at * 0.45,
    legs: L,
    wide: bt || pp ? 0.12 : 0.03,
    arms: null,
  };
  const re = -1.05 - (n % 3) * 0.17;
  P0.arms = run
    ? [
        [0.35 + sin(ph) * 0.8 - at * 1.6, 0.25, 0.7 + at * 0.3, 0, 0.6],
        [0.35 - sin(ph) * 0.8 - at * 1.6, 0.25, 0.7 + at * 0.3, 0, 0.6],
      ]
    : bt
      ? [
          [-0.2 + sin(ph) * 0.45 - at * 2, 0.42, 0.55, 0, 0.5],
          [-0.2 - sin(ph) * 0.45 - at * 2, 0.42, 0.55, 0, 0.5],
        ]
      : pp
        ? [
            [-0.3 + w, 0.6, 0.5],
            [-0.35 - w, 0.55, 0.6],
          ]
        : n % 5 == 3 || (n % 5 == 1 && m != 'woman')
          ? [
              [re + w - at * 0.7, 0.1, 0.5 - at * 0.3, 0, 0.7],
              [0.05 + sin(ph) * 0.25 - at * 1.3, 0.12, 0.18, 0, 0.2],
            ]
          : [
              [re + w - at * 0.6, 0.06, 0.45 - at * 0.35, 0.1, 0.75],
              [re - 0.2 - w - at * 0.8, 0.1, 0.6 - at * 0.4, 0.1, 0.7],
            ];
  // jogging and sprinting: arms reach and pump instead of hanging
  if (gait) {
    const g2 = gait > 1;
    P0.arms = [0, 1].map(i => {
      const pump = sin(ph) * (i ? -1 : 1);
      return n % 3
        ? [-1.15 - (i ? 0.2 : 0) + pump * (g2 ? 0.4 : 0.22), 0.12, 0.35, 0.1, 0.8]
        : [-0.25 + pump * (g2 ? 0.95 : 0.55), 0.24, 0.85, 0, 0.6];
    });
    P0.head = [-0.2 - gait * 0.08 + w * 0.5 - hit * 2, w, sd * 0.16];
  }
  // the swing itself
  if (swing && !br && !pp) {
    P0.arms = P0.arms.map((a, i) => {
      if (z.am < 2 && z.am != 1 - i) return a;
      if (z.am == 3) return [-1.5 - swing * 0.35, 0.3 - at * 0.42, 0.55 - at * 0.35, 0, 0.9];
      return swing < 0
        ? [-1.5 + swing * 2.6, 0.5 - swing * 0.8, 0.9, 0, 0.7]
        : [-2.3 + at * 1.9, 0.65 - at * 0.95, 0.35, 0, 0.7];
    });
    P0.jaw = 0.55;
  }
  // knocked off balance by a heavy hit
  if (z.sg > 0) {
    const q = sin((1 - z.sg / 0.55) * PI);
    P0.lean -= 0.55 * q;
    P0.twist += 0.6 * q * (z.sgs || 1);
    P0.head = [-0.55 * q, 0.4 * q * (z.sgs || 1), 0.3 * q];
    P0.arms = P0.arms.map(a => [a[0] + 0.7 * q, a[1] + 0.55 * q, a[2], 0, 0.3]);
  }
  // at the boards: hands on the planks, wrenching
  if (z.tear) {
    const y = z.t * 5.2;
    P0.arms = [
      [-1.55 + sin(y) * 0.3, 0.15, 0.55 + sin(y) * 0.45, 0, 1],
      [-1.75 - sin(y) * 0.3, 0.15, 0.55 - sin(y) * 0.45, 0, 1],
    ];
    P0.lean = 0.12 + sin(y) * 0.12;
    P0.twist = sin(y) * 0.3;
    P0.jaw = 0.4;
  }
  // over the sill
  if (z.climb > 0) {
    const k = min(1, z.climb);
    const q = sin(k * PI);
    const a = clamp(k * 2.2, 0, 1) * clamp((1.05 - k) * 4, 0, 1);
    const b = clamp((k - 0.4) * 3, 0, 1) * clamp((1.02 - k) * 5, 0, 1);
    P0.legs = [
      [-1.5 * a, 1.5 * a],
      [-1.35 * b, 1.7 * b],
    ];
    P0.lean = 0.25 + q * 0.75;
    P0.twist = q * 0.3 * sd;
    P0.head = [-0.55 * q, 0, 0.1 * sd];
    P0.arms = [
      [-1.0 + k * 0.5, 0.5, 0.35, 0, 0.8],
      [-1.35 + k * 0.6, 0.45, 0.25, 0, 0.8],
    ];
  }
  if (br) {
    P0.legs = [stepL(ph, 0.3 * mv, 0.4), stepL(ph + PI, 0.3 * mv, 0.4)];
    P0.lean = 0.12 - hit * 2;
    P0.arms =
      z.cast > 0
        ? [
            [-2.5, 0.5, 0.3, 0, 0.2],
            [-2.5, 0.5, 0.3, 0, 0.2],
          ]
        : [
            [-1.3 + w - at, 0.1, 0.35, 0, 0.8],
            [-1.15 - w - at, 0.1, 0.5, 0, 0.8],
          ];
    if (z.cast > 0) {
      P0.jaw = 0.6;
      P0.head = [-0.5, 0, sin(z.t * 30) * 0.06];
      P0.lean = -0.15;
    }
  }
  const dk = z.dn > 0 && !z.dead ? min(1, z.dn * 5) * clamp((1.75 - z.dn) / 0.6, 0, 1) : 0;
  const kn = z.dead ? min(1, z.dead * 4.2) : dk * 0.6;
  const f = z.dead ? clamp((z.dead - 0.16) * 2.4, 0, 1) : dk;
  const ice = G?.pw?.frz > 0 && !br && !z.dead;
  const sink = z.dead > 1.5 ? (z.dead - 1.5) * 0.7 : 0;
  const up = z.up;
  if (up < 1) {
    P0.arms = [
      [-2.6 + up * 1.3, 0.3, 0.4, 0, 0.5],
      [-2.3 + up, 0.35, 0.7, 0, 0.6],
    ];
    P0.lean += 0.5 * (1 - up);
    P0.free = 0;
  }
  if (kn && !z.cr) {
    P0.legs = [
      [-0.55 * kn, 1.5 * kn],
      [-0.25 * kn, 1.15 * kn],
    ];
    P0.lean += 0.35 * kn;
    P0.arms = P0.arms.map((a, i) => [a[0] * (1 - kn) + 0.1, a[1] + 0.15 * kn, a[2], 0, 0.4]);
    P0.head = [0.45 * kn, 0.2 * sd, 0.25 * sd * kn];
  }
  if (z.cr) {
    const c = z.t * 3.1;
    P0.legs = [
      [0.12 + sin(c) * 0.06, 0.25],
      [0.05, 0.55],
    ];
    P0.lean = -0.25;
    P0.head = [-1.4 + w, sin(c * 0.5) * 0.25, 0.1 * sd];
    P0.twist = sin(c) * 0.35;
    P0.arms = [
      [-2.35 + sin(c) * 0.55 - at * 0.5, 0.35, 0.75 - sin(c) * 0.45, 0, 0.5],
      [-2.35 - sin(c) * 0.55 - at * 0.5, 0.35, 0.75 + sin(c) * 0.45, 0, 0.5],
    ];
    P0.free = 1;
  }
  if (f && !z.cr) {
    const q = f * f * (3 - 2 * f);
    const fb = z.fall > 0;
    P0.legs = [
      [-0.55 + 0.3 * q, 1.5 - 1.0 * q],
      [-0.25 - 0.35 * q * (fb ? 1 : 0), 1.15 - (fb ? 0.1 : 0.85) * q],
    ];
    P0.arms = [
      [-1.1 * (1 - q) - (fb ? 0.5 : 2.4) * q, 0.3 + 0.75 * q, 0.4],
      [-1.1 * (1 - q) + (fb ? 0.1 : -2.2) * q, 0.3 + 0.9 * q, 0.7],
    ];
    P0.lean = 0.1 * (1 - q);
    P0.head = [(fb ? -0.35 : 0.3) * q, 0.6 * q * sd, 0.2];
    P0.jaw = 0.35;
  }
  const M = GL.models[m].J;
  const o = pose(M, P0);
  const e = f * f;
  let W0 = jt(
    null,
    z.x,
    (z.hop || 0) - sink - (1 - up) * 1.75 * s + (z.fall > 0 ? 0.13 : 0.11) * e * s,
    z.z,
    0,
    z.yaw,
    0,
  );
  W0 = jt(W0, 0, 0, 0, -1.5 * e * (z.fall || 1), 0, 0.1 * f * sd);
  if (z.cr) {
    W0 = jt(null, z.x, 0.2 - (1 - up) * 0.7 - sink + (z.dead ? -0.06 : 0), z.z, 0, z.yaw, 0);
    W0 = jt(W0, 0, 0, 0, 1.42, 0, z.dead ? 0.5 * f : 0);
    W0 = jt(W0, 0, -1.05, 0, 0, 0, 0);
  }
  for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) W0[i] *= s;
  skin(m, W0, o, {
    x: z.x,
    z: z.z,
    s,
    d: hypot(z.x - cam.x, z.z - cam.z),
    hit: z.hit > 0 && !ice ? 1 : 0,
    seed: n % 17,
    head: !z.nohead,
    hm,
    pat: br || bt || pp || ice || m == 'runner' ? 0 : V0[3],
    hs: bt ? 1 : 1.14,
    eye: z.dead
      ? [0, 0, 0]
      : ice
        ? [0.4, 1.2, 2.4]
        : br
          ? [0.5, 1.1, 2]
          : bt
            ? [2.2, 0.3, 0.1]
            : run
              ? [2, 0.75, 0.15]
              : [1.9, 0.8, 0.18],
    t: ice
      ? ICE
      : tint(
          br ? [0.72, 0.73, 0.78] : pp ? [0.36, 0.38, 0.3] : run && kd != 'loot' ? SHR[n % 8] : V0[1],
          m == 'santa' ? V0[1] : m == 'suit' ? V0[1] : PNT[n % 4],
          br ? [0.5, 0.58, 0.66] : pp ? [0.52, 0.58, 0.4] : SKN[n % 4],
          br ? [0.1, 0.09, 0.1] : HRC[n % 3],
          V0[2],
        ),
  });
  if (ice) {
    for (let i = 0; i < 4; i++)
      bx(
        jt(
          null,
          z.x + sin(n + i * 1.6) * 0.3 * s,
          0.08,
          z.z + cos(n + i * 1.6) * 0.3 * s,
          0.3 * sin(i + n),
          i + n,
          0.3,
        ),
        0,
        0.1,
        0,
        0.12,
        0.34 + 0.1 * (i % 2),
        0.12,
        [0.65, 0.85, 1],
        0.25,
      );
    GL.pt(z.x, 1, z.z, 1.8, 0.03, 0.06, 0.1, 2);
  }
  if (kd == 'loot' && !z.dead) {
    const Q = jt(
      null,
      z.x - sin(z.yaw) * 0.38,
      1.25 + (z.hop || 0) + abs(sin(ph)) * 0.05,
      z.z - cos(z.yaw) * 0.38,
      0.2,
      z.yaw,
      0.15,
    );
    for (const [y, q] of [
      [-0.26, 0.2],
      [-0.12, 0.28],
      [0.04, 0.29],
      [0.18, 0.22],
      [0.29, 0.1],
    ])
      vt(Q, 0, y, 0, q, 0.16, [0.42, 0.26, 0.13]);
    bx(Q, 0.12, 0.3, 0.02, 0.16, 0.16, 0.16, [0.2, 0.7, 0.3], 0.6);
    bx(Q, -0.1, 0.32, 0, 0.15, 0.15, 0.15, [1, 0.75, 0.2], 0.9);
    GL.pt(z.x, 1.3, z.z, 3.2, 0.16, 0.11, 0.03, 2);
    if (R() < 0.5)
      FX.push({
        x: z.x,
        y: R(0.6, 1.6),
        z: z.z,
        vx: R(-0.5, 0.5),
        vy: 0.6,
        vz: R(-0.5, 0.5),
        s: 0.03,
        c: [1, 0.8, 0.3],
        e: 2.4,
        g: 1.5,
        l: 0.7,
      });
  }
  if (br) GL.pt(z.x, 1.3 * s, z.z, 5, 0.03, 0.06, 0.13, 2);
  if (pp && !z.dead) GL.pt(z.x, 1.15, z.z, 2.6, 0.035, 0.09, 0.01, 2);
};

let muz = [0, 0, 0];

const drawP = () => {
  const f = P.dead ? min(1, P.dead * 2.2) : 0;
  const J = GL.models.hero.J;
  const mv = min(1, P.mv / 4.5);
  const long = P.gun > 0 && P.gun < 5;
  const dir = mv > 0.05 ? atan2(P.str * -1, abs(P.fwd) + 0.001) : 0;
  const back = P.fwd < -0.2 ? -1 : 1;
  const hip = clamp(dir * back, -1, 1) * mv * 0.75;
  const ph = P.ph * back;
  const dr = P.busy > 0 && P.drink ? clamp(min((P.busy0 - P.busy) / 0.3, P.busy / 0.3), 0, 1) : 0;
  const wk = P.busy > 0 && !P.drink;
  const rl = max(P.rel > 0 ? sin((1 - P.rel / P.rel0) * PI) : 0, P.up > 0 ? min(1, P.up * 3.5) : 0, dr * 1.1);
  const br = sin(T * 1.8) * 0.008;
  const cr = 0.12;
  const Pz = {
    lean: 0.1 + 0.1 * mv * (back > 0 ? 1 : -0.3),
    hip: hip - 0.12,
    twist: -hip - 0.0 + (long ? -0.32 : -0.12),
    head: [-P.pitch * 0.55 + rl * 0.25, long ? 0.32 : 0.12, 0],
    sway: sin(ph) * 0.012 * mv,
    legs: [stepL(ph, 0.72 * mv, 1.05 * mv), stepL(ph + PI, 0.72 * mv, 1.05 * mv)].map(([a, b], i) => [
      a - cr * (i ? -0.6 : 1.4) * (1 - mv * 0.5),
      b + cr * 1.3,
    ]),
    wide: 0.07 * (1 - mv * 0.6),
  };
  const pt = -P.pitch - rl * 0.45;
  const gy = (long ? 1.335 : 1.4) + br - P.rec * 0.004 - rl * 0.08;
  const gp = [-0.11, gy + P.pitch * 0.1, long ? 0.27 : 0.47];
  const Gm = jt(null, ...gp, pt - P.rec * 0.02, 0.015, rl * 0.35);
  const sh = (x, y, z) => tp(Gm, [x, y, z]);
  const lh = [0, [0, -0.05, 0.27], [0, -0.03, 0.36], [0, -0.03, 0.29], [0, -0.03, 0.3]][P.gun];
  const mg = rl > 0.05 && long && !dr ? sh(0.03, -0.12 - rl * 0.14, 0.1) : null;
  if (P.dash > 0) {
    Pz.lean += 0.45;
    Pz.head[0] -= 0.3;
  }
  if (dr) Pz.head = [-0.5 * dr, 0, 0];
  Pz.arms = [
    {
      ik: mg || (long ? sh(0.02, lh[1] - 0.02, lh[2] - 0.07) : sh(0.035, -0.09, -0.05)),
      pole: [0.8, -1, 0.1],
      curl: 0.5,
    },
    { ik: sh(-0.012, -0.07, -0.085), pole: [-0.9, -1, -0.2], curl: 0.45 },
  ];
  if (dr)
    Pz.arms[0] = { ik: [0.09 - 0.05 * dr, 1.16 + 0.43 * dr, 0.3 - 0.07 * dr], pole: [1, -0.6, 0], curl: 0.7 };
  if (f) {
    Pz.arms = [
      [-0.5, 0.9 * f + 0.2, 0.4],
      [0.1, 1 * f + 0.2, 0.6],
    ];
    Pz.legs = [
      [-0.3 * f, 0.6 * f],
      [-0.1, 0.3 * f],
    ];
  }
  const o = pose(J, Pz);
  let W0 = jt(null, P.x, 0.12 * f * f, P.z, 0, P.yaw, 0);
  W0 = jt(W0, 0, 0, 0, -1.5 * f * f, 0, 0.1 * f);
  skin('hero', W0, o, {
    x: P.x,
    z: P.z,
    s: 1,
    d: cam.d,
    hit: 0,
    seed: 2,
    eye: [0, 0, 0],
    t: tint(hex('#5d4630'), hex('#34435c'), [0.8, 0.6, 0.47], hex('#2a1a10'), hex('#5d4630')),
  });
  const W1 = mm(W0, Gm);
  const L = f || wk ? 0 : gun(W1, P.gun, P.rec, G?.forged?.[P.gun]);
  if (dr > 0.2)
    bottle(jt(W0, 0.055, 1.6 - (1 - dr) * 0.4, 0.36 - 0.05 * dr, -2.0 * dr, 0, 0), PK[P.drink].c, 1.05);
  muz = tp(W1, [0, 0.04, L || 0.4]);
};

const drawA = a => {
  const J = GL.models.civ.J;
  const mv = a.mv ? 1 : 0;
  const o = pose(
    J,
    a.on
      ? {
          lean: 0.12 + mv * 0.2,
          twist: sin(a.ph) * 0.2 * mv,
          head: [0, sin(T * 0.7 + a.x) * 0.4 * (1 - mv), 0],
          legs: [stepL(a.ph, 0.8 * mv, 1.2 * mv), stepL(a.ph + PI, 0.8 * mv, 1.2 * mv)],
          arms: [
            [sin(a.ph) * 0.8 * mv, 0.1, 0.3 + mv, 0],
            [-sin(a.ph) * 0.8 * mv, 0.1, 0.3 + mv, 0],
          ],
        }
      : {
          lean: 0.35,
          head: [-0.3, sin(T) * 0.3, 0],
          legs: [
            [-1.1, 1.7],
            [-0.2, 1.75],
          ],
          arms: [
            [-2.5 + sin(T * 5) * 0.25, 0.3, 0.2, 0],
            [-0.6, 0.2, 1.2, 0],
          ],
        },
  );
  skin('civ', jt(null, a.x, 0, a.z, 0, a.yaw, 0), o, {
    x: a.x,
    z: a.z,
    s: 1,
    d: hypot(a.x - cam.x, a.z - cam.z),
    seed: 5,
    eye: [0, 0, 0],
    t: tint(a.c, [0.3, 0.32, 0.4], [0.84, 0.66, 0.54], [0.3, 0.19, 0.1], a.c),
  });
};
