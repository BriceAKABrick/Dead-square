// Creating zombies.

const spawn = (kind, near = 20, far = 40, pos) => {
  const K = KINDS[kind];
  const o = {
    kind,
    K,
    x: 0,
    z: 0,
    yaw: 0,
    ph: R(6),
    t: 0,
    up: 0,
    hit: 0,
    atk: 0,
    dead: 0,
    dn: 0,
    hop: 0,
    lc: R(1, 4),
    stuck: 0,
    seed: R(1000) | 0,
    sp: K.sp * R(0.85, 1.2),
    side: R(-1, 1),
  };
  if (pos) {
    o.x = pos[0];
    o.z = pos[1];
  } else {
    let ok = 0;
    for (let k = 0; k < 60 && !ok; k++) {
      const n = R(W.NC) | 0;
      const d = W.D[n] * 1.5 * 0.85;
      if (W.blk[n] || d < near || d > far) continue;
      const c = W.cell(n);
      const h = hypot(c[0] - P.x, c[1] - P.z);
      if (h < near * 0.7) continue;
      const a = abs(wrap(atan2(c[0] - P.x, c[1] - P.z) - P.yaw));
      if (k < 35 && a < 0.55 && h < 26 && W.sees(P.x, P.z, ...c)) continue;
      o.x = c[0];
      o.z = c[1];
      ok = 1;
    }
    if (!ok) return null;
  }
  if (kind == 'loot') o.seed = 6;
  if (kind == 'walk' && R() < 0.1) {
    o.cr = 1;
    o.sp *= 0.72;
  }
  o.max = o.hp = K.hp * G.hard * (o.cr ? 0.7 : 1);
  o.yaw = atan2(P.x - o.x, P.z - o.z);
  Z.push(o);
  puff(o.x, 0.1, o.z, 14, [0.75, 0.8, 0.9], 2.4, 0.05);
  return o;
};

const mix = w => {
  const r = R();
  if (w.pop && r < w.pop) return 'pop';
  if (w.brute && r < w.pop + w.brute) return 'brute';
  return R() < (w.run || 0) ? 'run' : 'walk';
};

const wave = (dt, cap, rate, w) => {
  G.sp -= dt;
  if (G.sp <= 0 && Z.filter(z => !z.dead).length < cap) {
    G.sp = rate * R(0.6, 1.4);
    spawn(mix(w));
  }
};
