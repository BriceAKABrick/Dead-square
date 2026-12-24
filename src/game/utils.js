// Small helpers shared by every game file.
const $ = q => document.querySelector(q);

const { sin, cos, hypot, min, max, abs, PI, atan2, floor } = Math;

const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

const clamp = (v, a, b) => max(a, min(b, v));

const pick = a => a[R(a.length) | 0];

const hex = W.hex;

const wrap = a => {
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  return a;
};
