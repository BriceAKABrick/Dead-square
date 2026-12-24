// Main menu, settings, pause and result cards.

let tab = 'calls';

let sel = 0;

const open = i => i == 0 || sv.done[i - 1] > 0 || sv.done[i] > 0;

const menu = t => {
  mode = 'menu';
  G = null;
  setGates(false);
  DEC.length = 0;
  Z = [];
  ALLY = [];
  DROP = [];
  NADE = [];
  FX = [];
  BEAMS = [];
  $('#hud').hidden = $('#card').hidden = true;
  $('#menu').hidden = false;
  tab = t || tab;
  const n = sv.done.findIndex((d, i) => !d);
  sel = n < 0 ? sel : n;
  draw();
};

const draw = () => {
  $('#tabs span').textContent = '$' + sv.cash;
  for (const b of document.querySelectorAll('#tabs button'))
    b.setAttribute('aria-selected', b.dataset.t == tab);
  const B = $('#body');
  if (tab == 'calls') {
    const c = CALLS[sel];
    const ok = open(sel);
    const x0 = -66;
    const z0 = -78;
    const w = 160;
    const h = 300;
    B.innerHTML = `<div class="calls"><div class="m"><canvas width="${w * 3}" height="${h * 3}"></canvas>${CALLS.map((q, i) => `<button class="pin ${sv.done[i] ? 'done' : ''} ${open(i) ? '' : 'lock'} ${i == sel ? 'sel' : ''}" data-i="${i}" aria-label="${q.n}" style="left:${((q.at[0] + (i == 2 ? -14 : i == 3 ? 12 : 0) - x0) / w) * 100}%;top:${((q.at[1] - z0) / h) * 100}%"><i>${i + 1}</i></button>`).join('')}</div><div><h2>${c.n}</h2><p>${ok ? c.t : 'Finish call ' + sel + ' to unlock this one.'}</p><p>Pay: $${Math.round(c.pay * (1 + 0.35 * sv.done[sel]))}${sv.done[sel] ? `. Answered ${sv.done[sel]}x, so they come back tougher.` : ''}</p><button class="go" id="go" ${ok ? '' : 'disabled'}>Answer call</button><div id="credit">Map traced from © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></div></div></div>`;
    B.querySelector('canvas')
      .getContext('2d')
      .drawImage(W.mini, (x0 - TOWN.x0) * 2, (z0 - TOWN.z0) * 2, w * 2, h * 2, 0, 0, w * 3, h * 3);
    for (const b of B.querySelectorAll('.pin'))
      b.onclick = () => {
        sel = +b.dataset.i;
        draw();
      };
    $('#go').onclick = () => {
      audio();
      begin(sel);
    };
  } else if (tab == 'rounds') {
    const li = (c, h, t) => `<li><i style="background:${rgb(c)}"></i><b>${h}</b> ${t}</li>`;
    B.innerHTML = `<div class="rounds"><p>Endless rounds, sealed inside the courthouse square. Start with the Deputy .38 and 500 points. Best round: <b>${sv.best || 'none yet'}</b></p><button class="go" id="go">Start round 1</button><h3>Spend points on</h3><ul>${li([0.4, 0.7, 1], 'Mystery box.', '950. Moves around. Follow the blue beam.')}${li([0.35, 1, 0.6], 'Wall guns and gates.', 'Buy guns and ammo, open the streets.')}${Object.values(
      PK,
    )
      .map(p => li(p.c, p.n + '.', p.t + ', ' + p.cost + '.'))
      .join(
        '',
      )}${li([0.3, 0.9, 1], 'The forge.', 'At the old jail on South Main. 5000.')}</ul><h3>Grab when they drop</h3><ul>${Object.values(
      PW,
    )
      .map(p => li(p.c, p.n + '.', p.t + '.'))
      .join('')}</ul></div>`;
    $('#go').onclick = () => {
      audio();
      begin('r');
    };
  } else if (tab == 'guns') {
    B.innerHTML = GUNS.map((g, i) => {
      const o = sv.own.includes(i);
      const L = sv.lv[i];
      const c = o ? upCost(i) : g.cost;
      const mx = o && L >= 5;
      return `<div class="gun"><b>${g.n}</b><small>${g.say}${o ? `<span class="lv">${[0, 1, 2, 3, 4].map(k => `<i class="${k < L ? 'f' : ''}"></i>`).join('')}</span>` : ''}</small><button data-i="${i}" ${mx || c < 0 || sv.cash < c ? 'disabled' : ''}>${mx ? 'Maxed' : c < 0 ? 'Answer<br>call 4' : (o ? 'Upgrade' : 'Buy') + '<br>$' + c}</button></div>`;
    }).join('');
    for (const b of B.querySelectorAll('button'))
      b.onclick = () => {
        audio();
        const i = +b.dataset.i;
        if (sv.own.includes(i)) {
          sv.cash -= upCost(i);
          sv.lv[i]++;
        } else {
          sv.cash -= GUNS[i].cost;
          sv.own.push(i);
        }
        SND.get();
        save();
        const y = B.scrollTop;
        draw();
        B.scrollTop = y;
      };
  } else settings(B);
};

const setQ = () => {
  GL.q = sv.gfx == 3 ? 2 : sv.gfx;
  GL.scale = 1;
};

const settings = B => {
  B.innerHTML = `<label class="opt">Look speed<input id="s1" type="range" min=".4" max="2.2" step=".1" value="${sv.sens}"></label><div class="opt">Graphics<span class="seg" id="s0">${['Low', 'Medium', 'High', 'Auto'].map((n, i) => `<button data-g="${i}" aria-pressed="${sv.gfx == i}">${n}</button>`).join('')}</span></div><label class="opt">Fire automatically<input id="s2" type="checkbox" ${sv.auto ? 'checked' : ''}></label><label class="opt">Sound<input id="s3" type="checkbox" ${sv.sound ? 'checked' : ''}></label><p style="font-weight:500">On a computer: WASD to move, drag to aim and fire, Shift dash, R reload, G bomb, Q swap, E buy, P pause.</p>`;
  for (const b of B.querySelectorAll('#s0 button'))
    b.onclick = () => {
      sv.gfx = +b.dataset.g;
      setQ();
      save();
      for (const c of b.parentNode.children) c.setAttribute('aria-pressed', c == b);
    };
  B.querySelector('#s1').oninput = e => {
    sv.sens = +e.target.value;
    save();
  };
  B.querySelector('#s2').onchange = e => {
    sv.auto = e.target.checked;
    save();
  };
  B.querySelector('#s3').onchange = e => {
    sv.sound = e.target.checked;
    if (master) master.gain.value = sv.sound ? 0.7 : 0;
    save();
  };
};

for (const b of document.querySelectorAll('#tabs button'))
  b.onclick = () => {
    tab = b.dataset.t;
    draw();
  };

const card = (h, html, bt) => {
  const c = $('#card');
  c.hidden = false;
  const d = c.firstElementChild;
  d.innerHTML = `<h2>${h}</h2>${html}`;
  bt.forEach(([t, f], i) => {
    const b = document.createElement('button');
    b.textContent = t;
    b.className = i ? 'alt' : 'go';
    b.onclick = f;
    d.append(b);
  });
};

const pause = () => {
  mode = 'pause';
  keys.clear();
  touch.fire = false;
  touch.move = touch.look = touch.fp = null;
  joy.x = joy.y = 0;
  card('Paused', '<div id="po"></div>', [
    [
      'Keep going',
      () => {
        $('#card').hidden = true;
        mode = 'play';
        last = 0;
      },
    ],
    [
      'Leave the fight',
      () => {
        if (G.cash) {
          sv.cash += G.cash;
          save();
        }
        menu('calls');
      },
    ],
  ]);
  settings($('#po'));
};
