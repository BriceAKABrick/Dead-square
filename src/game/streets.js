// Barricades that seal the square in Rounds mode, and the gates you pay to open.
const resMax = i => Math.round(RES[i] * (G?.forged?.[i] ? 1.5 : 1));

const gname = i => (G?.forged?.[i] ? FN[i] : GUNS[i].n);

const block = (x0, z0, x1, z1) => {
  for (let z = z0 - 2; z <= z1 + 2; z += 0.75)
    for (let x = x0 - 2; x <= x1 + 2; x += 0.75) {
      const n = W.id(x, z);
      if (n < 0) continue;
      const c = W.cell(n);
      const o = { x: c[0], z: c[1] };
      W.push(o, 0.5);
      W.blk[n] =
        hypot(o.x - c[0], o.z - c[1]) > 0.35 ||
        W.polys.some(P => c[0] > P.x0 && c[0] < P.x1 && c[1] > P.z0 && c[1] < P.z1 && W.inside(P, c[0], c[1]))
          ? 1
          : 0;
    }
};

const seg = (a, b, g, hw = 1.15) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l = hypot(dx, dz);
  const nx = (-dz / l) * hw;
  const nz = (dx / l) * hw;
  let p = [
    [a[0] + nx, a[1] + nz],
    [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz],
    [a[0] - nx, a[1] - nz],
  ];
  let s = 0;
  p.forEach((q, i) => {
    const r = p[(i + 1) % 4];
    s += q[0] * r[1] - r[0] * q[1];
  });
  const ref = W.polys[0].p;
  let rs = 0;
  ref.forEach((q, i) => {
    const r = ref[(i + 1) % ref.length];
    rs += q[0] * r[1] - r[0] * q[1];
  });
  if (s * rs < 0) p.reverse();
  const xs = p.map(q => q[0]);
  const zs = p.map(q => q[1]);
  const o = {
    p,
    h: 1.2,
    shot: false,
    gate: g,
    x0: min(...xs),
    x1: max(...xs),
    z0: min(...zs),
    z1: max(...zs),
  };
  W.polys.push(o);
  return o;
};

const setGates = on => {
  const old = W.polys.filter(p => p.gate);
  W.polys = W.polys.filter(p => !p.gate);
  for (let i = GL.cars.length; i--;) if (GL.cars[i].gate) GL.cars.splice(i, 1);
  const oc = W.circles.filter(c => c[3]);
  W.circles.splice(0, W.circles.length, ...W.circles.filter(c => !c[3]));
  for (const c of oc) block(c[0] - 1, c[1] - 1, c[0] + 1, c[1] + 1);
  for (const p of old) block(p.x0, p.z0, p.x1, p.z1);
  if (!on) return [];
  return GATES.map((g, gi) => {
    const [ax, az] = g.a;
    const [bx, bz] = g.b;
    const L = hypot(bx - ax, bz - az);
    const u = [(bx - ax) / L, (bz - az) / L];
    const at = t => [ax + u[0] * t, az + u[1] * t];
    const m = L / 2;
    const w = g.buy ? 4.4 : 0;
    const o = { ...g, u, L, yaw: atan2(u[0], u[1]), c: at(m), open: 0, t: 0 };
    const col = ['#8c2f2b', '#2f4a6b', '#c8c5bc', '#3d4245', '#6b7a5a', '#b08a3a'].map(hex);
    const fill = (s, e) => {
      const n = max(1, floor((e - s) / 4.9));
      const st = (e - s) / n;
      for (let i = 0; i < n; i++) {
        if (e - s < 3.6) break;
        const p = at(s + (i + 0.5) * st);
        const k = (gi * 3 + i) % 4 == 1 ? 'truck' : 'sedan';
        const j = (((gi * 7 + i * 5) % 5) - 2) * 0.05;
        GL.cars.push({
          k,
          M: GL.jt(null, p[0], 0, p[1], 0, o.yaw + j + (i % 2 ? PI : 0), 0),
          c: col[(gi + i * 2) % 6],
          gate: 1,
        });
      }
    };
    if (g.buy) {
      fill(0, m - w);
      fill(m + w, L);
      o.p = [seg(g.a, at(m - w), 1), seg(at(m + w), g.b, 1)];
      o.mid = seg(at(m - w), at(m + w), 1);
      o.p.push(o.mid);
    } else {
      fill(0, L);
      o.p = [seg(g.a, g.b, 1)];
    }
    for (const p of o.p) block(p.x0, p.z0, p.x1, p.z1);
    return o;
  });
};

const openGate = g => {
  g.open = 1;
  W.polys = W.polys.filter(p => p !== g.mid);
  block(g.mid.x0, g.mid.z0, g.mid.x1, g.mid.z1);
  W.flow(P.x, P.z);
  for (let k = -4; k <= 4; k++) {
    const x = g.c[0] + g.u[0] * k;
    const z = g.c[1] + g.u[1] * k;
    puff(x, R(0.4, 1.6), z, 7, [0.42, 0.27, 0.14], 6, 0.22, 0, 11);
    puff(x, 0.3, z, 6, [0.85, 0.88, 0.95], 5, 0.12, 0.2, 7);
  }
  SND.boom(g.c);
  shake = min(0.6, shake + 0.35);
  BEAMS.push({ k: 'ring', x: g.c[0], z: g.c[1], c: [1, 0.75, 0.4], t: 0.7, T: 0.7, r: 9 });
};
