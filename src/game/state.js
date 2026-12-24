// Live game state. G = current match, P = player, Z = zombies, FX/DROP/NADE/BEAMS = effects and pickups.

const F2 = new Uint16Array(W.NC);

let G = null;

let mode = 'menu';

let T = 0;

let Z = [];

let FX = [];

let DROP = [];

let NADE = [];

let BEAMS = [];

let ALLY = [];

let flash = 0;

let shake = 0;

let sig = 0;

const P = {
  x: 25,
  z: 20,
  yaw: PI,
  pitch: 0,
  hp: 100,
  max: 100,
  vx: 0,
  vz: 0,
  ph: 0,
  gun: 0,
  cool: 0,
  rel: 0,
  mag: [],
  hurt: 9,
  nades: 3,
  face: PI,
  rec: 0,
  dead: 0,
  sp: 1,
  fast: 1,
};

const cam = { x: 0, y: 3, z: 0, f: [0, 0, 1], d: 3 };

const stat = (i, L = sv.lv[i]) => {
  const g = GUNS[i];
  const f = G?.forged?.[i];
  return {
    ...g,
    d: g.d * (1 + 0.22 * L) * (f ? 2.2 : 1),
    m: Math.round(g.m * (1 + 0.12 * L) * (f ? 1.5 : 1)),
    rl: g.rl * (1 - 0.06 * L),
  };
};

const upCost = i =>
  Math.round(((GUNS[i].cost > 0 ? GUNS[i].cost : i == 5 ? 2400 : 400) * (0.45 + 0.3 * sv.lv[i])) / 50) * 50;

const say = (h, t = '', s = 2.6) => {
  const e = $('#say');
  e.textContent = '';
  const b = document.createElement('span');
  b.className = 'slab';
  b.textContent = h;
  e.append(b, t);
  e.style.opacity = 1;
  say.t = s;
};

const puff = (x, y, z, n, c, v = 3, s = 0.12, e = 0, g = 9) => {
  for (let i = 0; i < n && FX.length < 260; i++) {
    const a = R(6.28);
    const u = R(-0.3, 1);
    FX.push({
      x,
      y,
      z,
      vx: cos(a) * v * R(0.3, 1),
      vy: u * v,
      vz: sin(a) * v * R(0.3, 1),
      s: s * R(0.5, 1.3),
      c,
      e,
      g,
      l: R(0.4, 0.9),
    });
  }
};

const reach = (o, pad = 0) => {
  for (let k = 0; k < 4; k++) W.push(o, 0.45 + pad);
  return o;
};

let LX = [];

const glow = (x, y, z, r, c, k = 1) => LX.push([x, y, z, r, c[0] * k, c[1] * k, c[2] * k]);

const DEC = [];

const splat = (x, z, r = 0.5) => {
  DEC.push([x + R(-0.3, 0.3), z + R(-0.3, 0.3), r * R(0.6, 1.3), T]);
  if (DEC.length > 64) DEC.shift();
};
