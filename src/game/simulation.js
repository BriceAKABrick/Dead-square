// update(dt): one step of the whole game. Movement, zombie AI, pickups.

const update = dt => {
  T += dt;
  flash = max(0, flash - dt * 14);
  shake = max(0, shake - dt * 1.6);
  hitT -= dt;
  killT -= dt;
  P.bl = max(0, (P.bl || 0) - dt * 3.4);
  P.up = max(0, (P.up || 0) - dt);
  P.dcd -= dt;
  G.pop = max(0, (G.pop || 0) - dt * 5);
  if (say.t > 0 && (say.t -= dt) <= 0) $('#say').style.opacity = 0;
  if (G.over) {
    G.end -= dt;
    if (G.end <= 0) return finish();
  } else {
    mission(dt);
    arcade(dt);
  }
  if (G.over && mode != 'play') return;
  P.cool -= dt;
  P.safe -= dt;
  P.hurt += dt;
  P.rec = max(0, P.rec - dt * 9);
  if (P.dead) P.dead += dt;
  if (P.hurt > 4.5 && !P.dead) P.hp = min(P.max, P.hp + dt * 22);
  if (P.rel > 0 && (P.rel -= dt) <= 0) {
    const m = stat(P.gun).m;
    const n = min(m - P.mag[P.gun], P.res[P.gun]);
    P.mag[P.gun] += n;
    P.res[P.gun] -= n;
    SND.load();
  }
  if ((G.ct -= dt) <= 0) G.combo = 0;
  let mx = joy.x + (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft'));
  let my = joy.y + (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
  const ml = hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  if (P.dead) mx = my = 0;
  const sp = (my > 0.2 ? 4.2 : 5.9) * P.sp;
  const s = sin(P.yaw);
  const c = cos(P.yaw);
  const tx = (-c * mx - s * my) * sp;
  const tz = (s * mx - c * my) * sp;
  const k = min(1, dt * 11);
  P.vx += (tx - P.vx) * k;
  P.vz += (tz - P.vz) * k;
  if (P.dash > 0) {
    P.dash -= dt;
    P.vx = P.dx * 14.5;
    P.vz = P.dz * 14.5;
    for (const z of Z)
      if (!z.dead && !z.dn && z.up > 0.6 && z.kind != 'loot' && hypot(z.x - P.x, z.z - P.z) < 1.25) {
        knock(z, 35 * G.hard);
        play('thud', 0.9, 0.9);
        shake = min(0.4, shake + 0.12);
      }
    if (R() < 0.8) puff(P.x, 0.1, P.z, 2, [0.85, 0.89, 0.95], 2, 0.06, 0.1, 5);
  }
  P.x += P.vx * dt;
  P.z += P.vz * dt;
  W.push(P, 0.42);
  P.mv = min(7, hypot(P.vx, P.vz));
  const ph0 = floor(P.ph / PI);
  P.ph += P.mv * dt * 2.1;
  if (floor(P.ph / PI) != ph0 && P.mv > 1.5 && !(P.dash > 0)) SND.step();
  P.fwd = -my;
  P.str = mx;
  // aim assist and automatic fire
  const g = GUNS[P.gun];
  const L = lock(g.rg);
  P.lock = L;
  if (L && !P.dead) {
    const a = wrap(atan2(L.z.x - cam.x, L.z.z - cam.z) - P.yaw);
    P.yaw += clamp(a, -1, 1) * dt * 2.4 * (touch.fire || sv.auto ? 1 : 0.4);
    if (L.d < 8.5) {
      const y = ht(L.z)[0];
      const q = Math.atan2(y - cam.y, L.d) - P.pitch;
      if (abs(q) > 0.12) P.pitch = clamp(P.pitch + clamp(q, -0.5, 0.5) * dt * 3, -0.6, 0.5);
    }
  }
  if (!P.dead && !G.over && (touch.fire || keys.has(' ') || (sv.auto && L && L.d > 0))) shoot(L);
  if ((G.fl = (G.fl || 0) - dt) <= 0) {
    G.fl = 0.3;
    W.flow(P.x, P.z);
  }
  // zombies
  for (const z of Z) {
    z.t += dt;
    z.hit -= dt;
    if (z.dead) {
      z.dead += dt;
      continue;
    }
    if (z.up < 1) {
      z.up = min(1, z.up + dt * 1.3);
      continue;
    }
    if (z.dn > 0) {
      z.dn += dt;
      const k = max(0, 1 - z.dn * 2.2);
      z.x += z.kx * k * dt;
      z.z += z.kz * k * dt;
      W.push(z, 0.38);
      if (z.dn > 1.75) z.dn = 0;
      continue;
    }
    if (G.pw.frz > 0) {
      if (z.kind != 'bride') {
        z.mv = 0;
        continue;
      }
    }
    z.atk -= dt;
    if (z.en) {
      enter(z, dt);
      continue;
    }
    z.sg = max(0, (z.sg || 0) - dt);
    if (z.kind == 'loot') {
      z.life -= dt;
      if (R() < dt * 3) SND.jingle([z.x, z.z]);
      if (z.life < 0) {
        z.dead = 9;
        puff(z.x, 1, z.z, 30, [0.9, 0.92, 1], 5, 0.12, 0.3);
        feed('Bad Santa got away', 'r');
        continue;
      }
      const F = W.D;
      const n = W.id(z.x, z.z);
      let v = -1;
      let tx = 0;
      let tz = 0;
      const i = n % W.NX;
      const c0 = [1, -1, W.NX, -W.NX, W.NX + 1, W.NX - 1, -W.NX + 1, -W.NX - 1];
      if (!((z.th = (z.th || 0) - dt) > 0)) {
        z.th = 0.25;
        for (const q of c0) {
          const m = n + q;
          if (m < 0 || m >= W.NC || W.blk[m] || F[m] == 65535) continue;
          const s2 = F[m] + R(2.5);
          if (s2 > v) {
            v = s2;
            const c = W.cell(m);
            tx = c[0] - z.x;
            tz = c[1] - z.z;
          }
        }
        const l = hypot(tx, tz) || 1;
        z.fx = tx / l;
        z.fz = tz / l;
      }
      const far = hypot(z.x - P.x, z.z - P.z) > 26 ? 0 : 1;
      const sp = z.sp * (z.hit > 0 ? 0.6 : 1) * far;
      z.x += (z.fx || 0) * sp * dt;
      z.z += (z.fz || 0) * sp * dt;
      W.push(z, 0.4);
      z.mv = sp;
      z.ph += max(sp, 0.3) * dt * 2.4;
      z.yaw +=
        clamp(wrap((far ? atan2(z.fx, z.fz) : atan2(P.x - z.x, P.z - z.z)) - z.yaw), -1, 1) * min(1, dt * 10);
      continue;
    }
    let dx = P.x - z.x;
    let dz = P.z - z.z;
    const d = hypot(dx, dz);
    if (z.kind != 'bride' && !(G.pw.frz > 0) && (z.ut = (z.ut ?? 8) - dt) <= 0) {
      if (d > 3.6 && hypot(z.x - (z.ux ?? 1e9), z.z - z.uz) < 1) z.lost = 1;
      z.ut = 7;
      z.ux = z.x;
      z.uz = z.z;
    }
    if ((d > 60 || z.lost) && z.kind != 'bride') {
      z.dead = 99;
      if (G.rounds) G.left++;
      continue;
    }
    if (R() < dt * 0.09 && d < 30) SND.groan(z);
    if (z.kind == 'run') {
      z.lc -= dt;
      if (z.lc < 0 && d > 3.2 && d < 7 && z.see) {
        z.lc = R(2.5, 5);
        z.lp = 0.5;
        SND.snarl(z);
      }
      if (z.lp > 0) {
        z.lp -= dt;
        z.hop = max(0, sin(((0.5 - z.lp) / 0.5) * PI)) * 0.55;
      } else z.hop = 0;
    }
    let sp =
      z.sp * (z.hit > 0 ? 0.55 : 1) * (z.sg > 0 ? 0.3 : 1) * (z.lp > 0 ? 2.3 : 1) * (G.pw.frz > 0 ? 0.35 : 1);
    let dir = [dx / d, dz / d];
    if (z.kind == 'bride') {
      z.cd = (z.cd ?? 6) - dt;
      if (z.cd < 0) {
        z.cd = 8.5;
        z.cast = 1.7;
        SND.scream();
        shake = 0.3;
        // her scream bursts the nearest doorways open
        const by = [...ENT].sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z));
        by.slice(0, 3).forEach(blowOpen);
        for (let i = 0; i < 4 + G.tier; i++) spawn(R() < 0.5 ? 'run' : 'walk');
      }
      if (z.cast > 0) {
        z.cast -= dt;
        sp = 0;
      } else if (z.cd < 4 && z.cd > 2.6) sp *= 2.5;
    }
    if (d > 9 || !((z.stuck += dt) % 0.4 < 0.3 || z.see)) {
      dir = W.step(z.x, z.z);
      z.see = 0;
    } else z.see = W.sees(z.x, z.z, P.x, P.z);
    if (d <= 9 && !z.see) dir = W.step(z.x, z.z);
    const near = 1.05 + 0.35 * z.K.s;
    // think: close in, wind up, swing. Fast ones start the swing on the run and carry on through it.
    const quick = z.kind == 'run' || z.gait > 0;
    if (d < near + (quick ? 0.75 : 0.25) && z.atk <= 0 && !(z.sg > 0) && !P.dead && z.see) {
      z.atk = quick ? 1.0 : 1.25;
      z.sw = SWING;
      z.am = R(4) | 0;
      if (R() < 0.6) SND.snarl(z);
    }
    if (z.sw > 0 && (z.sw -= dt) <= 0) {
      if (z.kind == 'pop') {
        hurtZ(z, 1e6, 0, [0, 0]);
      } else if (hypot(P.x - z.x, P.z - z.z) < near + 0.5) {
        hurtP(hitDmg(z), z.x, z.z);
        // a second swing follows quickly if you stay put
        if (R() < 0.45) z.atk = 0.35;
      }
    }
    if (d < near) sp = 0;
    else if (z.sw > 0 && !quick) sp *= 0.35;
    if (P.dead) sp *= 0.35;
    // breath on your neck: a warning snarl from anything close behind you
    if (d < 4.2 && T > (P.warn || 0) && !P.dead && abs(wrap(atan2(-dx, -dz) - P.yaw)) > 2) {
      P.warn = T + 2.4;
      SND.snarl(z);
    }
    // they turn at a set rate instead of snapping round, so a crowd strings out into a train you can lead
    const want = atan2(sp ? dir[0] : dx, sp ? dir[1] : dz);
    z.yaw += clamp(wrap(want - z.yaw), -1, 1) * min(1, dt * (quick ? 5 : 3.6) * (d < 3 ? 1.6 : 1));
    const steer = quick && z.see ? 0.6 : 0.3;
    const fx = dir[0] * (1 - steer) + sin(z.yaw) * steer;
    const fz = dir[1] * (1 - steer) + cos(z.yaw) * steer;
    const fl = max(0.5, hypot(fx, fz));
    dir = [fx / fl, fz / fl];
    let ax = dir[0] * sp;
    let az = dir[1] * sp;
    for (const o of Z)
      if (o !== z && !o.dead && !o.en) {
        const ex = z.x - o.x;
        const ez = z.z - o.z;
        const q = ex * ex + ez * ez;
        const m = 0.42 * (z.K.s + o.K.s);
        if (q < m * m && q > 1e-6) {
          const l = Math.sqrt(q);
          ax += (ex / l) * (m - l) * 5;
          az += (ez / l) * (m - l) * 5;
        }
      }
    z.x += ax * dt;
    z.z += az * dt;
    W.push(z, 0.38 * min(z.K.s, 1.2));
    z.ph += max(sp, 0.3) * dt * (2.5 / z.K.s);
    z.mv = sp;
  }
  Z = Z.filter(z => z.dead < 2.6);
  for (const a of ALLY) {
    a.mv = 0;
    if (a.on && !a.safe) {
      const d = hypot(P.x - a.x, P.z - a.z);
      if (d > 3) {
        const q = W.step(a.x, a.z);
        const sp = d > 7 ? 6.2 : 4.8;
        a.x += q[0] * sp * dt;
        a.z += q[1] * sp * dt;
        a.yaw = atan2(q[0], q[1]);
        a.mv = sp;
        a.ph += sp * dt * 2.1;
      }
      for (const o of ALLY)
        if (o !== a) {
          const ex = a.x - o.x;
          const ez = a.z - o.z;
          const l = hypot(ex, ez) || 1;
          if (l < 0.9) {
            a.x += (ex / l) * dt * 2;
            a.z += (ez / l) * dt * 2;
          }
        }
      W.push(a, 0.35);
    }
  }
  for (const n of NADE) {
    n.t -= dt;
    n.vy -= 9.8 * dt;
    n.x += n.vx * dt;
    n.z += n.vz * dt;
    n.y += n.vy * dt;
    if (n.y < 0.12) {
      n.y = 0.12;
      n.vy *= -0.35;
      n.vx *= 0.5;
      n.vz *= 0.5;
    }
    const o = { x: n.x, z: n.z };
    W.push(o, 0.15);
    n.x = o.x;
    n.z = o.z;
    if (n.t <= 0) boom(n.x, n.z, 6.2, 260 * (G.rounds ? 1 + G.round * 0.12 : G.hard), 0);
  }
  NADE = NADE.filter(n => n.t > 0);
  for (const d of DROP) {
    d.t -= dt;
    if (d.pw) d.a += dt;
    if (hypot(d.x - P.x, d.z - P.z) < (d.pw ? 1.7 : 1.4) && !P.dead) {
      d.t = 0;
      if (d.pw) {
        grant(d.k, d.x, d.z);
        continue;
      }
      SND.get();
      float(d.k == 'med' ? '+50 health' : '+1 bomb', d.x, 1.4, d.z, 'kill');
      if (d.k == 'med') P.hp = min(P.max, P.hp + 50);
      else P.nades = min(5, P.nades + 1);
    }
  }
  DROP = DROP.filter(d => d.t > 0);
  fxStep(dt);
};

const fxStep = dt => {
  for (const f of FX) {
    f.l -= dt;
    f.vy -= f.g * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.z += f.vz * dt;
    if (f.y < 0.04) {
      f.y = 0.04;
      f.vx *= 0.6;
      f.vz *= 0.6;
      f.vy = 0;
    }
  }
  FX = FX.filter(f => f.l > 0);
  for (const b of BEAMS) b.t -= dt;
  BEAMS = BEAMS.filter(b => b.t > 0);
};
