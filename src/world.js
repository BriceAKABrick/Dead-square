// Builds downtown Crown Point from TOWN: textures, ground, buildings, props, collision and zombie navigation.
const W = { segs: [], polys: [], circles: [], lamps: [], glow: [], signs: [] };
{
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[(rnd() * a.length) | 0];
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  W.hex = hex;
  const WHITE = [0.93, 0.93, 0.9];
  const STONE = hex('#cfc7b6');
  const BRICK = hex('#a8402f');
  const ROOF = hex('#b03a28');
  const DK = hex('#2b2d33');
  // ---------- facade textures (alpha mask: black = tinted by the building, grey = own colour, white = glowing) ----------
  const STREETS = [
    'MAIN ST',
    'JOLIET ST',
    'CLARK ST',
    'COURT ST',
    '109TH AVE',
    'HACK CT',
    'WALNUT ST',
    'EAST ST',
  ];
  const SHOPS = [
    'HUB CITY HARDWARE',
    'SQUARE DINER',
    'FIVE & DIME',
    'BARBER SHOP',
    'USED BOOKS',
    'BAKERY',
    'PIZZA',
    'RECORDS',
    'JEWELER',
    'ANTIQUES',
    'TAVERN',
    'PHARMACY',
    'TOY SHOP',
    'SHOE REPAIR',
    'FLORIST',
    'CANDY & NUTS',
  ];
  const N = 26;
  GL.layers(N, (navigator.deviceMemory || 8) < 4 ? 256 : 512, (i, a, m, h) => {
    const s = 256;
    const g = v => {
      v = Math.max(0, Math.min(255, v | 0));
      return `rgb(${v},${v},${v})`;
    };
    const dat = (o, r, k) => `rgb(${o},${r},${k})`;
    const box = (x, y, w, H, c, o = 255, r = 170, z = 150, k = 0) => {
      if (c) {
        a.fillStyle = c;
        a.fillRect(x, y, w, H);
      }
      m.fillStyle = dat(o, r, k);
      m.fillRect(x, y, w, H);
      h.fillStyle = g(z);
      h.fillRect(x, y, w, H);
    };
    const all = f => [a, m, h].forEach(f);
    const bricks = () => {
      box(0, 0, s, s, '#a39c94', 0, 235, 96);
      const R = 52;
      const H = s / R;
      for (let r = 0; r < R; r++)
        for (let q = 0; q < 16; q++) {
          const x = q * 16 + (r % 2 ? 8 : 0);
          const v = 178 + rnd() * 70;
          const w = rnd();
          const c = `rgb(${v | 0},${(v * (0.93 + w * 0.07)) | 0},${(v * (0.9 + w * 0.08)) | 0})`;
          for (const X of x > 240 ? [x, x - 256] : [x]) {
            a.fillStyle = c;
            a.fillRect(X + 0.7, r * H + 0.6, 14.6, H - 1.2);
            m.fillStyle = dat(0, (195 + rnd() * 45) | 0, 0);
            m.fillRect(X + 0.7, r * H + 0.6, 14.6, H - 1.2);
            h.fillStyle = g(158 + rnd() * 34);
            h.fillRect(X + 0.7, r * H + 0.6, 14.6, H - 1.2);
          }
        }
      for (let k = 0; k < 26; k++) {
        a.fillStyle = `rgba(20,14,12,${rnd() * 0.13})`;
        a.beginPath();
        a.ellipse(rnd() * s, rnd() * s, 8 + rnd() * 34, 6 + rnd() * 22, 0, 0, 7);
        a.fill();
      }
    };
    const streak = (x, y, w) => {
      for (let k = 0; k < w / 3; k++) {
        const X = x + rnd() * w;
        const L = 20 + rnd() * 60;
        const q = a.createLinearGradient(0, y, 0, y + L);
        q.addColorStop(0, 'rgba(22,18,16,.38)');
        q.addColorStop(1, 'rgba(22,18,16,0)');
        a.fillStyle = q;
        a.fillRect(X, y, 1 + rnd() * 3, L);
      }
    };
    const glass = (x, y, w, H, lit) => box(x, y, w, H, '#20283a', 255, 20, 70, lit ? 255 : 128);
    const F = '#cfc8b8';
    const win = (x, y, w, H, lit, arch) => {
      if (arch) {
        const ar = (c, d, b) => {
          c.beginPath();
          c.arc(x + w / 2, y + w / 2, w / 2 + d, Math.PI, 0);
          c.lineTo(x + w + d, y + H + b);
          c.lineTo(x - d, y + H + b);
          c.closePath();
        };
        for (const [d, c, z] of [
          [15, '#bdb5a4', 205],
          [7, F, 175],
          [3, '#8f897c', 110],
        ]) {
          a.fillStyle = c;
          ar(a, d, 3);
          a.fill();
          m.fillStyle = dat(255, 170, 0);
          ar(m, d, 3);
          m.fill();
          h.fillStyle = g(z);
          ar(h, d, 3);
          h.fill();
        }
        all(c => {
          c.save();
          ar(c, 0, 0);
          c.clip();
        });
        glass(x, y, w, H, lit);
        all(c => c.restore());
        box(x + w / 2 - 7, y - 19, 14, 20, '#c9c1b0', 255, 175, 235);
      } else {
        box(x - 13, y - 23, w + 26, 17, '#c4bcab', 255, 180, 215);
        box(x + w / 2 - 7, y - 27, 14, 22, '#cdc5b5', 255, 180, 235);
        box(x - 6, y - 6, w + 12, H + 12, F, 255, 150, 185);
        box(x - 2, y - 2, w + 4, H + 4, '#7d776b', 255, 170, 110);
        glass(x, y, w, H, lit);
      }
      box(x + w / 2 - 2, y, 4, H, F, 255, 140, 175);
      box(x, y + H * 0.48, w, 5, F, 255, 140, 195);
      box(x - 13, y + H + 5, w + 26, 10, '#c4bcab', 255, 180, 235);
      streak(x - 12, y + H + 15, w + 24);
    };
    const plank = (x, y, w, H) => {
      box(x, y, w, H, '#14100d', 255, 220, 60);
      for (let k = 0; k < H / 25; k++)
        all((c, j) => {
          c.save();
          c.translate(x + w / 2, y + 13 + k * 25);
          c.rotate((h2(k + i * 9) - 0.5) * 0.13);
          const v = 95 + h2(k * 3) * 45;
          c.fillStyle = [`rgb(${v},${(v * 0.76) | 0},${(v * 0.55) | 0})`, dat(255, 215, 0), g(205)][j];
          c.fillRect(-w / 2 - 4, -10.5, w + 8, 21);
          if (!j)
            for (let q = 0; q < 14; q++) {
              c.fillStyle = `rgba(30,18,10,${0.1 + rnd() * 0.25})`;
              c.fillRect(-w / 2 + rnd() * w * 0.7, -10 + rnd() * 20, 20 + rnd() * 60, 0.8);
            }
          if (j == 2) {
            c.fillStyle = g(240);
            for (const e of [-1, 1]) c.fillRect(e * w * 0.45, -3, 4, 4);
          }
          c.restore();
        });
    };
    const h2 = n => {
      const v = Math.sin(n * 127.1) * 43758.5;
      return v - Math.floor(v);
    };
    const store = k => {
      box(0, 0, s, s, '#a9a297', 0, 175, 140);
      box(0, 0, s, 26, '#c9c2b6', 0, 160, 190);
      box(0, 26, s, 5, '#6d675d', 0, 170, 90);
      box(0, 190, s, 66, '#b8b0a4', 0, 170, 160);
      for (let x = 8; x < 170; x += 54) {
        box(x, 201, 46, 42, '#8d8578', 0, 170, 110);
        box(x + 5, 206, 36, 32, '#c3bbae', 0, 160, 200);
      }
      box(3, 33, 174, 158, '#d5cdbf', 0, 130, 205);
      if (k == 2) plank(10, 40, 160, 144);
      else {
        glass(10, 40, 160, 144, k == 1);
        box(88, 40, 4, 144, '#d5cdbf', 0, 120, 185);
        box(10, 66, 160, 4, '#d5cdbf', 0, 120, 185);
      }
      box(181, 30, 68, 226, '#d5cdbf', 0, 130, 200);
      box(187, 36, 56, 30, null, 255, 20, 70, k == 1 ? 255 : 128);
      box(187, 71, 56, 185, '#7c3a28', 0, 140, 150);
      glass(195, 80, 40, 100, k == 1);
      box(195, 192, 40, 48, '#8a8073', 0, 150, 185);
      box(234, 150, 4, 20, '#c9a45a', 255, 60, 250);
      for (let x = 0; x < 256; x += 17) box(x, 8, 9, 11, '#ddd6ca', 0, 160, 235);
    };
    if (i == 0) {
      box(0, 0, s, s, '#f2f2f2', 0, 150, 128);
      for (let k = 0; k < 700; k++) {
        a.fillStyle = `rgba(0,0,0,${rnd() * 0.07})`;
        a.fillRect(rnd() * s, rnd() * s, 9, 4);
      }
    } else if (i == 1) bricks();
    else if (i <= 5) box(0, 0, s, s, '#20283a', 255, 20, 128, i % 2 ? 255 : 128);
    else if (i == 6) {
      box(0, 0, s, s, '#4a4540', 0, 230, 40);
      const P = [];
      for (let k = 0; k < 150; k++) P.push([rnd() * s, rnd() * s, 9 + rnd() * 13, 7 + rnd() * 8]);
      for (const [x, y, w, H] of P) {
        const v = 120 + rnd() * 110;
        const q = rnd();
        for (const X of [x, x - s, x + s])
          for (const Y of [y, y - s, y + s]) {
            if (X < -24 || X > s + 24 || Y < -24 || Y > s + 24) continue;
            const an = q * 3;
            a.fillStyle = `rgb(${v | 0},${(v * (0.86 + q * 0.1)) | 0},${(v * (0.72 + q * 0.16)) | 0})`;
            a.beginPath();
            a.ellipse(X, Y, w, H, an, 0, 7);
            a.fill();
            h.fillStyle = g(150 + q * 70);
            h.beginPath();
            h.ellipse(X, Y, w - 1.5, H - 1.5, an, 0, 7);
            h.fill();
            h.fillStyle = g(180 + q * 70);
            h.beginPath();
            h.ellipse(X - 1, Y - 1, w * 0.6, H * 0.6, an, 0, 7);
            h.fill();
          }
      }
    } else if (i == 7 || i == 8) {
      bricks();
      win(82, 34, 92, 176, i == 8, 1);
    } else if (i == 9) {
      box(0, 0, s, s, '#8b867d', 0, 220, 90);
      for (let y = 0, r = 0; y < s; y += 42.7, r++)
        for (let x = r % 2 ? -32 : 0; x < s; x += 64) {
          const v = (205 + rnd() * 45) | 0;
          box(x + 1.5, y + 1.5, 61, 39.7, `rgb(${v},${v - 4},${v - 12})`, 0, 205, 175 + rnd() * 25);
        }
      win(90, 78, 76, 84, 0);
    } else if (i == 10) {
      for (let y = 0; y < s; y += 16)
        for (let x = 0; x < s; x += 16) {
          const v = (165 + rnd() * 70) | 0;
          box(x, y, 16, 16, g(v), 0, 150, 120);
          for (let k = 0; k < 16; k++) {
            h.fillStyle = g(120 + Math.sin((k / 16) * Math.PI) * 110);
            h.fillRect(x + k, y, 1.05, 16);
          }
          a.fillStyle = 'rgba(0,0,0,.4)';
          a.fillRect(x, y + 13, 16, 3);
          a.fillStyle = 'rgba(0,0,0,.25)';
          a.fillRect(x, y, 2, 16);
          h.fillStyle = g(60);
          h.fillRect(x, y + 14, 16, 2);
        }
    } else if (i == 11) {
      for (let y = 0; y < s; y += 12) {
        const v = (222 + rnd() * 22) | 0;
        box(0, y, s, 12, g(v), 0, 165, 150);
        h.fillStyle = (q => (q.addColorStop(0, g(110)), q.addColorStop(1, g(200)), q))(
          h.createLinearGradient(0, y, 0, y + 12),
        );
        h.fillRect(0, y, s, 11);
        box(0, y + 11, s, 1.4, '#6f6f6f', 0, 200, 60);
      }
    } else if (i == 12) {
      box(0, 0, s, s, '#777', 0, 200, 60);
      for (let y = 0, r = 0; y < s; y += 18.3, r++) {
        let x = -(r % 2) * 9;
        while (x < s) {
          const w = 9 + rnd() * 9;
          const v = (165 + rnd() * 85) | 0;
          const d = rnd() * 3;
          for (const X of x + w > s ? [x, x - s] : [x]) {
            a.fillStyle = g(v);
            a.fillRect(X + 0.6, y, w - 1.2, 17 + d);
            h.fillStyle = (q => (q.addColorStop(0, g(90)), q.addColorStop(1, g(215)), q))(
              h.createLinearGradient(0, y, 0, y + 18),
            );
            h.fillRect(X + 0.6, y, w - 1.2, 17 + d);
            for (let k = 0; k < 3; k++) {
              a.fillStyle = 'rgba(0,0,0,.12)';
              a.fillRect(X + 1 + rnd() * (w - 2), y, 0.7, 17);
            }
          }
          x += w;
        }
        a.fillStyle = 'rgba(0,0,0,.4)';
        a.fillRect(0, y + 17.2, s, 1.6);
      }
    } else if (i == 13) {
      box(0, 0, s, s, '#e9e6e0', 0, 205, 128);
      for (let k = 0; k < 5200; k++) {
        const v = rnd();
        h.fillStyle = g(105 + v * 60);
        h.fillRect(rnd() * s, rnd() * s, 1.5 + rnd() * 2, 1.5 + rnd() * 2);
        if (k < 500) {
          a.fillStyle = `rgba(40,34,28,${rnd() * 0.07})`;
          a.beginPath();
          a.ellipse(rnd() * s, rnd() * s, 3 + rnd() * 16, 2 + rnd() * 10, 0, 0, 7);
          a.fill();
        }
      }
    } else if (i == 14) {
      bricks();
      win(88, 70, 80, 100, 0, 1);
      for (let x = 93; x < 168; x += 12) box(x, 62, 4, 112, '#6d7178', 255, 80, 230);
      for (const y of [88, 140]) box(88, y, 80, 4, '#6d7178', 255, 80, 225);
    } else if (i == 15) {
      bricks();
      win(92, 30, 72, 190, 1, 1);
      const c = ['#2a5fb0', '#b01f34', '#e0a020', '#2f9058', '#6a3fa8', '#c96a1c'];
      all((q, j) => {
        q.save();
        q.beginPath();
        q.arc(128, 66, 36, Math.PI, 0);
        q.lineTo(164, 220);
        q.lineTo(92, 220);
        q.clip();
      });
      for (let y = 28, r = 0; y < 222; y += 16, r++)
        for (let x = 80 + (r % 2) * 9; x < 170; x += 18) {
          a.fillStyle = pick(c);
          a.fillRect(x, y, 18, 16);
          a.strokeStyle = '#0b0908';
          a.lineWidth = 1.8;
          a.strokeRect(x, y, 18, 16);
          a.beginPath();
          a.moveTo(x, y);
          a.lineTo(x + 18, y + 16);
          a.stroke();
        }
      m.fillStyle = dat(255, 40, 255);
      m.fillRect(90, 28, 76, 196);
      all(q => q.restore());
    } else if (i == 16) {
      box(0, 0, s, s, '#d9d3c4', 255, 150, 150);
      a.fillStyle = '#fff0c4';
      a.beginPath();
      a.arc(128, 128, 110, 0, 7);
      a.fill();
      h.fillStyle = g(220);
      h.beginPath();
      h.arc(128, 128, 122, 0, 7);
      h.fill();
      h.fillStyle = g(130);
      h.beginPath();
      h.arc(128, 128, 108, 0, 7);
      h.fill();
      a.strokeStyle = '#241d19';
      a.lineWidth = 10;
      a.beginPath();
      a.arc(128, 128, 112, 0, 7);
      a.stroke();
      a.translate(128, 128);
      for (let k = 0; k < 12; k++) {
        a.fillStyle = '#241d19';
        a.fillRect(-4, -101, 8, k % 3 ? 16 : 28);
        a.rotate(Math.PI / 6);
      }
      a.save();
      a.rotate(-0.1);
      a.fillRect(-6, -58, 12, 68);
      a.restore();
      a.rotate(-0.35);
      a.fillRect(-4, -90, 8, 102);
    } else if (i >= 17 && i <= 19) {
      const L = i == 17 ? STREETS : SHOPS.slice((i - 18) * 8, (i - 18) * 8 + 8);
      L.forEach((t, k) => {
        const y = k * 32;
        box(0, y, s, 32, i == 17 ? '#0f5a3c' : '#fff', i == 17 ? 255 : 0, i == 17 ? 90 : 140, 120);
        if (i != 17) {
          box(2, y + 2, 252, 28, null, 0, 140, 165);
          box(5, y + 5, 246, 22, null, 0, 140, 120);
        }
        all((c, j) => {
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = (i == 17 ? '700 25px "Barlow Condensed",' : '700 21px Georgia,') + 'sans-serif';
          c.fillStyle = ['#fbf0d2', dat(255, 110, 0), g(230)][j];
          c.fillText(t, 128, y + 17, 236);
        });
      });
    } else if (i == 20) {
      bricks();
      all((c, j) => {
        for (const [r, q] of [
          [88, 0],
          [76, 1],
        ]) {
          c.fillStyle = [['#c4bcab', '#8f897c'][q], dat(255, 175, 0), g([215, 120][q])][j];
          c.beginPath();
          c.arc(128, 112, r, Math.PI, 0);
          c.lineTo(128 + r, 256);
          c.lineTo(128 - r, 256);
          c.fill();
        }
      });
      box(62, 98, 132, 158, '#33160d', 255, 110, 130);
      for (const x of [68, 132])
        for (const [y, H] of [
          [106, 60],
          [176, 70],
        ]) {
          box(x, y, 56, H, '#1f0c07', 255, 120, 90);
          box(x + 5, y + 5, 46, H - 10, '#47200f', 255, 95, 190);
        }
      box(126, 98, 4, 158, '#120704', 255, 150, 60);
      box(118, 170, 5, 18, '#c9a45a', 255, 60, 250);
      all(c => {
        c.save();
        c.beginPath();
        c.arc(128, 96, 62, Math.PI, 0);
        c.clip();
      });
      glass(62, 30, 132, 66, 1);
      all(c => c.restore());
      for (let k = 0; k < 5; k++) box(74 + k * 26, 34, 3, 62, F, 255, 140, 190);
    } else if (i == 21) {
      box(0, 0, s, s, '#c9c4ba', 0, 190, 150);
      box(0, 0, s, 40, '#b7b2a7', 0, 190, 170);
      for (let x = 0; x < s; x += 64) box(x, 0, 2, 256, '#7f7a70', 0, 200, 80);
      box(4, 66, 248, 116, '#5d5a55', 255, 120, 190);
      glass(9, 71, 238, 106, 0);
      for (let x = 9; x < 250; x += 59.5) box(x, 71, 4, 106, '#4a4844', 255, 110, 200);
      box(72.5, 71, 55, 106, null, 255, 20, 70, 255);
      box(0, 184, s, 8, '#d8d3c8', 0, 190, 220);
      streak(0, 192, 250);
    } else if (i == 22) {
      a.clearRect(0, 0, s, s);
      box(0, 0, s, s, null, 0, 190, 128);
      const sp = (x, y, L, an, d) => {
        if (d < 0) return;
        const X = x + Math.cos(an) * L;
        const Y = y + Math.sin(an) * L;
        a.strokeStyle = '#4a3420';
        a.lineWidth = 1 + d * 1.4;
        a.beginPath();
        a.moveTo(x, y);
        a.lineTo(X, Y);
        a.stroke();
        for (let t = 0.06; t < 1; t += 0.021) {
          const px = x + (X - x) * t;
          const py = y + (Y - y) * t;
          for (const e of [-1, 1]) {
            const v = 70 + rnd() * 110;
            a.strokeStyle = `rgb(${(v * 0.72) | 0},${v | 0},${(v * 0.7) | 0})`;
            a.lineWidth = 1.5;
            const b = an + e * (0.55 + rnd() * 0.5);
            const l = (9 + rnd() * 8) * (1 - t * 0.4);
            a.beginPath();
            a.moveTo(px, py);
            a.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l);
            a.stroke();
          }
        }
        if (d)
          for (let t = 0.12; t < 0.86; t += 0.105)
            for (const e of [-1, 1])
              sp(x + (X - x) * t, y + (Y - y) * t, L * 0.52 * (1.02 - t), an + e * 0.85, d - 1);
      };
      sp(128, 253, 238, -Math.PI / 2, 1);
      return true;
    } else if (i == 23) {
      a.clearRect(0, 0, s, s);
      box(0, 0, s, s, null, 0, 220, 128);
      for (let k = 0; k < 70; k++) {
        const x = 20 + rnd() * 216;
        const L = 80 + rnd() * 165;
        const b = (rnd() - 0.5) * 90;
        const v = 90 + rnd() * 90;
        a.strokeStyle = `rgb(${v | 0},${(v * 0.86) | 0},${(v * 0.5) | 0})`;
        a.lineWidth = 2 + rnd() * 2.4;
        a.beginPath();
        a.moveTo(x, 256);
        a.quadraticCurveTo(x + b * 0.2, 256 - L * 0.6, x + b, 256 - L);
        a.stroke();
      }
      return true;
    } else if (i == 24) {
      box(0, 0, s, s, '#fff', 0, 170, 120);
      const t = (q, y, c, z, f) =>
        all((k, j) => {
          k.textAlign = 'center';
          k.textBaseline = 'middle';
          k.font = f || '700 20px Georgia,serif';
          k.fillStyle = [c, dat(255, 170, 0), g(z)][j];
          k.fillText(q, 128, y, 240);
        });
      t('LAKE COUNTY CRIMINAL COURT', 17, '#4a4238', 60, '700 16px Georgia,serif');
      box(0, 128, 128, 128, '#7c1d1f', 255, 200, 128);
      a.fillStyle = '#e6c26a';
      a.beginPath();
      a.arc(64, 176, 20, Math.PI, 0);
      a.fill();
      a.fillRect(40, 178, 48, 5);
      for (const x of [43, 56, 69, 82]) a.fillRect(x, 184, 4, 20);
      a.fillRect(38, 205, 52, 5);
      a.textAlign = 'center';
      a.font = '700 17px Georgia,serif';
      a.fillText('CROWN', 64, 150);
      a.fillText('POINT', 64, 232);
      box(128, 128, 128, 128, '#1d3f86', 255, 90, 128);
      a.fillStyle = '#fff';
      a.beginPath();
      a.arc(192, 186, 34, 0, 7);
      a.fill();
    } else if (i == 25) {
      box(0, 0, s, s, '#8f887a', 0, 225, 100);
      for (let y = 0, r = 0; y < s; y += 32, r++)
        for (let x = r % 2 ? -32 : 0; x < s; x += 64) {
          const v = (212 + rnd() * 38) | 0;
          box(x + 0.9, y + 0.9, 62.4, 30.4, `rgb(${v},${v - 3},${v - 10})`, 0, 195, 165 + rnd() * 18);
        }
      for (let k = 0; k < 2600; k++) {
        h.fillStyle = `rgba(${rnd() < 0.5 ? 90 : 200},${rnd() < 0.5 ? 90 : 200},150,.25)`;
        h.fillRect(rnd() * s, rnd() * s, 2, 1.5);
      }
      for (let k = 0; k < 40; k++) {
        a.fillStyle = `rgba(50,44,36,${rnd() * 0.12})`;
        a.beginPath();
        a.ellipse(rnd() * s, rnd() * s, 4 + rnd() * 14, 10 + rnd() * 30, 0, 0, 7);
        a.fill();
      }
    }
  });
  // ---------- ground painting, shared with the maps ----------
  const T = TOWN;
  const PX = 5.12;
  const G = document.createElement('canvas');
  G.width = T.w * PX;
  G.height = T.h * PX;
  const c = G.getContext('2d');
  W.map = G;
  W.PX = PX;
  c.scale(PX, PX);
  c.translate(-T.x0, -T.z0);
  const K = document.createElement('canvas');
  K.width = G.width;
  K.height = G.height;
  const k2 = K.getContext('2d');
  k2.scale(PX, PX);
  k2.translate(-T.x0, -T.z0);
  k2.fillStyle = 'rgb(0,0,235)';
  k2.fillRect(T.x0, T.z0, T.w, T.h); // r road, g paint, b snow
  const mstroke = (p, w, s, d) => {
    k2.strokeStyle = s;
    k2.lineWidth = w;
    k2.setLineDash(d || []);
    k2.lineJoin = 'round';
    k2.beginPath();
    p.forEach((q, i) => (i ? k2.lineTo(...q) : k2.moveTo(...q)));
    k2.stroke();
    k2.setLineDash([]);
  };
  const marea = (p, s) => {
    k2.fillStyle = s;
    k2.beginPath();
    p.forEach((q, i) => (i ? k2.lineTo(...q) : k2.moveTo(...q)));
    k2.fill();
  };
  c.fillStyle = '#aeb9c9';
  c.fillRect(T.x0, T.z0, T.w, T.h);
  for (let k = 0; k < 2600; k++) {
    c.fillStyle = `rgba(${pick(['120,135,158', '225,232,242', '96,104,110'])},${0.05 + rnd() * 0.1})`;
    c.beginPath();
    c.ellipse(T.x0 + rnd() * T.w, T.z0 + rnd() * T.h, 1 + rnd() * 6, 1 + rnd() * 3, rnd() * 3, 0, 7);
    c.fill();
  }
  const line = (p, w, s, d) => {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.setLineDash(d || []);
    c.lineJoin = 'round';
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
    c.stroke();
    c.setLineDash([]);
  };
  const area = (p, s) => {
    c.fillStyle = s;
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
    c.closePath();
    c.fill();
  };
  // paved square blocks and sidewalks
  for (const p of [
    [40, -66, 62.9, 72],
    [-60, -72, -38, 72],
    [-46, -74, 46, -52],
    [-46, 52, 66, 76],
  ])
    (area(
      [
        [p[0], p[1]],
        [p[2], p[1]],
        [p[2], p[3]],
        [p[0], p[3]],
      ],
      '#8e8f94',
    ),
      marea(
        [
          [p[0], p[1]],
          [p[2], p[1]],
          [p[2], p[3]],
          [p[0], p[3]],
        ],
        'rgb(0,0,88)',
      ));
  for (const [n, w, p] of T.roads)
    if (n) {
      line(p, w + 7, '#8e8f94');
      mstroke(p, w + 7, 'rgb(0,0,96)');
    }
  for (let x = -180; x < 220; x += 2)
    for (const [n, w, p] of []) {
    }
  for (const [n, w, p] of T.roads) {
    line(p, w, n ? '#3b3e46' : '#54565c');
    mstroke(p, w + 1.3, 'rgb(0,0,215)');
  }
  for (const [n, w, p] of T.roads) {
    mstroke(p, w, n ? 'rgb(255,0,150)' : 'rgb(255,0,135)');
    mstroke(p, w * 0.8, n ? 'rgb(255,0,74)' : 'rgb(255,0,100)');
    if (n)
      for (const o of [-0.24, 0.24])
        mstroke(
          p.map((q, i) => {
            const r = p[Math.min(i + 1, p.length - 1)];
            const u = p[Math.max(0, i - 1)];
            const L = Math.hypot(r[0] - u[0], r[1] - u[1]);
            return [q[0] + ((r[1] - u[1]) / L) * w * o, q[1] - ((r[0] - u[0]) / L) * w * o];
          }),
          w * 0.2,
          'rgb(255,0,26)',
        );
  }
  for (const [n, w, p] of T.roads)
    if (n && w > 5) mstroke(p, w > 8 ? 0.24 : 0.16, 'rgb(255,255,40)', w > 8 ? null : [3, 4]);
  for (const [n, w, p] of T.roads)
    if (n && w > 5) {
      line(p, w * 0.74, 'rgba(28,30,36,.35)');
      line(
        p.map(q => [q[0] + 1.6, q[1] + 1]),
        0.7,
        'rgba(20,21,25,.5)',
      );
      line(
        p.map(q => [q[0] - 1.6, q[1] - 1]),
        0.7,
        'rgba(20,21,25,.5)',
      );
      line(p, w > 8 ? 0.22 : 0.14, w > 8 ? '#c9a13a' : '#a9abb0', w > 8 ? null : [3, 4]);
      line(p, w, 'rgba(205,216,232,.10)', [7, 19]);
    }
  // intersections: clear the paint, add crosswalks
  for (const [x, z] of [
    [-44, -60],
    [46, -60],
    [-44, 60],
    [46, 60],
    [-44, 17],
    [47.6, 120.6],
    [-48.6, 120.6],
    [46.3, 242],
    [-50.8, 242],
    [146, 79],
    [146, 120.6],
  ]) {
    c.fillStyle = '#363940';
    c.fillRect(x - 5, z - 5, 10, 10);
    k2.fillStyle = 'rgb(255,0,42)';
    k2.fillRect(x - 5, z - 5, 10, 10);
    k2.fillStyle = 'rgb(255,235,30)';
    for (let k = -4; k <= 4; k += 1.5)
      for (const d of [-7.2, 5.4]) {
        k2.fillRect(x + k - 0.4, z + d, 0.8, 2);
        k2.fillRect(x + d, z + k - 0.4, 2, 0.8);
      }
    c.fillStyle = 'rgba(226,230,236,.8)';
    for (let k = -4; k <= 4; k += 1.5)
      for (const d of [-7.2, 5.4]) {
        c.fillRect(x + k - 0.4, z + d, 0.8, 2);
        c.fillRect(x + d, z + k - 0.4, 2, 0.8);
      }
  }
  // parking stalls round the square
  c.strokeStyle = 'rgba(230,232,236,.75)';
  c.lineWidth = 0.16;
  for (let z = -52; z <= 52; z += 3) {
    for (const [x, d] of [
      [51.5, 5],
      [40.8, -5],
      [-38.8, 5],
      [-49.2, -5],
    ]) {
      if (Math.abs(z - 17) < 6 && x < -45) continue;
      c.beginPath();
      c.moveTo(x, z);
      c.lineTo(x + d, z - 2);
      c.stroke();
      mstroke(
        [
          [x, z],
          [x + d, z - 2],
        ],
        0.17,
        'rgb(200,235,90)',
      );
    }
  }
  // courthouse lawn
  area(T.lawn, '#b9c5d6');
  for (let k = 0; k < 420; k++) {
    c.fillStyle = pick(['rgba(70,92,60,.35)', 'rgba(215,226,240,.4)', 'rgba(84,104,74,.3)']);
    c.beginPath();
    c.ellipse(-33 + rnd() * 67, -46.5 + rnd() * 93, 0.5 + rnd() * 2.4, 0.4 + rnd() * 1.2, rnd() * 3, 0, 7);
    c.fill();
  }
  line(
    [
      [-33.4, 0.2],
      [34.8, 0.2],
    ],
    3.4,
    '#8b8c90',
  );
  line(
    [
      [0.5, -47],
      [0.5, 47],
    ],
    2.2,
    '#8b8c90',
  );
  line(
    [
      [-33, -46.6],
      [34.4, -46.6],
      [34.4, 46.9],
      [-33, 46.9],
      [-33, -46.6],
    ],
    1.6,
    '#8b8c90',
  );
  area(
    [
      [14, -26],
      [14, -17],
      [25, -17],
      [25, -26],
    ],
    '#7d7f86',
  );
  marea(T.lawn, 'rgb(0,0,232)');
  for (let k = 0; k < 60; k++) {
    k2.fillStyle = 'rgba(0,0,120,.35)';
    k2.beginPath();
    k2.arc(-33 + rnd() * 67, -46 + rnd() * 92, 0.5 + rnd() * 2, 0, 7);
    k2.fill();
  }
  mstroke(
    [
      [-33.4, 0.2],
      [34.8, 0.2],
    ],
    3.4,
    'rgb(0,0,92)',
  );
  mstroke(
    [
      [0.5, -47],
      [0.5, 47],
    ],
    2.2,
    'rgb(0,0,100)',
  );
  mstroke(
    [
      [-33, -46.6],
      [34.4, -46.6],
      [34.4, 46.9],
      [-33, 46.9],
      [-33, -46.6],
    ],
    1.8,
    'rgb(0,0,96)',
  );
  marea(
    [
      [14, -26],
      [14, -17],
      [25, -17],
      [25, -26],
    ],
    'rgb(0,0,110)',
  );
  k2.fillStyle = 'rgb(0,0,90)';
  for (const x of [-19, 20]) {
    k2.beginPath();
    k2.arc(x, 0.2, 6.5, 0, 7);
    k2.fill();
  }
  c.fillStyle = '#8b8c90';
  c.beginPath();
  c.arc(-19, 0.2, 6.5, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(20, 0.2, 6.5, 0, 7);
  c.fill();
  for (let k = 0; k < 110; k++) {
    const x = -60 + rnd() * 160;
    const z = -70 + rnd() * 310;
    for (let q = 0; q < 7; q++) {
      c.fillStyle = `rgba(${(120 + rnd() * 50) | 0},14,16,${0.25 + rnd() * 0.5})`;
      c.beginPath();
      c.ellipse(
        x + (rnd() - 0.5) * 2.2,
        z + (rnd() - 0.5) * 2.2,
        0.15 + rnd() * 0.6,
        0.12 + rnd() * 0.4,
        rnd() * 3,
        0,
        7,
      );
      c.fill();
    }
  }
  for (const p of [
    [
      [39.4, -54],
      [39.4, 54],
    ],
    [
      [56.8, -55],
      [56.8, 56],
    ],
    [
      [-36.9, -54],
      [-36.9, 54],
    ],
    [
      [-51.6, -55],
      [-51.6, 10],
    ],
    [
      [-51.6, 26],
      [-51.6, 56],
    ],
    [
      [-38, -52.6],
      [40, -52.6],
    ],
    [
      [-38, 52.6],
      [40, 52.6],
    ],
    [
      [-38, -68.4],
      [-3, -68.4],
    ],
    [
      [3, -68.4],
      [40, -68.4],
    ],
    [
      [-40, 69],
      [41, 69],
    ],
  ]) {
    line(p, 1.1, '#9a5442');
    mstroke(p, 1.1, 'rgb(0,255,70)');
  }
  // ---------- helpers ----------
  const Q = GL.quad;
  const ccw = p => {
    let s = 0;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      s += a[0] * b[1] - b[0] * a[1];
    });
    return s > 0 ? p : [...p].reverse();
  };
  const solid = (p, h = 99, shot = true) => {
    p = ccw(p);
    const xs = p.map(a => a[0]);
    const zs = p.map(a => a[1]);
    W.polys.push({
      p,
      h,
      shot,
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      z0: Math.min(...zs),
      z1: Math.max(...zs),
    });
  };
  const box = (x0, y0, z0, x1, y1, z1, col, t = 0, e = 0, top = col) => {
    if (e > 0) e = 1 + e * 0.42;
    const u = t ? [0, 0, (x1 - x0) / 3.6, (y1 - y0) / 3.6] : [0.1, 0.1, 0.9, 0.9];
    const v = t ? [0, 0, (z1 - z0) / 3.6, (y1 - y0) / 3.6] : u;
    Q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], t, u, col, e);
    Q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], t, u, col, e);
    Q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], t, v, col, e);
    Q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], t, v, col, e);
    Q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 0, [0.1, 0.1, 0.9, 0.9], top, e);
  };
  const roof = (p, y, col) => {
    let q = ccw(p).slice();
    let g = 0;
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    while (q.length > 2 && g++ < 200)
      for (let i = 0; i < q.length; i++) {
        const a = q[(i + q.length - 1) % q.length];
        const b = q[i];
        const d = q[(i + 1) % q.length];
        if (cr(a, b, d) <= 0 && q.length > 3) continue;
        if (
          q.some(o => o != a && o != b && o != d && cr(a, b, o) >= 0 && cr(b, d, o) >= 0 && cr(d, a, o) >= 0)
        )
          continue;
        GL.tri([a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], col);
        q.splice(i, 1);
        break;
      }
  };
  // one wall, split into bays; ts(floor,bay,bays) returns a texture layer
  let wall = (a, b, y0, floors, fh, col, ts, bay = 3.6) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / bay));
    const d = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    const N = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * fh;
      const Y = y + fh;
      for (let i = 0; i < n; i++) {
        const p = [a[0] + d[0] * i, a[1] + d[1] * i];
        const q = [p[0] + d[0], p[1] + d[1]];
        const t = L < 2.2 ? 1 : ts(f, i, n);
        Q(
          [q[0], y, q[1]],
          [p[0], y, p[1]],
          [p[0], Y, p[1]],
          [q[0], Y, q[1]],
          N,
          t,
          t == 1 ? [0, 0, L / n / 3.6, fh / 3.6] : [0, 0, 1, 1],
          col,
          t == 1 ? 0 : rnd() * 0.98 + 0.01,
        );
        relief(q, p, y, fh, N, t, L / n, col);
      }
    }
  };
  // real depth on the walls: sills, lintels, storefront piers
  const slab = (p, q, N, t0, t1, y0, y1, o, col) => {
    const A = [p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0];
    const B = [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1];
    const x = N[0] * o;
    const z = N[2] * o;
    const u = [0.1, 0.1, 0.9, 0.9];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const D = [(q[0] - p[0]) / l, 0, (q[1] - p[1]) / l];
    Q(
      [B[0] + x, y0, B[1] + z],
      [A[0] + x, y0, A[1] + z],
      [A[0] + x, y1, A[1] + z],
      [B[0] + x, y1, B[1] + z],
      N,
      0,
      u,
      col,
    );
    Q(
      [A[0] + x, y1, A[1] + z],
      [B[0] + x, y1, B[1] + z],
      [B[0], y1, B[1]],
      [A[0], y1, A[1]],
      [0, 1, 0],
      0,
      u,
      col,
    );
    Q(
      [A[0] + x, y0, A[1] + z],
      [B[0] + x, y0, B[1] + z],
      [B[0], y0, B[1]],
      [A[0], y0, A[1]],
      [0, -1, 0],
      0,
      u,
      col,
    );
    Q(
      [A[0] + x, y0, A[1] + z],
      [A[0], y0, A[1]],
      [A[0], y1, A[1]],
      [A[0] + x, y1, A[1] + z],
      D.map(v => -v),
      0,
      u,
      col,
    );
    Q([B[0] + x, y0, B[1] + z], [B[0], y0, B[1]], [B[0], y1, B[1]], [B[0] + x, y1, B[1] + z], D, 0, u, col);
  };
  const TR = hex('#b3ab9b');
  const relief = (p, q, y, fh, N, t, w, col) => {
    const v = k => y + fh * (1 - k / 256);

    if (t == 7 || t == 8) {
      slab(p, q, N, 70 / 256, 186 / 256, v(225), v(214), 0.2, TR);
    } else if (t == 21) slab(p, q, N, 0, 1, v(192), v(184), 0.14, TR);
  };
  const edges = (p, f) => {
    p = ccw(p);
    p.forEach((a, i) => f(a, p[(i + 1) % p.length], i));
  };
  const band = (p, y, h, o, col, e = 0) =>
    edges(p, (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [((b[1] - a[1]) / L) * o, (-(b[0] - a[0]) / L) * o];
      const t = [((b[0] - a[0]) / L) * o, ((b[1] - a[1]) / L) * o];
      const A = [a[0] + n[0] - t[0], a[1] + n[1] - t[1]];
      const B = [b[0] + n[0] + t[0], b[1] + n[1] + t[1]];
      const u = [0.1, 0.1, 0.9, 0.9];
      Q(
        [B[0], y, B[1]],
        [A[0], y, A[1]],
        [A[0], y + h, A[1]],
        [B[0], y + h, B[1]],
        [n[0] / o, 0, n[1] / o],
        0,
        u,
        col,
        e,
      );
      Q(
        [A[0], y + h, A[1]],
        [B[0], y + h, B[1]],
        [b[0] - n[0], y + h, b[1] - n[1]],
        [a[0] - n[0], y + h, a[1] - n[1]],
        [0, 1, 0],
        0,
        u,
        col,
        e,
      );
      Q(
        [A[0], y, A[1]],
        [B[0], y, B[1]],
        [b[0], y, b[1]],
        [a[0], y, a[1]],
        [0, -1, 0],
        0,
        u,
        col.map(v => v * 0.6),
        e,
      );
      if (h > 0.4 && o > 0.24 && L > 3) {
        const n2 = Math.round(L / 0.62);
        const T0 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        const M = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
        for (let i = 0; i < n2; i++)
          slab(a, b, M, (i + 0.34) / n2, (i + 0.66) / n2, y - 0.3, y, o * 0.75, col);
      }
    });
  const lathe = (x, z, pr, n, col, t = 0, e = 0) => {
    if (e > 0) e = 1 + e * 0.42;
    for (let k = 0; k + 1 < pr.length; k++)
      for (let i = 0; i < n; i++) {
        const A = (i / n) * 6.2832 + Math.PI / n;
        const B = ((i + 1) / n) * 6.2832 + Math.PI / n;
        const [r0, y0] = pr[k];
        const [r1, y1] = pr[k + 1];
        const p = (r, y, w) => [x + Math.cos(w) * r, y, z + Math.sin(w) * r];
        const s = Math.atan2(r0 - r1, y1 - y0);
        const m = (A + B) / 2;
        Q(
          p(r0, y0, B),
          p(r0, y0, A),
          p(r1, y1, A),
          p(r1, y1, B),
          [Math.cos(m) * Math.cos(s), Math.sin(s), Math.sin(m) * Math.cos(s)],
          t,
          t ? [0, 0, ((r0 * 6.28) / n / 3.6) * 2, Math.hypot(r1 - r0, y1 - y0) / 1.8] : [0.1, 0.1, 0.9, 0.9],
          col,
          e,
          n > 4
            ? [B, A, A, B].map((w, q) => {
                const c = pr[k + (q > 1 ? 1 : 0)];
                const a = pr[Math.max(0, k + (q > 1 ? 0 : -1))];
                const b = pr[Math.min(pr.length - 1, k + (q > 1 ? 2 : 1))];
                const z =
                  Math.abs(b[1] - a[1]) < 0.02 || pr.length < 3 ? s : Math.atan2(a[0] - b[0], b[1] - a[1]);
                return [Math.cos(w) * Math.cos(z), Math.sin(z), Math.sin(w) * Math.cos(z)];
              })
            : undefined,
        );
      }
  };
  // hip or gable roof over a rectangle; the ridge runs along the long side
  const pitched = (x0, z0, x1, z1, y, h, col, hip = 1, wallc = null) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const lx = w >= d;
    const m = lx ? d / 2 : w / 2;
    const i = hip ? m * 0.9 : 0;
    const a = lx ? [x0 + i, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + i];
    const b = lx ? [x1 - i, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - i];
    const A = [x0, y, z0];
    const B = [x1, y, z0];
    const C = [x1, y, z1];
    const D = [x0, y, z1];
    const t = (p, q, r, k) => GL.tri(p, q, r, k, k === wallc && !hip ? 1 : 10);
    if (lx) {
      t(A, B, b, col);
      t(A, b, a, col);
      t(D, C, b, col);
      t(D, b, a, col);
      t(A, D, a, hip ? col : wallc);
      t(B, C, b, hip ? col : wallc);
    } else {
      t(A, D, b, col);
      t(A, b, a, col);
      t(B, C, b, col);
      t(B, b, a, col);
      t(A, B, a, hip ? col : wallc);
      t(D, C, b, hip ? col : wallc);
    }
  };
  const lights = (a, b, sag = 0.8, n, r = 0.042) => {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const k = n || Math.max(3, (L / 0.75) | 0);
    const C = [
      [1, 0.25, 0.2],
      [0.25, 0.9, 0.4],
      [1, 0.75, 0.25],
      [0.35, 0.55, 1],
    ];
    for (let i = 0; i <= k; i++) {
      const t = i / k;
      const q = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
        a[2] + (b[2] - a[2]) * t,
      ];
      const o = C[i % 4];
      box(q[0] - r, q[1] - r * 1.3, q[2] - r, q[0] + r, q[1] + r * 1.3, q[2] + r, o, 0, 1.2);
    }
  };
  // ---------- facades: every window, cornice and shopfront is geometry ----------
  const fac = (a, b, s, h) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const D = [(a[0] - b[0]) / L, (a[1] - b[1]) / L];
    const N = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
    const U = [0.1, 0.1, 0.9, 0.9];
    const col = hex(s.c);
    const tr = hex(s.tr || '#b8ad99');
    const m = s.m || 1;
    const sash = hex(s.sash || '#d9d5ca');
    const P = (u, y, o = 0) => [b[0] + D[0] * u + N[0] * o, y, b[1] + D[1] * u + N[2] * o];
    const rc = (u0, u1, y0, y1, o, t, uv, c, e = 0) =>
      Q(P(u0, y0, o), P(u1, y0, o), P(u1, y1, o), P(u0, y1, o), N, t, uv, c, e);
    const DD = [D[0], 0, D[1]];
    const DM = [-D[0], 0, -D[1]];
    const bk = (u0, u1, y0, y1, o, c, t = 0, o0 = 0, e = 0) => {
      const uv = t ? [u0 / 3.6, y0 / 3.6, u1 / 3.6, y1 / 3.6] : U;
      rc(u0, u1, y0, y1, o, t, uv, c, e);
      Q(P(u0, y1, o), P(u1, y1, o), P(u1, y1, o0), P(u0, y1, o0), [0, 1, 0], 0, U, c, e);
      Q(P(u0, y0, o), P(u1, y0, o), P(u1, y0, o0), P(u0, y0, o0), [0, -1, 0], 0, U, c, e);
      Q(P(u0, y0, o), P(u0, y0, o0), P(u0, y1, o0), P(u0, y1, o), DM, 0, U, c, e);
      Q(P(u1, y0, o), P(u1, y0, o0), P(u1, y1, o0), P(u1, y1, o), DD, 0, U, c, e);
    };
    const tri = (A, B, C, o, c, t = 0) => {
      const p = [A, B, C].map(q => P(q[0], q[1], o));
      GL.tri(p[0], p[1], p[2], c, t, 0, [N, N, N]);
    };
    const ring = (u, y, r, w, o, c, n = 8, a0 = 0, a1 = Math.PI) => {
      for (let i = 0; i < n; i++) {
        const A = a0 + ((a1 - a0) * i) / n;
        const B = a0 + ((a1 - a0) * (i + 1)) / n;
        const p = (r, a, o) => P(u - Math.cos(a) * r, y + Math.sin(a) * r, o);
        Q(p(r, A, o), p(r, B, o), p(r + w, B, o), p(r + w, A, o), N, 0, U, c);
        const q = [-Math.cos((A + B) / 2), Math.sin((A + B) / 2)];
        const nn = [D[0] * q[0], q[1], D[1] * q[0]];
        Q(p(r + w, A, o), p(r + w, B, o), p(r + w, B, 0), p(r + w, A, 0), nn, 0, U, c);
      }
    };
    const disc = (u, y, r, o, t, c, e) => {
      for (let i = 0; i < 8; i++) {
        const x0 = -r + (r * 2 * i) / 8;
        const x1 = x0 + r / 4;
        const h0 = Math.sqrt(Math.max(0, r * r - x0 * x0));
        const h1 = Math.sqrt(Math.max(0, r * r - x1 * x1));
        Q(
          P(u + x0, y, o),
          P(u + x1, y, o),
          P(u + x1, y + h1, o),
          P(u + x0, y + h0, o),
          N,
          t,
          [0.5 + x0 / r / 2, 0.02, 0.5 + x1 / r / 2, 0.3],
          c,
          e,
        );
      }
    };
    // the wall itself
    const gh = Math.min(3.95, h * 0.72);
    const fl = s.fl || 2;
    const shop = /shop|bank|classic|field|door|modern|portal|hall|court/.test(s.g);
    const gr =
      s.g == 'mason' ? (fl > 1 ? (h - 0.9) / fl : h) : s.g == 'blank' ? h * 0.42 : s.g == 'temple' ? 1.9 : gh;
    const bh = s.base ? 1.5 : 0;
    rc(0, L, bh, h, 0, m, [0, 0, L / 3.6, (h - bh) / 3.6], col);
    if (s.base) bk(0, L, 0, bh, 0.12, hex(s.base), 25);
    if (s.pan) rc(L * s.pan[0], L * s.pan[1], gr, h, 0.03, 13, [0, 0, 2, 2], hex(s.pan[2]));
    const awn = (u0, u1, y, H, o, c, st) => {
      const k = st ? Math.max(4, Math.round((u1 - u0) / 0.42)) : 1;
      for (let i = 0; i < k; i++) {
        const A = u0 + ((u1 - u0) * i) / k;
        const B = u0 + ((u1 - u0) * (i + 1)) / k;
        const q = st && i % 2 ? [0.87, 0.84, 0.78] : c;
        Q(
          P(A, y, o),
          P(B, y, o),
          P(B, y + H, 0.03),
          P(A, y + H, 0.03),
          [N[0] * 0.6, 0.8, N[2] * 0.6],
          0,
          U,
          q,
          1.0005,
        );
        Q(P(A, y - 0.22, o), P(B, y - 0.22, o), P(B, y, o), P(A, y, o), N, 0, U, q, 1.0005);
      }
      for (const u of [u0, u1]) GL.tri(P(u, y, o), P(u, y, 0.03), P(u, y + H, 0.03), c, 0, 0, [DD, DD, DD]);
    };
    const win = (u, y, w, H, st) => {
      const lit = rnd() < (s.g == 'blank' ? 0.12 : 0.27);
      const t = lit ? 3 : 2;
      const e = rnd() * 0.98 + 0.01;
      const x0 = u - w / 2;
      const x1 = u + w / 2;
      if (st == 'blind') {
        rc(x0, x1, y, y + H, 0.03, 11, [0, 0, w / 3.6, H / 2.2], hex('#1c2723'));
        bk(x0 - 0.16, x1 + 0.16, y + H, y + H + 0.16, 0.12, tr);
        bk(x0 - 0.16, x1 + 0.16, y - 0.16, y, 0.16, tr);
        return;
      }
      rc(x0, x1, y, y + H, 0.02, t, [0, 0, 1, 1], WHITE, e);
      const r = w / 2;
      const ar = /arch/.test(st);
      if (ar) {
        disc(u, y + H, r, 0.02, t, WHITE, e);
        ring(u, y + H, r, 0.09, 0.09, sash);
      }
      const f = 0.08;
      const S = (a, b, c, d, o = 0.075) => bk(a, b, c, d, o, sash);
      S(x0 - f, x0, y, y + H);
      S(x1, x1 + f, y, y + H);
      if (!ar) S(x0 - f, x1 + f, y + H, y + H + f);
      if (st == 'wide' || st == 'strip') {
        const n = st == 'strip' ? Math.round(w / 0.75) : w > 2.1 ? 3 : 2;
        for (let i = 1; i < n; i++) S(x0 + (w * i) / n - 0.035, x0 + (w * i) / n + 0.035, y, y + H);
        if (st == 'wide' && H > 1.6) S(x0, x1, y + H * 0.62, y + H * 0.62 + 0.05);
      } else if (st == 'pairy') {
        S(u - 0.12, u + 0.12, y, y + H, 0.12);
        for (const k of [0.25, 0.75]) S(x0 + w * k - 0.03, x0 + w * k + 0.03, y, y + H);
      } else if (st == 'glass') {
        for (let i = 1; i < 3; i++) S(x0 + (w * i) / 3 - 0.05, x0 + (w * i) / 3 + 0.05, y, y + H, 0.11);
        S(x0, x1, y + H * 0.5, y + H * 0.5 + 0.06);
      } else {
        S(x0, x1, y + H * 0.5 - 0.035, y + H * 0.5 + 0.035, 0.09);
        if (w > 1.15 && H > 1.8) S(u - 0.025, u + 0.025, y + H * 0.5, y + H);
      }
      bk(x0 - 0.17, x1 + 0.17, y - 0.17, y, 0.17, tr);
      if (st == 'seg' || st == 'court') {
        bk(x0 - 0.2, x0 - 0.02, y + H - 0.1, y + H + 0.18, 0.14, tr);
        bk(x1 + 0.02, x1 + 0.2, y + H - 0.1, y + H + 0.18, 0.14, tr);
        ring(u, y + H - r * 0.55, r * 1.14, 0.26, 0.13, tr, 6, 0.62, Math.PI - 0.62);
      } else if (st == 'hood') {
        bk(x0 - 0.2, x1 + 0.2, y + H + 0.08, y + H + 0.26, 0.2, tr);
        tri([x0 - 0.26, y + H + 0.26], [x1 + 0.26, y + H + 0.26], [u, y + H + 0.68], 0.18, tr);
        for (const q of [x0 - 0.18, x1 + 0.04]) bk(q, q + 0.14, y + H - 0.28, y + H + 0.08, 0.15, tr);
      } else if (st == 'hoodarch') {
        ring(u, y + H, r + 0.07, 0.2, 0.17, tr);
        tri([u - 0.32, y + H + r + 0.2], [u + 0.32, y + H + r + 0.2], [u, y + H + r + 0.55], 0.18, tr);
        for (const q of [x0 - 0.3, x1 + 0.08]) bk(q, q + 0.22, y + H - 0.35, y + H + 0.06, 0.17, tr);
      } else if (st == 'arch') ring(u, y + H, r + 0.07, 0.17, 0.12, tr);
      else if (st == 'crown') {
        bk(x0 - 0.12, x1 + 0.12, y + H + 0.08, y + H + 0.3, 0.1, tr);
        for (const q of [x0 - 0.22, u - 0.09, x1 + 0.04])
          bk(q, q + 0.18, y + H + 0.2, y + H + 0.62, 0.13, tr);
      } else if (st == 'deep') {
        bk(x0 - 0.3, x1 + 0.3, y + H + 0.06, y + H + 0.3, 0.2, tr);
        bk(x0 - 0.3, x0 - 0.08, y, y + H + 0.06, 0.16, tr);
        bk(x1 + 0.08, x1 + 0.3, y, y + H + 0.06, 0.16, tr);
      } else if (st == 'flat' || !st) bk(x0 - 0.17, x1 + 0.17, y + H + 0.08, y + H + 0.36, 0.1, tr);
      if (st == 'court') {
        bk(x0 - 0.42, x0 - 0.12, y - 1.2, y + H + 0.5, 0.13, tr);
        bk(x1 + 0.12, x1 + 0.42, y - 1.2, y + H + 0.5, 0.13, tr);
        rc(x0 - 0.12, x1 + 0.12, y - 1.2, y - 0.17, 0.06, 0, U, tr);
      }
      if (st == 'aw') awn(x0 - 0.12, x1 + 0.12, y + H * 0.55, 0.75, 0.7, hex(s.awc), 0);
      if (s.shut) {
        const q = hex(s.shut);
        for (const k of [x0 - 0.52, x1 + 0.1])
          rc(k, k + 0.42, y, y + H + (ar ? r * 0.5 : 0), 0.05, 11, [0, 0, 0.12, H / 2.4], q);
      }
    };
    // upper floors
    const n = s.nw | 0;
    const f0 = shop || s.g == 'blank' || s.g == 'temple' ? 1 : 0;
    const W0 = (s.wh || [1.1, 1.9])[0];
    const H0 = (s.wh || [1.1, 1.9])[1];
    if (s.g == 'temple') {
      for (let f = 0; f < 3; f++)
        for (let i = 0; i < n; i++) {
          if (f < 2 && i == 1 && n == 3) continue;
          win((L * (i + 0.5)) / n, [0.55, 2.7, 6.4][f], W0, [1, 2.5, 1.9][f], s.ws);
        }
    } else {
      const top = h - (s.cor ? 1.05 : 0.55);
      const fh = (top - gr) / Math.max(1, fl - f0) || 0;
      for (let f = f0; f < fl; f++)
        for (let i = 0; i < n; i++) {
          const y0 = f0 ? gr + (f - 1) * fh : f * gr;
          const sp = f0 ? fh : gr;
          if (s.ws == 'oriel') {
            const u = L / 2;
            const w = L * 0.44;
            for (let k = 0; k < 5; k++) {
              const a = u - w / 2 + (w * k) / 5;
              rc(
                a,
                a + w / 5 - 0.08,
                y0 + 0.35,
                y0 + 2.1,
                0.72,
                rnd() < 0.4 ? 3 : 2,
                [k / 5, 0, k / 5 + 0.2, 1],
                WHITE,
                0.37,
              );
              bk(a - 0.05, a + 0.04, y0 + 0.35, y0 + 2.1, 0.8, sash, 0, 0.6);
            }
            bk(u - w / 2 - 0.1, u + w / 2 + 0.1, y0 + 2.1, y0 + 2.4, 0.92, hex('#33483f'));
            bk(u - w / 2 - 0.1, u + w / 2 + 0.1, y0 - 0.05, y0 + 0.35, 0.85, hex('#2a1d18'));
            bk(u - w / 2 - 0.02, u - w / 2 + 0.05, y0 + 0.35, y0 + 2.1, 0.72, sash);
            bk(u + w / 2 - 0.05, u + w / 2 + 0.02, y0 + 0.35, y0 + 2.1, 0.72, sash);
            win(L * 0.86, y0 + 0.4, 0.85, 1.6, 'flat');
            for (const k of [0.17, 0.5, 0.83]) ring(L * k, y0 + 2.75, L * 0.1, 0.3, 0.14, tr, 8);
            continue;
          }
          const H = Math.min(H0, sp * (s.g == 'mason' && fl == 1 ? 0.72 : 0.76));
          const ar = /arch/.test(s.ws || '');
          const y = y0 + Math.max(s.base ? 1.9 : 0.28, (sp - H - (ar ? W0 / 2 : 0)) * 0.46);
          win(s.at ? L * s.at[i] : (L * (i + 0.5)) / n, y, Math.min(W0, (L / n) * 0.86), H, s.ws);
        }
    }
    // ground floor
    const lit = rnd() < 0.72;
    const gc = hex(s.gc || s.c);
    const bc = hex(s.bc || s.gc || s.c);
    const door = (u, w, H, c, t = 0) => {
      rc(u - w / 2, u + w / 2, 0.05, H, 0.03, lit ? 5 : 4, [0.4, 0, 0.6, 1], WHITE, 0.44);
      bk(u - w / 2 - 0.1, u - w / 2, 0, H + 0.1, 0.13, c);
      bk(u + w / 2, u + w / 2 + 0.1, 0, H + 0.1, 0.13, c);
      bk(u - w / 2 - 0.1, u + w / 2 + 0.1, H, H + 0.12, 0.13, c);
      bk(u - w / 2, u + w / 2, 0.05, 0.55, 0.08, c);
      if (w > 1.3) bk(u - 0.05, u + 0.05, 0.05, H, 0.09, c);
      bk(
        u + (w > 1.3 ? 0.1 : w / 2 - 0.2),
        u + (w > 1.3 ? 0.14 : w / 2 - 0.16),
        1,
        1.4,
        0.14,
        [0.6, 0.5, 0.3],
      );
    };
    const glassRow = (u0, u1, y0, y1, c, k = 1.5) => {
      const n = Math.max(1, Math.round((u1 - u0) / k));
      for (let i = 0; i < n; i++) {
        const A = u0 + ((u1 - u0) * i) / n;
        const B = u0 + ((u1 - u0) * (i + 1)) / n;
        rc(A + 0.04, B - 0.04, y0, y1, 0.025, lit ? 5 : 4, [A / L, 0.05, B / L, 0.95], WHITE, sd);
        bk(B - 0.04, B + 0.04, y0, y1, 0.09, c);
      }
      bk(u0 - 0.04, u0 + 0.04, y0, y1, 0.09, c);
    };
    const sd = rnd() * 0.98 + 0.01;
    const lampAt = (u, o = 1.7, r = 8.5) => {
      const p = P(u, 2.5, o);
      W.lamps.push([p[0], 2.5, p[2], r, 1, 0.64, 0.3, 0]);
    };
    const board = (u, y, w, H, c) => {
      const k = sk++ % 16;
      const l = 18 + (k >> 3);
      const r = (k & 7) / 8;
      Q(
        P(u - w / 2, y, 0.27),
        P(u + w / 2, y, 0.27),
        P(u + w / 2, y + H, 0.27),
        P(u - w / 2, y + H, 0.27),
        N,
        l,
        [0, r + 0.004, 1, r + 0.121],
        c,
      );
    };
    if (s.g == 'shop') {
      const T = gh - 0.95;
      const nb = Math.max(1, Math.round(L / 4.6));
      const bw = L / nb;
      bk(0, L, 0, 0.12, 0.1, hex('#77716a'), 25);
      for (let i = 0; i < nb; i++) {
        const u0 = bw * i + 0.2;
        const u1 = bw * (i + 1) - 0.2;
        const dw = 1.05;
        const dd = nb == 1 ? 0.5 : i % 2 ? 0.12 : 0.88;
        const du = u0 + (u1 - u0) * Math.min(0.9, Math.max(0.14, dd)) - (dd > 0.5 && dd < 0.6 ? 0 : 0);
        const A = du - dw / 2;
        const B = du + dw / 2;
        for (const [p, q] of [
          [u0, A],
          [B, u1],
        ])
          if (q - p > 0.45) {
            bk(p, q, 0.12, 0.62, 0.11, gc, s.g2 || 0);
            bk(
              p + 0.12,
              q - 0.12,
              0.22,
              0.52,
              0.14,
              gc.map(v => v * 0.82),
            );
            glassRow(
              p,
              q,
              0.62,
              T,
              gc.map(v => Math.min(1, v * 1.05)),
            );
          }
        door(du, dw - 0.1, Math.min(2.35, T - 0.25), gc);
        rc(
          A,
          B,
          Math.min(2.35, T - 0.25) + 0.12,
          T,
          0.025,
          lit ? 5 : 4,
          [A / L, 0.8, B / L, 0.95],
          WHITE,
          sd,
        );
      }
      for (let i = 0; i <= nb; i++) {
        const u = Math.min(L - 0.2, Math.max(0.2, bw * i));
        bk(u - 0.2, u + 0.2, 0.12, T + 0.02, 0.2, gc);
        bk(u - 0.24, u + 0.24, 0.12, 0.4, 0.25, gc);
        bk(u - 0.24, u + 0.24, T - 0.16, T, 0.25, gc);
      }
      bk(0, L, T, gh - 0.12, 0.22, bc);
      bk(0, L, gh - 0.12, gh + 0.06, 0.34, s.bc ? bc.map(v => v * 0.8 + 0.06) : gc);
      if (s.can) bk(L * 0.3, L * 0.7, T - 0.1, T + 0.08, 1.5, hex('#1d1e20'));
      if (s.arch) {
        const u = L * s.arch;
        bk(u - 0.95, u + 0.95, 0, 3.1, 0.24, hex('#17181a'));
        disc(u, 3.1, 0.95, 0.24, 0, hex('#17181a'), 0);
        ring(u, 3.1, 0.95, 0.16, 0.3, tr);
        rc(u - 0.6, u + 0.6, 0.05, 2.75, 0.26, 20, [0.25, 0.4, 0.75, 1], WHITE);
      }
      if (s.aw) {
        awn(0.12, L - 0.12, T - 0.35, 1.25, 1.35, hex(s.aw[0]), s.aw[1]);
        if (!s.aw[1]) {
          const k = sk++ % 16;
          const l = 18 + (k >> 3);
          const r = (k & 7) / 8;
          const w = Math.min(L * 0.38, 2.7);
          const n2 = [N[0] * 0.6, 0.8, N[2] * 0.6];
          Q(
            P(L / 2 - w, T - 0.12, 1.13),
            P(L / 2 + w, T - 0.12, 1.13),
            P(L / 2 + w, T + 0.6, 0.42),
            P(L / 2 - w, T + 0.6, 0.42),
            n2,
            l,
            [0, r + 0.02, 1, r + 0.105],
            hex(s.aw[0]).map(v => v * 0.9),
            1.0005,
          );
        }
      } else board(L * (s.arch == 0.5 ? 0.24 : 0.5), T + 0.06, Math.min(L * 0.8, 5), gh - T - 0.24, bc);
      if (lit) lampAt(L / 2);
      if (L > 13 && lit) (lampAt(L * 0.2), lampAt(L * 0.8));
    } else if (s.g == 'field') {
      rc(0, L, 0, gh, 0.06, 6, [0, 0, L / 3.6, gh / 3.6], gc);
      bk(0, L, gh, gh + 0.12, 0.1, hex('#5c4a3c'));
      for (const k of [0.1, 0.55, 0.8]) if (k != 0.55) win(L * k, 1.1, 1.9, 1.5, 'wide');
      for (const u of [0.27, 0.4])
        (disc(L * u, 2.1, 0.75, 0.07, 2, WHITE, 0.3),
          rc(L * u - 0.75, L * u + 0.75, 0.05, 2.1, 0.07, lit ? 5 : 4, [u, 0, u + 0.1, 1], WHITE, sd),
          ring(L * u, 2.1, 0.75, 0.28, 0.14, hex('#6d5c48')));
      door(L * 0.65, 0.95, 2.2, hex('#d9d5ca'));
      board(L * 0.3, 3.05, 3.4, 0.6, hex('#2a2622'));
    } else if (s.g == 'bank') {
      for (const k of [0.17, 0.83]) {
        rc(L * k - 1.15, L * k + 1.15, 0.7, 3.2, 0.03, lit ? 5 : 4, [k - 0.1, 0, k + 0.1, 1], WHITE, sd);
        bk(L * k - 1.35, L * k - 1.15, 0.4, 3.4, 0.2, gc);
        bk(L * k + 1.15, L * k + 1.35, 0.4, 3.4, 0.2, gc);
        bk(L * k - 1.35, L * k + 1.35, 3.2, 3.5, 0.2, gc);
      }
      for (const u of [L / 2 - 1.35, L / 2 + 1]) bk(u, u + 0.35, 0, 4.1, 0.35, gc);
      bk(L / 2 - 1.5, L / 2 + 1.5, 4.1, 4.6, 0.42, gc);
      door(L / 2, 1.7, 2.9, hex('#1d1e20'));
      for (const k of [0.33, 0.67]) bk(L * k - 0.35, L * k + 0.35, 0, h - 0.6, 0.14, gc, 25);
      board(L / 2, 4.72, Math.min(L * 0.6, 5), 0.6, gc);
      if (lit) lampAt(L / 2);
    } else if (s.g == 'classic') {
      bk(0, L, 0, gh, 0.05, gc);
      door(L / 2, 1.7, 2.6, hex('#2f63a0'));
      for (const u of [L / 2 - 1.35, L / 2 + 1.1]) bk(u, u + 0.25, 0, 3, 0.25, gc);
      bk(L / 2 - 1.5, L / 2 + 1.5, 3, 3.25, 0.32, gc);
      for (const k of [0.13, 0.87]) win(L * k, 0.9, 0.8, 1.8);
      board(L / 2, 3.3, 4.4, 0.55, gc);
      lampAt(L / 2);
    } else if (s.g == 'portal' || s.g == 'court') {
      const R0 = s.g == 'court' ? 1.5 : 1.05;
      const H = s.g == 'court' ? 3.1 : 2.4;
      if (s.g == 'court') {
        bk(0, L, 0, 2.7, 0.14, gc, 25);
        bk(0, L, 5.5, 5.75, 0.2, gc);
      }
      rc(L / 2 - R0, L / 2 + R0, 0.05, H, 0.16, lit ? 5 : 4, [0.35, 0, 0.65, 1], WHITE, 0.5);
      disc(L / 2, H, R0, 0.16, 3, WHITE, 0.6);
      ring(L / 2, H, R0, s.g == 'court' ? 0.75 : 0.35, 0.4, gc, 12);
      for (const u of [-R0 - (s.g == 'court' ? 0.75 : 0.35), R0])
        bk(L / 2 + u, L / 2 + u + (s.g == 'court' ? 0.75 : 0.35), 0, H, 0.4, gc, s.g == 'court' ? 25 : 0);
      bk(L / 2 - 0.05, L / 2 + 0.05, 0.05, H, 0.2, hex('#1f4038'));
      bk(L / 2 - R0, L / 2 + R0, H - 0.1, H + 0.05, 0.22, hex('#1f4038'));
      for (const k of s.g == 'court' ? [0.08, 0.25, 0.75, 0.92] : [0.15, 0.85]) {
        if (s.g == 'court') {
          win(L * k, 0.6, 1.3, 1.1);
          win(L * k, 3.1, 1.5, 2);
          awn(L * k - 0.9, L * k + 0.9, 4.4, 1, 0.9, hex('#33453f'), 1);
        } else win(L * k, 1.1, 1, 1.2, 'arch');
      }
      if (s.g == 'court')
        Q(
          P(L / 2 - 2.6, h - 0.95, 0.42),
          P(L / 2 + 2.6, h - 0.95, 0.42),
          P(L / 2 + 2.6, h - 0.15, 0.42),
          P(L / 2 - 2.6, h - 0.15, 0.42),
          N,
          24,
          [0, 0.004, 1, 0.121],
          gc,
        );
      lampAt(L / 2);
    } else if (s.g == 'hall') {
      for (const k of [0, 0.36, 0.62, 0.965]) bk(L * k, L * k + 0.5, 0, h - 0.3, 0.16, gc, 25);
      rc(L * 0.44, L * 0.44 + 3.2, 0.05, 2.9, 0.05, lit ? 5 : 4, [0.4, 0, 0.6, 1], WHITE, sd);
      disc(L * 0.44 + 1.6, 2.9, 1.6, 0.05, lit ? 3 : 2, WHITE, 0.5);
      ring(L * 0.44 + 1.6, 2.9, 1.6, 0.4, 0.2, gc, 12);
      bk(L * 0.44 + 1.53, L * 0.44 + 1.67, 0.05, 4.4, 0.12, hex('#1d1e20'));
      bk(L * 0.44, L * 0.44 + 3.2, 2.35, 2.5, 0.12, hex('#1d1e20'));
      for (const [p, q] of [
        [0.05, 0.35],
        [0.67, 0.95],
      ]) {
        glassRow(L * p, L * q, 0.9, 2.9, hex('#1d1e20'), 1.4);
        bk(L * p - 0.05, L * q + 0.05, 0, 0.85, 0.14, gc, 25);
      }
      board(L * 0.2, 3.3, 2.6, 0.85, hex('#ddd8ca'));
      if (lit) lampAt(L * 0.55);
    } else if (s.g == 'modern') {
      glassRow(L * 0.28, L * 0.42, 0.2, 2.6, hex('#4a4038'));
      bk(L * 0.22, L * 0.5, 2.8, 3.05, 1.2, hex('#6b5641'));
      bk(L * 0.24, L * 0.44, 3.1, h - 0.3, 0.06, hex('#6b5641'));
    } else if (s.g == 'door') {
      door(L / 2, Math.min(1, L - 0.4), 2.3, gc);
    } else if (s.g == 'cross') {
      bk(L * 0.44, L * 0.56, 0, h - 0.9, 0.05, gc, 13);
      const u = L * 0.72;
      bk(u - 0.16, u + 0.16, 1, 5.2, 0.28, gc);
      bk(u - 1.1, u + 1.1, 3.6, 3.92, 0.28, gc);
      ring(u, 3.76, 0.55, 0.16, 0.26, gc, 16, 0, 6.2832);
      door(L * 0.5, 1.5, 2.4, hex('#5a4a3c'));
      lampAt(L * 0.5);
    } else if (s.g == 'piers') {
      for (const k of [0, 0.32, 0.65, 0.965]) bk(L * k, L * k + 1, 0, h + 0.25, 0.35, gc, 6);
      for (const y of [2.2, 4.2]) rc(0, L, y, y + 0.04, 0.02, 0, U, hex('#6f6a62'));
    } else if (s.g == 'temple') {
      bk(0, L, 1.75, 1.95, 0.12, gc);
      bk(0, L, 5.3, 5.5, 0.12, gc);
      const u = L / 2;
      rc(u - 1, u + 1, 1.9, 4.6, 0.05, 20, [0.25, 0.3, 0.75, 1], WHITE);
      for (const k of [-2.4, -1.5, 1.5, 2.4]) {
        const p = P(u + k, 0, 1.7);
        lathe(
          p[0],
          p[2],
          [
            [0.24, 1.9],
            [0.19, 4.5],
            [0.3, 4.75],
          ],
          10,
          gc,
        );
      }
      bk(u - 2.9, u + 2.9, 4.75, 5.45, 2.1, gc);
      bk(u - 2.9, u + 2.9, 5.45, 6.05, 2, col, 1);
      bk(u - 2.9, u + 2.9, 0, 1.9, 2.1, col, 1);
      for (let k = 0; k < 6; k++)
        bk(u - 1.3, u + 1.3, k * 0.32, (k + 1) * 0.32, 4.3 - k * 0.36, hex('#a8a294'), 0, 2);
      lampAt(u, 2.4, 10);
    }
    if (s.str)
      for (let y = 1; y < h - 1.4; y += s.g == 'shop' ? 2.1 : gr)
        bk(
          0,
          L,
          y + (s.g == 'shop' ? gh - 0.6 : gr * 0.18),
          y + (s.g == 'shop' ? gh - 0.4 : gr * 0.18 + 0.16),
          0.05,
          tr,
        );
    if (s.quo)
      for (const u of [0, L - 0.55])
        for (let y = 0.1; y < h - 0.6; y += 0.62)
          bk(
            u + (Math.round(y / 0.62) % 2 ? 0 : 0.0),
            u + 0.55 - (Math.round(y / 0.62) % 2 ? 0.16 : 0),
            y,
            y + 0.5,
            0.07,
            hex(s.quo),
          );
    if (s.pil)
      for (let i = 0; i <= 8; i += 2) {
        const u = Math.min(L - 0.5, (L * i) / 8);
        bk(u, u + 0.5, gh, h - 0.3, 0.16, hex(s.pil));
        bk(u - 0.06, u + 0.56, h - 1, h - 0.6, 0.22, hex(s.pil));
      }
    // cornice and roofline
    const cc = hex(s.cc || s.c);
    if (s.cor == 'br' || s.cor == 'orn') {
      bk(-0.06, L + 0.06, h - 1.02, h - 0.85, 0.14, cc);
      bk(0, L, h - 0.85, h - 0.3, 0.09, cc);
      const k = Math.max(3, Math.round(L / 0.95));
      for (let i = 0; i <= k; i++) {
        const u = Math.min(L - 0.16, Math.max(0, (L * i) / k - 0.08));
        bk(u, u + 0.16, h - 0.8, h - 0.28, 0.4, cc);
        bk(u + 0.02, u + 0.14, h - 0.98, h - 0.8, 0.22, cc);
      }
      bk(-0.18, L + 0.18, h - 0.28, h - 0.12, 0.52, cc);
      bk(-0.24, L + 0.24, h - 0.12, h + 0.04, 0.62, cc);
      if (s.cor == 'orn')
        for (let i = 0; i < 6; i++)
          bk((L * (i + 0.5)) / 6 - 0.2, (L * (i + 0.5)) / 6 + 0.2, h - 1.6, h - 1.2, 0.07, cc);
    } else if (s.cor == 'dent') {
      bk(0, L, h - 0.6, h - 0.45, 0.1, cc);
      const k = Math.round(L / 0.5);
      for (let i = 0; i < k; i++) bk((L * (i + 0.3)) / k, (L * (i + 0.7)) / k, h - 0.45, h - 0.25, 0.2, cc);
      bk(-0.1, L + 0.1, h - 0.25, h, 0.32, cc);
    } else if (s.cor == 'pl') {
      bk(-0.04, L + 0.04, h - 0.22, h + 0.05, 0.16, cc);
      if (m == 1) for (const y of [h - 0.62, h - 0.45]) bk(0, L, y, y + 0.07, 0.06, col, 1);
    } else if (s.cor == 'fas') bk(-0.05, L + 0.05, h - 0.85, h, 0.2, cc);
    else if (s.cor == 'bal') {
      bk(-0.1, L + 0.1, h - 1.7, h - 1.35, 0.45, cc);
      bk(0, L, h - 1.95, h - 1.7, 0.2, cc);
      bk(0, L, h - 0.18, h, 0.2, cc);
      for (const [p, q] of [
        [0.07, 0.2],
        [0.24, 0.37],
        [0.63, 0.76],
        [0.8, 0.93],
      ]) {
        rc(L * p, L * q, h - 1, h - 0.3, 0.03, 0, U, hex('#17110f'));
        for (let u = L * p + 0.1; u < L * q; u += 0.28) bk(u, u + 0.14, h - 1, h - 0.3, 0.12, cc);
      }
      bk(L * 0.4, L * 0.6, h, h + 0.6, 0.2, cc, 0, -0.3);
    } else if (s.cor == 'par') {
      bk(-0.15, L + 0.15, h - 1.15, h - 0.9, 0.55, cc);
      bk(-0.05, L + 0.05, h - 1.35, h - 1.15, 0.3, cc);
      const k = Math.round(L / 0.6);
      for (let i = 0; i < k; i++)
        bk((L * (i + 0.25)) / k, (L * (i + 0.7)) / k, h - 1.7, h - 1.4, 0.13, col, 1);
      for (let i = 0; i < k * 1.5; i++)
        rc(
          (L * (i + 0.25)) / k / 1.5,
          (L * (i + 0.65)) / k / 1.5,
          h - 0.7,
          h - 0.25,
          0.02,
          0,
          U,
          hex('#2a1510'),
        );
      bk(-0.05, L + 0.05, h - 0.15, h, 0.1, cc);
      for (const q of [0, 0.32, 0.66, 0.96]) bk(L * q, L * q + 0.55, h - 0.9, h + 0.35, 0.12, col, 1);
    }
    if (s.top == 'step') {
      bk(L * 0.36, L * 0.64, h, h + 0.75, 0.05, col, m, -0.3);
      bk(L * 0.35, L * 0.65, h + 0.75, h + 0.87, 0.12, tr, 0, -0.35);
      for (const u of [0, L - 0.7]) bk(u, u + 0.7, h, h + 0.38, 0.05, col, m, -0.3);
    } else if (s.top == 'curve')
      for (let i = 0; i < 8; i++) {
        const y = 0.95 * Math.sin(((i + 0.5) / 8) * Math.PI);
        bk(L * (0.1 + i * 0.1), L * (0.2 + i * 0.1), h, h + y, 0.05, col, 1, -0.3);
      }
    else if (s.top == 'ped') {
      tri([L * 0.42, h], [L * 0.98, h], [L * 0.7, h + 2.3], 0.06, col, 1);
      for (const [p, q] of [
        [0.42, 0.7],
        [0.98, 0.7],
      ])
        for (let i = 0; i < 6; i++) {
          const t = i / 6;
          const u = L * (p + (q - p) * t);
          const v = L * (p + (q - p) * (t + 1 / 6));
          bk(Math.min(u, v), Math.max(u, v), h + 2.3 * t, h + 2.3 * (t + 1 / 6) + 0.14, 0.2, cc, 0, -0.2);
        }
      const p = P(L * 0.7, 0, 0);
      lathe(
        p[0],
        p[2],
        [
          [0.14, h + 2.2],
          [0.24, h + 2.5],
          [0, h + 2.95],
        ],
        6,
        tr,
      );
      bk(0, 0.5, h, h + 1.4, 0.08, tr, 0, -0.4);
    } else if (s.top == 'mans') {
      const c = hex(s.mc);
      Q(
        P(-0.05, h, 0.45),
        P(L + 0.05, h, 0.45),
        P(L + 0.05, h + 1.35, -1),
        P(-0.05, h + 1.35, -1),
        [N[0] * 0.7, 0.7, N[2] * 0.7],
        12,
        [0, 0, L / 3.6, 0.45],
        c,
      );
      bk(-0.05, L + 0.05, h - 0.18, h, 0.47, tr);
      for (const u of [-0.05, L + 0.05])
        GL.tri(P(u, h, 0.45), P(u, h, -1), P(u, h + 1.35, -1), c, 0, 0, [DD, DD, DD]);
    } else if (s.top == 'spire') {
      const p = P(L / 2, 0, -0.5);
      bk(0, L, h, h + 1.3, 0.1, col, 1, -1.2);
      bk(-0.1, L + 0.1, h + 1.3, h + 1.5, 0.2, cc, 0, -1.3);
      lathe(
        p[0],
        p[2],
        [
          [1.15, h + 1.5],
          [0.5, h + 3],
          [0.06, h + 4.7],
        ],
        4,
        hex('#8d9296'),
        12,
      );
      lathe(
        p[0],
        p[2],
        [
          [0.05, h + 4.6],
          [0.13, h + 4.9],
          [0, h + 5.4],
        ],
        6,
        cc,
      );
    }
  };
  const lot = (r, h, wall0, S, o = {}) => {
    const p = Array.isArray(r[0]) ? r : rect(...r);
    solid(p);
    const back = hex(wall0);
    const key = n => (Math.abs(n[0]) > Math.abs(n[1]) * 1.02 ? (n[0] > 0 ? 'e' : 'w') : n[1] > 0 ? 's' : 'n');
    const best = {};
    edges(p, (a, b, i) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const k = key([(b[1] - a[1]) / L, -(b[0] - a[0]) / L]);
      if (!best[k] || best[k][0] < L) best[k] = [L, i];
    });
    edges(p, (a, b, i) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const k = key([(b[1] - a[1]) / L, -(b[0] - a[0]) / L]);
      if (S[k] && best[k][1] == i) fac(a, b, S[k], h);
      else {
        const n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
        const s = S[k] && L > 1 ? S[k] : null;
        Q(
          [b[0], 0, b[1]],
          [a[0], 0, a[1]],
          [a[0], h, a[1]],
          [b[0], h, b[1]],
          n,
          s ? s.m || 1 : 1,
          [0, 0, L / 3.6, h / 3.6],
          s ? hex(s.c) : back,
        );
      }
    });
    const xs = p.map(q => q[0]);
    const zs = p.map(q => q[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    if (o.gab)
      pitched(
        x0 - 0.4,
        z0 - 0.35,
        x1 + 0.4,
        z1 + 0.35,
        h,
        o.xg ? 5.5 : Math.min(3.4, Math.min(x1 - x0, z1 - z0) * 0.32),
        hex(o.gab),
        0,
        hex(Object.values(S)[0].c),
      );
    else if (o.hip) pitched(x0 - 0.6, z0 - 0.6, x1 + 0.6, z1 + 0.6, h, 3.2, hex(o.hip));
    else {
      roof(p, h - 0.06, [0.36, 0.37, 0.41]);
      if (h > 5.5 && x1 - x0 > 9) {
        const cx = x0 + (x1 - x0) * (0.45 + rnd() * 0.2);
        const cz = (z0 + z1) / 2;
        box(cx - 1.1, h, cz - 0.8, cx + 1.1, h + 1.2, cz + 0.8, [0.45, 0.47, 0.5]);
        box(cx + 2, h, cz - 0.4, cx + 2.7, h + 1.9, cz + 0.3, BRICK, 1);
      }
    }
    if (o.turret) {
      const [x, z] = o.turret;
      const c = hex('#a84a2c');
      lathe(
        x,
        z,
        [
          [2.1, 8.8],
          [2.1, h - 0.9],
        ],
        10,
        c,
        1,
      );
      lathe(
        x,
        z,
        [
          [2.1, h - 0.9],
          [2.55, h - 0.7],
          [2.55, h - 0.45],
          [2.1, h - 0.4],
          [2.1, h + 0.9],
          [2.35, h + 1],
        ],
        10,
        hex('#221f1d'),
      );
      lathe(
        x,
        z,
        [
          [2.35, h + 1],
          [1.2, h + 2.6],
          [0.08, h + 4.2],
        ],
        10,
        hex('#5b3a2c'),
        10,
      );
      lathe(
        x,
        z,
        [
          [0.06, h + 4.1],
          [0.16, h + 4.4],
          [0, h + 5],
        ],
        6,
        DK,
      );
    }
    if (o.ped)
      pitched(x1 - 3, (z0 + z1) / 2 - 4, x1 + 1.2, (z0 + z1) / 2 + 4, h, 2.4, hex(o.hip), 0, hex('#7a382a'));
    if (o.flag) {
      box(66, h, 52, 66.12, h + 7, 52.12, [0.8, 0.8, 0.82]);
      GL.tri([66.1, h + 6.8, 52.06], [66.1, h + 5.2, 52.06], [68.6, h + 6.2, 52.5], hex('#9c2f2c'));
      GL.tri([66.1, h + 6.8, 52.06], [68.6, h + 6.5, 52.5], [68.6, h + 6.2, 52.5], WHITE);
    }
  };
  let sk = 0;
  for (const l of T.lots) lot(...l);
  for (const [fl, t, p] of T.houses) {
    const h = fl * 3 + 0.3;
    const n = a => ({
      c: t,
      m: 11,
      nw: a,
      fl,
      wh: [1, 1.5],
      shut: '#3d434b',
      sash: '#ece9e0',
      tr: '#e2ded2',
      base: '#8c8780',
      g: 'mason',
    });
    const w = Math.round((p[1][0] - p[0][0]) / 3.4);
    const d = Math.round((p[2][1] - p[1][1]) / 3.6);
    lot(p, h, t, { n: n(w), s: n(w), e: n(d), w: n(d) }, { gab: '#4c4a50' });
    box(p[0][0] + 2, h, p[0][1] + 2, p[0][0] + 2.8, h + 3.6, p[0][1] + 2.8, BRICK, 1);
  }
  for (const [fl, t, p] of T.skyline)
    lot(
      p,
      fl * 4 + 0.5,
      t,
      Object.fromEntries(
        'nsew'.split('').map(k => [k, { c: t, fl, nw: 5, ws: 'wide', cor: 'pl', cc: t, g: 'mason' }]),
      ),
    );
  // the sunken patio beside the pub: brick piers and an iron fence
  {
    const c = hex('#7d4433');
    const D2 = [0.07, 0.07, 0.08];
    for (const z of [-24, -20.7, -17.6]) {
      box(63, 0, z - 0.4, 63.8, 1.9, z + 0.4, c, 1);
      box(62.9, 1.9, z - 0.5, 63.9, 2.05, z + 0.5, STONE);
      solid(rect(63, z - 0.4, 63.8, z + 0.4), 1.9, false);
    }
    for (let z = -23.5; z < -17.8; z += 0.24) box(63.36, 0.1, z, 63.4, 1.35, z + 0.035, D2);
    box(63.34, 1.3, -24, 63.42, 1.36, -17.6, D2);
    box(63.34, 0.2, -24, 63.42, 0.25, -17.6, D2);
    solid(rect(63.2, -24, 63.6, -17.6), 1.3, false);
  }
  // ---------- the Old Lake County Courthouse ----------
  GL.ys = 1.26;
  {
    const p = T.courthouse;
    solid(p);
    const cw = () => (rnd() < 0.24 ? 8 : 7);
    edges(p, a => 0);
    edges(p, (a, b) => {
      const c = Math.abs((a[0] + b[0]) / 2);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      wall(a, b, 0, 1, 1.9, STONE, (f, i, n) => (L < 3 ? 0 : 9), 3.2);
      wall(a, b, 1.9, 2, 4.7, BRICK, cw, 2.9);
    });
    for (const w of T.wings) {
      solid(w);
      edges(w, (a, b) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        wall(a, b, 0, 1, 1.9, STONE, () => 9, 3.2);
        wall(a, b, 1.9, 1, 4.7, BRICK, cw, 2.6);
        wall(a, b, 6.6, 1, 1, BRICK, () => 1);
      });
      band(w, 1.75, 0.3, 0.16, STONE);
      band(w, 6.3, 0.24, 0.14, STONE);
      band(w, 7.35, 0.25, 0.3, STONE);
      roof(w, 7.2, [0.36, 0.37, 0.41]);
      const [x0, z0] = w[0];
      const [x1, z1] = w[2];
      for (const x of [x0, x1 - 0.5])
        for (const z of [z0, z1 - 0.5]) box(x - 0.05, 2, z - 0.05, x + 0.55, 7.9, z + 0.55, STONE);
    }
    band(p, 1.75, 0.3, 0.16, STONE);
    band(p, 6.45, 0.26, 0.12, STONE);
    band(p, 11.1, 0.35, 0.25, WHITE);
    band(p, 11.45, 0.55, 0.6, WHITE);
    for (const [x, z] of ccw(p)) {
      for (let y = 1.95; y < 6.3; y += 0.62) box(x - 0.42, y, z - 0.42, x + 0.42, y + 0.55, z + 0.42, STONE);
    } // corner quoins
    const y = 11.95;
    pitched(-12.1, -31.4, 13.1, 32.3, y, 5.2, ROOF);
    pitched(-16.3, -9, 17.3, 9.4, y, 5, ROOF, 0, BRICK);
    // pedimented fronts, stairs and doors on the east and west sides
    for (const s of [1, -1]) {
      const X = s > 0 ? 16.7 : -15.7;
      const x = d => X + s * d;
      const q = (d, z) => [x(d), z];
      Q(
        ...(s > 0
          ? [
              [x(0.05), 1.9, 3.2],
              [x(0.05), 1.9, -2.8],
              [x(0.05), 7, -2.8],
              [x(0.05), 7, 3.2],
            ]
          : [
              [x(0.05), 1.9, -2.8],
              [x(0.05), 1.9, 3.2],
              [x(0.05), 7, 3.2],
              [x(0.05), 7, -2.8],
            ]),
        [s, 0, 0],
        20,
        [0, 0, 1, 1],
        BRICK,
      );
      for (let k = 0; k < 6; k++) {
        const a = x(0);
        const b = x(4.6 - k * 0.62);
        box(Math.min(a, b), k * 0.32, -3.4, Math.max(a, b), (k + 1) * 0.32, 3.8, STONE);
      }
      solid(
        [
          [x(0), -3.4],
          [x(4.6), -3.4],
          [x(4.6), 3.8],
          [x(0), 3.8],
        ],
        1.9,
        false,
      );
      for (const z of [-3.7, 4.1]) {
        const a = x(0);
        const b = x(4.4);
        box(Math.min(a, b), 0, z - 0.3, Math.max(a, b), 2.5, z + 0.3, STONE);
        W.lamps.push([x(4.4), 5, z, 15, 1.2, 0.76, 0.38, 1]);
        box(x(4.4) - 0.1, 2.5, z - 0.1, x(4.4) + 0.1, 3.7, z + 0.1, DK);
        box(x(4.4) - 0.26, 3.7, z - 0.26, x(4.4) + 0.26, 4.25, z + 0.26, [1, 0.86, 0.6], 0, 2);
      }
      for (const z of [-3.1, -2.3, 2.7, 3.5])
        lathe(
          x(1.75),
          z,
          [
            [0.26, 1.9],
            [0.24, 2.1],
            [0.19, 5],
            [0.3, 5.25],
          ],
          10,
          STONE,
        );
      const xb = (d0, d1, y0, y1, z0, z1, c, t = 0) =>
        box(Math.min(x(d0), x(d1)), y0, z0, Math.max(x(d0), x(d1)), y1, z1, c, t);
      xb(0, 2.2, 5.25, 5.95, -3.6, 4, STONE);
      xb(0, 2.35, 5.95, 6.12, -3.75, 4.15, STONE);
      xb(2, 2.2, 6.12, 6.25, -3.5, 3.9, STONE);
      xb(1.95, 2.2, 6.85, 7, -3.5, 3.9, STONE);
      for (let z = -3.4; z < 3.9; z += 0.42) xb(2.02, 2.15, 6.2, 6.9, z, z + 0.18, STONE);
      for (const z of [-3.6, 3.6]) xb(1.9, 2.3, 6.12, 7.2, z, z + 0.4, STONE);
      xb(0, 2.2, 0, 1.9, -3.6, 4, STONE, 9);
      // raking cornices of the pediment, with their brackets
      for (const q of [-1, 1])
        for (let i = 0; i < 14; i++) {
          const t = i / 14;
          const u = (i + 1) / 14;
          const z = v => 0.2 + q * 9.3 * (1 - v);
          const yy = v => 12 + 4.9 * v;
          Q(
            [x(0.75), yy(t) - 0.1, z(t)],
            [x(0.75), yy(u) - 0.1, z(u)],
            [x(0.75), yy(u) + 0.35, z(u)],
            [x(0.75), yy(t) + 0.35, z(t)],
            [s, 0, 0],
            0,
            [0.1, 0.1, 0.9, 0.9],
            WHITE,
          );
          Q(
            [x(0.75), yy(t) + 0.35, z(t)],
            [x(0.75), yy(u) + 0.35, z(u)],
            [x(0), yy(u) + 0.35, z(u)],
            [x(0), yy(t) + 0.35, z(t)],
            [0, 0.9, q * 0.4],
            0,
            [0.1, 0.1, 0.9, 0.9],
            WHITE,
          );
          const zz = z((t + u) / 2);
          xb(0.1, 0.6, yy((t + u) / 2) - 0.45, yy((t + u) / 2) - 0.05, zz - 0.13, zz + 0.13, WHITE);
        }
      lathe(
        x(0.35),
        0.2,
        [
          [0, 13.1],
          [0.75, 13.2],
          [0.75, 13.9],
          [0, 14],
        ],
        4,
        [0.18, 0.2, 0.24],
      );
      lights([x(1.05), 11.3, -8.6], [x(1.05), 11.3, 9], 0.25);
    }
    // central clock tower: brick base, white belfry with four clock faces, red dome
    const tower = (cx, cz, w, yb, h1, h2, clock, dome) => {
      const r = rect(cx - w, cz - w, cx + w, cz + w);
      edges(r, (a, b) => {
        wall(a, b, yb, 1, h1, BRICK, () => 7, (w * 2) / Math.max(1, Math.round(w / 1.6)));
      });
      band(r, yb + h1 - 0.2, 0.6, 0.5, WHITE);
      const v = w * 0.84;
      const r2 = rect(cx - v, cz - v, cx + v, cz + v);
      const y2 = yb + h1 + 0.4;
      edges(r2, (a, b) => {
        const L = v * 2;
        const N = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
        if (clock) {
          wall(a, b, y2, 1, h2, WHITE, () => 0, 99);
          const m = [(a[0] + b[0]) / 2 + N[0] * 0.08, (a[1] + b[1]) / 2 + N[2] * 0.08];
          const t = [((b[0] - a[0]) / L) * 1.7, ((b[1] - a[1]) / L) * 1.7];
          const c = y2 + h2 * 0.55;
          Q(
            [m[0] + t[0], c - 1.7, m[1] + t[1]],
            [m[0] - t[0], c - 1.7, m[1] - t[1]],
            [m[0] - t[0], c + 1.7, m[1] - t[1]],
            [m[0] + t[0], c + 1.7, m[1] + t[1]],
            N,
            16,
            [0, 0, 1, 1],
            WHITE,
          );
        } else
          for (let i = 0; i < 3; i++) {
            const g = i / 2;
            lathe(
              a[0] + (b[0] - a[0]) * g,
              a[1] + (b[1] - a[1]) * g,
              [
                [0.32, y2],
                [0.28, y2 + h2],
              ],
              6,
              WHITE,
            );
          }
      });
      if (!clock)
        box(cx - v * 0.45, y2, cz - v * 0.45, cx + v * 0.45, y2 + h2, cz + v * 0.45, [0.25, 0.24, 0.26]);
      band(r2, y2 + h2, 0.5, 0.45, WHITE);
      const y3 = y2 + h2 + 0.5;
      const R0 = v * 1.22;
      lathe(
        cx,
        cz,
        [
          [R0, y3],
          [R0 * 0.98, y3 + dome * 0.2],
          [R0 * 0.86, y3 + dome * 0.45],
          [R0 * 0.62, y3 + dome * 0.7],
          [R0 * 0.3, y3 + dome * 0.9],
          [0.18, y3 + dome],
          [0.1, y3 + dome + 1.5],
        ],
        8,
        ROOF,
        10,
      );
      return y3 + dome + 1.5;
    };
    const top = tower(0.5, 0.2, 4.1, 12, 10.6, 5.2, 1, 5);
    box(0.42, top, 0.12, 0.58, top + 5, 0.28, WHITE);
    GL.tri([0.5, top + 4.9, 0.2], [3.6, top + 4.6, 0.2], [0.5, top + 3.2, 0.2], BRICK);
    tower(0.5, -21, 2.9, 13, 3.4, 2.9, 0, 3.8);
    tower(0.5, 21.6, 2.9, 13, 3.4, 2.9, 0, 3.8);
    box(9, 12, -24, 10.2, 20.5, -22.8, BRICK, 1);
    W.lamps.push(
      [0, 30, 9, 20, 1, 0.6, 0.3, 0],
      [24, 2.4, -14, 17, 0.9, 0.62, 0.34, 0],
      [24, 2.4, 15, 17, 0.9, 0.62, 0.34, 0],
      [-23, 2.4, -14, 17, 0.9, 0.62, 0.34, 0],
      [-23, 2.4, 15, 17, 0.9, 0.62, 0.34, 0],
    );
    lights([-7.6, 11.3, 43.4], [8.6, 11.3, 43.4], 0.25);
    lights([-7.6, 11.3, -42.4], [8.6, 11.3, -42.4], 0.25);
  }
  GL.ys = 1;
  // ---------- the old Sheriff's House and Jail ----------
  {
    const h = T.jail.house;
    const b = T.jail.block;
    const col = hex('#a5452f');
    solid(rect(67, 186, 132, 202));
    edges(h, (a, c) => {
      wall(a, c, 0, 1, 0.9, STONE, () => 0);
      wall(a, c, 0.9, 2, 4, col, () => (rnd() < 0.3 ? 8 : 7), 3);
    });
    band(h, 8.6, 0.6, 0.6, WHITE);
    pitched(66.5, 185.5, 83.5, 202.5, 9.2, 3, hex('#6b6d72'));
    const r = rect(65.4, 191.8, 69.8, 196.2);
    edges(r, (a, c) => {
      wall(a, c, 0.9, 3, 4, col, () => 7, 4.4);
    });
    band(r, 12.7, 0.6, 0.6, WHITE);
    pitched(64.9, 191.3, 70.3, 196.7, 13.3, 2.1, hex('#6b6d72'));
    for (let k = -2; k <= 2; k++) box(67.55 + k * 0.45, 15.2, 193.95, 67.62 + k * 0.45, 16.1, 194.05, DK);
    solid(rect(63, 186, 67, 202), 1, false);
    box(63, 0, 186, 67, 0.7, 202, STONE);
    box(62.7, 3.6, 185.8, 67, 4, 202.2, WHITE);
    for (let z = 186.4; z <= 201.7; z += 3.06) box(63.1, 0.7, z - 0.13, 63.36, 3.6, z + 0.13, WHITE);
    box(61.6, 0, 192.6, 63, 0.35, 195.4, STONE);
    edges(b, (a, c) =>
      wall(
        a,
        c,
        0,
        3,
        3.6,
        col.map(v => v * 0.82),
        () => 14,
        3.2,
      ),
    );
    band(b, 10.7, 0.35, 0.25, STONE);
    roof(b, 10.8, [0.36, 0.37, 0.41]);
    box(100, 10.8, 193, 102, 17.5, 195, col, 1);
    W.lamps.push(
      [64.5, 3.2, 190, 12, 1, 0.66, 0.32, 1],
      [64.5, 3.2, 198, 12, 1, 0.66, 0.32, 1],
      [60, 5, 194, 14, 0.5, 0.7, 1, 0],
    );
    lights([62.7, 3.8, 185.8], [62.7, 3.8, 202.2], 0.2);
  }
  // ---------- street furniture ----------
  const circ = (x, z, r) => W.circles.push([x, z, r]);
  const lamp = (x, z, two) => {
    lathe(
      x,
      z,
      [
        [0.25, 0],
        [0.25, 0.1],
        [0.17, 0.18],
        [0.2, 0.32],
        [0.15, 0.62],
        [0.1, 0.75],
        [0.085, 0.9],
        [0.06, 3.35],
        [0.1, 3.42],
        [0.075, 3.5],
        [0.13, 3.62],
      ],
      10,
      DK,
    );
    lathe(
      x,
      z,
      [
        [0.12, 3.62],
        [0.21, 3.78],
        [0.23, 3.98],
        [0.17, 4.16],
      ],
      10,
      [1, 0.84, 0.56],
      0,
      2.4,
    );
    lathe(
      x,
      z,
      [
        [0.19, 4.14],
        [0.13, 4.26],
        [0.04, 4.36],
        [0.05, 4.44],
        [0, 4.55],
      ],
      8,
      DK,
    );
    circ(x, z, 0.25);
    W.lamps.push([x, 3.9, z, 15, 1.25, 0.78, 0.36, 1]);
    if (two) {
      const ax = Math.abs(x) > Math.abs(z) * 0.72 && Math.abs(z) < 49;
      const a = ax ? [0, 1] : [1, 0];
      const k = Math.round(x + z) & 1 ? 1 : -1;
      for (const y of [2.05, 3.2])
        box(
          Math.min(x, x + a[0] * 0.75 * k) - 0.015,
          y,
          Math.min(z, z + a[1] * 0.75 * k) - 0.015,
          Math.max(x, x + a[0] * 0.75 * k) + 0.015,
          y + 0.03,
          Math.max(z, z + a[1] * 0.75 * k) + 0.015,
          DK,
        );
      for (const s of [1, -1]) {
        const o = [a[1] * 0.01 * s, a[0] * 0.01 * s];
        const c0 = [x + a[0] * 0.1 * k, z + a[1] * 0.1 * k];
        const c1 = [x + a[0] * 0.72 * k, z + a[1] * 0.72 * k];
        const [l, r] = (s > 0 == k > 0) == !ax ? [c0, c1] : [c1, c0];
        Q(
          [l[0] + o[0], 2.08, l[1] + o[1]],
          [r[0] + o[0], 2.08, r[1] + o[1]],
          [r[0] + o[0], 3.2, r[1] + o[1]],
          [l[0] + o[0], 3.2, l[1] + o[1]],
          [a[1] * s, 0, a[0] * s],
          24,
          [0.02, 0.52, 0.48, 0.98],
          WHITE,
        );
      }
    }
  };
  for (const z of [-44, -22, 22, 44]) {
    lamp(37.2, z, 1);
    lamp(-35.8, z, 1);
    lamp(59.6, z, 1);
    if (z != 22) lamp(-55.5, z, 1);
  }
  for (const x of [-22, 0, 22]) {
    lamp(x, -50.5, 1);
    lamp(x, 50.5, 1);
    lamp(x, -70.5, 1);
    lamp(x, 72.3, 1);
  }
  for (const z of [82, 106, 134, 158, 182, 214]) lamp(41, z);
  for (const z of [95, 146, 170, 206, 228]) lamp(55, z);
  for (const z of [90, 136, 166, 200]) lamp(-42.5, z);
  for (const x of [76, 98, 122]) lamp(x, 59.5 + (x > 110 ? 1.4 : 0.2));
  for (const x of [80, 112]) lamp(x, 124);
  for (const x of [-28, 0, 24]) lamp(x, 124.8);
  for (const x of [-100, -78]) {
    lamp(x, (x + 44.5) * 0.2635 + 16.7 + 7.2);
  }
  for (const x of [-30, 0, 30, 70, 100, 125]) lamp(x, 236);
  for (const z of [-100, -122]) {
    lamp(56, z);
    lamp(40, z);
  }
  for (const z of [-40, 0, 40, 100, 150, 190, 225]) lamp(141, z);
  lamp(93, -40);
  lamp(93.5, 20);
  const BARK = hex('#5a4a40');
  const tree = (x, z, s = 1, lit) => {
    circ(x, z, 0.42 * s);
    const br = (p, d, l, w, n, m) => {
      const q = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cx = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const nm = v => {
        const L = Math.hypot(...v);
        return v.map(k => k / L);
      };
      const A = nm(cx(d, up));
      const B = cx(d, A);
      const S = n > 3 ? 8 : n > 2 ? 6 : n > 1 ? 4 : 3;
      const e = w * (n ? 0.66 : 0.3);
      const pt = (o, r, i) => {
        const t = (i / S) * 6.2832;
        const c = Math.cos(t);
        const v = Math.sin(t);
        const N = [A[0] * c + B[0] * v, A[1] * c + B[1] * v, A[2] * c + B[2] * v];
        return [[o[0] + N[0] * r, o[1] + N[1] * r, o[2] + N[2] * r], N];
      };
      for (let i = 0; i < S; i++) {
        const a = pt(p, w, i);
        const b = pt(p, w, i + 1);
        const c = pt(q, e, i + 1);
        const f = pt(q, e, i);
        Q(a[0], b[0], c[0], f[0], a[1], 0, [0, 0, 1, 1], BARK, 0, [a[1], b[1], c[1], f[1]]);
      }
      if (lit && n < 3 && n > 0)
        lights([p[0] + 0.05, p[1] + w, p[2] + 0.05], [q[0] + 0.05, q[1] + e, q[2] + 0.05], 0, 0, 0.035);
      if (!n) return;
      const k = n > 3 ? 4 : 3;
      const o = rnd() * 6.28;
      for (let i = 0; i < k; i++) {
        const t = o + (i / k) * 6.28 + rnd() * 0.7;
        const u = (n > 3 ? 0.42 : 0.5) + rnd() * 0.28;
        const v = nm([
          d[0] * (1 - u) + Math.cos(t) * u,
          d[1] * (1 - u) + (0.34 + rnd() * 0.3) * u * 1.3,
          d[2] * (1 - u) + Math.sin(t) * u,
        ]);
        br(q, v, l * (n > 3 ? 0.72 : 0.68 + rnd() * 0.14), e * (0.72 + rnd() * 0.12), n - 1);
      }
    };
    lathe(
      x,
      z,
      [
        [0.46 * s, 0],
        [0.3 * s, 0.45],
      ],
      8,
      BARK,
    );
    br([x, 0.2, z], nm0([(rnd() - 0.5) * 0.1, 1, (rnd() - 0.5) * 0.1]), 2.3 * s, 0.27 * s, 4);
  };
  function nm0(v) {
    const L = Math.hypot(...v);
    return v.map(k => k / L);
  }
  // evergreens made of needle sprays
  const fir = (x, z, hgt, rad, lit) => {
    lathe(
      x,
      z,
      [
        [0.28, 0],
        [0.2, hgt * 0.5],
        [0.05, hgt * 0.97],
      ],
      7,
      BARK,
    );
    GL.kind('f');
    const tiers = Math.round(hgt * 2.1);
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1);
      const y = 0.75 + f * (hgt - 1.3);
      const r = rad * (1 - f) ** 0.85 + 0.32;
      const n = Math.max(5, Math.round(6 + r * 4.6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832 + t * 1.7 + rnd() * 0.3;
        const R1 = r * (0.85 + rnd() * 0.28);
        const dy = -R1 * (0.24 + rnd() * 0.16);
        const w = R1 * 0.42 + 0.16;
        const c = Math.cos(a);
        const v = Math.sin(a);
        const g = 0.55 + rnd() * 0.35;
        const col = [0.62 * g, 0.92 * g, 0.66 * g];
        const P = (o, e, h) => [x + c * o - v * e, y + h, z + v * o + c * e];
        const nn = [c * 0.45, 0.85, v * 0.45];
        Q(
          P(0.05, -w, 0.0),
          P(0.05, w, 0.0),
          P(R1, w * 0.7, dy),
          P(R1, -w * 0.7, dy),
          nn,
          22,
          [0, 0, 1, 1],
          col,
          0.95,
        );
        Q(
          P(0.05, 0, -0.22),
          P(0.05, 0, 0.3),
          P(R1, 0, dy + 0.2),
          P(R1, 0, dy - 0.24),
          [-v, 0.3, c],
          22,
          [0, 0, 1, 1],
          col,
          0.7,
        );
        if (lit && rnd() < 0.62) {
          GL.kind('s');
          const C = pick([
            [1, 0.2, 0.12],
            [1, 0.7, 0.2],
            [0.25, 0.55, 1],
            [1, 0.86, 0.6],
            [0.25, 1, 0.4],
          ]);
          const q = P(R1 * 0.94, (rnd() - 0.5) * w, dy + 0.02);
          box(q[0] - 0.05, q[1] - 0.06, q[2] - 0.05, q[0] + 0.05, q[1] + 0.06, q[2] + 0.05, C, 0, 2.6);
          GL.kind('f');
        }
      }
    }
    GL.kind('s');
  };
  const grass = (x, z, h) => {
    GL.kind('f');
    for (let i = 0; i < 2; i++) {
      const a = rnd() * 3.14;
      const c = Math.cos(a) * 0.34;
      const v = Math.sin(a) * 0.34;
      Q(
        [x - c, -0.03, z - v],
        [x + c, -0.03, z + v],
        [x + c, h, z + v],
        [x - c, h, z - v],
        [0, 1, 0],
        23,
        [0, 0, 1, 1],
        [0.72, 0.66, 0.5],
        0.1,
      );
    }
    GL.kind('s');
  };
  for (const [x, z, l] of [
    [-26, -36, 1],
    [26, -38, 1],
    [28, -12, 0],
    [-27, -14, 0],
    [-26, 14, 1],
    [27, 14, 1],
    [-27, 36, 0],
    [26, 37, 0],
    [-13, -42, 0],
    [16, 41, 0],
  ])
    tree(x, z, 1.15, l);
  for (const [x, z] of [
    [-48, -90],
    [57, 112],
    [-60, 100],
    [59, 212],
    [60, 228],
    [115, 214],
    [90, 222],
    [-20, 150],
    [-70, 205],
    [-100, 205],
    [-60, 215],
    [-75, 115],
    [-118, 100],
    [110, 150],
    [128, 170],
    [120, -30],
    [108, 40],
    [125, 30],
    [-110, 40],
    [20, 222],
    [14, 214],
  ])
    tree(x, z, 0.95 + rnd() * 0.3, 0);
  for (const [x, z] of [
    [-20, -70],
    [25, -70],
    [10, 71.5],
    [-2, 71.5],
    [27, 71.5],
    [-30, 71.5],
    [-37.5, 70],
    [59, 53],
    [-55, 30],
    [-55, 40],
    [56, 190],
    [57, 201],
    [56, 206],
    [40, 152],
    [41, 140],
    [-43, 214],
    [-44, 222],
  ])
    tree(x, z, 0.92, 0);
  for (const [x, z, h] of [
    [19.5, -9.5, 6.5],
    [19.5, 10.5, 6.5],
  ]) {
    circ(x, z, 0.7);
    fir(x, z, h, 1.9, 0);
  }
  // town Christmas tree on the south lawn
  {
    const x = 20.5;
    const z = 28;
    circ(x, z, 1.7);
    fir(x, z, 10.5, 3.4, 1);
    lathe(
      x,
      z,
      [
        [0, 10.2],
        [0.5, 10.7],
        [0, 11.4],
      ],
      5,
      [1, 0.8, 0.35],
      0,
      3,
    );
    W.lamps.push([x, 3.4, z + 3.6, 13, 1, 0.66, 0.36, 0]);
  }
  for (const [x, z, h] of [
    [-29, -22, 5],
    [-29.5, 22, 6],
    [29.5, -20, 5.5],
    [-58, -90, 7],
    [61, 232, 8],
    [-108, 120, 8],
    [-124, 150, 7],
    [120, 216, 8],
    [134, 40, 7],
    [-20, 222 + 13, 6],
  ]) {
    circ(x, z, 0.7);
    fir(x, z, h, h * 0.3, 0);
  }
  for (const [a, b] of [
    [
      [-33.4, -47],
      [34.8, -47],
    ],
    [
      [-33.4, 47.3],
      [34.8, 47.3],
    ],
    [
      [-33.4, -47],
      [-33.4, -2],
    ],
    [
      [-33.4, 2.4],
      [-33.4, 47.3],
    ],
    [
      [34.8, -47],
      [34.8, -2],
    ],
    [
      [34.8, 2.4],
      [34.8, 47.3],
    ],
  ])
    box(
      Math.min(a[0], b[0]) - 0.16,
      0,
      Math.min(a[1], b[1]) - 0.16,
      Math.max(a[0], b[0]) + 0.16,
      0.3,
      Math.max(a[1], b[1]) + 0.16,
      STONE,
    );
  {
    const kb = (x0, z0, x1, z1, y) => box(x0, 0, z0, x1, 0.13, z1, y ? hex('#b8902f') : hex('#8b8880'));
    for (const z of [-52, -8, 36])
      for (const [x, y] of [
        [40.55, 0],
        [55.35, 0],
        [-38.3, 0],
        [-49.9, 0],
      ]) {
        if (x < -45 && z == -8) continue;
        kb(x, z + 1, x + 0.16, z + (z == 36 ? 16 : 43), y);
      }
    for (const z of [-53.9, 53.8, -66.6, 67.2]) for (const x of [-38, 4]) kb(x, z, x + 35, z + 0.16, 0);
    for (const [x, z] of [
      [40.55, -3.5],
      [-38.3, -3.5],
    ])
      kb(x, z, x + 0.17, z + 7, 1);
  }
  // abandoned cars, angle-parked round the square
  const CAR = ['#8c2f2b', '#2f4a6b', '#c8c5bc', '#3d4245', '#6b7a5a', '#b08a3a', '#4d3b52'].map(hex);
  const car = (x, z, yaw, truck) => {
    const c0 = pick(CAR);
    const M = GL.jt(null, x, 0, z, 0, yaw, 0);
    const pt = (a, b, d) => [
      M[0] * a + M[1] * b + M[2] * d + M[3],
      b,
      M[8] * a + M[9] * b + M[10] * d + M[11],
    ];
    GL.cars.push({ k: truck ? 'truck' : 'sedan', M, c: c0 });
    for (const a of [-0.78, 0.78])
      for (const d of truck ? [-1.62, 1.5] : [-1.38, 1.42]) {
        const q = pt(a, 0.34, d);
        const A = [M[0], 0, M[8]];
        const F = [M[2], 0, M[10]];
        for (let i = 0; i < 12; i++) {
          const u = (i / 12) * 6.283;
          const v = ((i + 1) / 12) * 6.283;
          const P = (r, t, o) => [
            q[0] + A[0] * o + F[0] * Math.cos(t) * r,
            0.34 + Math.sin(t) * r,
            q[2] + A[2] * o + F[2] * Math.cos(t) * r,
          ];
          const nn = t => [F[0] * Math.cos(t), Math.sin(t), F[2] * Math.cos(t)];
          Q(
            P(0.34, u, -0.12),
            P(0.34, v, -0.12),
            P(0.34, v, 0.12),
            P(0.34, u, 0.12),
            nn(u),
            0,
            [0, 0, 1, 1],
            [0.12, 0.12, 0.13],
            0,
            [nn(u), nn(v), nn(v), nn(u)],
          );
          const s = Math.sign(a);
          const o = s * 0.12;
          const An = [A[0] * s, 0, A[2] * s];
          GL.tri(P(0, 0, o), P(0.34, u, o), P(0.34, v, o), [0.12, 0.12, 0.13], 0, 0, [An, An, An]);
          GL.tri(
            P(0, 0, o * 1.06),
            P(0.19, u, o * 1.06),
            P(0.19, v, o * 1.06),
            i % 2 ? [0.62, 0.63, 0.66] : [0.3, 0.31, 0.33],
            0,
            0,
            [An, An, An],
          );
        }
      }
    solid(
      [pt(-0.95, 0, -2.3), pt(0.95, 0, -2.3), pt(0.95, 0, 2.3), pt(-0.95, 0, 2.3)].map(q => [q[0], q[2]]),
      1.4,
      false,
    );
  };
  for (const [x, z, y, t] of [
    [54, -46, 1.95],
    [54, -34, 1.95, 1],
    [54, -9.5, 1.95],
    [54, 14.4, 1.95],
    [54, 35, 1.95, 1],
    [38.6, -28, -1.2],
    [38.6, 8, -1.2],
    [38.6, 31, -1.2, 1],
    [-36.6, -31, 1.2],
    [-36.6, -10, 1.2],
    [-36.6, 26, 1.2, 1],
    [-51.5, -40, -1.95],
    [-51.5, -18, -1.95],
    [-51.5, 40, -1.95],
    [-20, -57.8, 1.57],
    [14, -62.6, -1.57],
    [-8, 62.6, 1.6],
    [24, 57.4, -1.5],
    [46, 20, 0.35],
    [-43, -20, 3.4],
    [47, 98, 0.1],
    [50, 150, 3.3],
    [45, 206, -0.3, 1],
    [-48, 136, 0.2],
    [-51, 196, 3.2],
    [76, 68, 1.45],
    [120, 69, 1.75],
    [-80, 8, 1.3],
    [20, 120, 1.65],
    [106, 122, 1.5],
    [20, 240, 1.6],
    [90, 242, 1.5],
    [50, -104, 0.1],
    [49, -86, 3.3],
    [110, -73, 1.6],
    [112, 8, 0],
    [116, 8, 0],
    [120, 8, 3.14],
    [112, 26, 0],
    [120, 26, 0],
    [-117, 50, 0.1],
    [-112, 50, 0],
    [-113, 60, 3.1],
    [110, 146, 1.57],
    [110, 154, 1.57],
    [122, 146, 1.57],
  ])
    car(x, z, y, t);
  // the barricades that close off the play area
  const B0 = T.bounds;
  const barr = (x, z, yaw) => {
    const M = GL.jt(null, x, 0, z, 0, yaw, 0);
    const pt = (a, b, d) => [M[0] * a + M[2] * d + M[3], b, M[8] * a + M[10] * d + M[11]];
    const A = [-1.3, 1.3];
    const f = (y0, y1, w0, w1, c) => {
      for (const s of [1, -1])
        Q(
          pt(-1.3 * s, y0, w0 * s),
          pt(1.3 * s, y0, w0 * s),
          pt(1.3 * s, y1, w1 * s),
          pt(-1.3 * s, y1, w1 * s),
          [M[2] * s, 0, M[10] * s],
          0,
          [0.1, 0.1, 0.9, 0.9],
          c,
        );
      for (const a of A)
        Q(
          pt(a, y0, -w0),
          pt(a, y0, w0),
          pt(a, y1, w1),
          pt(a, y1, -w1),
          [Math.sign(a) * M[0], 0, Math.sign(a) * M[8]],
          0,
          [0.1, 0.1, 0.9, 0.9],
          c,
        );
    };
    f(0, 0.3, 0.35, 0.3, [0.62, 0.62, 0.6]);
    f(0.3, 1, 0.3, 0.12, [0.7, 0.7, 0.68]);
    f(0.55, 0.75, 0.255, 0.21, [0.85, 0.35, 0.12]);
  };
  for (let x = B0.x0; x < B0.x1; x += 2.75) {
    barr(x + 1.3, B0.z0 - 1, 0);
    barr(x + 1.3, B0.z1 + 1.6, 0);
  }
  for (let z = B0.z0; z < B0.z1; z += 2.75) {
    barr(B0.x0 - 1, z + 1.3, 1.57);
    barr(B0.x1 + 1, z + 1.3, 1.57);
  }
  // street signs, traffic lights, benches, mailboxes
  const ssign = (x, z, k, ax) => {
    box(x - 0.05, 0, z - 0.05, x + 0.05, 3, z + 0.05, [0.5, 0.52, 0.55]);
    const r = k / 8;
    for (const s of [1, -1]) {
      const o = 0.04 * s;
      ax
        ? Q(
            [x + o, 2.7, z + 0.75 * s],
            [x + o, 2.7, z - 0.75 * s],
            [x + o, 3.05, z - 0.75 * s],
            [x + o, 3.05, z + 0.75 * s],
            [s, 0, 0],
            17,
            [0, r + 0.004, 1, r + 0.121],
            WHITE,
          )
        : Q(
            [x - 0.75 * s, 2.7, z + o],
            [x + 0.75 * s, 2.7, z + o],
            [x + 0.75 * s, 3.05, z + o],
            [x - 0.75 * s, 3.05, z + o],
            [0, 0, s],
            17,
            [0, r + 0.004, 1, r + 0.121],
            WHITE,
          );
    }
  };
  for (const [x, z, a, b] of [
    [39.5, -53.5, 0, 2],
    [-37.8, -53.5, 3, 2],
    [39.8, 53.2, 0, 1],
    [-37.8, 53.2, 3, 1],
    [-52, 8, 3, 4],
    [54, 114, 0, 5],
    [-43, 114.5, 3, 5],
    [40, 235, 0, 6],
    [-44, 235, 3, 6],
    [139, 74, 7, 1],
    [138, 114, 7, 5],
  ]) {
    ssign(x, z, a, 1);
    box(x - 0.05, 3, z - 0.05, x + 0.05, 3.45, z + 0.05, [0.5, 0.52, 0.55]);
    const r = b / 8;
    for (const s of [1, -1])
      Q(
        [x - 0.75 * s, 3.12, z + 0.04 * s],
        [x + 0.75 * s, 3.12, z + 0.04 * s],
        [x + 0.75 * s, 3.47, z + 0.04 * s],
        [x - 0.75 * s, 3.47, z + 0.04 * s],
        [0, 0, s],
        17,
        [0, r + 0.004, 1, r + 0.121],
        WHITE,
      );
    circ(x, z, 0.15);
  }
  W.signal = [];
  for (const [x, z, d] of [
    [39.8, -66.3, 1],
    [52.5, 54, -1],
    [-38, 66, -1],
    [-50.5, -53.8, 1],
    [-50.5, 24, 1],
  ]) {
    box(x - 0.1, 0, z - 0.1, x + 0.1, 5.6, z + 0.1, DK);
    box(Math.min(x, x + d * 5), 5.4, z - 0.06, Math.max(x, x + d * 5), 5.55, z + 0.06, DK);
    const q = x + d * 4.6;
    box(q - 0.2, 4.4, z - 0.2, q + 0.2, 5.4, z + 0.2, [0.12, 0.13, 0.12]);
    W.signal.push([q, z]);
    circ(x, z, 0.25);
  }
  for (const [x, z] of [
    [30, -30],
    [30, 20],
    [-30, -26],
    [-30, 30],
  ]) {
    box(x - 0.35, 0.4, z - 1, x + 0.35, 0.5, z + 1, hex('#6b4a30'));
    box(x + 0.28, 0.5, z - 1, x + 0.36, 1.05, z + 1, hex('#6b4a30'));
    for (const d of [-0.8, 0.8]) box(x - 0.3, 0, z + d - 0.05, x + 0.3, 0.4, z + d + 0.05, DK);
    solid(rect(x - 0.4, z - 1, x + 0.4, z + 1), 1, false);
  }
  for (const [x, z] of [
    [61, 2],
    [-52.6, 30],
  ]) {
    box(x - 0.35, 0.3, z - 0.35, x + 0.35, 1.4, z + 0.35, hex('#274c86'));
    circ(x, z, 0.5);
  }
  for (const [x, z] of [
    [93.6, -14],
    [93.5, 46],
    [98.8, 90 - 22],
    [4, -60 - 15],
    [-31, 117.2],
    [60, 170],
  ]) {
    box(x - 0.8, 0.1, z - 0.6, x + 0.8, 1.3, z + 0.6, hex('#2f5a48'));
    box(x - 0.85, 1.3, z - 0.65, x + 0.85, 1.42, z + 0.65, [0.15, 0.16, 0.17]);
    solid(rect(x - 0.8, z - 0.6, x + 0.8, z + 0.6), 1.4, false);
  }
  // string lights over the streets of the square
  for (const z of [-40, -14, 12, 40]) lights([37.2, 5.6, z], [62.9, 6.6, z], 1.1);
  for (const x of [-24, 2, 26]) {
    lights([x, 5.6, 50.5], [x, 6.4, 75.5], 1.1);
    if (x != 2) lights([x, 5.6, -50.5], [x, 6.4, -74], 1.1);
  }
  // ploughed snowbanks along the streets, and dead grass poking through
  {
    const bank = (ax, az, bx, bz, skip) => {
      const L = Math.hypot(bx - ax, bz - az);
      const n = Math.round(L / 0.8);
      const D = [(bx - ax) / L, (bz - az) / L];
      const pr = i => {
        const x = ax + ((bx - ax) * i) / n;
        const z = az + ((bz - az) * i) / n;
        const q =
          Math.sin(x * 0.9 + z * 1.3) * 0.5 +
          Math.sin(x * 2.3 - z * 1.9) * 0.3 +
          Math.sin(x * 0.31 + z * 0.27) * 0.6;
        let h = 0.27 + q * 0.17;
        let g = Math.sin((x + z) * 0.21 + ax) > 0.72 ? 0 : 1;
        for (const [a, b] of skip) if (Math.hypot(x - a, z - b) < 9.5) g = 0;
        h = Math.max(-0.05, h * g - (g ? 0 : 0.06));
        return [x, z, h, 0.62 + q * 0.16];
      };
      const P = [];
      for (let i = 0; i <= n; i++) {
        const [x, z, h, w] = pr(i);
        P.push(
          [
            [-1, 0],
            [-0.62, 0.62],
            [-0.1, 1],
            [0.45, 0.72],
            [1, 0],
          ].map(([o, t]) => [
            x - D[1] * o * w,
            h > 0 ? Math.max(-0.02, h * t - 0.02) : -0.06,
            z + D[0] * o * w,
          ]),
        );
      }
      const nor = (i, k) => {
        const a = P[Math.max(0, i - 1)][k];
        const b = P[Math.min(n, i + 1)][k];
        const c = P[i][Math.max(0, k - 1)];
        const d = P[i][Math.min(4, k + 1)];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
        let r = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (r[1] < 0) r = r.map(t => -t);
        return nm0(r);
      };
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          if (P[i][2][1] < 0 && P[i + 1][2][1] < 0) continue;
          Q(
            P[i][k],
            P[i + 1][k],
            P[i + 1][k + 1],
            P[i][k + 1],
            [0, 1, 0],
            0,
            [0, 0, 1, 1],
            [0.8, 0.86, 0.95],
            0,
            [nor(i, k), nor(i + 1, k), nor(i + 1, k + 1), nor(i, k + 1)],
          );
        }
    };
    const X = [
      [-44, -60],
      [46, -60],
      [-44, 60],
      [46, 60],
      [-44, 17],
      [47.6, 120.6],
      [-48.6, 120.6],
      [46.3, 242],
      [-50.8, 242],
      [146, 79],
      [146, 120.6],
      [96, -20],
      [96, 64],
      [146, -20],
      [96, -68],
      [-0.7, -62],
      [20, 0],
      [-20, 0],
      [52, -70],
      [104, 138],
    ];
    for (const [n, w, p] of T.roads)
      if (n && n != 'West St')
        for (let i = 0; i + 1 < p.length; i++) {
          const [a, b] = [p[i], p[i + 1]];
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const N = [((b[1] - a[1]) / L) * (w / 2 + 0.55), (-(b[0] - a[0]) / L) * (w / 2 + 0.55)];
          for (const s of [1, -1]) {
            const u = [a[0] + N[0] * s, a[1] + N[1] * s];
            const v = [b[0] + N[0] * s, b[1] + N[1] * s];
            const c = q => [Math.max(-178, Math.min(200, q[0])), Math.max(-176, Math.min(290, q[1]))];
            bank(...c(u), ...c(v), X);
          }
        }
    for (let k = 0; k < 520; k++) {
      const x = -33 + rnd() * 67;
      const z = -46 + rnd() * 92;
      if (
        (Math.abs(x) < 19 && Math.abs(z) < 44) ||
        Math.abs(z) < 4 ||
        Math.hypot(x + 19, z) < 7 ||
        Math.hypot(x - 20, z) < 7
      )
        continue;
      grass(x, z, 0.12 + rnd() * 0.26);
    }
    for (let k = 0; k < 420; k++) {
      const q = pick([
        [-124, 24, -100, 78],
        [104, 142, 140, 170],
        [92, 204, 138, 232],
        [-108, 192, -60, 232],
        [-20, 208, 36, 234],
        [108, 20, 140, 56],
      ]);
      grass(q[0] + rnd() * (q[2] - q[0]), q[1] + rnd() * (q[3] - q[1]), 0.15 + rnd() * 0.35);
    }
  }
  // lamp pools painted into the snow so far lamps still read
  c.globalCompositeOperation = 'overlay';
  for (const l of W.lamps)
    if (l[7]) {
      const q = c.createRadialGradient(l[0], l[2], 0, l[0], l[2], 9);
      q.addColorStop(0, 'rgba(255,190,110,.5)');
      q.addColorStop(1, 'rgba(255,190,110,0)');
      c.fillStyle = q;
      c.fillRect(l[0] - 9, l[2] - 9, 18, 18);
    }
  c.globalCompositeOperation = 'source-over';
  GL.ground(G, K, [T.x0, T.z0, T.w, T.h]);
  W.tris = GL.bake() / 3;
  // ---------- collision ----------
  W.inside = (P, x, z) => {
    let r = false;
    const p = P.p;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i];
      const b = p[j];
      if (a[1] > z != b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
  };
  W.push = (o, r) => {
    const b = T.bounds;
    for (const P of W.polys) {
      if (o.x < P.x0 - r || o.x > P.x1 + r || o.z < P.z0 - r || o.z > P.z1 + r) continue;
      const ins = W.inside(P, o.x, o.z);
      let bd = 1e9;
      let bx = 0;
      let bz = 0;
      const p = P.p;
      for (let i = 0; i < p.length; i++) {
        const a = p[i];
        const c = p[(i + 1) % p.length];
        const ex = c[0] - a[0];
        const ez = c[1] - a[1];
        const t = Math.max(0, Math.min(1, ((o.x - a[0]) * ex + (o.z - a[1]) * ez) / (ex * ex + ez * ez)));
        const qx = a[0] + ex * t;
        const qz = a[1] + ez * t;
        const d = (o.x - qx) ** 2 + (o.z - qz) ** 2;
        if (d < bd) {
          bd = d;
          bx = qx;
          bz = qz;
        }
      }
      const d = Math.sqrt(bd) || 1e-4;
      if (ins) {
        o.x = bx + ((bx - o.x) / d) * r;
        o.z = bz + ((bz - o.z) / d) * r;
      } else if (d < r) {
        o.x = bx + ((o.x - bx) / d) * r;
        o.z = bz + ((o.z - bz) / d) * r;
      }
    }
    for (const q of W.circles) {
      const dx = o.x - q[0];
      const dz = o.z - q[1];
      const m = q[2] + r;
      const d = dx * dx + dz * dz;
      if (d < m * m) {
        const l = Math.sqrt(d) || 1e-4;
        o.x = q[0] + (dx / l) * m;
        o.z = q[1] + (dz / l) * m;
      }
    }
    o.x = Math.max(b.x0 + r, Math.min(b.x1 - r, o.x));
    o.z = Math.max(b.z0 + r, Math.min(b.z1 - r, o.z));
  };
  W.ray = (x, z, dx, dz, max) => {
    let best = max;
    for (const P of W.polys) {
      if (!P.shot) continue;
      const ex = x + dx * best;
      const ez = z + dz * best;
      if (
        Math.max(x, ex) < P.x0 ||
        Math.min(x, ex) > P.x1 ||
        Math.max(z, ez) < P.z0 ||
        Math.min(z, ez) > P.z1
      )
        continue;
      const p = P.p;
      for (let i = 0; i < p.length; i++) {
        const a = p[i];
        const b = p[(i + 1) % p.length];
        const sx = b[0] - a[0];
        const sz = b[1] - a[1];
        const d = dx * sz - dz * sx;
        if (Math.abs(d) < 1e-9) continue;
        const t = ((a[0] - x) * sz - (a[1] - z) * sx) / d;
        const u = ((a[0] - x) * dz - (a[1] - z) * dx) / d;
        if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
      }
    }
    return best;
  };
  W.sees = (x, z, X, Z) => {
    const dx = X - x;
    const dz = Z - z;
    const l = Math.hypot(dx, dz);
    return l < 0.1 || W.ray(x, z, dx / l, dz / l, l) >= l;
  };
  // ---------- flow field ----------
  const CS = 1.5;
  const NX = Math.ceil((B0.x1 - B0.x0) / CS);
  const NZ = Math.ceil((B0.z1 - B0.z0) / CS);
  const blk = new Uint8Array(NX * NZ);
  const D = new Uint16Array(NX * NZ);
  const que = new Int32Array(NX * NZ);
  for (let k = 0; k < NZ; k++)
    for (let i = 0; i < NX; i++) {
      const o = { x: B0.x0 + (i + 0.5) * CS, z: B0.z0 + (k + 0.5) * CS };
      const x = o.x;
      const z = o.z;
      W.push(o, 0.5);
      if (
        Math.hypot(o.x - x, o.z - z) > 0.35 ||
        W.polys.some(P => x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1 && W.inside(P, x, z))
      )
        blk[k * NX + i] = 1;
    }
  const id = (x, z) => {
    const i = Math.floor((x - B0.x0) / CS);
    const k = Math.floor((z - B0.z0) / CS);
    return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i;
  };
  W.cell = n => [B0.x0 + ((n % NX) + 0.5) * CS, B0.z0 + (((n / NX) | 0) + 0.5) * CS];
  W.NC = NX * NZ;
  W.NX = NX;
  W.blk = blk;
  W.D = D;
  W.id = id;
  W.flow = (x, z, F = D) => {
    F.fill(65535);
    let s = id(x, z);
    let h = 0;
    let t = 0;
    if (s < 0) return;
    if (blk[s]) {
      let b = 1e9;
      let q = s;
      for (let dz = -3; dz <= 3; dz++)
        for (let dx = -3; dx <= 3; dx++) {
          const n = s + dz * NX + dx;
          if (n >= 0 && n < blk.length && !blk[n] && dx * dx + dz * dz < b) {
            b = dx * dx + dz * dz;
            q = n;
          }
        }
      s = q;
    }
    F[s] = 0;
    que[t++] = s;
    while (h < t) {
      const n = que[h++];
      const v = F[n] + 1;
      const i = n % NX;
      for (const m of [i ? n - 1 : -1, i < NX - 1 ? n + 1 : -1, n - NX, n + NX])
        if (m >= 0 && m < blk.length && !blk[m] && F[m] > v) {
          F[m] = v;
          que[t++] = m;
        }
    }
  };
  W.step = (x, z, F = D) => {
    const n = id(x, z);
    if (n < 0) return [-Math.sign(x), 0];
    let b = F[n];
    let bx = 0;
    let bz = 0;
    const i = n % NX;
    const k = (n / NX) | 0;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || i + dx < 0 || i + dx >= NX || k + dz < 0 || k + dz >= NZ) continue;
        const m = n + dz * NX + dx;
        if (blk[m] || (dx && dz && (blk[n + dx] || blk[n + dz * NX]))) continue;
        if (F[m] < b) {
          b = F[m];
          const c = W.cell(m);
          bx = c[0] - x;
          bz = c[1] - z;
        }
      }
    const l = Math.hypot(bx, bz) || 1;
    return [bx / l, bz / l];
  };
  // top-down map for the menu and minimap
  const m2 = document.createElement('canvas');
  m2.width = T.w * 2;
  m2.height = T.h * 2;
  const g = m2.getContext('2d');
  g.drawImage(G, 0, 0, m2.width, m2.height);
  g.scale(2, 2);
  g.translate(-T.x0, -T.z0);
  const fill = (p, f) => {
    g.fillStyle = f;
    g.strokeStyle = 'rgba(20,22,32,.55)';
    g.lineWidth = 0.6;
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    g.fill();
    g.stroke();
  };
  for (const l of T.lots) fill(Array.isArray(l[0][0]) ? l[0] : rect(...l[0]), '#6f4b45');
  for (const l of [...T.houses, ...T.skyline]) fill(l[2], '#5d5552');
  fill(rect(67, 186, 132, 202), '#b5402f');
  fill(T.courthouse, '#c5402f');
  for (const w of T.wings) fill(w, '#c5402f');
  W.mini = m2;
}
