// Boarded doorways: the only places the dead come from. They wait inside, tear the boards off and climb out.
// q = metres out from the building wall. Inside the wall is negative, the boards are at BQ.
const BQ = 1.2;
const BOARDS = 6;
let ENT = [];

// Finds a fixed set of doorways on real building walls once, spaced out along the streets.
const makeEntries = () => {
  W.flow(27, 20);
  const D0 = W.D.slice();
  const list = [];
  const b = TOWN.bounds;
  for (const p of W.polys) {
    if (!p.shot || p.gate || p.h < 2.5) continue;
    if (p.x0 > -32 && p.x1 < 32 && p.z0 > -50 && p.z1 < 50) continue; // the courthouse stays clean
    p.p.forEach((a, i) => {
      const c = p.p[(i + 1) % p.p.length];
      const L = hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 4) return;
      const ux = (c[0] - a[0]) / L;
      const uz = (c[1] - a[1]) / L;
      let nx = uz;
      let nz = -ux;
      const mx = (a[0] + c[0]) / 2;
      const mz = (a[1] + c[1]) / 2;
      if (W.inside(p, mx + nx * 0.2, mz + nz * 0.2)) {
        nx = -nx;
        nz = -nz;
      }
      for (let t = 1.8; t <= L - 1.8; t += 1.2) {
        const x = a[0] + ux * t;
        const z = a[1] + uz * t;
        const fx = x + nx * 2.5;
        const fz = z + nz * 2.5;
        if (fx < b.x0 + 3 || fx > b.x1 - 3 || fz < b.z0 + 3 || fz > b.z1 - 3) continue;
        const n = W.id(fx, fz);
        if (n < 0 || W.blk[n] || D0[n] == 65535) continue;
        // the porch, the climb-out spot and the ground in front must be clear, with solid wall behind
        const free = [
          [0.75, -1],
          [0.75, 1],
          [1.6, -1.1],
          [1.6, 1.1],
          [2.6, 0],
          [3.4, 0],
        ].every(([q, s]) => {
          const o = { x: x + nx * q + ux * s, z: z + nz * q + uz * s };
          const k = [o.x, o.z];
          W.push(o, 0.45);
          return hypot(o.x - k[0], o.z - k[1]) < 0.02;
        });
        if (!free || !W.inside(p, x - nx * 1.7, z - nz * 1.7)) continue;
        const keep = [...BOXAT, ...TANKS, [-29.5, 42], [-29.5, -41], [30, 41], [60.6, -58], [62.2, 14.2]];
        keep.push([-58.2, -29.6], [61.9, -97], [60.6, 184.6]);
        if (keep.some(k => hypot(k[0] - fx, k[1] - fz) < 4.6)) continue;
        if (GATES.some(g => hypot((g.a[0] + g.b[0]) / 2 - fx, (g.a[1] + g.b[1]) / 2 - fz) < 7)) continue;
        list.push({ x, z, nx, nz, ux, uz, fx, fz, d: D0[n] });
      }
    });
  }
  list.sort((p, q) => p.d - q.d);
  ENT = [];
  for (const e of list)
    if (ENT.every(o => hypot(o.x - e.x, o.z - e.z) > (e.d < 110 ? ENTGAP : ENTGAP * 1.4))) {
      e.yaw = atan2(e.nx, e.nz);
      ENT.push(e);
    }
  for (const e of ENT) {
    const p = s => [e.x + e.nx * 0.65 + e.ux * s, e.z + e.nz * 0.65 + e.uz * s];
    const o = seg(p(-1.15), p(1.15), 0, 0.65);
    block(o.x0, o.z0, o.x1, o.z1);
  }
};

const resetEntries = () => {
  if (!ENT.length) makeEntries();
  for (const e of ENT) {
    e.b = Array(BOARDS).fill(1); // boards still up
    e.v = Array(BOARDS).fill(1); // 0 to 1 as a board swings into place
    e.shake = 0;
    e.busy = 0;
    e.paid = 0;
  }
  P.fix = null;
};

const boards = e => e.b.reduce((a, b) => a + b, 0);
const entAt = (e, q, s = 0) => [e.x + e.nx * q + e.ux * s, e.z + e.nz * q + e.uz * s];

// The doorway a new zombie uses: one of the nearest that can reach the player, not already packed.
const pickEntry = () => {
  const l = [];
  for (const e of ENT) {
    const n = W.D[W.id(e.fx, e.fz)];
    if (n == 65535) continue;
    const c = Z.filter(z => !z.dead && z.en == e).length;
    if (c < 4) l.push([n * 1.3 + c * 9 + R(7), e]);
  }
  l.sort((a, b) => a[0] - b[0]);
  return l.length ? l[min(l.length - 1, floor(R() ** 1.5 * 5))][1] : null;
};

const breakBoard = (e, n = 1) => {
  while (n-- > 0) {
    const i = e.b.lastIndexOf(1);
    if (i < 0) return;
    e.b[i] = 0;
    const y = 0.5 + i * 0.31;
    const [x, z] = entAt(e, BQ + 0.1);
    FX.push({
      x,
      y,
      z,
      vx: e.nx * R(2, 4) + e.ux * R(-1.5, 1.5),
      vy: R(1, 3),
      vz: e.nz * R(2, 4) + e.uz * R(-1.5, 1.5),
      s: 0.16,
      w: 1.5,
      c: [0.42, 0.28, 0.16],
      e: 0,
      g: 9,
      l: 1.6,
    });
    puff(x, y, z, 6, [0.5, 0.35, 0.2], 2.6, 0.05, 0.4, 8);
    SND.crack([x, z]);
  }
  e.shake = 0.3;
};

const blowOpen = e => {
  if (boards(e)) SND.boom([e.fx, e.fz]);
  breakBoard(e, BOARDS);
};

// One zombie at a doorway. Returns once it has climbed out into the street.
const enter = (z, dt) => {
  const e = z.en;
  const mates = Z.filter(o => o.en == e && !o.dead);
  const rank = mates.indexOf(z);
  const fast = z.kind == 'run' || z.gait > 1;
  const slot = rank < 2 ? (mates.length > 1 ? (rank ? 0.42 : -0.42) : 0) : z.side * 0.3;
  z.es += (slot - z.es) * min(1, dt * 4);
  z.mv = 0;
  z.tear = 0;
  if (z.climb > 0) {
    z.climb += dt / (fast ? 0.75 : z.kind == 'brute' ? 1.5 : 1.15);
    const k = min(1, z.climb);
    z.eq = 0.74 + 1.4 * k * k * (3 - 2 * k);
    z.hop = sin(k * PI) * 0.42;
    z.es *= 1 - dt * 3;
    if (k >= 1) {
      e.busy = 0;
      z.en = null;
      z.climb = 0;
      z.hop = 0;
      z.atk = 0.25;
      SND.groan(z);
    }
  } else {
    const goal = rank < 2 ? 0.74 : -0.3 - (rank - 2) * 0.8;
    const go = goal - z.eq;
    if (abs(go) > 0.05) {
      const v = min(abs(go), (fast ? 2.4 : 1.2) * dt) * Math.sign(go);
      z.eq += v;
      z.mv = 1.2;
      z.ph += dt * 3.2;
    } else if (rank < 2) {
      // player standing at the boards: swipe through the gap
      const px = P.x - e.x;
      const pz = P.z - e.z;
      const out = px * e.nx + pz * e.nz;
      const lat = px * e.ux + pz * e.uz;
      const close = out < 2.45 && abs(lat) < 1.25 && !P.dead;
      if (close && z.atk <= 0 && boards(e) < BOARDS && z.kind != 'pop') {
        z.atk = 1.5;
        z.sw = SWING;
        z.am = R(3) | 0;
        SND.snarl(z);
      }
      if (z.sw > 0) {
        if ((z.sw -= dt) <= 0 && close) hurtP(hitDmg(z) * 0.7, e.fx, e.fz);
      } else if (boards(e)) {
        z.tear = 1;
        z.tt = (z.tt ?? R(0.5, 1.1)) - dt;
        if (z.tt <= 0) {
          z.tt = (z.kind == 'brute' ? 0.7 : fast ? 0.85 : 1.35) * R(0.8, 1.25);
          breakBoard(e, z.kind == 'brute' ? 2 : 1);
          if (R() < 0.5) SND.groan(z);
        }
      } else if (!(e.busy > 0)) {
        e.busy = 1.6;
        z.climb = 0.01;
      }
    }
  }
  const q = entAt(e, z.eq, z.es);
  z.x = q[0];
  z.z = q[1];
  z.yaw = e.yaw;
};

// Boards going back up, and doorway timers.
const entries = dt => {
  for (const e of ENT) {
    e.shake = max(0, e.shake - dt);
    e.busy = max(0, e.busy - dt);
    for (let i = 0; i < BOARDS; i++) if (e.b[i] && e.v[i] < 1) e.v[i] = min(1, e.v[i] + dt * 4.5);
  }
  const e = P.fix;
  if (!e) return;
  if (P.dead || G.over || hypot(P.x - e.fx, P.z - e.fz) > 2.6 || boards(e) >= BOARDS) {
    P.fix = null;
    return;
  }
  if (e.busy > 0) return;
  if ((P.ft -= dt) > 0) return;
  P.ft = P.fast > 1 ? 0.42 : 0.62;
  const i = e.b.indexOf(0);
  e.b[i] = 1;
  e.v[i] = 0;
  SND.hammer();
  const [x, z] = entAt(e, BQ + 0.1);
  puff(x, 0.5 + i * 0.31, z, 5, [1, 0.75, 0.4], 2, 0.03, 1.2, 6);
  // a small wage for boarding up, capped each round so it cannot be farmed
  if (G.rounds && G.wage > 0) {
    G.wage -= 10;
    earn(10, x, 1.9, z);
  }
  if (boards(e) == BOARDS) feed('Boarded up', 'g');
};

const fixAll = () => {
  for (const e of ENT) {
    if (e.busy > 0) continue;
    e.b.fill(1);
    e.v = e.v.map((_, i) => -i * 0.35);
  }
  for (let i = 0; i < 6; i++) setTimeout(() => SND.hammer(), i * 110);
};

const drawEntry = e => {
  const far = hypot(e.x - P.x, e.z - P.z);
  if (far > 62) return;
  const j = e.shake > 0 ? sin(T * 70) * 0.03 * (e.shake / 0.3) : 0;
  const M = jt(null, e.x, 0, e.z, 0, e.yaw, 0);
  const D1 = [0.24, 0.16, 0.09];
  const n = boards(e);
  // dark inside, plank sides, posts, sill and a snowy roof
  GL.bx(M, 0, 1.2, 0.52, 2.2, 2.4, 0.05, [0.006, 0.007, 0.012]);
  GL.bx(M, 0, 0.03, 0.72, 2.2, 0.06, 0.95, [0.03, 0.025, 0.022]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) GL.bx(M, s * 1.12, 0.3 + i * 0.59, 0.6, 0.07, 0.55, 1.2, i % 2 ? TIM : D1);
    GL.bx(M, s * 1.1, 1.2, BQ, 0.17, 2.4, 0.17, D1);
  }
  GL.bx(M, 0, 0.22, BQ, 2.1, 0.44, 0.14, TIM);
  GL.bx(M, 0, 0.46, BQ + 0.02, 2.2, 0.06, 0.24, D1);
  GL.bx(M, 0, 2.42, 0.68, 2.6, 0.12, 1.5, D1);
  GL.bx(M, 0, 2.53, 0.68, 2.64, 0.12, 1.54, SNO);
  for (let i = 0; i < 5; i++)
    GL.bx(M, -1.05 + i * 0.52, 2.31, 1.42, 0.035, 0.14 + ((i * 7) % 4) * 0.05, 0.035, [0.7, 0.85, 1]);
  for (let i = 0; i < BOARDS; i++) {
    if (!e.b[i] || e.v[i] <= 0) continue;
    const v = e.v[i];
    const y = 0.64 + i * 0.31 + (1 - v) * 0.5;
    const Q = jt(
      M,
      j * (i % 2 ? 1 : -1),
      y,
      BQ + 0.1 + (1 - v) * 0.9,
      0,
      (1 - v) * 0.8,
      [0.05, -0.07, 0.03, 0.09, -0.04, 0.06][i],
    );
    GL.bx(
      Q,
      0,
      0,
      0,
      2.36,
      0.21,
      0.055,
      [
        [0.27, 0.18, 0.1],
        [0.33, 0.22, 0.13],
        [0.29, 0.2, 0.125],
      ][i % 3],
    );
    for (const s of [-1.06, 1.06]) GL.bx(Q, s, 0, 0.03, 0.035, 0.035, 0.03, MT0, -0.3);
  }
  // lantern: warm when boarded, red when something is getting through
  const c = n > 3 ? [1, 0.62, 0.25] : n ? [1, 0.35, 0.12] : [1, 0.12, 0.06];
  const k = n > 3 ? 0.8 : 0.75 + 0.25 * sin(T * 9);
  GL.bx(M, 0, 2.2, 1.38, 0.16, 0.2, 0.16, c, k);
  GL.bx(M, 0, 2.32, 1.38, 0.2, 0.04, 0.2, MT0, -0.4);
  const l = entAt(e, 1.6);
  GL.pt(l[0], 2.15, l[1], 1.7, c[0] * 0.2 * k, c[1] * 0.2 * k, c[2] * 0.2 * k, 2);
  if (far < 26) glow(l[0], 1.9, l[1], 5, c, 0.24 * k);
};
