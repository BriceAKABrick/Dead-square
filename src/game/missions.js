// Starting a match, the five missions, the Rounds director, winning and the end card.
const begin = id => {
  const rounds = id == 'r';
  const tier = rounds ? 0 : sv.done[id];
  G = {
    id,
    rounds,
    tier,
    hard: rounds ? 1 : (1 + 0.16 * id) * (1 + 0.4 * tier),
    sp: 0,
    t: 0,
    kills: 0,
    heads: 0,
    cash: 0,
    combo: 0,
    ct: 0,
    bestc: 0,
    goal: '',
    sub: '',
    mark: null,
    over: 0,
    used: 0,
    pw: {},
    perk: {},
    forged: {},
    shops: [],
    gates: [],
    near: null,
    pity: 0,
    pn: 0,
    mk: 0,
    mt: 0,
    st: rounds ? 1e9 : R(25, 60),
    slow: 0,
  };
  resetEntries();
  G.gates = setGates(rounds);
  DEC.length = 0;
  G.tanks = TANKS.map(t => reach({ x: t[0], z: t[1], hp: 40, f: 0 }, 0.1)).map(t => ({
    ...t,
    x0: t.x,
    z0: t.z,
  }));
  Z = [];
  FX = [];
  DROP = [];
  NADE = [];
  BEAMS = [];
  ALLY = [];
  const s = rounds
    ? [27, 8, -PI / 2]
    : [
        [27, 20, PI * 1.02],
        [40, 58, PI],
        [56, -70, 0.2],
        [50, 160, 0.35],
        [-46, 2, PI / 2],
      ][id];
  Object.assign(P, {
    x: s[0],
    z: s[1],
    yaw: s[2],
    face: s[2],
    pitch: -0.02,
    hp: 100,
    max: 100,
    vx: 0,
    vz: 0,
    cool: 0,
    rel: 0,
    hurt: 9,
    nades: 3,
    dead: 0,
    sp: 1,
    fast: 1,
    rec: 0,
    dash: 0,
    dcd: 0,
    busy: 0,
    drink: null,
    up: 0,
    safe: 0,
  });
  reach(P);
  G.own = rounds ? [0] : [...sv.own].sort();
  P.gun = rounds ? 0 : G.own.at(-1);
  P.mag = GUNS.map((g, i) => stat(i).m);
  P.res = GUNS.map((g, i) => (rounds ? resMax(i) : 1 / 0));
  cam.snap = 1;
  if (id === 0) {
    G.need = 30;
  }
  if (id == 1) {
    G.left = crate.map(c => ({ x: c[0], z: c[1] }));
    for (const c of G.left) reach(c);
  }
  if (id == 2) {
    for (const f of folk) {
      const o = {
        x: f[0],
        z: f[1],
        yaw: 0,
        ph: 0,
        on: 0,
        safe: 0,
        c: pick([
          [0.75, 0.3, 0.25],
          [0.25, 0.45, 0.6],
          [0.6, 0.55, 0.3],
        ]),
      };
      reach(o);
      ALLY.push(o);
    }
  }
  if (id == 3) G.hold = 0;
  if (rounds) {
    G.round = 0;
    G.wait = 3;
    G.pts = 500;
    const a0 = R(BOXAT.length) | 0;
    const b = BOXAT[a0];
    const q = (k, x, z, yaw, o) => ({ k, x, z, yaw, ...o });
    G.shops = [
      q('box', b[0], b[1], b[2], { at: a0, st: 'idle', t: 0, lid: 0, uses: 0, cur: 1 }),
      q('hp', -29.5, 42, -PI / 2),
      q('rel', -29.5, -41, -PI / 2),
      q('run', 30, 41, PI / 2),
      q('egg', 60.6, -58, -PI / 2),
      q('wall', 62.2, 14.2, -PI / 2, { g: 1 }),
      q('wall', -58.2, -29.6, PI / 2, { g: 2 }),
      q('wall', 61.9, -97, -PI / 2, { g: 3 }),
      q('forge', 60.6, 184.6, -PI / 2),
      q('tree', 20.5, 28, 0),
    ];
    for (const s of G.shops)
      if (s.k != 'tree' && s.k != 'wall') {
        s.col = [s.x, s.z, s.k == 'box' ? 0.85 : 0.62, 1];
        W.circles.push(s.col);
        block(s.x - 1, s.z - 1, s.x + 1, s.z + 1);
      }
  }
  W.flow(P.x, P.z);
  mode = 'play';
  $('#menu').hidden = $('#card').hidden = true;
  $('#hud').hidden = false;
  keys.clear();
  touch.move = touch.look = null;
  touch.fire = false;
  joy.x = joy.y = 0;
  say(
    rounds ? 'Rounds' : CALLS[id].n,
    rounds
      ? 'They come through the boarded doorways. Keep them shut.'
      : sv.seen
        ? ''
        : 'Left thumb moves, right thumb aims. Guns fire on their own when you are on target.',
    sv.seen ? 3 : 6,
  );
  sv.seen = true;
  if (!sv.dash) setTimeout(() => G && feed('New: the arrows button dashes through them', 'g'), 3500);
  sv.dash = 1;
  if (!sv.door) setTimeout(() => G && feed('New: stand at a broken doorway to board it up', 'g'), 9000);
  sv.door = 1;
  save();
  SND.bell(1);
};

const mission = dt => {
  const g = G;
  const o = g;
  g.t += dt;
  if (g.rounds) {
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0) {
        g.round++;
        g.left = 8 + g.round * 4;
        g.hard = 1 + 0.17 * (g.round - 1);
        g.pn = 0;
        g.wage = 100 + g.round * 20;
        P.nades = min(4, P.nades + (g.round > 1 ? 2 : 0));
        SND.bell(min(g.round, 3));
        roundFx(g.round);
        if (g.round > 1 && R() < 0.4) g.st = R(6, 20);
        if (g.round % 5 == 0) {
          g.boss = spawn('bride', [-24.5, 0]);
          g.boss.max = g.boss.hp = 2300 * g.hard;
          SND.scream();
          say('She is here', 'The Ghost Bride walks this round.', 3.5);
        }
      }
    } else {
      const al = Z.filter(z => !z.dead).length;
      // the last few come at you flat out so a round never drags
      if (!g.left && al < 3)
        for (const z of Z) if (z.kind == 'walk' && z.gait < 2 && !z.cr) ((z.gait = 2), setGait(z));
      if (g.left > 0) {
        g.sp -= dt;
        if (g.sp <= 0 && al < min(26, 8 + g.round * 2)) {
          g.sp = max(0.22, 1.25 - g.round * 0.11);
          if (
            spawn(
              mix({
                run: min(0.45, g.round * 0.05),
                brute: g.round > 4 ? 0.05 : 0,
                pop: g.round > 2 ? 0.07 : 0,
              }),
            )
          )
            g.left--;
        }
      } else if (!al) {
        g.wait = 7;
        g.slow = 0.55;
        say('Round ' + g.round + ' cleared', 'Shop while it is quiet.');
        tune([0, 4, 7, 12], 0.12, 0.12);
      }
    }
    g.goal = g.wait > 0 && g.round ? 'Breathe' : 'Round ' + (g.round || 1);
    g.sub =
      g.wait > 0 && g.round
        ? 'Next round in ' + Math.ceil(g.wait)
        : g.left + Z.filter(z => !z.dead && z.kind != 'loot').length + ' left';
    return;
  }
  const T = g.tier;
  if (g.id === 0) {
    wave(dt, 13 + T * 2, 0.8, {
      run: 0.14 + 0.02 * g.kills * 0.5,
      pop: g.kills > 18 ? 0.05 : 0,
      brute: g.kills > 22 ? 0.05 : 0,
    });
    g.goal = 'Hold the square';
    g.sub = min(g.kills, 30) + ' of 30 down';
    if (g.kills >= 30) win();
  }
  if (g.id == 1) {
    wave(dt, 11 + T * 2, 1.2, { run: 0.3, pop: 0.07, brute: 0.02 });
    g.goal = g.left.length ? 'Find the crates' : 'Back to the courthouse steps';
    g.sub = 5 - g.left.length + ' of 5 crates';
    let b = 1e9;
    g.mark = null;
    for (const c of g.left) {
      const d = hypot(c.x - P.x, c.z - P.z);
      if (d < b) {
        b = d;
        g.mark = [c.x, c.z, 'Crate'];
      }
      if (d < 1.7) {
        c.got = 1;
        SND.get();
        puff(c.x, 0.8, c.z, 10, [0.9, 0.7, 0.3], 3, 0.12, 0.6);
      }
    }
    g.left = g.left.filter(c => !c.got);
    if (!g.left.length) {
      g.mark = [23.5, 0.2, 'Steps'];
      if (hypot(P.x - 23.5, P.z - 0.2) < 4) win();
    }
  }
  if (g.id == 2) {
    wave(dt, 12 + T * 2, 1.1, { run: 0.35, pop: 0.08, brute: 0.04 });
    const on = ALLY.filter(a => a.on && !a.safe);
    const w = ALLY.filter(a => !a.on);
    const sf = ALLY.filter(a => a.safe).length;
    g.goal = w.length ? 'Reach the survivors' : 'Lead them to the church';
    g.sub = sf ? sf + ' of 3 safe' : 3 - w.length + ' of 3 with you';
    let b = 1e9;
    for (const a of w) {
      const d = hypot(a.x - P.x, a.z - P.z);
      if (d < b) {
        b = d;
        g.mark = [a.x, a.z, 'Survivor'];
      }
      if (d < 2.6) {
        a.on = 1;
        SND.get();
        say('', '“Right behind you!”', 1.6);
      }
    }
    if (!w.length) g.mark = [37, 193.7, 'Church'];
    for (const a of on)
      if (hypot(a.x - 37, a.z - 193.7) < 4.5) {
        a.safe = 1;
        SND.get();
      }
    if (sf == 3) win();
  }
  if (g.id == 3) {
    const inz = hypot(P.x - 59, P.z - 194) < 9;
    wave(dt, inz ? 15 + T * 2 : 6, inz ? 0.8 : 2, { run: 0.4, pop: 0.09, brute: 0.05 });
    if (inz) g.hold = min(70, g.hold + dt);
    g.mark = [59, 194, 'Jail porch'];
    g.goal = inz || !g.hold ? 'Hold the jail porch' : 'Get back to the porch';
    g.sub = Math.ceil(70 - g.hold) + ' seconds';
    if (g.hold >= 70 && !g.gunp) {
      g.gunp = 1;
      g.mark = null;
      if (!sv.own.includes(5)) sv.own.push(5);
      say('The wooden gun', 'It hums in your hand. It is yours now.', 4);
      SND.bell(2);
      win();
    }
  }
  if (g.id == 4) {
    if (!g.boss) {
      g.boss = spawn('bride', [-24.5, 0]);
      SND.scream();
      say('The Ghost Bride', 'She calls the dead when she screams. Shoot her while she stands still.', 4);
    }
    wave(dt, 7 + T * 2, 1.8, { run: 0.35, pop: 0.1 });
    g.goal = 'Finish the bride';
    g.sub = '';
    g.mark = g.boss.dead ? null : [g.boss.x, g.boss.z, 'Bride'];
    if (g.boss.dead > 1.2) win();
  }
};

const win = () => {
  if (G.over) return;
  G.over = 1;
  G.won = 1;
  G.end = 1.8;
  for (const z of Z)
    if (!z.dead) {
      z.dead = 0.01;
      z.fall = 1;
    }
  SND.bell(3);
};

const finish = () => {
  mode = 'card';
  const c = G.id;
  const cl = CALLS[c];
  const pay = G.won ? Math.round(cl.pay * (1 + 0.35 * G.tier)) : 0;
  const rp = G.rounds ? G.round * 60 : 0;
  sv.cash += G.cash + pay + rp;
  if (G.won) sv.done[c]++;
  if (G.rounds) sv.best = max(sv.best, G.round);
  save();
  const rows = [
    ['Dead put down', G.kills],
    ['Headshots', G.heads],
    ['Best combo', G.bestc],
    ['Street cash', '$' + G.cash],
  ];
  if (G.won) rows.push(['Call pay', '$' + pay]);
  if (G.rounds) rows.push(['Round bonus', '$' + rp], ['Best round', sv.best]);
  const nx = G.won && c < 4 ? c + 1 : null;
  card(
    G.won ? 'Call answered' : G.rounds ? 'You made round ' + G.round : 'You went down',
    `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`,
    [
      [nx != null ? 'Next call' : 'Go again', () => begin(nx ?? c)],
      ['Guns and upgrades', () => menu('guns')],
      ['Main menu', () => menu('calls')],
    ],
  );
};
