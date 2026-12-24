// Dropping and collecting power-ups.

const dropPw = (x, z, k) => {
  if (!k) {
    let l = Object.keys(PW).filter(q => (G.rounds || q != 'box') && q != G.lastPw && !(G.pw[q] > 5));
    let s = l.reduce((a, q) => a + PW[q].w, 0) * Math.random();
    k = l.find(q => (s -= PW[q].w) < 0) || 'max';
  }
  G.lastPw = k;
  DROP.push(reach({ x, z, k, pw: 1, t: 26, a: 0 }));
  chime(1046, 0, 0.12);
  chime(1568, 0.09, 0.12);
};

const grant = (k, x = P.x, z = P.z) => {
  const p = PW[k];
  slam(p.n, p.t, p.c);
  BEAMS.push({ k: 'ring', x, z, c: p.c, t: 0.8, T: 0.8, r: 11 });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283;
    FX.push({
      x,
      y: 1,
      z,
      vx: cos(a) * 7,
      vy: R(1, 4),
      vz: sin(a) * 7,
      s: 0.07,
      c: p.c.map(v => 0.3 + v * 0.7),
      e: 2,
      g: 6,
      l: R(0.5, 0.9),
    });
  }
  if (p.s) G.pw[k] = p.s;
  if (k == 'ins') tune([0, 3, 7, 12], 0.07);
  if (k == 'dbl') tune([12, 16, 19, 24], 0.08);
  if (k == 'box') tune([7, 12, 16, 12, 19], 0.09);
  if (k == 'max') {
    tune([0, 5, 9, 12], 0.08);
    SND.load();
    for (const i of G.own) {
      P.mag[i] = stat(i).m;
      P.res[i] = resMax(i);
    }
    P.nades = 4;
    P.rel = 0;
  }
  if (k == 'fix') {
    fixAll();
    tune([0, 0, 7, 7, 12], 0.09);
    if (G.rounds) earn(200, P.x, 2.3, P.z, 'big');
  }
  if (k == 'frz') {
    SND.ice();
    tune([24, 19, 16, 12], 0.12);
  }
  if (k == 'bell') {
    SND.bell(3);
    G.nuke = { t: 0, x, z };
    shake = 0.5;
  }
};
