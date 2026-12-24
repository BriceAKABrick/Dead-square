// Floating points, kill feed, big banners, screen flashes.

const proj = (x, y, z) => {
  const f = cam.f;
  const r = [-cos(P.yaw), 0, sin(P.yaw)];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [x - cam.x, y - cam.y, z - cam.z];
  const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const q = dt(d, f);
  if (q < 0.3) return null;
  const t = Math.tan(GL.fov / 2);
  const h = innerHeight;
  const k = h / 2 / t / q;
  return [innerWidth / 2 + dt(d, r) * k, h / 2 - dt(d, u) * k];
};

const FL = [];

let fi = 0;

const float = (t, x, y, z, c = '') => {
  if (!FL.length)
    for (let i = 0; i < 18; i++) {
      const e = document.createElement('b');
      $('#floats').append(e);
      FL.push(e);
    }
  const p = proj(x, y, z);
  if (!p || p[0] < 0 || p[0] > innerWidth || p[1] < 40) return;
  const e = FL[fi++ % 18];
  e.textContent = t;
  e.className = c;
  const j = R(-16, 16);
  e.animate(
    [
      { opacity: 0, transform: `translate(${p[0]}px,${p[1]}px) translate(-50%,0) scale(.5)` },
      {
        opacity: 1,
        transform: `translate(${p[0] + j * 0.4}px,${p[1] - 14}px) translate(-50%,0) scale(1.15)`,
        offset: 0.16,
      },
      {
        opacity: 1,
        transform: `translate(${p[0] + j * 0.8}px,${p[1] - 30}px) translate(-50%,0) scale(1)`,
        offset: 0.6,
      },
      { opacity: 0, transform: `translate(${p[0] + j}px,${p[1] - 54}px) translate(-50%,0) scale(.9)` },
    ],
    { duration: 780, easing: 'ease-out' },
  );
};

const feed = (t, c = '') => {
  const F = $('#feed');
  const e = document.createElement('div');
  e.textContent = t;
  e.className = c;
  F.append(e);
  while (F.children.length > 4) F.firstChild.remove();
  e.animate(
    [
      { opacity: 0, transform: 'translateX(-24px)' },
      { opacity: 1, transform: 'none', offset: 0.1 },
      { opacity: 1, offset: 0.75 },
      { opacity: 0 },
    ],
    { duration: 1900 },
  ).onfinish = () => e.remove();
};

const slam = (h, t, c) => {
  const e = $('#slam');
  say.t = 0;
  $('#say').style.opacity = 0;
  e.hidden = false;
  e.style.setProperty('--c', `rgb(${c.map(v => (70 + v * 185) | 0)})`);
  e.firstElementChild.textContent = h;
  e.lastElementChild.textContent = t;
  for (const a of e.getAnimations()) a.cancel();
  e.animate(
    [
      { opacity: 0, transform: 'scale(2.4) rotate(-6deg)' },
      { opacity: 1, transform: 'scale(.94) rotate(-2deg)', offset: 0.1 },
      { opacity: 1, transform: 'scale(1) rotate(-2deg)', offset: 0.16 },
      { opacity: 1, transform: 'scale(1.03) rotate(-2deg)', offset: 0.82 },
      { opacity: 0, transform: 'scale(1.15) rotate(-2deg)' },
    ],
    { duration: 2100, easing: 'ease-out' },
  ).onfinish = () => (e.hidden = true);
  flashC(c, 0.3);
};

const flashC = (c, k) => {
  const f = $('#flash');
  f.style.background = `radial-gradient(ellipse at center,transparent 30%,rgb(${c.map(v => (v * 255) | 0)}))`;
  f.animate([{ opacity: k }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
};

const earn = (n, x, y, z, c) => {
  n *= G.pw.dbl > 0 ? 2 : 1;
  if (G.rounds) G.pts += n;
  else {
    G.cash += n;
  }
  G.pop = 1;
  if (x != null) float('+' + n, x, y, z, c);
  return n;
};
