// Plays the real game in a headless browser and fails if anything breaks.
// Run: npm test            (add --shots to save screenshots to tests/shots/)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const bots = require('./bots');

const GAME = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.argv.includes('--shots');
const fails = [];
const check = (ok, label) => {
  console.log((ok ? 'ok    ' : 'FAIL  ') + label);
  if (!ok) fails.push(label);
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || String(e)));
  await page.route('**/fonts.googleapis.com/**', r => r.abort());
  await page.goto(GAME);
  await page.waitForFunction('window.DS && DS.mode == "menu"', null, { timeout: 60000 });
  await page.evaluate('DS.stop = true; 0');
  check(true, 'game loads to the menu');

  const missing = await page.evaluate(async () => {
    DS.audio();
    await new Promise(r => setTimeout(r, 2500));
    return Object.keys(SOUNDS).filter(k => !DS.BUF[k]);
  });
  check(!missing.length, 'all sounds decode ' + missing);

  // In Rounds the square must be sealed until a gate is bought.
  const sealed = await page.evaluate(() => {
    DS.begin('r');
    W.flow(27, 20);
    const shut = W.D[W.id(59, 186)] == 65535;
    DS.openGate(DS.G.gates.find(g => g.n == 'South Main'));
    W.flow(27, 20);
    return [shut, W.D[W.id(59, 186)] != 65535];
  });
  check(sealed[0], 'square is sealed at the start of Rounds');
  check(sealed[1], 'buying South Main opens the way to the jail');

  // Zombies must come from the boarded doorways, all get out, and never stay stuck in one.
  const door = await page.evaluate(() => {
    DS.sv.auto = false;
    DS.begin('r');
    DS.G.wait = 1e9;
    DS.P.safe = 1e9;
    const E = DS.ENT;
    const reachable = E.filter(e => W.D[W.id(e.fx, e.fz)] != 65535).length;
    const z = [];
    for (let i = 0; i < 16; i++) z.push(DS.spawn(['walk', 'run', 'brute', 'pop'][i % 4]));
    const inside = z.every(q => q && q.en);
    for (let i = 0; i < 45 * 30; i++) {
      DS.P.safe = 9;
      DS.simcam();
      DS.update(1 / 30);
    }
    const stuck = z.filter(q => !q.dead && q.en).length;
    const e = E.find(q => DS.boards(q) == 0);
    DS.P.x = e.fx;
    DS.P.z = e.fz;
    for (const q of z) q.dead = 9;
    for (let i = 0; i < 3; i++) DS.update(1 / 30);
    const offered = !!(DS.G.near && DS.G.near.e);
    DS.use();
    for (let i = 0; i < 180; i++) DS.update(1 / 30);
    return { reachable, inside, stuck, offered, fixed: DS.boards(e) };
  });
  check(door.reachable >= 7, door.reachable + ' doorways inside the sealed square');
  check(door.inside, 'zombies spawn inside doorways');
  check(!door.stuck, 'every zombie tears its way out');
  check(door.offered && door.fixed == 6, 'a broken doorway can be boarded up again');

  for (const [id, own, lv] of [
    [0, [0], 0],
    [1, [0, 1], 0],
    [2, [0, 1], 1],
    [3, [0, 2], 2],
    [4, [0, 3], 2],
  ]) {
    const r = await page.evaluate(bots.mission, [id, own, lv, 1]);
    check(/won=true/.test(r), 'mission ' + (id + 1) + ': ' + r);
  }
  const r = await page.evaluate(bots.rounds, [420, 1]);
  check(r.round >= 4, `rounds: reached ${r.round}, ${r.kills} kills, drinks ${r.perk}, guns ${r.own}`);

  if (SHOTS) {
    fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
    const shot = async (name, code) => {
      await page.evaluate(`(() => { ${code} })()`);
      await page.screenshot({ path: path.join(__dirname, 'shots', name + '.png') });
    };
    await shot('menu', 'DS.menu("calls"); DS.tick(.02)');
    await shot(
      'mission',
      'DS.begin(0); for (let i = 0; i < 90; i++) { DS.simcam(); DS.update(.033) } DS.tick(.016)',
    );
    await shot(
      'rounds',
      'DS.begin("r"); for (let i = 0; i < 200; i++) { DS.P.safe = 9; DS.simcam(); DS.update(.033) } DS.tick(.016)',
    );
  }
  const gl = await page.evaluate('DS.menu(); DS.tick(.02); GL.gl.getError()');
  check(gl === 0, 'renderer reports no errors');
  check(!errors.length, 'no script errors ' + errors.join('\n'));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} failed` : '\nAll good');
  process.exit(fails.length ? 1 : 0);
})();
