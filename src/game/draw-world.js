// Drawing pickups, props, tracers and markers each frame.
const drawWorld = () => {
  const m = G;
  for (const q of DEC)
    if (hypot(q[0] - P.x, q[1] - P.z) < 34) {
      const g = min(1, (T - q[3]) * 2.5);
      const r0 = q[2] * g;
      for (let i = 0; i < 5; i++) {
        const a = i * 2.3 + q[3];
        const d = i ? r0 * (0.75 + 0.35 * sin(i * 5 + q[3])) : 0;
        GL.tb(
          jt(null, q[0] + cos(a) * d, 0.02 + i * 0.001, q[1] + sin(a) * d, PI / 2, 0, 0),
          0,
          0,
          0,
          r0 * (i ? 0.2 + 0.16 * sin(i * 3 + q[3]) ** 2 : 0.62),
          0.02,
          q[2] > 1.2 ? [0.07, 0.065, 0.07] : [0.3, 0.018, 0.016],
        );
      }
    }
  if (m) {
    for (const e of ENT) drawEntry(e);
    for (const t of m.tanks) if (!t.gone && hypot(t.x - P.x, t.z - P.z) < 60) tank(t);
    for (const g of m.gates) drawGate(g);
    for (const s of m.shops) {
      if (s.k != 'forge' && s.k != 'box' && hypot(s.x - P.x, s.z - P.z) > 85) continue;
      s.k == 'box'
        ? drawBox(s)
        : s.k == 'wall'
          ? drawWall(s)
          : s.k == 'forge'
            ? drawForge(s)
            : s.k == 'tree'
              ? treeFx(s)
              : drawPerk(s);
    }
    if (m.nuke) {
      const n = m.nuke;
      const r = n.t * 24;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283;
        GL.pt(n.x + cos(a) * r, 1, n.z + sin(a) * r, 3.4, 0.35, 0.4, 0.55, 2);
      }
      icon('bell', sc(jt(null, n.x, 9 + n.t, n.z, 0, T, 0), 5));
      GL.pt(n.x, 8 + n.t, n.z, 14, 0.35, 0.33, 0.25, 2);
      glow(n.x, 5, n.z, 40, [2, 2, 2.4], max(0, 1.6 - n.t));
    }
  }
  for (const d of DROP) {
    if (d.pw) {
      if (d.t < 6 && (T * (d.t < 2.5 ? 9 : 5)) % 1 > 0.6) continue;
      const c = PW[d.k].c;
      const g = d.a < 0.45 ? (1.25 * sin(min(1, d.a / 0.45) * PI * 0.62)) / 0.93 : 1;
      const y = 1.05 + sin(T * 2.6) * 0.1;
      icon(d.k, sc(jt(null, d.x, y * g, d.z, 0, T * 2.2, 0.12), 1.15 * g));
      GL.pt(d.x, y, d.z, 2.6, c[0] * 0.3, c[1] * 0.3, c[2] * 0.3, 2);
      GL.pt(d.x, 0.1, d.z, 3.4, c[0] * 0.16, c[1] * 0.16, c[2] * 0.16, 2);
      col(d.x, d.z, c, 7);
      glow(d.x, 1.4, d.z, 9, c, 1.6);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283 + T * 1.6;
        GL.pt(d.x + cos(a) * 0.75, 0.1, d.z + sin(a) * 0.75, 0.16, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 1);
      }
      for (let i = 0; i < 8; i++) {
        const q = (T * 0.6 + i / 8) % 1;
        const a = i * 2.4 - T * 3;
        GL.pt(
          d.x + cos(a) * 0.6 * (1 - q * 0.5),
          q * 2.4,
          d.z + sin(a) * 0.6 * (1 - q * 0.5),
          0.08,
          c[0] * 2 * (1 - q),
          c[1] * 2 * (1 - q),
          c[2] * 2 * (1 - q),
          1,
        );
      }
      continue;
    }
    const M = jt(null, d.x, 0.5 + sin(T * 3) * 0.08, d.z, 0, T * 2, 0);
    if (d.k == 'med') {
      bx(M, 0, 0, 0, 0.5, 0.36, 0.2, [0.95, 0.95, 0.95], 0.3);
      bx(M, 0, 0, 0, 0.26, 0.09, 0.22, [0.9, 0.1, 0.1], 1);
      bx(M, 0, 0, 0, 0.09, 0.26, 0.22, [0.9, 0.1, 0.1], 1);
    } else bx(M, 0, 0, 0, 0.24, 0.32, 0.24, [0.3, 0.42, 0.2], 0.5);
    GL.pt(d.x, 0.6, d.z, 1.8, 0.06, 0.065, 0.08, 2);
  }
  for (const n of NADE)
    bx(jt(null, n.x, n.y, n.z, T * 9, T * 7, 0), 0, 0, 0, 0.2, 0.26, 0.2, [0.25, 0.36, 0.18]);
  if (m) {
    if (m.id == 1)
      for (const c of m.left) {
        const M = jt(null, c.x, 0.42, c.z, 0, 0.4, 0);
        bx(M, 0, 0, 0, 0.95, 0.8, 0.75, [0.62, 0.45, 0.24], 0.12);
        bx(M, 0, 0, 0, 1, 0.12, 0.8, [0.35, 0.24, 0.14]);
        GL.pt(c.x, 1, c.z, 4, 0.12, 0.08, 0.025, 2);
        beacon(c.x, c.z);
      }
    if (m.mark && !(m.id == 1 && m.left.length) && m.id != 4) beacon(m.mark[0], m.mark[1]);
    if (m.id == 3)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283 + T * 0.15;
        bx(
          jt(null, 59 + cos(a) * 9, 0.06, 194 + sin(a) * 9, 0, -a, 0),
          0,
          0,
          0,
          0.14,
          0.06,
          1,
          [1, 0.8, 0.4],
          1.4,
        );
      }
  }
  for (const f of FX)
    bx(
      jt(null, f.x, f.y, f.z, f.l * 9, f.l * 7, 0),
      0,
      0,
      0,
      f.w || f.s,
      f.w ? f.s * 0.35 : f.s,
      f.s,
      f.c,
      f.e,
    );
  for (const b of BEAMS) {
    if (b.k == 'shot')
      GL.beam(b.a, b.b, b.fg ? 0.03 : 0.018, b.fg ? [0.3, 0.85, 1] : [1, 0.75, 0.4], b.fg ? 1.6 : 1.1);
    else if (b.k == 'ring') {
      const q = 1 - b.t / b.T;
      const R1 = b.r * (1 - (1 - q) ** 2.5);
      const k = 1 - q;
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * 6.283;
        GL.pt(
          b.x + cos(a) * R1,
          0.5,
          b.z + sin(a) * R1,
          1.7,
          b.c[0] * 0.5 * k,
          b.c[1] * 0.5 * k,
          b.c[2] * 0.5 * k,
          2,
        );
      }
      GL.pt(b.x, 1, b.z, b.r, b.c[0] * 0.25 * k, b.c[1] * 0.25 * k, b.c[2] * 0.25 * k, 2);
      glow(b.x, 1.6, b.z, b.r * 1.6, b.c, 3 * k);
    } else if (b.k == 'arc') {
      let p = b.a;
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        const q = b.a.map((v, k) => v + (b.b[k] - v) * t + (i < 6 ? R(-0.28, 0.28) : 0));
        GL.beam(p, q, 0.035, [0.35, 0.65, 1], 1.8);
        p = q;
      }
      GL.pt(...b.b, 2.4, 0.5, 1, 2.4, 2);
    } else {
      const t = b.t / 0.45;
      GL.pt(b.x, 1, b.z, (1 - t) * 9 + 4, t * 9, t * 4, t * 1, 2);
    }
  }
};

const beacon = (x, z) => {
  for (let i = 0; i < 9; i++)
    GL.pt(x, 1 + i * 1.5, z, 2.2, 0.16 * (1 - i / 9), 0.11 * (1 - i / 9), 0.04 * (1 - i / 9), 2);
  bx(
    jt(null, x, 2.6 + sin(T * 3) * 0.15, z, PI / 4, T * 2, PI / 4),
    0,
    0,
    0,
    0.34,
    0.34,
    0.34,
    [1, 0.8, 0.35],
    1.6,
  );
};
