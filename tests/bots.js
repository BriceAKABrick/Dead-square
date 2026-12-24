// Bots that play the game inside the page. They drive it through window.DS (see src/game/main.js).
// Returned text/objects are summaries: won, kills, round reached, points, what was bought.
module.exports = {
  // missions: arg = [missionId or 'r', ownedGuns, gunLevel]
  mission: a => {
    const [id, own, lv, seed] = a;
    DS.stop = true;
    Object.assign(DS.sv, { own, lv: own.length ? [0, 1, 2, 3, 4, 5].map(() => lv) : [], auto: true });
    DS.begin(id);
    const P = DS.P,
      F = new Uint16Array(W.NC);
    let t = 0,
      minhp = 100,
      mk = '',
      stuck = 0,
      maxz = 0,
      ms = performance.now();
    while (DS.mode == 'play' && t < 600) {
      const G = DS.G;
      let n = null,
        b = 1e9;
      for (const z of DS.Z)
        if (!z.dead) {
          const d = Math.hypot(z.x - P.x, z.z - P.z);
          if (d < b && W.sees(P.x, P.z, z.x, z.z)) {
            b = d;
            n = z;
          }
        }
      maxz = Math.max(maxz, DS.Z.length);
      let yaw = n && b < 30 ? Math.atan2(n.x - P.x, n.z - P.z) : P.yaw,
        m = [0, 0];
      if (G.mark && G.id != 4) {
        const k = G.mark[0] + ',' + G.mark[1];
        if (k != mk) {
          mk = k;
          W.flow(G.mark[0], G.mark[1], F);
        }
        if (Math.hypot(G.mark[0] - P.x, G.mark[1] - P.z) > 1) m = W.step(P.x, P.z, F);
        if (!(n && b < 14)) yaw = Math.atan2(m[0], m[1]);
      }
      if (n && b < 4.5 && G.id != 3) {
        const l = b || 1;
        m = [
          m[0] * 0.5 + (P.x - n.x) / l + ((P.z - n.z) / l) * 0.6,
          m[1] * 0.5 + (P.z - n.z) / l - ((P.x - n.x) / l) * 0.6,
        ];
      }
      let dy = yaw - P.yaw;
      while (dy > Math.PI) dy -= 6.2832;
      while (dy < -Math.PI) dy += 6.2832;
      P.yaw += Math.max(-0.12, Math.min(0.12, dy));
      P.pitch += (-0.03 - P.pitch) * 0.1;
      const l = Math.hypot(...m) || 1,
        mx = m[0] / l,
        mz = m[1] / l,
        s = Math.sin(P.yaw),
        c = Math.cos(P.yaw),
        on = Math.hypot(...m) > 0.05;
      DS.joy.x = on ? -c * mx + s * mz : 0;
      DS.joy.y = on ? -(s * mx + c * mz) : 0;
      DS.simcam();
      DS.update(1 / 30);
      t += 1 / 30;
      minhp = Math.min(minhp, P.hp);
    }
    const G = DS.G;
    return [
      id,
      't=' + t.toFixed(0),
      'won=' + !!G.won,
      'kills=' + G.kills,
      'cash=' + G.cash,
      'round=' + G.round,
      'minhp=' + minhp.toFixed(0),
      'maxz=' + maxz,
      'pos=' + P.x.toFixed(0) + ',' + P.z.toFixed(0),
      'ms/step=' + ((performance.now() - ms) / t / 30).toFixed(2),
    ].join(' ');
  },
  // rounds with shopping: arg = [seconds, godMode]
  rounds: a => {
    const [secs, god] = a;
    DS.stop = true;
    Object.assign(DS.sv, { own: [0], lv: [0, 0, 0, 0, 0, 0], auto: true });
    DS.begin('r');
    const P = DS.P,
      F = new Uint16Array(W.NC),
      log = [],
      pws = {};
    let t = 0,
      mk = '',
      ms = performance.now(),
      maxd = 0,
      stuckT = 0,
      lx = 0,
      lz = 0,
      maxz = 0,
      lastR = 0,
      rt = 0;
    const og = DS.G;
    const want = () => {
      const G = DS.G,
        S = k => G.shops.find(s => s.k == k),
        W1 = g => G.shops.find(s => s.k == 'wall' && s.g == g),
        gt = i => G.gates[i];
      const box = S('box');
      if (box.st == 'offer') return { s: box, c: 0 };
      const L = [
        [W1(1), 1000, !G.own.includes(1) && G.own.length < 2],
        [S('hp'), 1500, !G.perk.hp],
        [box, 950, G.own.length < 3 && box.st == 'idle'],
        [S('rel'), 1200, !G.perk.rel],
        [gt(2), 1250, !gt(2).open],
        [S('forge'), 5000, gt(2).open && !G.forged[P.gun] && P.gun > 0],
        [S('run'), 1000, !G.perk.run],
        [S('egg'), 1500, !G.perk.egg],
        [S('tree'), 1000, !(S('tree').t > 0) && !(S('tree').cd > 0) && G.round > 5],
        [gt(0), 750, !gt(0).open],
        [W1(3), 1500, gt(0).open && !G.own.includes(3) && G.own.length < 3],
        [gt(1), 750, !gt(1).open],
      ];
      for (const g of G.own) if (g && P.res[g] < 20 && W1(g)) return { s: W1(g), c: 750 };
      for (const [s, c, ok] of L)
        if (ok) return G.pts >= c ? { s: s.c ? { x: s.c[0], z: s.c[1] } : s, c } : null;
      return null;
    };
    while (DS.mode == 'play' && t < secs) {
      const G = DS.G;
      if (god) {
        P.hp = P.max;
      }
      if (G.round != lastR) {
        log.push('R' + G.round + '@' + t.toFixed(0) + 's pts' + G.pts);
        lastR = G.round;
      }
      let n = null,
        b = 1e9;
      for (const z of DS.Z)
        if (!z.dead) {
          const d = Math.hypot(z.x - P.x, z.z - P.z);
          if (d < b && W.sees(P.x, P.z, z.x, z.z)) {
            b = d;
            n = z;
          }
        }
      maxz = Math.max(maxz, DS.Z.length);
      const dr = DS.DROP.find(d => d.pw),
        w = dr || want(),
        T = dr ? dr : w && w.s;
      let yaw = n && b < 30 ? Math.atan2(n.x - P.x, n.z - P.z) : P.yaw,
        m = [0, 0];
      if (T) {
        const k = T.x.toFixed(1) + ',' + T.z.toFixed(1);
        if (k != mk || t % 2 < 0.034) {
          mk = k;
          W.flow(T.x, T.z, F);
        }
        const d = Math.hypot(T.x - P.x, T.z - P.z);
        if (d > 1.2) {
          m = d < 4 ? [(T.x - P.x) / d, (T.z - P.z) / d] : W.step(P.x, P.z, F);
        }
        if (!(n && b < 14)) yaw = Math.atan2(m[0], m[1]);
      }
      if (n && b < 4.2) {
        const l = b || 1;
        m = [
          m[0] * 0.6 + (P.x - n.x) / l + ((P.z - n.z) / l) * 0.6,
          m[1] * 0.6 + (P.z - n.z) / l - ((P.x - n.x) / l) * 0.6,
        ];
        if (b < 1.7 && Math.random() < 0.2) DS.dodge();
      }
      if (!T && !n) {
        m = W.step(P.x, P.z, (W.flow(27, 20, F), F));
        mk = '';
      }
      const nr = G.near;
      if (nr && w && !dr && nr.c <= G.pts) {
        log.push(nr.n + ' ' + nr.c);
        DS.use();
      }
      let dy = yaw - P.yaw;
      while (dy > Math.PI) dy -= 6.2832;
      while (dy < -Math.PI) dy += 6.2832;
      P.yaw += Math.max(-0.14, Math.min(0.14, dy));
      P.pitch += (-0.03 - P.pitch) * 0.1;
      const l = Math.hypot(...m) || 1,
        mx = m[0] / l,
        mz = m[1] / l,
        s = Math.sin(P.yaw),
        c = Math.cos(P.yaw),
        on = Math.hypot(...m) > 0.05;
      DS.joy.x = on ? -c * mx + s * mz : 0;
      DS.joy.y = on ? -(s * mx + c * mz) : 0;
      DS.simcam();
      const h0 = G.pw.ins + '|' + G.pw.dbl;
      const k0 = G.lastPw;
      DS.update(1 / 30);
      if (G.lastPw != k0) pws[G.lastPw] = (pws[G.lastPw] || 0) + 1;
      t += 1 / 30;
      if (!isFinite(P.x) || !isFinite(G.pts)) {
        log.push('NAN');
        break;
      }
    }
    const G = og;
    return {
      t: t | 0,
      round: G.round,
      kills: G.kills,
      heads: G.heads,
      pts: G.pts,
      own: G.own,
      forged: G.forged,
      perk: Object.keys(G.perk),
      gates: G.gates.map(g => g.open),
      pws,
      maxz,
      ms: ((performance.now() - ms) / t / 30).toFixed(2),
      log: log.join(' | '),
    };
  },
};
