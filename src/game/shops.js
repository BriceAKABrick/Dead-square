// Mystery box, wall guns, drinks, forge, tree trap: prompts, buying and their timers. Also dash and knockdown.

const give = i => {
  if (!G.own.includes(i)) {
    const cap = 3;
    if (G.own.length >= cap) G.own.splice(G.own.indexOf(P.gun) > 0 ? G.own.indexOf(P.gun) : 1, 1);
    G.own.push(i);
  }
  P.gun = i;
  P.rel = 0;
  P.cool = 0.4;
  P.up = 0.4;
  P.mag[i] = stat(i).m;
  P.res[i] = resMax(i);
  SND.load();
};

const drink = k => {
  P.busy = P.busy0 = 1.7;
  P.drink = k;
  P.rel = 0;
  const p = PK[k];
  tune(p.tune, 0.15, 0.15, 0.5);
  setTimeout(() => noise(900, 500, 0.5, 0.12, 'bandpass'), 500);
};

const perk = k => {
  G.perk[k] = 1;
  const p = PK[k];
  if (k == 'hp') {
    P.max = 200;
    P.hp = 200;
  }
  if (k == 'rel') P.fast = 1.8;
  if (k == 'run') P.sp = 1.2;
  slam(p.n, p.t, p.c);
  puff(P.x, 1.2, P.z, 16, p.c, 3, 0.06, 1.6, 3);
};

const lose = k => {
  delete G.perk[k];
  if (k == 'hp') {
    P.max = 100;
  }
  if (k == 'rel') P.fast = 1;
  if (k == 'run') P.sp = 1;
};

// what the player is standing next to, and what it says
const nearBy = g => {
  g.near = null;
  let b = 2.7;
  const put = (d, o) => {
    if (d < b) {
      b = d;
      g.near = o;
    }
  };
  for (const e of ENT)
    if (e != P.fix && boards(e) < BOARDS) {
      const d = hypot(e.fx - P.x, e.fz - P.z);
      if (d < 2.4) put(d + 0.3, { e, c: 0, n: 'Board it up', t: boards(e) + ' of 6 boards left', l: 'Fix' });
    }
  for (const s of g.shops) {
    const d = hypot(s.x - P.x, s.z - P.z) - (s.k == 'tree' ? 1.4 : 0);
    if (d > 2.7) continue;
    if (s.k == 'box') {
      if (s.st == 'idle')
        put(d, { s, c: g.pw.box > 0 ? 10 : 950, n: 'Mystery box', t: 'One gun, picked by fate' });
      else if (s.st == 'offer') put(d - 1, { s, c: 0, n: 'Take the ' + GUNS[s.g].n, t: GUNS[s.g].say });
    } else if (s.k == 'wall') {
      const own = g.own.includes(s.g);
      const full = own && P.res[s.g] >= resMax(s.g);
      if (!full)
        put(d, {
          s,
          c: own ? Math.round((WALL[s.g] * (g.forged[s.g] ? 2 : 0.5)) / 50) * 50 : WALL[s.g],
          n: own ? 'Ammo for the ' + gname(s.g) : GUNS[s.g].n,
          t: own ? 'Fill it to the top' : GUNS[s.g].say,
        });
    } else if (s.k == 'forge') {
      if (!(s.t > 0) && !g.forged[P.gun])
        put(d, {
          s,
          c: forgeCost,
          n: 'Forge your ' + GUNS[P.gun].n,
          t: 'Double damage, bigger magazine, new name',
        });
    } else if (s.k == 'tree') {
      if (!(s.t > 0) && !(s.cd > 0))
        put(d, { s, c: 1000, n: 'Overload the tree lights', t: 'Zaps anything near it for 20 seconds' });
    } else if (!g.perk[s.k]) put(d, { s, c: PK[s.k].cost, n: PK[s.k].n, t: PK[s.k].t });
  }
  for (const q of g.gates)
    if (q.buy && !q.open) {
      const dx = P.x - q.c[0];
      const dz = P.z - q.c[1];
      const al = dx * q.u[0] + dz * q.u[1];
      const off = abs(dx * q.u[1] - dz * q.u[0]);
      if (abs(al) < 5.5 && off < 3.4)
        put(off - 1.2, {
          q,
          c: q.buy,
          n: 'Clear the way to ' + q.n,
          t: {
            'South Main': 'The old jail and its forge are down there',
            'North Main': 'Carbine on the wall, more room to run',
            'West Joliet': 'A way round the back',
          }[q.n],
        });
    }
};

const use = () => {
  const n = G?.near;
  if (!n || P.dead || P.busy > 0) return;
  if (G.pts < n.c) {
    SND.no();
    say('', 'Not enough points', 1);
    return;
  }
  G.pts -= n.c;
  if (n.c) {
    SND.buy();
    float('-' + n.c, P.x, 2.1, P.z, 'bad');
  }
  G.near = null;
  if (n.e) {
    P.fix = n.e;
    P.ft = 0.15;
    return;
  }
  if (n.q) return openGate(n.q);
  const s = n.s;
  if (s.k == 'box') {
    if (s.st == 'offer') {
      give(s.g);
      s.st = 'shut';
      s.t = 0;
      slam(GUNS[s.g].n, '', [0.45, 0.75, 1]);
    } else {
      s.st = 'open';
      s.t = 0;
      s.uses++;
      s.paid = n.c;
      noise(300, 900, 0.4, 0.2, 'bandpass');
      tune([0, 4, 7, 11, 12, 11, 7, 4, 0, 4, 7, 12, 16, 19, 24], 0.23, 0.09, 0.5);
    }
  } else if (s.k == 'wall') give(s.g);
  else if (s.k == 'forge') {
    s.t = 2.8;
    s.g = P.gun;
    P.busy = P.busy0 = 2.8;
    P.drink = null;
    P.rel = 0;
    for (let i = 0; i < 6; i++) {
      play('thud', 0.6, 1.7, 0.25 + i * 0.38);
      chime(1900 + i * 90, 0.25 + i * 0.38, 0.12, 0.4);
    }
  } else if (s.k == 'tree') {
    s.t = 20;
    s.z = 0;
    tune([12, 12, 12, null, 12, 12, 12, null, 12, 15, 8, 10, 12], 0.13, 0.12, 0.4);
  } else drink(s.k);
};

// everything on the street that animates or runs on a timer
const arcade = dt => {
  entries(dt);
  nearBy(G);
  const g = G;
  for (const k in g.pw)
    if (g.pw[k] > 0) {
      const o = g.pw[k];
      g.pw[k] -= dt;
      if ((o > 3 && g.pw[k] <= 3) || (o > 2 && g.pw[k] <= 2) || (o > 1 && g.pw[k] <= 1))
        tone(880, 880, 0.08, 0.12, 'square');
      if (g.pw[k] <= 0) tone(520, 180, 0.35, 0.15);
    }
  if (P.busy > 0 && (P.busy -= dt) <= 0 && P.drink) {
    perk(P.drink);
    P.drink = null;
  }
  if (g.nuke) {
    const n = g.nuke;
    n.t += dt;
    const r = n.t * 24;
    for (const z of Z)
      if (!z.dead && hypot(z.x - n.x, z.z - n.z) < r) {
        if (z.kind == 'bride') {
          if (!z.nk) {
            z.nk = 1;
            hurtZ(z, z.max * 0.25, 0, [0, 0]);
          }
        } else {
          z.quiet = 1;
          hurtZ(z, 1e9, 0, [0, 0]);
        }
      }
    if (n.t > 2.2) {
      for (const z of Z) z.nk = 0;
      g.nuke = null;
      if (g.rounds) earn(400, P.x, 2.2, P.z, 'big');
    }
  }
  for (const s of g.shops) {
    s.a = (s.a || 0) + dt;
    if (s.k == 'box') {
      s.t += dt;
      if (s.st == 'open') {
        s.lid = min(1, s.t / 0.45);
        if (s.t > 0.5) {
          s.st = 'roll';
          s.t = 0;
          const l = [1, 2, 3, 4, 5].filter(i => !g.own.includes(i));
          const w = i => [0, 9, 9, 9, 8, 3][i];
          let q = l.reduce((a, i) => a + w(i), 0) * Math.random();
          s.g = l.find(i => (q -= w(i)) < 0) ?? pick([1, 2, 3, 4, 5]);
          s.coal = s.uses > 3 && !(g.pw.box > 0) && R() < 0.3;
          s.cur = 1;
        }
      } else if (s.st == 'roll') {
        const k = floor(26 * (1 - (1 - min(1, s.t / 3.1)) ** 2.2));
        if (k != s.k0) {
          s.k0 = k;
          s.cur = 1 + ((k * 2 + 1) % 5);
          tone(700 + k * 22, 700 + k * 22, 0.04, 0.07, 'triangle');
        }
        if (s.t > 3.1) {
          s.t = 0;
          if (s.coal) {
            s.st = 'coal';
            for (let i = 0; i < 4; i++) tone(330 - i * 50, 300 - i * 50, 0.2, 0.2, 'square', i * 0.2);
            say('A lump of coal', 'You get your points back. The box is moving.', 3);
            g.pts += s.paid;
          } else {
            s.st = 'offer';
            s.cur = s.g;
            tune([12, 19, 24], 0.07, 0.16);
            BEAMS.push({ k: 'ring', x: s.x, z: s.z, c: [0.45, 0.75, 1], t: 0.6, T: 0.6, r: 4 });
          }
        }
      } else if (s.st == 'offer') {
        if (s.t > 9) {
          s.st = 'shut';
          s.t = 0;
        }
      } else if (s.st == 'shut') {
        s.lid = max(0, 1 - s.t / 0.4);
        if (s.t > 0.6) {
          s.st = 'idle';
          s.lid = 0;
        }
      } else if (s.st == 'coal') {
        if (s.t > 1.6) {
          s.st = 'fly';
          s.t = 0;
          s.lid = 0;
          SND.dash();
          tune([0, 7, 12, 19, 24, 31], 0.1, 0.12);
        }
      } else if (s.st == 'fly') {
        s.y = s.t * s.t * 9;
        if (s.t > 1.7) {
          s.at = (s.at + 1 + floor(R(BOXAT.length - 1))) % BOXAT.length;
          const b = BOXAT[s.at];
          const ox = s.x;
          const oz = s.z;
          s.x = b[0];
          s.z = b[1];
          s.yaw = b[2];
          s.col[0] = s.x;
          s.col[1] = s.z;
          block(ox - 1, oz - 1, ox + 1, oz + 1);
          block(s.x - 1, s.z - 1, s.x + 1, s.z + 1);
          s.st = 'land';
          s.t = 0;
          s.uses = 0;
        }
      } else if (s.st == 'land') {
        s.y = max(0, 1 - s.t / 0.9) * 26;
        if (s.t > 0.9) {
          s.y = 0;
          s.st = 'idle';
          puff(s.x, 0.3, s.z, 30, [0.85, 0.9, 1], 6, 0.12);
          play('boom_2', 0.7, 1, 0, [s.x, s.z]);
        }
      }
    }
    if (s.k == 'forge' && s.t > 0) {
      s.t -= dt;
      if (R() < dt * 30) puff(s.x, 1.25, s.z, 4, [1, 0.7, 0.25], 4, 0.03, 2.5, 9);
      if (s.t <= 0) {
        g.forged[s.g] = 1;
        P.gun = s.g;
        P.mag[s.g] = stat(s.g).m;
        P.res[s.g] = resMax(s.g);
        slam(FN[s.g], 'Forged in the old jail', [0.3, 0.9, 1]);
        BEAMS.push({ k: 'ring', x: s.x, z: s.z, c: [0.3, 0.9, 1], t: 0.8, T: 0.8, r: 7 });
        tune([0, 7, 12, 16, 19, 24], 0.06);
      }
    }
    if (s.k == 'tree') {
      if (s.t > 0) {
        s.t -= dt;
        if (s.t <= 0) s.cd = 30;
        if ((s.z -= dt) <= 0) {
          s.z = 0.16;
          let b = 11;
          let n = null;
          for (const z of Z)
            if (!z.dead && z.up >= 0.6) {
              const d = hypot(z.x - s.x, z.z - s.z) * R(0.6, 1.2);
              if (d < b) {
                b = d;
                n = z;
              }
            }
          if (n) {
            const y = R(2.5, 8);
            BEAMS.push({ k: 'arc', a: [s.x + R(-1, 1), y, s.z + R(-1, 1)], b: [n.x, 1.1, n.z], t: 0.16 });
            SND.zap();
            n.quiet = 1;
            hurtZ(n, 95 * g.hard, 0, [0, 0]);
            n.quiet = 0;
          }
        }
      } else if (s.cd > 0) s.cd -= dt;
    }
  }
  for (const q of g.gates) if (q.open) q.t += dt;
  // the sack-carrying thief: runs away from you with a gift
  if ((g.st -= dt) <= 0 && !g.over) {
    g.st = 1e9;
    const z = spawn('loot');
    if (z) {
      z.life = 24;
      slam('Bad Santa', 'Catch him before he gets away with the gifts', [1, 0.25, 0.2]);
      tune([12, 12, 12, null, 12, 12, 12], 0.13, 0.14, 0.3);
    } else g.st = 4;
  }
  // tanks that were hit burn for a moment, then go up
  for (const t of g.tanks)
    if (t.f > 0 && (t.f -= dt) <= 0) {
      t.x = 1e6;
      t.gone = 1;
      boom(t.x0, t.z0, 5.6, 340 * (1 + 0.5 * (g.hard - 1)), 18);
    }
  g.tanks = g.tanks.filter(t => !t.gone);
  if (amb) {
    const n = Z.filter(z => !z.dead && hypot(z.x - P.x, z.z - P.z) < 18).length;
    amb.gain.setTargetAtTime(sv.sound ? 0.012 + min(0.05, n * 0.0045) : 0, ac.currentTime, 0.8);
  }
  if (P.hp / P.max < 0.35 && !P.dead && (P.hb = (P.hb || 0) - dt) <= 0) {
    P.hb = 0.85;
    tone(62, 48, 0.14, 0.6);
    tone(58, 44, 0.14, 0.45, 'sine', 0.2);
  }
};

const wind = () => {
  const c = PK.egg.c;
  delete G.perk.egg;
  P.hp = P.max * 0.6;
  P.dead = 0;
  P.safe = 3;
  slam('Second Wind', 'On your feet', c);
  BEAMS.push({ k: 'ring', x: P.x, z: P.z, c, t: 0.9, T: 0.9, r: 10 });
  for (const z of Z) if (!z.dead && hypot(z.x - P.x, z.z - P.z) < 9) knock(z, 30);
  SND.bell(1);
};

const knock = (z, d = 30) => {
  const dx = z.x - P.x;
  const dz = z.z - P.z;
  const l = hypot(dx, dz) || 1;
  if (z.kind != 'brute' && z.kind != 'bride' && !z.en) {
    z.dn = 0.01;
    z.fall = -1;
    z.sw = 0;
    z.kx = (dx / l) * 7;
    z.kz = (dz / l) * 7;
  }
  hurtZ(z, d, 0, [dx / l, dz / l]);
};

const dodge = () => {
  if (P.dcd > 0 || P.dead || G?.over) return;
  let mx = joy.x + (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft'));
  let my = joy.y + (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
  if (hypot(mx, my) < 0.2) {
    mx = 0;
    my = -1;
  }
  const l = hypot(mx, my);
  mx /= l;
  my /= l;
  const s = sin(P.yaw);
  const c = cos(P.yaw);
  P.dx = -c * mx - s * my;
  P.dz = s * mx - c * my;
  P.dash = 0.27;
  P.dcd = P.dcd0 = G.perk.run ? 0.9 : 1.5;
  P.safe = max(P.safe || 0, 0.36);
  SND.dash();
  shake = min(0.3, shake + 0.06);
};
