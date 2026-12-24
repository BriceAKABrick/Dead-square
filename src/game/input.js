// Touch, mouse and keyboard.

const keys = new Set();

const touch = { move: null, look: null, fire: false };

const joy = { x: 0, y: 0 };

const V = $('#view');

const turn = (dx, dy) => {
  const k = 0.0062 * sv.sens;
  P.yaw -= dx * k;
  P.pitch = clamp(P.pitch - dy * k * 0.75, -0.6, 0.5);
};

V.addEventListener('pointerdown', e => {
  if (mode != 'play') return;
  audio();
  V.setPointerCapture?.(e.pointerId);
  if (e.pointerType == 'mouse') {
    touch.look = e.pointerId;
    touch.lx = e.clientX;
    touch.ly = e.clientY;
    if (e.button == 0) touch.fire = true;
    return;
  }
  if (e.clientX < innerWidth * 0.45 && touch.move == null) {
    touch.move = e.pointerId;
    touch.mx = e.clientX;
    touch.my = e.clientY;
  } else if (touch.look == null) {
    touch.look = e.pointerId;
    touch.lx = e.clientX;
    touch.ly = e.clientY;
  }
});

const drag = e => {
  if (e.pointerId === touch.move) {
    let x = (e.clientX - touch.mx) / 52;
    let y = (e.clientY - touch.my) / 52;
    const l = hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    joy.x = x;
    joy.y = y;
  } else if (e.pointerId === touch.look || e.pointerId === touch.fp) {
    turn(e.clientX - touch.lx, e.clientY - touch.ly);
    touch.lx = e.clientX;
    touch.ly = e.clientY;
  }
};

const drop = e => {
  if (e.pointerId === touch.move) {
    touch.move = null;
    joy.x = joy.y = 0;
  }
  if (e.pointerId === touch.look) {
    touch.look = null;
    if (e.pointerType == 'mouse') touch.fire = false;
  }
  if (e.pointerId === touch.fp) {
    touch.fp = null;
    touch.fire = false;
  }
};

addEventListener('pointermove', drag);

addEventListener('pointerup', drop);

addEventListener('pointercancel', drop);

addEventListener('contextmenu', e => e.preventDefault());

$('#fire').addEventListener('pointerdown', e => {
  e.preventDefault();
  audio();
  touch.fire = true;
  touch.fp = e.pointerId;
  touch.lx = e.clientX;
  touch.ly = e.clientY;
  try {
    e.target.releasePointerCapture(e.pointerId);
  } catch {}
});

for (const [q, f] of [
  ['#nade', throwN],
  ['#swap', () => swap()],
  ['#ammo', reload],
  ['#dash', () => dodge()],
  ['#use', () => use()],
  ['#pause', () => pause()],
])
  $(q).addEventListener('pointerdown', e => {
    e.preventDefault();
    if (mode == 'play') {
      audio();
      f();
    }
  });

$('#pause').addEventListener('click', () => mode == 'play' && pause());

addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (mode == 'play') {
    keys.add(k);
    if (k == ' ') e.preventDefault();
    ({
      r: reload,
      g: throwN,
      q: () => swap(),
      e: use,
      shift: dodge,
      escape: () => pause(),
      p: () => pause(),
    })[k]?.();
  }
});

addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

addEventListener('wheel', e => mode == 'play' && swap(e.deltaY > 0 ? 1 : -1));

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode == 'play') pause();
});

document.addEventListener(
  'touchmove',
  e => {
    if (!e.target.closest?.('#body')) e.preventDefault();
  },
  { passive: false },
);
