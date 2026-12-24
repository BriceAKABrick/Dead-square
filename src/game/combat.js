// Damage, explosions, aim assist, shooting, reloading, bombs.

const hurtZ = (z, d, head, dir) => {
  if (z.dead) return;
  const ice = G.pw.frz > 0 && z.kind != 'bride';
  const cr = z.cr || z.dn > 0;
  if (G.pw.ins > 0) d = z.kind == 'bride' ? d * 3 : 1e9;
  if (ice) d *= 1.5;
  z.hp -= d;
  z.hit = 0.12;
  // a heavy hit staggers it: slower, swing broken off
  if ((head || d > z.max * 0.4) && z.hp > 0 && z.kind != 'brute' && z.kind != 'bride' && !(z.sg > 0)) {
    z.sg = 0.55;
    z.sgs = R() < 0.5 ? 1 : -1;
    z.sw = 0;
  }
  const C = ice
    ? [0.7, 0.88, 1]
    : z.kind == 'bride'
      ? [0.6, 0.75, 0.95]
      : z.kind == 'pop'
        ? [0.4, 0.55, 0.08]
        : [0.34, 0.02, 0.02];
  const hy = cr ? [0.3, 0.42] : ht(z);
  puff(z.x, hy[head ? 1 : 0], z.z, head ? 13 : 7, C, 3.2, 0.055);
  if (z.kind != 'brute' && z.kind != 'bride' && !ice) {
    z.x += dir[0] * 0.09;
    z.z += dir[1] * 0.09;
  }
  if (z.kind == 'walk' && !z.cr && !z.en && !head && z.hp > 0 && z.hp < z.max * 0.38 && R() < 0.22) {
    z.cr = 1;
    z.sp = 1.1;
    puff(z.x, 0.5, z.z, 16, C, 3.4, 0.08);
  }
  if (G.rounds && z.hp > 0 && !z.quiet && !(z.pt > T)) {
    z.pt = T + 0.09;
    earn(10, z.x, hy[1] + 0.25, z.z);
  }
  if (z.hp <= 0) {
    z.dead = 0.01;
    z.fall = z.dn > 0 ? -1 : R() < 0.5 ? 1 : -1;
    z.nohead = head && z.kind != 'bride';
    if (ice) {
      z.dead = 9;
      puff(z.x, 1, z.z, 34, C, 5, 0.1, 0.25);
      SND.ice();
    } else splat(z.x, z.z, z.K.s * 0.62);
    if (z.nohead) {
      SND.head([z.x, z.z]);
      puff(z.x, hy[1], z.z, 26, C, 5, 0.085);
      G.heads++;
    } else if (!ice && R() < 0.7) SND.die(z);
    hitT = 0.16;
    killT = 0.16;
    SND.kill();
    G.kills++;
    G.combo++;
    G.ct = 3.2;
    G.bestc = max(G.bestc, G.combo);
    if (G.mt > T) G.mk++;
    else G.mk = 1;
    G.mt = T + 0.45;
    if (G.mk == 3) feed('Triple kill', 'g');
    if (G.mk == 5) {
      feed('Five at once', 'g');
      G.rounds && earn(200, P.x, 2.3, P.z, 'big');
    }
    if (G.mk == 9) feed('Massacre', 'g');
    if (head) {
      G.hs = (G.hs || 0) + 1;
      if (G.hs % 5 == 0) {
        feed(G.hs + ' headshots in a row', 'g');
        if (G.rounds) earn(150, P.x, 2.3, P.z, 'big');
      }
    } else if (!z.quiet) G.hs = 0;
    const pay = Math.round(
      z.K.pay * (1 + min(20, G.combo - 1) * 0.08) * (head ? 1.4 : 1) * (1 + 0.25 * G.tier),
    );
    if (z.quiet && G.rounds) {
      G.cash += Math.round(pay * 0.3);
    } else if (G.rounds) {
      earn(head ? 100 : 60, z.x, hy[1] + 0.3, z.z, head ? 'head' : 'kill');
      G.cash += Math.round(pay * 0.6);
    } else earn(pay, z.x, hy[1] + 0.3, z.z, head ? 'head' : 'kill');
    if (z.kind == 'pop') boom(z.x, z.z, 4.2, 150, 22);
    else if (z.kind == 'loot') {
      dropPw(z.x, z.z);
      earn(300, z.x, 2.2, z.z, 'big');
      feed('Gifts returned', 'g');
    } else if (z.kind == 'bride' && G.rounds) {
      dropPw(z.x, z.z, 'max');
      earn(1500, z.x, 2.4, z.z, 'big');
      G.slow = 0.8;
    } else {
      G.pity++;
      if (G.pn < 4 && R() < 0.008 + 0.0016 * G.pity && !z.quiet) {
        G.pity = 0;
        G.pn++;
        dropPw(z.x, z.z);
      } else if (R() < 0.045 || z.kind == 'brute')
        DROP.push({ x: z.x, z: z.z, k: R() < 0.6 ? 'med' : 'nade', t: 18 });
    }
  }
};

const hurtP = (d, x, z) => {
  if (P.dead || G.over || P.safe > 0 || !d) return;
  if (x != null) P.hd = [x, z, T];
  P.hp -= d * (1 + 0.12 * (G.rounds ? 0 : G.tier));
  P.hurt = 0;
  P.safe = 0.3;
  shake = min(0.5, shake + 0.25);
  SND.hurt();
  if (P.hp <= 0 && G.perk.egg) return wind();
  if (P.hp <= 0) {
    P.hp = 0;
    P.dead = 0.01;
    G.over = 1;
    G.end = 2.4;
    say('You went down', '', 2.4);
  }
};

const boom = (x, z, r, d, self) => {
  SND.boom([x, z]);
  splat(x, z, 1.6);
  BEAMS.push({ k: 'ring', x, z, c: [1, 0.6, 0.25], t: 0.4, T: 0.4, r: r * 1.1 });
  for (const t of G.tanks) if (!t.f && !t.gone && hypot(t.x - x, t.z - z) < r) t.f = R(0.12, 0.4);
  shake = min(0.8, shake + 7 / (3 + hypot(x - P.x, z - P.z)));
  BEAMS.push({ k: 'boom', x, z, t: 0.45 });
  puff(x, 0.6, z, 26, [1, 0.55, 0.15], 8, 0.22, 1.5, 7);
  puff(x, 0.4, z, 14, [0.2, 0.2, 0.23], 5, 0.35, 0, 3);
  for (const q of [...Z])
    if (!q.dead) {
      const h = hypot(q.x - x, q.z - z);
      if (h < r + 0.4) {
        hurtZ(q, d * (1 - (0.5 * h) / r), 0, [(q.x - x) / (h || 1), (q.z - z) / (h || 1)]);
        // survivors of a blast often lose their legs
        if (!q.dead && q.kind == 'walk' && !q.cr && !q.en && R() < 0.5) {
          q.cr = 1;
          q.sp = 1.1;
          puff(q.x, 0.5, q.z, 16, [0.34, 0.02, 0.02], 3.4, 0.08);
        }
      }
    }
  if (self && hypot(P.x - x, P.z - z) < r * 0.8) hurtP(self, x, z);
};

// Rounds uses two or three hits to go down; missions keep each enemy's own damage.
const hitDmg = z => (G.rounds ? max(z.K.dmg, z.K.dmg && ROUNDHIT) : z.K.dmg);

const ht = z => (z.cr || z.dn > 0 ? [0.3, 0.42] : [1.12 * z.K.s, 1.66 * z.K.s]);

// best enemy inside the aim cone: this is the auto lock-on
const lock = (rg, wide = 1) => {
  let best = null;
  let bs = 1e9;
  const f = cam.f;
  for (const z of Z) {
    if (z.dead || z.up < 0.55) continue;
    const dx = z.x - cam.x;
    const dz = z.z - cam.z;
    const d = hypot(dx, dz);
    if (hypot(z.x - P.x, z.z - P.z) > rg) continue;
    const a = abs(wrap(atan2(dx, dz) - P.yaw));
    const lim = (0.055 + (0.62 * z.K.s) / max(d, 1.5)) * wide;
    if (a > lim) continue;
    const [y0, y1] = ht(z);
    const pt = Math.asin(f[1]);
    const pa = Math.atan2(y0 - cam.y, d);
    const pb = Math.atan2(y1 - cam.y, d);
    const e = min(abs(pt - pa), abs(pt - pb));
    if (e > (d < 8.5 ? 0.62 : 0.3)) continue;
    const s = a * d * 0.6 + d * 0.12 + e * 4;
    if (s < bs && W.sees(P.x, P.z, z.x, z.z)) {
      bs = s;
      best = { z, d, head: abs(pt - pb) < abs(pt - pa), a };
    }
  }
  return best;
};

const muzzle = () => {
  const s = sin(P.yaw);
  const c = cos(P.yaw);
  return muz && hypot(muz[0] - P.x, muz[2] - P.z) < 1.6
    ? [...muz]
    : [P.x + s * 0.9 - c * 0.12, 1.38, P.z + c * 0.9 + s * 0.12];
};

const reload = () => {
  const s = stat(P.gun);
  if (P.rel > 0 || P.busy > 0 || P.mag[P.gun] >= s.m || P.dead) return;
  if (P.res[P.gun] <= 0) {
    if (P.mag[P.gun] <= 0) {
      SND.dry();
      P.cool = 0.35;
      const o = G.own.find(i => P.mag[i] > 0 || P.res[i] > 0) ?? 0;
      feed(GUNS[P.gun].n + ' is empty', 'r');
      P.gun = o;
      P.up = 0.3;
    }
    return;
  }
  P.rel = P.rel0 = s.rl / P.fast;
  SND.reload(P.gun, P.rel);
};

const shoot = L => {
  const s = stat(P.gun);
  if (P.cool > 0 || P.rel > 0 || P.busy > 0 || P.dead || G.over) return;
  if (P.mag[P.gun] <= 0) {
    reload();
    return;
  }
  const late = P.cool > -0.05 ? -P.cool : 0;
  P.cool = 60 / s.rpm - late;
  P.mag[P.gun]--;
  P.rec = 1;
  P.bl = min(1, (P.bl || 0) + (s.p > 1 ? 0.9 : 0.28));
  flash = 1;
  shake = min(0.4, shake + (P.gun == 2 ? 0.16 : 0.045));
  SND.shot(P.gun, s.rpm > 400 ? max(0, 0.03 - late) : 0, G.forged[P.gun]);
  const m = muzzle();
  const fg = G.forged[P.gun];
  if (FX.length < 250 && P.gun && P.gun < 5) {
    const c = cos(P.yaw);
    const q = sin(P.yaw);
    FX.push({
      x: m[0] - q * 0.4,
      y: 1.42,
      z: m[2] - c * 0.4,
      vx: -c * R(1.4, 2.6) + P.vx,
      vy: R(1.4, 2.6),
      vz: q * R(1.4, 2.6) + P.vz,
      s: P.gun == 2 ? 0.05 : 0.028,
      c: P.gun == 2 ? [0.7, 0.1, 0.08] : [0.85, 0.62, 0.25],
      e: P.gun == 2 ? 0 : -0.2,
      g: 9,
      l: 0.8,
    });
  }
  let hits = 0;
  let dx = cam.f[0];
  let dy = cam.f[1];
  let dz = cam.f[2];
  const ty = L && ht(L.z)[L.head ? 1 : 0];
  if (L) {
    dx = L.z.x - m[0];
    dy = ty - m[1];
    dz = L.z.z - m[2];
  } else {
    const w = W.ray(cam.x, cam.z, dx / hypot(dx, dz), dz / hypot(dx, dz), s.rg + cam.d);
    dx = cam.x + dx * w - m[0];
    dy = cam.y + dy * w - m[1];
    dz = cam.z + dz * w - m[2];
  }
  const l = hypot(dx, dy, dz);
  dx /= l;
  dy /= l;
  dz /= l;
  if (s.arc) {
    let c = L?.z;
    let from = m;
    let seen = new Set();
    for (let k = 0; k < 6 && c; k++) {
      const y = ht(c)[0];
      BEAMS.push({ k: 'arc', a: from, b: [c.x, y, c.z], t: 0.22 });
      from = [c.x, y, c.z];
      hurtZ(c, s.d * (1 - k * 0.1), k == 0 && L.head, [0, 0]);
      seen.add(c);
      hits++;
      let n = null;
      let b = 7;
      for (const z of Z)
        if (!z.dead && !seen.has(z)) {
          const d = hypot(z.x - c.x, z.z - c.z);
          if (d < b) {
            b = d;
            n = z;
          }
        }
      c = n;
    }
    if (!L) BEAMS.push({ k: 'arc', a: m, b: [m[0] + dx * 14, m[1] + dy * 14, m[2] + dz * 14], t: 0.18 });
  } else
    for (let k = 0; k < s.p; k++) {
      const a = atan2(dx, dz) + R(-1, 1) * s.sp;
      const e = dy + R(-1, 1) * s.sp * 0.7;
      const X = sin(a);
      const Y = cos(a);
      let far = W.ray(P.x, P.z, X, Y, s.rg);
      let tg = null;
      let tk = null;
      const hug = L && hypot(L.z.x - P.x, L.z.z - P.z) < 2 && k < max(1, s.p * 0.75) ? L.z : null;
      for (const t of G.tanks) {
        if (t.f || t.gone) continue;
        const rx = t.x - m[0];
        const rz = t.z - m[2];
        const q = rx * X + rz * Y;
        if (q > 0 && q < far && abs(rx * Y - rz * X) < 0.3 && m[1] + e * q < 1.25) {
          far = q;
          tk = t;
        }
      }
      for (const z of Z) {
        if (z.dead || z.up < 0.4) continue;
        const rx = z.x - m[0];
        const rz = z.z - m[2];
        const t = rx * X + rz * Y;
        if (t < -0.6 || t > far) continue;
        if (abs(rx * Y - rz * X) < 0.42 * z.K.s + (s.p > 1 ? 0.12 : 0.08)) {
          const y = m[1] + e * t;
          if (y < (z.cr || z.dn > 0 ? 0.75 : 2.05 * z.K.s) && y > -0.2) {
            far = t;
            tg = [z, y];
            tk = null;
          }
        }
      }
      if (hug && !hug.dead) {
        far = 0.4;
        tk = null;
        tg = [hug, ht(hug)[L.head ? 1 : 0]];
      }
      if (tk && (tk.hp -= s.d) <= 0) {
        tk.f = 0.35;
        noise(5000, 2500, 0.35, 0.3, 'highpass');
      }
      if (tg) {
        hits++;
        const [z, y] = tg;
        const hd = z.cr ? !!(L && L.head) : y > 1.42 * z.K.s;
        hurtZ(z, s.d * (hd ? 2.1 : 1) * (s.p > 1 ? clamp(1.35 - far / s.rg, 0.35, 1) : 1), hd, [X, Y]);
      } else if (k < 3)
        puff(m[0] + X * far, max(0.05, m[1] + e * far), m[2] + Y * far, 2, [0.8, 0.75, 0.6], 2, 0.06, 0.4);
      if (k < 4)
        BEAMS.push({
          k: 'shot',
          fg,
          a: m,
          b: [m[0] + X * far, max(0, m[1] + e * far), m[2] + Y * far],
          t: 0.06,
        });
    }
  if (hits) {
    SND.hit();
    hitT = 0.09;
  }
  if (P.mag[P.gun] <= 0) reload();
};

let hitT = 0;

let killT = 0;

const throwN = () => {
  if (P.nades <= 0 || P.dead || G.over || P.busy > 0) return SND.no();
  P.nades--;
  const L = lock(22, 2.2);
  const d = L ? hypot(L.z.x - P.x, L.z.z - P.z) : 11;
  const a = L ? atan2(L.z.x - P.x, L.z.z - P.z) : P.yaw;
  const t = 0.75;
  NADE.push({ x: P.x, y: 1.5, z: P.z, vx: (sin(a) * d) / t, vz: (cos(a) * d) / t, vy: 2.2, t: 0.95 });
};

const swap = (d = 1) => {
  const o = G.own;
  if (o.length < 2 || P.busy > 0) return SND.no();
  P.gun = o[(o.indexOf(P.gun) + d + o.length) % o.length];
  P.rel = 0;
  P.cool = 0.25;
  P.up = 0.25;
  SND.load();
};
