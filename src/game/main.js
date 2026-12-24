// Main loop, adaptive resolution, window.DS test hooks, boot.

let last = 0;

let avg = 16;

let qn = 0;

const loop = t => {
  requestAnimationFrame(loop);
  if (DS.stop) return;
  const raw = last ? t - last : 16;
  last = t;
  const dt = min(0.05, raw / 1000);
  if (raw < 200) {
    avg += (raw - avg) * 0.05;
    if (++qn > 60) {
      qn = 0;
      if (sv.gfx == 3) {
        if (avg > 24) {
          if (GL.scale > 0.8) GL.scale -= 0.1;
          else if (GL.q > 0) {
            GL.q--;
            GL.scale = 1;
            avg = 16;
          } else if (GL.scale > 0.6) GL.scale -= 0.1;
        }
      }
    }
  }
  tick(dt);
};

const tick = dt => {
  if (mode == 'play') {
    if (G.slow > 0) {
      G.slow -= dt;
      dt *= 0.3;
    }
    update(dt);
    if (mode == 'play' || mode == 'card') {
      frameCam(dt);
      paint();
      hud();
    }
  } else if (mode == 'menu') attract(dt);
  else {
    T += dt;
    if (mode == 'card') fxStep(dt);
    if (G) paint();
  }
};

window.DS = {
  get ENT() {
    return ENT;
  },
  boards,
  blowOpen,
  stop: false,
  BUF,
  play,
  SND,
  audio,
  grant,
  dropPw,
  use,
  dodge,
  give,
  openGate,
  get cam() {
    return cam;
  },
  get ac() {
    return ac;
  },
  get DROP() {
    return DROP;
  },
  paint: () => paint(),
  shot: (x, y, z, a, b, c, fov) => {
    const f = [a - x, b - y, c - z];
    const l = hypot(...f);
    cam.x = x;
    cam.y = y;
    cam.z = z;
    cam.f = f.map(v => v / l);
    cam.d = 3;
    GL.fov = fov || 0.8;
    paint();
  },
  simcam: () => frameCam(0.03),
  tick,
  update,
  begin,
  menu,
  P,
  get G() {
    return G;
  },
  get Z() {
    return Z;
  },
  get mode() {
    return mode;
  },
  sv,
  touch,
  joy,
  shoot,
  spawn,
  win,
  ALLY: () => ALLY,
  draw,
  settab: t => {
    tab = t;
    draw();
  },
};

const boot = d => {
  start(d);
  setQ();
  $('#load0').remove();
  menu('calls');
  requestAnimationFrame(loop);
};

window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
