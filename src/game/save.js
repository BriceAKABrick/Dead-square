// Saved progress in localStorage, plus gun stats after upgrades.

const KEY = 'dead-square-1';

let sv = {
  cash: 0,
  done: [0, 0, 0, 0, 0],
  own: [0],
  lv: [0, 0, 0, 0, 0, 0],
  best: 0,
  gfx: 3,
  sens: 1,
  auto: true,
  sound: true,
  seen: false,
};

const start = d => {
  try {
    Object.assign(sv, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {}
  if (d && d.cash != null) Object.assign(sv, d);
  save();
};

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(sv));
  } catch {}
};

window.claude?.hot?.snapshot?.(() => sv);
