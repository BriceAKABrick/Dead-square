// HUD and minimap.

const mc = $('#mm').getContext('2d');

let hf = 0;

const txt = (q, t) => {
  const e = typeof q == 'string' ? $(q) : q;
  if (e.textContent !== t) e.textContent = t;
};

const rgb = c => `rgb(${c.map(v => (90 + v * 165) | 0)})`;

const ICO = {
  hp: '<path d="M12 20S4 14.5 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5.500-8 11-8 11z"/>',
  rel: '<path d="M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h2.500a2 2 0 0 1 0 5H16M8 3v3M12 3v3" fill="none" stroke="currentColor" stroke-width="2.400"/>',
  run: '<path d="M13 2 5 13h5l-1 9 9-12h-6z"/>',
  egg: '<path d="M12 3v12M6.500 9 12 3l5.500 6M5 20h14" fill="none" stroke="currentColor" stroke-width="3"/>',
  ins: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="2.600"/>',
  dbl: '<text x="12" y="17" text-anchor="middle" font-size="14" font-weight="900" font-family="sans-serif">2x</text>',
  frz: '<path d="M12 2v20M3.300 7l17.400 10M3.300 17 20.700 7" stroke="currentColor" stroke-width="2.600"/>',
  box: '<text x="12" y="18" text-anchor="middle" font-size="17" font-weight="900" font-family="sans-serif">?</text>',
};

const svg = k =>
  `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true">${ICO[k]}</svg>`;

const roundFx = n => {
  const e = $('#rin');
  say.t = 0;
  $('#say').style.opacity = 0;
  e.hidden = false;
  e.firstElementChild.textContent = n;
  e.animate(
    [
      { opacity: 0, transform: 'scale(3)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.14 },
      { opacity: 1, transform: 'scale(1.06)', offset: 0.7 },
      { opacity: 0, transform: 'translate(-34vw,-34vh) scale(.25)' },
    ],
    { duration: 2300, easing: 'cubic-bezier(.2,.8,.3,1)' },
  ).onfinish = () => (e.hidden = true);
  flashC([0.8, 0.08, 0.04], 0.38);
  $('#rd').animate(
    [
      { color: '#fff', transform: 'scale(1.5)' },
      { color: '#e8452f', transform: 'scale(1)' },
    ],
    { duration: 900, delay: 1900 },
  );
};

let pkS = '';

let pwS = '';

let ptS = 0;

const hud = () => {
  const s = stat(P.gun);
  GL.hurt = P.dead ? 1 : clamp(1 - (P.hp / P.max) * 1.6, 0, 1);
  $('#hurt').style.opacity = P.dead ? 1 : clamp((1 - P.hp / P.max) * 0.8 + (P.hurt < 0.3 ? 0.35 : 0), 0, 1);
  $('#hp i').style.width = (P.hp / P.max) * 100 + '%';
  const X = $('#cross');
  X.className = (P.lock ? 'on ' : '') + (hitT > 0 ? (killT > 0 ? 'hit kill' : 'hit') : '');
  X.style.setProperty('--g', (P.bl * 9 + (P.mv > 1 ? 2 : 0)).toFixed(1) + 'px');
  X.style.opacity = P.busy > 0 ? 0 : 1;
  const st = $('#stick');
  const on = touch.move != null;
  st.style.opacity = on ? 1 : 0.55;
  st.style.left = on ? touch.mx + 'px' : 'calc(94px + var(--l))';
  st.style.top = on ? touch.my + 'px' : 'calc(100% - 104px - var(--b))';
  st.firstElementChild.style.transform = `translate(${joy.x * 46}px,${joy.y * 46}px)`;
  const hd = $('#dir');
  if (P.hd && T - P.hd[2] < 1.1) {
    hd.style.opacity = 1 - (T - P.hd[2]) / 1.1;
    hd.style.transform = `rotate(${wrap(P.yaw - atan2(P.hd[0] - P.x, P.hd[1] - P.z))}rad)`;
  } else hd.style.opacity = 0;
  $('#dash').style.setProperty('--p', P.dcd > 0 ? (1 - P.dcd / P.dcd0) * 100 + '%' : '100%');
  $('#ice').style.opacity = G.pw.frz > 0 ? min(1, G.pw.frz) : 0;
  if (hf++ % 3) return;
  $('#rd').hidden = !G.rounds;
  if (G.rounds) {
    txt('#rd', String(G.round || 1));
    txt('#goal b', G.wait > 0 && G.round ? 'Shop now' : '');
  } else txt('#goal b', G.goal);
  txt('#goal span', G.sub);
  const pt = G.rounds ? G.pts : G.cash;
  if (ptS != pt) {
    const d = pt - ptS;
    ptS = abs(d) < 8 ? pt : ptS + ((d * 0.4) | 0);
    if (d > 0 && G.pop > 0.9)
      $('#cash').animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 180 });
  }
  txt('#cash b', (G.rounds ? '' : '$') + ptS.toLocaleString());
  txt('#cash span', G.rounds ? 'points' : '');
  const m = P.mag[P.gun];
  const lo = m <= s.m * 0.25 && P.rel <= 0;
  txt('#ammo small', gname(P.gun));
  txt('#ammo b', P.rel > 0 ? '· · ·' : String(m));
  txt('#ammo span', P.rel > 0 ? 'reloading' : P.res[P.gun] == 1 / 0 ? 'of ' + s.m : '+ ' + P.res[P.gun]);
  $('#ammo').className = (lo ? 'low ' : '') + (G.forged[P.gun] ? 'fg' : '');
  $('#ammo').style.setProperty('--m', (P.rel > 0 ? 1 - P.rel / P.rel0 : m / s.m) * 100 + '%');
  txt('#nade i', String(P.nades));
  $('#swap').hidden = G.own.length < 2;
  const pk = Object.keys(G.perk).join();
  if (pk != pkS) {
    pkS = pk;
    $('#perks').innerHTML = Object.keys(G.perk)
      .map(k => `<i style="background:${rgb(PK[k].c)}" title="${PK[k].n}">${svg(k)}</i>`)
      .join('');
    $('#perks').lastElementChild?.animate(
      [
        { transform: 'scale(3)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 450, easing: 'ease-out' },
    );
  }
  const ak = Object.keys(G.pw).filter(k => G.pw[k] > 0);
  if (ak.join() != pwS) {
    pwS = ak.join();
    $('#pws').innerHTML = ak
      .map(k => `<i data-k="${k}" style="--c:${rgb(PW[k].c)}"><span>${svg(k)}</span></i>`)
      .join('');
  }
  for (const e of $('#pws').children) {
    const k = e.dataset.k;
    e.style.setProperty('--p', (G.pw[k] / PW[k].s) * 100 + '%');
    e.style.opacity = G.pw[k] < 4 && (T * 4) % 1 > 0.6 ? 0.3 : 1;
  }
  const c = $('#combo');
  c.hidden = G.combo < 3;
  if (G.combo > 2) {
    if (c.dataset.n != G.combo) {
      c.dataset.n = G.combo;
      c.innerHTML = 'x' + G.combo + '<small>combo</small><i></i>';
      c.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 160 });
    }
    c.lastElementChild.style.width = clamp(G.ct / 3.2, 0, 1) * 64 + 'px';
  }
  const b = $('#boss');
  b.hidden = !(G.boss && !G.boss.dead);
  if (!b.hidden) b.querySelector('i').style.width = (G.boss.hp / G.boss.max) * 100 + '%';
  const U = $('#use');
  U.hidden = !G.near || P.busy > 0;
  if (G.near) {
    const n = G.near;
    txt('#use b', n.n);
    txt('#use small', n.t);
    txt('#use i', n.c ? n.c.toLocaleString() : n.l || 'Take');
    U.className = G.pts < n.c ? 'no' : '';
  }
  const ar = $('#arrow');
  let mk = G.mark;
  if (mk) {
    const d = hypot(mk[0] - P.x, mk[1] - P.z);
    ar.hidden = d < 9;
    const F = W.step(P.x, P.z, F2);
    if (!hud.t || hud.t != mk[0] + mk[1] * 999 || hud.n++ > 20) {
      hud.t = mk[0] + mk[1] * 999;
      hud.n = 0;
      W.flow(mk[0], mk[1], F2);
    }
    const a = W.sees(P.x, P.z, mk[0], mk[1]) ? atan2(mk[0] - P.x, mk[1] - P.z) : atan2(F[0], F[1]);
    ar.firstElementChild.style.transform = `rotate(${wrap(P.yaw - a)}rad)`;
    ar.firstElementChild.style.transformOrigin = '11px 118px';
    txt(ar.lastElementChild, mk[2] + ', ' + Math.round(d) + ' m');
  } else ar.hidden = true;
  const S = 2.1;
  const t = TOWN;
  mc.setTransform(1, 0, 0, 1, 0, 0);
  mc.fillStyle = '#222b45';
  mc.fillRect(0, 0, 208, 208);
  mc.translate(104, 104);
  mc.rotate(P.yaw + PI);
  mc.scale(S, S);
  mc.translate(-P.x, -P.z);
  mc.drawImage(W.mini, t.x0, t.z0, t.w, t.h);
  const dot = (x, z, r, c) => {
    const dx = x - P.x;
    const dz = z - P.z;
    const l = hypot(dx, dz);
    const k = l > 44 ? 44 / l : 1;
    mc.fillStyle = c;
    mc.beginPath();
    mc.arc(P.x + dx * k, P.z + dz * k, r, 0, 7);
    mc.fill();
  };
  for (const e of ENT) {
    if (hypot(e.x - P.x, e.z - P.z) > 46) continue;
    const n = boards(e);
    dot(e.x, e.z, 2.3, n > 3 ? '#ffb45e' : n || (T * 4) % 1 < 0.5 ? '#ff5a2e' : '#ffffff');
  }
  for (const g of G.gates)
    if (!g.open) {
      mc.strokeStyle = g.buy ? '#8dffa6' : '#ff9a3c';
      mc.lineWidth = 2.2;
      mc.beginPath();
      mc.moveTo(...g.a);
      mc.lineTo(...g.b);
      mc.stroke();
    }
  for (const z of Z)
    if (!z.dead && hypot(z.x - P.x, z.z - P.z) < 46)
      dot(
        z.x,
        z.z,
        z.kind == 'loot' ? 2.8 : 1.7,
        z.kind == 'bride' ? '#dff' : z.kind == 'loot' ? '#ffd23c' : G.pw.frz > 0 ? '#8fd4ff' : '#e6321e',
      );
  for (const d of DROP) if (d.pw) dot(d.x, d.z, 2.8, rgb(PW[d.k].c));
  for (const q of G.shops) {
    const c =
      q.k == 'box'
        ? '#7fc8ff'
        : q.k == 'wall'
          ? '#8dffa6'
          : q.k == 'forge'
            ? '#58e8ff'
            : q.k == 'tree'
              ? '#b9d3ff'
              : G.perk[q.k]
                ? null
                : rgb(PK[q.k].c);
    if (!c) continue;
    const dx = q.x - P.x;
    const dz = q.z - P.z;
    const l = hypot(dx, dz);
    if (l > 44 && q.k != 'box' && q.k != 'forge') continue;
    const k = l > 42 ? 42 / l : 1;
    mc.save();
    mc.translate(P.x + dx * k, P.z + dz * k);
    mc.rotate(-P.yaw - PI);
    mc.fillStyle = c;
    mc.fillRect(-3.4, -3.4, 6.8, 6.8);
    mc.fillStyle = '#10162a';
    mc.font = '900 6.6px sans-serif';
    mc.textAlign = 'center';
    mc.textBaseline = 'middle';
    mc.fillText(
      { box: '?', wall: 'G', forge: 'F', tree: 'T', hp: 'H', rel: 'C', run: 'R', egg: '2' }[q.k],
      0,
      0.5,
    );
    mc.restore();
  }
  if (mk) dot(mk[0], mk[1], 3, '#ffd48a');
  mc.setTransform(1, 0, 0, 1, 104, 104);
  mc.fillStyle = '#fff';
  mc.strokeStyle = '#161d33';
  mc.lineWidth = 2;
  mc.beginPath();
  mc.moveTo(0, -11);
  mc.lineTo(8, 9);
  mc.lineTo(0, 5);
  mc.lineTo(-8, 9);
  mc.closePath();
  mc.fill();
  mc.stroke();
};
