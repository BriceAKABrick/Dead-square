// Creating zombies.

// pos given: rises out of the snow there (the Bride). Otherwise it comes through a boarded doorway.
const spawn = (kind, pos) => {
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
    const e = pickEntry();
    if (!e) return null;
    o.en = e;
    o.eq = -1.6 - R(0.8);
    o.es = o.side * 0.3;
    o.up = 1;
    const q = entAt(e, o.eq, o.es);
    o.x = q[0];
    o.z = q[1];
    if (kind == 'loot') blowOpen(e);
  }
  if (kind == 'loot') o.seed = 6;
  // how it moves: 0 shuffle, 1 jog, 2 sprint
  const roll = G.rounds ? G.round * 8 + R(35) : G.id * 6 + G.tier * 8 + R(62);
  o.gait = kind == 'run' ? 2 : kind != 'walk' ? 0 : roll < JOG ? 0 : roll < SPRINT ? 1 : 2;
  setGait(o);
  o.max = o.hp = K.hp * G.hard * (o.cr ? 0.7 : 1);
  o.yaw = atan2(P.x - o.x, P.z - o.z);
  Z.push(o);
  if (pos) puff(o.x, 0.1, o.z, 14, [0.75, 0.8, 0.9], 2.4, 0.05);
  return o;
};

const setGait = z => {
  if (z.kind == 'walk') z.sp = [1.45, 2.9, 4.4][z.gait] * R(0.88, 1.14);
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
