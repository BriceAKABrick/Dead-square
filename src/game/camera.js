// Camera, lights, flashlight, snow and the menu background.

const SN = [];

for (let i = 0; i < 340; i++) SN.push([R(30), R(14), R(30), R(0.6, 1.2), R(6)]);

const look = (x, y, z, f, focus) => {
  const L = [];
  for (const l of W.lamps) {
    const d = hypot(l[0] - focus[0], l[2] - focus[2]);
    if (d < 48) L.push([d, l]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const ex = [];
  if (flash > 0 && mode == 'play') {
    const m = muzzle();
    const b = P.gun == 5;
    ex.push([m[0], m[1], m[2], 9, ...(b ? [0.8, 1.6, 3] : [3, 1.9, 0.8]).map(v => v * flash * 0.5)]);
    GL.pt(...m, 0.55 * flash + 0.12, ...(b ? [1.5, 3, 7] : [7, 3.8, 1.2]), 2);
  }
  for (const b of BEAMS)
    if (b.k == 'boom') ex.push([b.x, 1.2, b.z, 18, 40 * b.t * 2, 20 * b.t * 2, 6 * b.t * 2]);
  LX.sort(
    (a, b) => hypot(a[0] - focus[0], a[2] - focus[2]) - a[3] - hypot(b[0] - focus[0], b[2] - focus[2]) + b[3],
  );
  ex.push(...LX.slice(0, max(0, min(4, 7 - ex.length))));
  LX = [];
  const n = 8 - ex.length;
  const edge = L[n]?.[0] ?? 48;
  const li = [
    ...ex,
    ...L.slice(0, n).map(([d, l]) => {
      const k = clamp((edge - d) / 7, 0, 1);
      return [l[0], l[1], l[2], l[3], l[4] * k * 1.75, l[5] * k * 1.85, l[6] * k * 2.35];
    }),
  ];
  for (const l of W.lamps)
    if (l[7]) {
      const d = hypot(l[0] - x, l[2] - z);
      if (d < 120)
        (GL.pt(l[0], l[1], l[2], 1.3 + d * 0.014, 0.34, 0.19, 0.07, 2),
          d < 45 && GL.pt(l[0], l[1] - 1.2, l[2], 7, 0.018, 0.0105, 0.0045, 2));
    }
  for (const [a, b] of W.signal) {
    const g = floor(T / 6) % 2;
    bx(
      jt(null, a, g ? 4.6 : 5.2, b, 0, 0, 0),
      0,
      0,
      0,
      0.3,
      0.26,
      0.46,
      g ? [0.2, 1, 0.5] : [1, 0.2, 0.15],
      1.8,
    );
    GL.pt(a, g ? 4.6 : 5.2, b, 1.6, g ? 0.04 : 0.4, g ? 0.4 : 0.05, 0.06, 2);
  }
  for (const s of SN) {
    const X = ((((s[0] + T * 0.7 * s[3] + sin(T + s[4]) * 0.4 - x) % 30) + 30) % 30) - 15 + x;
    const Zz = ((((s[2] + T * 0.3 - z) % 30) + 30) % 30) - 15 + z;
    const Y = (((s[1] - T * 1.5 * s[3]) % 14) + 14) % 14;
    if (abs(X - x) + abs(Y - y) + abs(Zz - z) > 3) GL.pt(X, Y, Zz, 0.045, 0.2, 0.23, 0.29, 0);
  }
  GL.time = T;
  GL.render([x, y, z], f, focus, li);
};

const torch = () => {
  const a = P.dead ? 0 : 1;
  const m = muzzle();
  const L = P.lock;
  const f = cam.f;
  let d = [f[0], f[1] - 0.02, f[2]];
  const l = hypot(...d);
  GL.fp = [m[0] + f[0] * 0.05, m[1] + 0.03, m[2] + f[2] * 0.05, a];
  GL.fd = d.map(v => v / l);
  if (a) GL.pt(m[0], m[1], m[2], 0.3, 0.35, 0.36, 0.35, 2);
  for (let i = 1; i < 9; i++)
    GL.pt(
      m[0] + f[0] * i * 0.8,
      m[1] + f[1] * i * 0.8,
      m[2] + f[2] * i * 0.8,
      0.7 + i * 0.42,
      (0.012 * a) / (1 + i * 0.25),
      (0.0125 * a) / (1 + i * 0.25),
      (0.0135 * a) / (1 + i * 0.25),
      2,
    );
  if (!P.dead) {
    const b = (T * 0.42) % 1;
    if (b < 0.5)
      for (let i = 0; i < 4; i++) {
        const s = sin(P.yaw);
        const c = cos(P.yaw);
        const t = b * 2 + i * 0.12;
        GL.pt(
          P.x + s * (0.22 + t * 0.4) - c * 0.03,
          1.6 + t * 0.1,
          P.z + c * (0.22 + t * 0.4) + s * 0.03,
          0.14 + t * 0.3,
          0.03 * (1 - b * 2),
          0.034 * (1 - b * 2),
          0.042 * (1 - b * 2),
          2,
        );
      }
  }
};

const frameCam = dt => {
  const port = innerHeight > innerWidth;
  cam.k = (cam.k || 0) + ((P.dash > 0 ? 0.16 : P.busy > 0 ? -0.05 : 0) - (cam.k || 0)) * min(1, dt * 12);
  GL.fov = (port ? 1.16 : 0.92) + cam.k;
  const p = P.pitch;
  const cp = cos(p);
  const f = [sin(P.yaw) * cp, sin(p), cos(P.yaw) * cp];
  const rx = -cos(P.yaw);
  const rz = sin(P.yaw);
  const side = port ? 0.5 : 0.62;
  let hx = P.x + rx * side;
  let hz = P.z + rz * side;
  const sd = W.ray(P.x, P.z, rx, rz, side + 0.25) - 0.25;
  hx = P.x + rx * max(0, min(side, sd));
  hz = P.z + rz * max(0, min(side, sd));
  const want = port ? 3.5 : 2.9;
  const d = max(0.5, min(want, W.ray(hx, hz, -sin(P.yaw), -cos(P.yaw), want + 0.4) - 0.35));
  cam.d += (d - cam.d) * (d < cam.d || cam.snap ? 1 : min(1, dt * 6));
  cam.snap = 0;
  const q = shake * shake * 0.35;
  cam.f = f;
  cam.x = hx - f[0] * cam.d + R(-q, q);
  cam.y = max(0.35, 1.72 - f[1] * cam.d + R(-q, q));
  cam.z = hz - f[2] * cam.d + R(-q, q);
};

const paint = () => {
  const h = [cam.x, cam.y, cam.z];
  drawWorld();
  for (const z of Z) if (hypot(z.x - P.x, z.z - P.z) < 75) drawZ(z);
  for (const a of ALLY) if (!a.safe) drawA(a);
  if (cam.d > 1.1) drawP();
  torch();
  look(...h, cam.f, [P.x + sin(P.yaw) * 12, 0, P.z + cos(P.yaw) * 12]);
};

let mt = 0;

const attract = dt => {
  T += dt;
  GL.fp = [0, 0, 0, 0];
  mt += dt * 0.045;
  const port = innerHeight > innerWidth;
  GL.fov = port ? 1.12 : 0.8;
  const a = 0.72 + sin(mt) * 0.3;
  const x = 0.5 + sin(a) * 47;
  const z = 6 + cos(a) * 50;
  const y = 2.3;
  const t = port ? [9, -2.2, 0] : [17, 6.5, 0];
  const f = [t[0] - x, t[1] - y, t[2] - z];
  const l = hypot(...f);
  if (!attract.z) {
    attract.z = [];
    for (let i = 0; i < 16; i++)
      attract.z.push({
        kind: i % 5 == 4 ? 'run' : i == 7 ? 'brute' : 'walk',
        K: KINDS[i == 7 ? 'brute' : 'walk'],
        x: R(16, 33),
        z: R(12, 36),
        yaw: R(0.2, 1.4),
        ph: R(6),
        t: R(9),
        up: 1,
        hit: 0,
        dead: 0,
        mv: 1,
        seed: i * 13 + 1,
      });
  }
  for (const q of attract.z) {
    q.t += dt;
    q.ph += dt * 2.6;
    q.x += sin(q.yaw) * dt * 0.7;
    q.z += cos(q.yaw) * dt * 0.7;
    W.push(q, 0.5);
    if (q.x > 34 || q.z > 38) {
      q.x = R(17, 24);
      q.z = R(10, 20);
    }
    cam.x = x;
    cam.z = z;
    if (hypot(q.x - x, q.z - z) > 4) drawZ(q);
  }
  look(
    x,
    y,
    z,
    f.map(v => v / l),
    [24, 0, 24],
  );
  GL.hurt = 0;
  GL.fp = [0, 0, 0, 0];
};
