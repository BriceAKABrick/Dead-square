// ALL TUNING LIVES HERE: guns, enemies, missions, power-ups, drinks, prices, shop and gate positions.
// dmg per pellet, rpm, spread, pellets, magazine, reload seconds, range
const GUNS = [
  {
    n: 'Deputy .38',
    d: 36,
    rpm: 230,
    sp: 0.012,
    p: 1,
    m: 12,
    rl: 1.25,
    rg: 45,
    cost: 0,
    say: 'Always loaded for you. Hits hard for its size.',
  },
  {
    n: 'Rattler SMG',
    d: 17,
    rpm: 1100,
    sp: 0.034,
    p: 1,
    m: 45,
    rl: 1.4,
    rg: 36,
    cost: 600,
    say: 'Sprays fast. Best up close.',
  },
  {
    n: 'Barn Door 12',
    d: 26,
    rpm: 82,
    sp: 0.085,
    p: 9,
    m: 7,
    rl: 1.9,
    rg: 20,
    cost: 1000,
    say: 'Clears a doorway in one pull.',
  },
  {
    n: 'Square Carbine',
    d: 46,
    rpm: 480,
    sp: 0.014,
    p: 1,
    m: 30,
    rl: 1.7,
    rg: 70,
    cost: 2200,
    say: 'Accurate all the way down Main.',
  },
  {
    n: 'Fairground LMG',
    d: 44,
    rpm: 650,
    sp: 0.03,
    p: 1,
    m: 90,
    rl: 3.2,
    rg: 60,
    cost: 4500,
    say: 'Ninety rounds before you stop.',
  },
  {
    n: 'Wooden Gun',
    d: 150,
    rpm: 150,
    sp: 0.01,
    p: 1,
    m: 14,
    rl: 1.6,
    rg: 40,
    cost: -1,
    say: 'Carved in the old jail. Arcs through a whole crowd.',
    arc: 1,
  },
];

const KINDS = {
  walk: { hp: 70, sp: 1.5, dmg: 14, s: 1, pay: 10 },
  run: { hp: 55, sp: 4.1, dmg: 12, s: 0.94, pay: 14 },
  brute: { hp: 520, sp: 1.9, dmg: 34, s: 1.34, pay: 60 },
  pop: { hp: 110, sp: 2.5, dmg: 0, s: 1.06, pay: 25 },
  bride: { hp: 7400, sp: 3.1, dmg: 23, s: 1.18, pay: 600 },
  loot: { hp: 240, sp: 5.1, dmg: 0, s: 1.04, pay: 80 },
};

const CALLS = [
  {
    n: 'Hold the square',
    at: [27, 20],
    pay: 400,
    t: 'The dead are pouring into the courthouse lawn. Put down 30 of them.',
  },
  {
    n: 'Main Street run',
    at: [58, 38],
    pay: 600,
    t: 'Five supply crates are scattered round the shops. Grab them all and get back to the courthouse steps.',
  },
  {
    n: 'Church bells',
    at: [37.5, 194],
    pay: 900,
    t: 'Three people are trapped downtown. Reach them, then lead them to the church on South Main.',
  },
  {
    n: 'The wooden gun',
    at: [59, 194],
    pay: 1200,
    t: 'Dillinger walked out of this jail in 1934, some say with a carved wooden gun. Hold the porch for 70 seconds and find it.',
  },
  {
    n: 'Here comes the bride',
    at: [-26, 0],
    pay: 2500,
    t: 'Couples once raced here to marry in a hurry. One bride never left. Finish her.',
  },
];

const crate = [
  [59.8, -50],
  [59.5, 46],
  [-14, 70.5],
  [-52.5, -30],
  [99.5, 2],
];

const folk = [
  [99, -34],
  [88, 64],
  [2, 119],
];

// Doorways the dead climb out of: metres between them, seconds an attack takes to land,
// and how much of a 100 health bar one ordinary hit takes in Rounds.
const ENTGAP = 26;
const SWING = 0.46;
const ROUNDHIT = 45;
// Rounds pace. A zombie rolls (round * 8 + up to 35): under JOG it shuffles, under SPRINT it jogs, above that it sprints.
const JOG = 40;
const SPRINT = 72;

const PW = {
  ins: { n: 'One Tap', t: 'Everything drops in one hit', c: [1, 0.22, 0.12], s: 22, w: 10 },
  dbl: { n: 'Double Pay', t: 'Every point counts twice', c: [1, 0.72, 0.18], s: 25, w: 10 },
  max: { n: 'Full Pockets', t: 'Ammo and bombs topped up', c: [0.4, 1, 0.35], w: 9 },
  bell: { n: 'Church Bell', t: 'It tolls for all of them', c: [0.75, 0.85, 1], w: 7 },
  frz: { n: 'Cold Snap', t: 'The dead freeze where they stand', c: [0.35, 0.75, 1], s: 11, w: 8 },
  box: { n: 'Clearance', t: 'Mystery box is 10 points', c: [1, 0.4, 0.9], s: 25, w: 5 },
  fix: { n: 'Barn Raising', t: 'Every doorway boarded back up', c: [1, 0.55, 0.2], w: 6 },
};

const PK = {
  hp: { n: 'Hard Cider', t: 'Twice the health', c: [1, 0.28, 0.2], cost: 1500, tune: [0, 4, 7, 12, 7, 12] },
  rel: {
    n: 'Quick Cocoa',
    t: 'Reload almost twice as fast',
    c: [0.95, 0.6, 0.25],
    cost: 1200,
    tune: [7, 7, 9, 7, 12, 11],
  },
  run: { n: 'Root Beer', t: 'Run and dash faster', c: [0.45, 1, 0.45], cost: 1000, tune: [0, 3, 5, 6, 5, 3] },
  egg: {
    n: 'Second Wind',
    t: 'Get back up once when you fall',
    c: [0.5, 0.75, 1],
    cost: 1500,
    tune: [12, 8, 5, 8, 12, 17],
  },
};

const RES = [1 / 0, 200, 49, 180, 270, 56];

const WALL = { 1: 1000, 2: 1100, 3: 1500 };

const FN = [
  "Sheriff's Last Word",
  'Diamondback',
  'Barn Burner',
  'Square Dealer',
  'Blue Ribbon',
  'Public Enemy',
];

const BOXAT = [
  [29.5, -36, PI / 2],
  [-27.5, 8, -PI / 2],
  [46, 63, PI],
  [-47, -62, 0],
];

const TANKS = [
  [38.4, -43],
  [38.3, 21],
  [-37.2, -21],
  [-37.2, 43],
  [1.2, -52],
  [-21, 52],
  [23, -52],
  [58, -22],
  [58, 43.4],
  [-56.5, -43],
  [44, 100],
  [42, 150],
  [-45, 110],
  [36, -100],
  [95, -41],
  [-85, 20],
];

// streets out of the square. buy: price of the timber gate in the middle, otherwise it stays shut
const GATES = [
  { n: 'North Main', a: [34, -77], b: [64, -77], buy: 750 },
  { n: 'West Joliet', a: [-61.5, 1.5], b: [-61.5, 24], buy: 750 },
  { n: 'South Main', a: [34.5, 79], b: [67, 79], buy: 1250 },
  { a: [-64, -77], b: [-39.5, -77] },
  { a: [-5, -76], b: [2, -76] },
  { a: [65, -75.5], b: [65, -64] },
  { a: [64.5, -26], b: [64.5, -15.5] },
  { a: [66.5, 56], b: [66.5, 80] },
  { a: [-68, 77], b: [-40, 77] },
];

const forgeCost = 5000;
