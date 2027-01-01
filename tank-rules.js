// The rules of the aquarium: what exists, what it costs, how time, levels, water and age work, and how a tank is saved. Nothing here touches the page.
import { mix } from './art-core.js';
import { VARIETY } from './art-fish.js';
import { BACKDROPS, FLOATS, plantOf, SCALES, SHAPES } from './art-plants.js';
import { FAMILIES, FISH, isBetta, stock, STRAINS } from './fish-facts.js';

export const HOUR = 36e5, DAY = 24 * HOUR, YEAR = 365.25 * DAY;
// Playtest is a separate set of tanks for trying things out: free, unlocked, and each feeding is a full day of growth. boot.js decides.
export const TEST = 'playtest' in document.documentElement.dataset;
export const KEY = TEST ? 'aquarium-test' : 'aquarium';
const own = Object.hasOwn;

/* ---------- what you can put in ---------- */
// [name, price, level]
const list = rows => Object.fromEntries(Object.entries(rows).map(([k, [name, price, level]]) => [k, { name, price, level }]));
export const PLANTS = list({
  grass: ['Hairgrass', 3, 1], moss: ['Marimo moss ball', 3, 1], kelp: ['Pondweed', 3, 1], cabomba: ['Cabomba', 3, 1], val: ['Vallisneria', 4, 2], crypt: ['Cryptocoryne', 5, 3], fern: ['Java fern', 6, 4], leaf: ['Rotala', 8, 5], sag: ['Dwarf sagittaria', 9, 6], anubias: ['Anubias nana', 12, 7], red: ['Red ludwigia', 14, 8], carpet: ['Monte Carlo carpet', 18, 9], sword: ['Amazon sword', 20, 10], tiger: ['Tiger lotus', 50, 14], lily: ['Water lily', 80, 16],
  moneywort: ['Moneywort', 7, 4], penny: ['Brazilian pennywort', 10, 5], anupetite: ['Anubias petite', 16, 8], banana: ['Banana lily', 28, 9], anugold: ['Golden anubias', 45, 11], anucoffee: ['Anubias coffeefolia', 60, 13], anubarteri: ['Anubias barteri', 90, 15], anupinto: ['Anubias pinto', 240, 19], lace: ['Madagascar laceleaf', 420, 22],
  duck: ['Duckweed', 4, 2], salvinia: ['Water spangles', 5, 3], frogbit: ['Amazon frogbit', 8, 5], redroot: ['Red root floater', 18, 9], lettuce: ['Water lettuce', 35, 12],
  ambulia: ['Ambulia', 4, 1], hygro: ['Giant hygrophila', 8, 4], bacopa: ['Bacopa', 12, 6], hornwort: ['Hornwort', 19, 8], rotala: ['Rotala bush', 35, 11], giantval: ['Giant vallisneria', 45, 12], mosswall: ['Java moss wall', 70, 14], bamboo: ['Lucky bamboo', 100, 16], bolbitis: ['African water fern', 160, 18], ludwigia: ['Ludwigia super red', 250, 20], crinum: ['Crinum', 380, 22], jungle: ['Amazon sword thicket', 1120, 27],
});
export const DECOR = list({
  pebble: ['River pebbles', 6, 1], stone: ['River stone', 6, 1], wood: ['Malaysian driftwood', 10, 1], lava: ['Lava rock', 7, 2], ridge: ['Stone ridge', 35, 4], pot: ['Terracotta pot', 25, 5], log: ['Cholla log', 30, 6], arch: ['Rock cave', 35, 7], boulder: ['River boulder', 35, 7], stump: ['Old tree stump', 80, 8], coco: ['Coconut cave', 55, 9], dragon: ['Dragon stone', 65, 10], spider: ['Spider wood', 85, 11], flat: ['Flat stone stack', 85, 11], poles: ['Bamboo poles', 190, 12], almond: ['Almond leaf pile', 60, 12], seiryu: ['Seiryu stone', 130, 13], pods: ['Seed pods', 75, 13], manzanita: ['Manzanita branch', 160, 14],
  petrified: ['Petrified wood', 360, 15], mosslog: ['Mossy river log', 200, 15], span: ['Driftwood arch', 550, 17], tangle: ['Branch tangle', 550, 17], cliff: ['Standing stone', 850, 19], roots: ['Mangrove roots', 1300, 21], fall: ['Small waterfall', 2000, 23], hollow: ['Hollow fallen tree', 3810, 26], bonsai: ['Bonsai driftwood', 5860, 28],
});
// Tall or wide things for the back of the tank.
export const BACK = new Set(['ambulia', 'hygro', 'bacopa', 'hornwort', 'rotala', 'giantval', 'mosswall', 'bamboo', 'bolbitis', 'ludwigia', 'crinum', 'jungle', 'ridge', 'stump', 'poles', 'petrified', 'span', 'cliff', 'roots', 'bonsai', 'tangle', 'fall', 'hollow']);
const SCENE_AT = { none: 1, haze: 1, cliff: 5, roots: 8, bamboo: 13, valley: 16, film: 19 };
export const SCENES = Object.fromEntries(Object.entries(BACKDROPS).map(([k, name]) => [k, { name, price: 0, level: SCENE_AT[k] ?? 1 }]));
// Themes, floors and lights are paid for once and are then free in every tank. A theme brings its own floor and light, and sets all of them in one tap.
const STREAM = ['zebra', 'giant', 'yoyo', 'bristle', 'l46', 'amano', 'bamboo', 'neongoby', 'nerite'], DARK = ['paro', 'pencil', 'clownkilli', 'ghost', 'neon', 'cardinal', 'ember', 'rummy', 'chili', 'angel', 'discus'], DIGS = ['ram', 'krib', 'convict'];
const family = (...all) => k => all.includes(FISH[k].family);
export const THEMES = {
  planted: { name: 'Planted', price: 0, level: 1, floor: 'pale', light: 'sun', scene: 'haze', about: 'Clear blue-green water', home: k => family('guppy', 'molly', 'gourami', 'rasbora', 'killi', 'snail')(k) && !DARK.includes(k), decor: [] },
  stream: { name: 'Hill stream', price: 150, level: 7, floor: 'pebbles', light: 'sun', scene: 'cliff', about: 'Very clear, with a current', home: k => STREAM.includes(k), decor: ['boulder', 'flat', 'mosslog', 'fall'] },
  black: { name: 'Blackwater', price: 500, level: 12, floor: 'litter', light: 'amber', scene: 'roots', about: 'Tea-colored and shady', home: k => DARK.includes(k) || FISH[k].family === 'cory', decor: ['almond', 'pods', 'tangle', 'hollow'] },
};
const soft = k => family('cory', 'loach')(k) || DIGS.includes(k) || k === 'assassin' || k === 'bumble';
export const FLOORS = {
  pale: { name: 'Pale sand', price: 0, level: 1, about: 'Corydoras, loaches and digging cichlids like it', likes: soft }, gravel: { name: 'Fine gravel', price: 15, level: 2, about: 'Water clouds a little slower' },
  pebbles: { name: 'Stream pebbles', theme: 'stream', level: 7, about: 'Hill stream animals like it', likes: THEMES.stream.home }, dark: { name: 'Dark sand', price: 60, level: 8, about: 'Soft too, and colors stand out', likes: soft },
  litter: { name: 'Leaf litter', theme: 'black', level: 12, about: 'Blackwater animals like it', likes: THEMES.black.home }, soil: { name: 'Aquasoil', price: 200, level: 13, about: 'Rooted plants grow faster' },
};
export const LIGHTS = {
  sun: { name: 'Daylight', price: 0, level: 1, about: 'Neutral white' }, warm: { name: 'Warm', price: 30, level: 5, about: 'Reds and yellows glow' }, grow: { name: 'Plant light', price: 150, level: 11, about: 'Plants and algae grow faster' },
  amber: { name: 'Dim amber', theme: 'black', level: 12, about: 'Shy animals come out, glass stays clean longer' }, moon: { name: 'Moonlight', price: 400, level: 16, about: 'A dim blue night instead of a dark one' },
};
// The shape of the ground. rise: how high the back of the floor stands at u, from 0 left to 1 right, as a share of the water height. step: the part that ends in a stone wall.
const ease = v => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
export const GROUNDS = {
  slope: { name: 'Gentle slope', price: 0, level: 1, about: 'A little higher at the back', rise: u => .09 + .1 * Math.abs(u * 2 - 1) ** 1.5 },
  flat: { name: 'Flat', price: 0, level: 1, about: 'Level from front to back', rise: () => 0 },
  mound: { name: 'Mound', price: 40, level: 4, about: 'One hill, left of the middle', rise: u => .05 + .27 * Math.exp(-(((u - .3) / .17) ** 2)) },
  valley: { name: 'Valley', price: 120, level: 9, about: 'High sides, low in the middle', rise: u => .03 + .27 * ease((Math.abs(u - .52) - .1) / .36) },
  terrace: { name: 'Terrace', price: 300, level: 14, about: 'A raised bed behind a stone wall', rise: u => .05 + .05 * ease(u), step: u => .19 * (1 - ease((u - .5) / .07)) },
};
export const LOOKS = { theme: THEMES, floor: FLOORS, light: LIGHTS, ground: GROUNDS };
// Each tank can grow. litres is the stocking limit: every animal takes the litres listed as room in fish-facts.js.
export const SIZES = [
  { litres: 60, w: 470, h: 256, plant: 14, rock: 8, level: 1 }, { litres: 120, w: 640, h: 300, plant: 20, rock: 10, price: 60, level: 4 },
  { litres: 240, w: 860, h: 350, plant: 28, rock: 14, price: 400, level: 10 }, { litres: 450, w: 1120, h: 410, plant: 40, rock: 18, price: 2500, level: 18 },
];
export const MOST = 80; // more moving animals than this in one tank would slow down older phones
export const TANKS = [1, 3, 6, 9, 12, 15, 18, 21, 24, 27]; // the level that opens each place on the shelf
export const FOODS = {
  // heavy food sinks to the sand, where only bottom animals and its fans go for it. bites: how long one piece lasts. Fans grow twice as much from it.
  // Sources: fishyhub.com, aquariadise.com and gensou.sg feeding guides, December 2026.
  flake: { name: 'Flakes', price: 0, fans: [], n: m => 6 + m * 2, fall: 1 },
  wafer: { name: 'Sinking wafers', price: 2, fans: ['cory', 'shrimp', 'pleco', 'loach', 'nerite', 'ramshorn', 'neongoby'], n: m => 2 + m / 10, fall: 2.2, heavy: true, bites: 16 },
  daphnia: { name: 'Daphnia', price: 3, fans: ['guppy', 'pygmy', 'rasbora', 'danio', 'killi', 'bumble'], n: m => 10 + m * 1.5, fall: .45 },
  brine: { name: 'Brine shrimp', price: 3, fans: ['tetra', 'gourami', 'angel', 'goby'], n: m => 8 + m * 1.2, fall: .6 },
  veg: { name: 'Cucumber slices', price: 2, fans: ['shrimp', 'pleco', 'molly', 'goldfish', 'nerite', 'ramshorn'], n: m => 1 + m / 30, fall: 1.5, heavy: true, bites: 60 },
  blood: { name: 'Bloodworms', price: 5, fans: ['betta', ...STRAINS, 'cichlid', 'cory', 'loach', 'knife', 'killi', 'assassin'], n: m => 6 + m, fall: .9 },
};
export const loves = (kind, food) => FOODS[food].fans.includes(kind) || FOODS[food].fans.includes(FISH[kind].family);
// hours: time until fully grown. Decor does not grow, moss does.
export const GROUPS = {
  fish: { kinds: FISH, hours: 72, many: 'animals' }, plant: { kinds: PLANTS, hours: 120, many: 'plants' }, rock: { kinds: DECOR, hours: 240, many: 'pieces' },
};
export const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = TEST ? 24 : 2, GIFT = 20, IDLE_CAP = 72, NEW_KIND = 5, SPECIAL = TEST ? 1 / 3 : 1 / 12, CALLER_EVERY = 8, HAPPY = 1.5;
export const RIVER = 12; // releasing a grown animal pays this many hours of its bubbles, and the first of a kind also pays its price
// Every animal has a character, which sets its pace and what it does.
export const TRAITS = [['bold', 1.15], ['shy', .85], ['curious', 1], ['lazy', .65], ['playful', 1.3], ['calm', .85]];

/* ---------- levels ---------- */
// Level 2 needs 20 points, and each level after it 10% more. The totals are rounded once, so steps do not drift.
export const MAX = 30, LEVELS = Array.from({ length: MAX }, (_, n) => Math.round(200 * (1.1 ** n - 1)));
export const levelAt = xp => LEVELS.filter(n => xp >= n).length;
export const level = () => levelAt(tank.xp);
const PAY = { visit: [10, 1], feed: [5, 2], care: [5, 1], grown: [2, 5], plant: [1, 5] }; // points, and how often a day they count
export const BOUGHT = { fish: 1 / 3, plant: .7 }; // how far grown animals and plants from the shop are
export const POINTS = { goal: 10, kind: 5, color: 10, life: 10, stage: 5 }, LEVEL_PAY = 3;
// Everything that opens at one level, by name.
export const opensAt = n => [
  ...Object.values(FISH).filter(f => f.level === n).map(f => f.name), ...[...Object.values(PLANTS), ...Object.values(DECOR)].filter(s => s.level === n).map(s => s.name),
  ...Object.values(THEMES).filter(s => s.level === n && n > 1).map(s => `${s.name} theme`), ...Object.values(FLOORS).filter(s => s.level === n && n > 1 && !s.theme).map(s => `${s.name} floor`), ...Object.values(GROUNDS).filter(s => s.level === n && n > 1).map(s => `${s.name.toLowerCase()} ground`), ...Object.values(LIGHTS).filter(s => s.level === n && n > 1 && !s.theme).map(s => s.name === 'Warm' ? 'Warm light' : s.name), ...Object.values(SCENES).filter(s => s.level === n).map(s => `${s.name} backdrop`),
  ...SIZES.filter(s => s.level === n && n > 1).map(s => `${s.litres} litre tanks`), ...TANKS.includes(n) && n > 1 ? [`tank ${TANKS.indexOf(n) + 1}`] : [],
];
// Adds points and returns the new level, or 0 if it stayed the same.
export function earn(what, points) {
  const now = today(), before = level();
  if (tank.today.day !== now) tank.today = { day: now, visit: 0, feed: 0, care: 0, grown: 0, plant: 0 };
  if (own(PAY, what)) { const [pay, most] = PAY[what]; if (tank.today[what] >= most) return 0; tank.today[what]++; points = pay; }
  tank.xp += points;
  const after = level();
  for (let n = before + 1; n <= after; n++) tank.bubbles += n * LEVEL_PAY;
  return after > before ? after : 0;
}
export const unlocked = s => tank.free || level() >= s.level;
// Counts for goals and trophies. They only ever go up.
export const bump = (what, n = 1) => { tank.counts[what] = (tank.counts[what] ?? 0) + n; };
export const owns = (what, key) => TEST || !LOOKS[what][key].price && !LOOKS[what][key].theme || (LOOKS[what][key].theme ? tank.owned.includes(`theme/${LOOKS[what][key].theme}`) : tank.owned.includes(`${what}/${key}`));
export const lookOf = (at = tank.at) => tank.looks[at];
export const opened = () => tank.free ? TANKS.length : Math.max(tank.had, TANKS.filter(n => level() >= n).length);

/* ---------- saved tanks ---------- */
export const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const looksOf = kind => VARIETY[kind]?.length ?? 0;
export const randomLook = kind => looksOf(kind) && Math.random() < SPECIAL ? 1 + Math.floor(Math.random() * looksOf(kind)) : 0;
// Years this animal will live, between the shortest and longest usual age of its kind.
export const span = i => { const [a, b] = FISH[i.kind].life; return a + (b - a) * mix(Math.round(i.born / 1000) % 1e6 * 7 + i.id * 31); };
export const age = i => (Date.now() - i.born) / YEAR;
// Things that need the passing of time but live in other files. Each gets the start and the end, and returns what happened.
export const later = [];
const pass = (from, to) => later.flatMap(f => f(from, to));
// One new animal in a tank. The first of each look goes in the book and pays a little.
export function join(kind, look = 0, more = {}) {
  const bit = 2 ** look, first = !((tank.book[kind] ?? 0) & bit), i = { id: tank.next++, tank: tank.at, group: 'fish', kind, grown: 0, x: .5, y: 1, trait: Math.floor(Math.random() * TRAITS.length), sex: Math.random() < .5 ? 1 : 0, trust: 0, born: Date.now(), ...more, ...look && { special: look } };
  tank.items.push(i); tank.book[kind] = (tank.book[kind] ?? 0) | 1 | bit;
  if (first) { tank.bubbles += NEW_KIND; earn('new', look ? POINTS.color : POINTS.kind); }
  return [i, first];
}
const water = () => ({ w: 0, a: 0, changed: 0, since: Date.now() }), plainLook = () => ({ theme: 'planted', floor: 'pale', light: 'sun', ground: 'slope' }); // since: clear and clean from then on
const pots = n => Array.from({ length: TANKS.length }, () => n());

// The playtest shelf starts with seven finished tanks, each around one group of fish.
const SHOW = [
  { size: 3, theme: 'planted', ground: 'valley', floor: 'soil', scene: 'haze', young: { guppy: 3, neon: 2, panda: 2, angel: 2, cherry: 2 }, fish: { harlequin: 6, neon: 6, emperor: 4, guppy: 3, cobra: 2, koi: 3, endler: 3, dwarfg: 2, honey: 4, bronze: 4, panda: 4, julii: 3, sterbai: 3, pygmy: 4, angel: 2, cherry: 3, amano: 2, crystal: 2, blue: 2, matano: 2 },
    items: [['giantval', .05, 1, 3, 1], ['ambulia', .15, 1, 2, 2], ['rotala', .24, 2, 2, 3], ['hygro', .33, 1, 2, 1], ['wood', .3, 7, 4, 5], ['anubias', .27, 9, 2, 2], ['fern', .37, 9, 2, 3], ['stone', .42, 4, 2, 0], ['carpet', .16, 12, 3, 1], ['sword', .47, 2, 3, 2], ['moss', .43, 12, 2, 2], ['crypt', .5, 11, 2, 3], ['stone', .57, 10, 1, 2], ['span', .72, 5, 3, 1], ['ludwigia', .66, 1, 2, 2], ['hornwort', .84, 1, 2, 4], ['mosswall', .77, 2, 2, 2], ['bacopa', .9, 2, 2, 1], ['bamboo', .97, 1, 2, 3], ['log', .79, 11, 1, 1], ['sag', .9, 12, 2, 2], ['pebble', .63, 13, 2, 3], ['salvinia', .1, 5, 3, 1], ['frogbit', .27, 5, 3, 1], ['redroot', .62, 5, 2, 2], ['lettuce', .88, 5, 2, 3]] },
  { size: 2, theme: 'black', young: { discus: 1 }, fish: { cardinal: 8, rummy: 6, chili: 8, ember: 6, sterbai: 3, angel: 1, discus: 2 },
    items: [['hollow', .27, 4, 2, 1], ['tangle', .74, 3, 2, 2], ['crinum', .5, 1, 1, 2], ['bolbitis', .1, 5, 1, 1], ['crypt', .42, 10, 2, 3], ['almond', .52, 12, 2, 1], ['almond', .14, 12, 1, 3], ['pods', .64, 12, 2, 2], ['pods', .33, 13, 1, 4], ['fern', .9, 9, 2, 4], ['anubias', .8, 10, 1, 2], ['frogbit', .2, 5, 3, 2], ['salvinia', .62, 5, 2, 1]] },
  { size: 2, theme: 'stream', ground: 'mound', young: { zebra: 2, bristle: 2 }, fish: { zebra: 8, giant: 8, yoyo: 5, bristle: 1, l46: 1, amano: 6, bamboo: 3 },
    items: [['fall', .74, 4, 2, 1], ['mosslog', .3, 6, 2, 1], ['boulder', .12, 4, 3, 2], ['boulder', .5, 9, 1, 4], ['flat', .92, 7, 2, 3], ['flat', .44, 3, 1, 1], ['bolbitis', .2, 2, 1, 2], ['anubias', .56, 10, 2, 1], ['fern', .37, 10, 1, 3], ['pebble', .66, 13, 2, 2], ['pebble', .07, 13, 2, 4], ['moss', .84, 12, 2, 1]] },
  { size: 1, theme: 'planted', floor: 'dark', scene: 'bamboo', fish: Object.fromEntries(['betta', ...STRAINS].map(k => [k, 1])), items: [['bamboo', .08, 1, 2, 2], ['lily', .28, 3, 2, 0], ['anubias', .32, 9, 3, 1], ['spider', .52, 5, 2, 1], ['mosswall', .72, 1, 2, 1], ['lily', .66, 4, 2, 4], ['poles', .92, 2, 2, 2], ['anubias', .78, 10, 2, 3], ['pebble', .45, 13, 2, 3], ['salvinia', .5, 5, 2, 1], ['redroot', .9, 5, 2, 0]] },
  { size: 3, theme: 'planted', ground: 'mound', floor: 'gravel', light: 'warm', scene: 'valley', young: { goldfish: 1, fantail: 1 }, fish: { goldfish: 2, fantail: 2, oranda: 3 }, items: [['cliff', .32, 2, 2, 1], ['ridge', .42, 6, 2, 2], ['stone', .22, 9, 2, 3], ['anubias', .36, 9, 3, 1], ['giantval', .06, 1, 3, 2], ['bacopa', .15, 2, 2, 3], ['bonsai', .76, 4, 3, 2], ['carpet', .7, 11, 3, 1], ['crypt', .9, 8, 3, 2], ['hygro', .96, 1, 2, 2], ['pebble', .55, 12, 3, 3], ['sag', .12, 12, 2, 1], ['frogbit', .1, 5, 3, 1]] },
  { size: 3, theme: 'planted', ground: 'valley', light: 'moon', scene: 'cliff', floor: 'dark', young: { oscar: 1 }, fish: { oscar: 2, pleco: 1, clown: 3 }, items: [['stump', .18, 3, 4, 1], ['cliff', .84, 2, 3, 3], ['ridge', .72, 8, 3, 1], ['log', .36, 9, 4, 2], ['wood', .55, 6, 4, 0], ['giantval', .05, 1, 4, 1], ['jungle', .95, 1, 3, 2], ['anubias', .46, 10, 3, 2], ['pebble', .3, 13, 3, 1]] },
  { size: 3, theme: 'planted', ground: 'terrace', light: 'grow', scene: 'haze', young: { convict: 1 }, fish: { ram: 2, krib: 2, yellowlab: 4, convict: 2, molly: 2, blackmolly: 2, platy: 2, vampire: 1, pearl: 2, galaxy: 6, kuhli: 5, kisser: 3 }, items: [['seiryu', .2, 4, 4, 2], ['arch', .4, 6, 3, 1], ['flat', .52, 9, 2, 5], ['coco', .3, 11, 2, 1], ['pot', .64, 10, 2, 2], ['petrified', .82, 4, 3, 1], ['val', .06, 2, 3, 1], ['cabomba', .12, 2, 3, 3], ['hygro', .72, 1, 2, 3], ['ludwigia', .94, 1, 2, 1], ['roots', .9, 11, 1, 3], ['sword', .28, 2, 3, 1], ['grass', .58, 12, 3, 2], ['stone', .46, 12, 1, 4], ['salvinia', .15, 5, 3, 1]] },
  // Version 14: a dark swamp and a sunny tank for the new ones.
  { size: 3, theme: 'black', ground: 'valley', young: { pencil: 2 }, fish: { paro: 4, pencil: 9, clownkilli: 6, ghost: 1, ramshorn: 4, assassin: 3 }, items: [['hollow', .62, 4, 4, 1], ['almond', .2, 10, 3, 1], ['almond', .34, 12, 2, 2], ['log', .86, 9, 3, 2], ['tangle', .1, 4, 2, 1], ['lace', .3, 3, 4, 1], ['anucoffee', .28, 9, 3, 2], ['anubarteri', .8, 3, 3, 1], ['crypt', .5, 11, 3, 3], ['fern', .72, 10, 2, 2], ['frogbit', .25, 5, 3, 1], ['salvinia', .55, 5, 3, 2], ['frogbit', .84, 5, 2, 4], ['banana', .94, 10, 2, 3], ['cabomba', .03, 2, 3, 1]] },
  { size: 2, theme: 'planted', ground: 'mound', floor: 'pale', scene: 'haze', young: { killi: 1, ramshorn: 2 }, fish: { killi: 5, bumble: 6, neongoby: 4, nerite: 4, ramshorn: 5, assassin: 3, galaxy: 6 }, items: [['boulder', .3, 5, 3, 1], ['flat', .46, 9, 2, 2], ['coco', .7, 9, 2, 1], ['pebble', .84, 12, 3, 2], ['stone', .12, 10, 2, 3], ['penny', .06, 3, 3, 1], ['moneywort', .56, 3, 3, 2], ['lace', .78, 3, 3, 4], ['banana', .4, 12, 2, 1], ['anugold', .22, 11, 3, 1], ['anupetite', .32, 13, 3, 2], ['anupinto', .6, 12, 2, 4], ['anubias', .9, 9, 2, 1], ['moss', .5, 13, 2, 1], ['mosswall', .95, 1, 2, 2], ['salvinia', .7, 5, 2, 1]] },
];
function showroom(at, first) {
  const { size, theme, ground = 'slope', young = {}, scene = THEMES[theme].scene, floor = THEMES[theme].floor, light = THEMES[theme].light, fish, looks, items } = SHOW[at], out = [], now = Date.now();
  const put = (group, kind, grown, x, y, more) => out.push({ id: first++, tank: at, group, kind, grown, x, y, ...more });
  for (const [kind, x, y, s, shape] of items) own(PLANTS, kind) ? put('plant', kind, 120, x, y, { size: s, shape, cut: 0, done: true }) : put('rock', kind, 90, x, y, { size: s, shape });
  for (const [kind, n] of Object.entries(fish)) { const all = looks ? looksOf(kind) + 1 : n; for (let k = 0; k < all; k++) { const look = looks ? k : k > 0 && k <= looksOf(kind) && k < n ? k : 0; put('fish', kind, 72, .5, 1, { trait: first % TRAITS.length, sex: isBetta(kind) ? Object.keys(fish).indexOf(kind) % 2 : k % 2, trust: first % 13, done: true, born: now - (.1 + mix(first * 13) * .8) * FISH[kind].life[0] * YEAR, ...look && { special: look } }); } }
  for (const [kind, n] of Object.entries(young)) for (let k = 0; k < n; k++) put('fish', kind, 6 + k * 9, .5, 1, { trait: first % TRAITS.length, sex: k % 2, trust: 0, bred: true, born: now - (6 + k * 9) * HOUR });
  return { size, look: { theme, floor, light, ground }, scene, items: out };
}
export const showrooms = SHOW.length;
export function fill(at, which = at % SHOW.length) {
  const s = showroom(which, tank.next);
  for (const i of s.items) i.tank = at;
  tank.items = [...tank.items.filter(i => i.tank !== at), ...s.items]; tank.next += s.items.length; tank.sizes[at] = s.size; tank.scenes[at] = s.scene; tank.looks[at] = s.look; tank.water[at] = water();
}
const blank = now => ({ v: 8, born: now, last: now, day: today(now), fed: 0, meals: 0, bubbles: 60, xp: 0, had: 1, free: TEST, next: 4, guest: null, met: 0, bug: { day: 0, n: 0, next: 0 }, at: 0, lamp: null, hour: null, zoom: true, keys: true, sound: { on: false, asked: false, fx: 6, music: 4 }, log: [], read: 0, color: true, bag: [], owned: [], placed: { grass: 1, pebble: 1 }, counts: { days: 1 }, goals: [], eggs: [], kin: {}, breeding: pots(() => true), spread: pots(() => true), stages: {}, won: {}, river: {}, cuttings: {}, memories: [], today: { day: 0, visit: 0, feed: 0, care: 0, grown: 0, plant: 0 }, looks: pots(plainLook), sizes: pots(() => 0), scenes: pots(() => 'haze'), water: pots(water), book: { guppy: 1 }, items: [
  { id: 1, tank: 0, group: 'fish', kind: 'guppy', grown: 24, x: .5, y: 0, trait: 2, sex: 0, trust: 0, born: now - 20 * DAY },
  { id: 2, tank: 0, group: 'plant', kind: 'grass', grown: 30, x: .22, y: 9, size: 2, shape: 0 },
  { id: 3, tank: 0, group: 'rock', kind: 'pebble', grown: 0, x: .74, y: 6, size: 2, shape: 3 },
] });
function fresh() {
  tank = blank(Date.now());
  if (TEST) {
    tank.items = []; tank.more = 1; tank.xp = LEVELS[12];
    for (let n = 0; n < SHOW.length; n++) fill(n);
    tank.water[4] = { ...water(), w: 85, a: 80 };
    tank.placed = Object.fromEntries(tank.items.filter(i => i.group !== 'fish').map(i => [i.kind, 1])); tank.counts = { meals: 41, care: 12, grown: 90, plants: 64, pop: 120, goals: 9, days: 11, guests: 2, friend: 1 }; tank.river = { guppy: 3 };
    tank.bag = [['ridge', 2, 3], ['wood', 3, 1], ['anubias', 2, 2], ['boulder', 2, 5]].map(([kind, size, shape]) => ({ group: own(PLANTS, kind) ? 'plant' : 'rock', kind, size, shape, grown: 120, cut: 0, done: true }));
    for (const k of Object.keys(FISH)) tank.book[k] = 2 ** (looksOf(k) + 1) - 1;
  }
  return tank;
}
const MOVED = { tetra: 'neon', gold: 'ember', clown: 'endler', puffer: 'bronze', koi: 'cobra', cat: 'panda', horse: 'cherry', jelly: 'amano', turtle: 'blue', angler: 'emperor', whale: 'discus', oar: 'betta', manta: 'angel', coral: 'sword', shell: 'wood' }; // the first previews had sea animals
const RENAMED = { castle: 'seiryu', tuxedo: 'koi', skirt: 'emperor', peppered: 'julii' };
const FEWER = ['neon', 'cardinal']; // version 5 dropped the first variety of these two
const num = (v, or) => Number.isFinite(v) ? v : or, whole = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Bettas used to be one kind with eight looks. Each of those is a kind now.
const strain = i => i.kind === 'betta' && STRAINS[i.special - 1] ? { ...i, kind: STRAINS[i.special - 1], special: 0 } : i;
function read(text) {
  const raw = JSON.parse(text.replaceAll('"slate"', '"flat"')), base = blank(Date.now()), now = Date.now(), old = !(raw?.v >= 4), before5 = !(raw?.v >= 5);
  if (!Array.isArray(raw?.items) || TEST && !(raw?.v >= 8)) return null; // an older playtest starts again with the new tanks
  const scale = raw.v >= 2 ? 1 : 176, name = k => { const was = !(raw.v >= 3) && own(MOVED, k) ? MOVED[k] : k; return old && own(RENAMED, was) ? RENAMED[was] : was; };
  const items = raw.items.filter(Boolean).map(i => ({ ...i, kind: name(i.kind) })).map(strain).filter(i => own(GROUPS, i.group) && own(GROUPS[i.group].kinds, i.kind)).map((i, n) => {
    const grown = Math.max(0, num(i.grown, 0)), out = { id: n + 1, tank: clamp(Math.floor(num(i.tank, 0)), 0, TANKS.length - 1), group: i.group, kind: i.kind, grown, x: clamp(num(i.x / scale, .5), .03, .97), y: clamp(num(i.y, 5), 1, 13) };
    if (i.group !== 'fish') return { ...out, size: SCALES[i.size] ? i.size : 2, shape: whole(i.shape, SHAPES) ? i.shape : n % SHAPES, cut: num(i.cut, 0), ...i.done === true && { done: true }, ...i.own === true && { own: true }, ...num(i.baby, 0) > 0 && { baby: i.baby } };
    const was = i.special === true || i.shadow === true ? 1 : whole(i.special, 10) ? i.special : 0, look = Math.min(looksOf(i.kind), before5 && FEWER.includes(i.kind) ? Math.max(0, was - 1) : was);
    return { ...out, trait: TRAITS[i.trait] ? i.trait : Math.floor(mix(n * 97 + 5) * TRAITS.length), trust: clamp(Math.floor(num(i.trust, 0)), 0, 12), played: num(i.played, 0), born: Math.min(now, num(i.born, now - grown * HOUR)), done: i.done === true || old && grown >= 72, ...i.wild === true && { wild: true }, sex: i.sex === 0 || i.sex === 1 ? i.sex : n % 2, ...i.bred === true && { bred: true }, ...i.nest && Number.isFinite(i.nest.on) && { nest: { on: i.nest.on, x: clamp(num(i.nest.x, .5), 0, 1), n: clamp(num(i.nest.n, 0), 0, 1) } }, ...num(i.rest, 0) > 0 && { rest: i.rest }, ...i.carry && Number.isFinite(i.carry.until) && { carry: { until: i.carry.until, look: whole(i.carry.look, looksOf(i.kind) + 1) ? i.carry.look : 0 } }, ...typeof i.called === 'string' && i.called && { called: i.called.slice(0, 16) }, ...look && { special: look } };
  });
  // Eggs know the plant or piece they are on, and their parents, by number. The numbers were just handed out again.
  const renamed = new Map(raw.items.filter(Boolean).filter(i => own(GROUPS, i.group) && own(GROUPS[i.group].kinds, name(i.kind))).map((i, n) => [i.id, n + 1]));
  for (const i of items) if (i.nest) i.nest.on = renamed.get(i.nest.on) ?? 0;
  const eggs = (Array.isArray(raw.eggs) ? raw.eggs : []).filter(e => e && own(FISH, e.kind ?? '') && Number.isFinite(e.until) && whole(e.tank, TANKS.length)).slice(0, 60).map((e, n) => ({ id: n + 1, tank: e.tank, kind: e.kind, look: whole(e.look, looksOf(e.kind) + 1) ? e.look : 0, n: clamp(Math.floor(num(e.n, 1)), 1, 12), laid: num(e.laid, now), until: e.until, on: renamed.get(e.on) ?? 0, x: clamp(num(e.x, .5), .05, .95), mom: renamed.get(e.mom) ?? 0, dad: renamed.get(e.dad) ?? 0, ...(e.kinds?.every?.(k => own(FISH, k)) || e.kind === 'betta' && STRAINS[e.look - 1]) && { kinds: e.kinds ?? [STRAINS[e.look - 1]] }, ...e.seen === true && { seen: true } }));
  // The book holds one bit per look: 1 for the usual one, 2 for the first variety, and so on.
  const book = {};
  for (const [k, v] of Object.entries(raw.v >= 3 && raw.book || {})) { const to = name(k); if (own(FISH, to)) { const n = clamp(old && v === 2 ? 3 : Math.floor(num(v, 1)), 1, 511); book[to] = (before5 && FEWER.includes(to) ? n & 1 | n >> 1 & ~1 : n) & 2 ** (looksOf(to) + 1) - 1; } }
  STRAINS.forEach((k, n) => { if ((raw.book?.betta ?? 0) & 2 ** (n + 1)) book[k] = 1; });
  for (const i of items) if (i.group === 'fish') book[i.kind] = (book[i.kind] ?? 0) | 1 | 2 ** (i.special ?? 0);
  if (raw.guest) raw.guest = strain({ ...raw.guest, kind: name(raw.guest.kind) });
  const guest = raw.guest && own(FISH, name(raw.guest.kind)) ? { kind: name(raw.guest.kind), special: clamp(Math.floor(num(raw.guest.special === true ? 1 : raw.guest.special, 0)), 0, looksOf(name(raw.guest.kind))) } : null;
  const counts = (o, keys) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [name(k), v]).filter(([k, v]) => own(keys, k) && v > 0).map(([k, v]) => [k, Math.floor(num(v, 0))]));
  // Older saves had 20 levels, so they are stretched over the new 30.
  const WAS = [0, 20, 50, 90, 150, 230, 330, 460, 620, 810, 1030, 1290, 1590, 1930, 2310, 2730, 3190, 3690, 4240, 4840], had = Math.max(1, ...items.map(i => i.tank + 1), num(raw.had, 1));
  const points = old ? Object.keys(book).length * 30 : Math.max(0, num(raw.xp, 0)), xp = before5 ? LEVELS[Math.min(MAX, Math.round(WAS.filter(n => points >= n).length * 1.5)) - 1] : points;
  const things = i => own(PLANTS, i.kind) || own(DECOR, i.kind), key = k => { const [what, name_] = String(k).split('/'); return own(LOOKS, what) && own(LOOKS[what], name_ ?? ''); };
  const bag = (Array.isArray(raw.bag) ? raw.bag : []).filter(i => i && typeof i.kind === 'string' && things(i)).slice(0, 500).map(i => ({ group: own(PLANTS, i.kind) ? 'plant' : 'rock', kind: i.kind, size: SCALES[i.size] ? i.size : 2, shape: whole(i.shape, SHAPES) ? i.shape : 0, grown: Math.max(0, num(i.grown, 0)), cut: num(i.cut, 0), done: i.done === true, ...i.own === true && { own: true } }));
  const numbers = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[a-z0-9]{1,16}$/i.test(k) && Number.isFinite(v) && v > 0));
  const tally = before5 ? { meals: 1, grown: items.filter(i => i.group === 'fish' && i.done).length, plants: items.filter(i => i.group === 'plant' && i.done).length, friend: items.filter(i => i.trust >= 12).length, days: 1, life: (raw.memories ?? []).length } : numbers(raw.counts);
  const placed = { ...numbers(raw.placed), ...Object.fromEntries([...items, ...bag].filter(i => i.group !== 'fish').map(i => [i.kind, 1])) };
  return { ...base, ...TEST && { more: raw.more === 1 ? 1 : 0 }, at: clamp(Math.floor(num(raw.at, 0)), 0, TANKS.length - 1), lamp: raw.lamp && typeof raw.lamp === 'object' && Number.isFinite(raw.lamp.until) ? { on: raw.lamp.on === true, until: raw.lamp.until } : null, hour: TEST && whole(raw.hour, 24) ? raw.hour : null, bag, owned: (Array.isArray(raw.owned) ? raw.owned : []).filter(key), placed, counts: tally, eggs, kin: numbers(raw.kin), breeding: base.breeding.map((_, n) => raw.breeding?.[n] !== false), spread: base.spread.map((_, n) => raw.spread?.[n] !== false), stages: numbers(raw.stages), won: numbers(raw.won), goals: (Array.isArray(raw.goals) ? raw.goals : []).filter(o => o && typeof o.is === 'string').slice(0, 3).map(o => ({ is: o.is, kind: own(FISH, o.kind ?? '') ? o.kind : '', n: num(o.n, 0), done: num(o.done, 0) })),
    looks: base.looks.map((l, n) => { const r = raw.looks?.[n] ?? {}; return { theme: own(THEMES, r.theme ?? '') ? r.theme : l.theme, floor: own(FLOORS, r.floor ?? '') ? r.floor : l.floor, light: own(LIGHTS, r.light ?? '') ? r.light : l.light, ground: own(GROUNDS, r.ground ?? '') ? r.ground : l.ground }; }), color: raw.color !== false, zoom: raw.zoom !== false, keys: raw.keys !== false, read: num(raw.read, 0), log: (Array.isArray(raw.log) ? raw.log : []).filter(e => e && typeof e.text === 'string' && Number.isFinite(e.at)).slice(0, 40).map(e => ({ at: e.at, text: e.text.slice(0, 300), ...whole(e.tank, TANKS.length) && { tank: e.tank } })), sound: { on: raw.sound?.on === true && raw.sound.asked === true, asked: raw.sound?.asked === true, fx: clamp(Math.round(num(raw.sound?.fx, 6)), 0, 10), music: clamp(Math.round(num(raw.sound?.music, 4)), 0, 10) }, free: TEST && raw.free !== false, xp, had: Math.min(TANKS.length, had), river: counts(raw.river, FISH), cuttings: counts(raw.cuttings, PLANTS),
    memories: (Array.isArray(raw.memories) ? raw.memories : []).filter(m => m && own(FISH, m.kind)).slice(-60).map(strain).map(m => ({ kind: m.kind, special: whole(m.special, 10) ? m.special : 0, called: typeof m.called === 'string' ? m.called.slice(0, 16) : '', born: num(m.born, now), died: num(m.died, now) })),
    today: { ...base.today, ...Object.fromEntries(Object.keys(base.today).map(k => [k, num(raw.today?.[k], 0)])) }, sizes: base.sizes.map((_, n) => SIZES[raw.sizes?.[n]] ? raw.sizes[n] : 0), scenes: base.scenes.map((s, n) => own(SCENES, raw.scenes?.[n] ?? '') ? raw.scenes[n] : s),
    water: base.water.map((w, n) => ({ w: clamp(num(raw.water?.[n]?.w, 0), 0, 100), a: clamp(num(raw.water?.[n]?.a, 0), 0, 100), changed: num(raw.water?.[n]?.changed, 0), since: num(raw.water?.[n]?.since, now) })), born: num(raw.born, now), last: num(raw.last, now), day: num(raw.day, 0), fed: num(raw.fed, 0), meals: num(raw.meals, 0), met: num(raw.met, 0), bug: { day: num(raw.bug?.day, 0), n: num(raw.bug?.n, 0), next: num(raw.bug?.next, 0) }, bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, guest, book, items };
}
export let tank;
export let canSave = true;
// quiet: only time went by. link.js listens, to send the tank to the other devices.
export const onSave = { call: null };
export const save = quiet => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } onSave.call?.(quiet === true); };
export const text = () => JSON.stringify(tank);
// A tank from another device goes through the same checks as a saved one. Sound, color, zoom and shortcuts stay as they are on this device.
export function take(from) { let t; try { t = read(from); } catch { return false; } if (!t) return false; if (tank) for (const k of ['sound', 'color', 'zoom', 'keys']) t[k] = tank[k]; tank = t; try { localStorage.setItem(KEY, JSON.stringify(tank)); } catch { canSave = false; } return true; }
// What a tank is like, in short, so that people can tell two of them apart.
export function glance(from) { let t; try { t = read(from); } catch { return null; } return t && { level: LEVELS.filter(n => t.xp >= n).length, animals: t.items.filter(i => i.group === 'fish').length, tanks: new Set(t.items.map(i => i.tank)).size, last: t.last, played: t.items.length > 4 || t.xp >= LEVELS[1] }; }
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };
// Reads the saved tanks again. Returns true if there were none and new ones were made.
// An older playtest gets the tanks that were added since, on shelf places that are still empty.
function more_() { tank.more = 1; for (let n = 7; n < SHOW.length; n++) if (!tank.items.some(i => i.tank === n)) fill(n); tank.had = Math.max(tank.had, SHOW.length); for (const k of Object.keys(FISH)) tank.book[k] ??= 1; save(); }
export function reload() { const saved = load(); if (saved) { tank = saved; if (TEST && !tank.more) more_(); return false; } if (tank) return false; fresh(); return true; }

/* ---------- questions about the tanks ---------- */
export const spec = i => GROUPS[i.group].kinds[i.kind];
export const nameOf = (kind, look = 0) => look ? VARIETY[kind][look - 1].name : FISH[kind].name;
export const named = i => i.group === 'fish' ? nameOf(i.kind, i.special) : spec(i).name;
export const part = i => Math.min(1, i.grown / GROUPS[i.group].hours);
export const here = (at = tank.at) => tank.items.filter(i => i.tank === at);
export const count = (group, at = tank.at) => tank.items.filter(i => i.group === group && i.tank === at).length;
export const size = (at = tank.at) => SIZES[tank.sizes[at]];
export const used = (at = tank.at) => Math.round(tank.items.reduce((sum, i) => i.group === 'fish' && i.tank === at ? sum + FISH[i.kind].room : sum, 0));
export const bigEnough = (kind, at = tank.at) => size(at).litres >= (FISH[kind].minTank ?? 60);
export const fits = (group, kind, at = tank.at) => group === 'fish' ? bigEnough(kind, at) && used(at) + FISH[kind].room <= size(at).litres && count('fish', at) < MOST : count(group, at) < size(at)[group];
export const reward = i => Math.max(1, Math.round(FISH[i.kind].day / 24 * RIVER * (i.special ? 2 : 1) * (i.bred ? .5 : 1)));
export const found = () => Object.keys(tank.book).length;
// Most kinds want company of their own in the same tank; some want to be the only one. A favorite plant or piece makes any of them happier.
export const company = i => tank.items.filter(o => stock(o.kind) === stock(i.kind) && o.tank === i.tank).length;
// A loner also accepts one partner of the other sex, if its kind breeds in tanks.
const PAIRS = new Set(['betta', 'bristle', 'l46']);
export const happy = i => { const want = FISH[i.kind].group, n = company(i); return want === 1 ? n === 1 || n === 2 && PAIRS.has(stock(i.kind)) && tank.items.some(o => o !== i && stock(o.kind) === stock(i.kind) && o.tank === i.tank && o.sex !== i.sex) : n >= want; };
export const favorites = i => tank.items.filter(o => o.tank === i.tank && o.group !== 'fish' && FISH[i.kind].loves.includes(plantOf(o.kind)));
// Ramshorn snails are both at once, so any two can start a family.
export const BOTH = new Set(['ramshorn']), sexOf = i => BOTH.has(i.kind) ? '' : i.sex ? ' ♀' : ' ♂';
export const old = i => age(i) > span(i) * .85;

/* ---------- water ---------- */
// Two values from 0 to 100, shown only as words. Fish and food cloud the water, plants clear it, and light turns the glass green.
// Neglect makes fish slower and their bubbles fewer. It never makes them ill. Numbers are the game's own, after real weekly care.
export const WATER = [[50, 'clear'], [80, 'a little cloudy'], [101, 'needs a change']], GLASS = [[40, 'clean'], [75, 'a bit green'], [101, 'needs a wipe']];
export const word = (table, v) => table.find(([to]) => v < to)[1];
export const mood = (at = tank.at) => tank.water[at].w < 50 ? 0 : tank.water[at].w < 80 ? 1 : 2; // 0 good, 1 cloudy, 2 needs a change
const LESS = [1, .7, .4];
// At home: the animal suits the theme of its tank. A floor it likes helps a little more. Not matching costs nothing.
export const atHome = i => THEMES[tank.looks[i.tank].theme].home(i.kind), likesFloor = i => !!FLOORS[tank.looks[i.tank].floor].likes?.(i.kind);
export const makes = i => { const p = part(i); return FISH[i.kind].day / HAPPY / 24 * (p < 1 / 3 ? 1 / 3 : p < 1 ? 2 / 3 : 1) * (i.special ? 2 : 1) * (happy(i) ? HAPPY : 1) * (favorites(i).length ? 1.2 : 1) * (atHome(i) ? 1.1 : 1) * (likesFloor(i) ? 1.1 : 1) * LESS[mood(i.tank)]; }; // bubbles an hour
export const pace = (at = tank.at) => [1, .9, .75][mood(at)];
// Plants give off oxygen in the light: a little for each one that is half grown or more, at most 2 bubbles an hour for a whole tank (owner: really small).
export const AIR = .15, AIR_MOST = 2;
export const air = (at = tank.at) => Math.min(AIR_MOST, tank.items.reduce((sum, i) => i.group === 'plant' && i.tank === at && part(i) >= .5 ? sum + AIR * part(i) : sum, 0)) * LESS[mood(at)];
// lit: which part of the time the light is on. Left out, it is the light of this moment.
export const income = lit => tank.items.reduce((sum, i) => i.group === 'fish' ? sum + makes(i) : sum, 0) + TANKS.reduce((sum, _, at) => sum + air(at) * (lit ?? (lightNow(at) === 'night' ? 0 : 1)), 0);
function flow(days) {
  for (let n = 0; n < TANKS.length; n++) {
    const all = here(n), fish = all.filter(i => i.group === 'fish'), q = tank.water[n], litres = size(n).litres;
    if (!fish.length) { q.since = Date.now(); continue; }
    const plants = Math.min(.5, all.reduce((sum, i) => i.group === 'plant' && part(i) > .5 ? sum + (FLOATS.has(i.kind) || BACK.has(i.kind) ? .1 : .05) : sum, 0) * 60 / litres);
    const cleaners = Math.min(3, fish.reduce((sum, i) => sum + (FISH[i.kind].family === 'pleco' ? 1 : ( { nerite: .5, amano: .4, ramshorn: .25, neongoby: .3 }[i.kind] ?? FISH[i.kind].family === 'shrimp' ? .15 : 0)), 0) * 60 / litres);
    const food = 1 + Math.min(.6, Math.max(0, tank.meals - 3) * .3) * (cleaners ? .5 : 1);
    q.w = Math.min(100, q.w + days * (1 + 7 * used(n) / litres * food * (1 - plants)) * (tank.looks[n].floor === 'gravel' ? .85 : 1));
    q.a = Math.min(100, Math.max(q.a, q.a + days * (4 * ({ grow: 1.3, amber: .6 }[tank.looks[n].light] ?? 1) * (1 + q.w / 100) * (1 - plants) - cleaners)));
    if (q.w >= 50 || q.a >= 40) q.since = Date.now();
  }
}

/* ---------- light ---------- */
// Daylight from 6 to 18, dark after that. The lamp comes on by itself from 18 to 23, and moonlight until morning. A switch by hand counts at any hour, until the next 6 or 18 o'clock.
export const hourNow = () => tank.hour ?? new Date().getHours();
export const nightTime = () => { const h = hourNow(); return h < 6 || h >= 18; };
export const lampOn = (at = tank.at) => tank.lamp && tank.lamp.until > Date.now() ? tank.lamp.on : tank.looks[at].light === 'moon' ? nightTime() : hourNow() >= 18 && hourNow() < 23;
export function switchLamp(on) { const d = new Date(), h = d.getHours(); if (h >= 18) d.setDate(d.getDate() + 1); tank.lamp = { on, until: d.setHours(h >= 6 && h < 18 ? 18 : 6, 0, 0, 0) }; }
// The light in a tank right now: day, night, or the lamp it has.
export const lightNow = (at = tank.at) => lampOn(at) ? tank.looks[at].light : nightTime() ? 'night' : 'day';

/* ---------- time ---------- */
// The rare visitor of the day stays for one hour, at the same local time for everyone, and always comes in one of its varieties.
const RARE = Object.keys(FISH).filter(k => looksOf(k));
export function rareToday(now = Date.now()) {
  const day = today(now), d = new Date(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), hour = 8 + Math.floor(mix(n * 53 + 11) * 14), can = RARE.filter(k => FISH[k].level <= Math.max(5, level() + 3)), kind = can[Math.floor(mix(n * 17 + 3) * can.length)];
  return { day, hour, kind, special: 1 + Math.floor(mix(n * 29 + 7) * looksOf(kind)), here: new Date(now).getHours() === hour && tank.met !== day };
}
// An insect comes once a day, and on some days twice (owner). The first one waits until the tank has been open for a few minutes, the second one at least four hours more.
export function bugDue(now = Date.now()) {
  const day = today(now), b = tank.bug; if (b.day !== day) { Object.assign(b, { day, n: 0, next: now + (TEST ? 1.5 : 3 + Math.random() * 15) * 6e4 }); save(); }
  if (b.n >= (mix(Math.round(day / DAY) * 31 + 5) < .5 ? 1 : 2) || now < b.next) return false; b.n++; b.next = now + (4 + Math.random() * 3) * 36e5; save(); return true;
}
export function visitor() { const rare = rareToday(); return rare.here ? { kind: rare.kind, special: rare.special, rare: true } : tank.guest; }
// How fast a plant grows on this floor and under this light.
const quick = i => { const l = tank.looks[i.tank]; return (l.floor === 'soil' && !FLOATS.has(i.kind) ? 1.25 : 1) * ({ grow: 1.25, amber: .8 }[l.light] ?? 1); };
// Moves everything to the present. Returns what happened, for the welcome message.
export function advance(visit) {
  const now = Date.now(), away = Math.max(0, now - tank.last) / HOUR, earned = income(away > 1 ? 17 / 24 : undefined) * Math.min(away, IDLE_CAP);
  tank.last = now; tank.bubbles += earned;
  const extra = visit ? Math.min(VISIT, away) : 0, before = level();
  for (const i of tank.items) i.grown += (away + extra) * (i.group === 'plant' ? quick(i) : 1);
  flow(away / 24);
  const happened = pass(now - Math.min(away, 24 * 60) * HOUR, now);
  // A wild visitor may be a kind the shop does not sell yet, up to three levels ahead.
  if (!tank.guest && Math.random() < away / CALLER_EVERY) { const all = Object.keys(FISH).filter(k => FISH[k].level <= level() + 3), fresh = all.filter(k => !tank.book[k]), from = fresh.length && Math.random() < .6 ? fresh : all, kind = from[Math.floor(Math.random() * from.length)]; tank.guest = { kind, special: randomLook(kind) }; }
  let gift = 0;
  if (tank.day !== today(now)) { tank.day = today(now); tank.meals = 0; tank.bubbles += gift = GIFT; bump('days'); }
  return { away, earned, gift, happened, gone: settle(), up: level() > before ? level() : 0 };
}
// Grown animals and plants give points once. Animals that reached the end of their life are remembered in the book.
export function settle() {
  const gone = [];
  for (const i of tank.items) if (!i.done && i.group !== 'rock' && part(i) === 1) { i.done = true; const fish = i.group === 'fish'; bump(fish ? 'grown' : 'plants'); earn(fish ? 'grown' : 'plant'); }
  for (const i of tank.items.filter(i => i.group === 'fish' && age(i) >= span(i))) {
    gone.push(i); earn('life', POINTS.life); bump('life');
    tank.memories.push({ kind: i.kind, special: i.special ?? 0, called: i.called ?? '', born: i.born, died: Math.round(i.born + span(i) * YEAR) });
  }
  if (gone.length) { tank.items = tank.items.filter(i => !gone.includes(i)); tank.memories = tank.memories.slice(-60); }
  return gone;
}
// Playtest only: moves the whole shelf forward in time.
export function skip(days) {
  for (const i of tank.items) { i.grown += days * 24; if (i.born) i.born -= days * DAY; if (i.cut) i.cut -= days * DAY; if (i.baby) i.baby -= days * DAY; if (i.rest) i.rest -= days * DAY; if (i.carry) i.carry.until -= days * DAY; }
  for (const e of tank.eggs) { e.laid -= days * DAY; e.until -= days * DAY; }
  for (const q of tank.water) { q.changed -= days * DAY; q.since -= days * DAY; }
  flow(Math.min(days, 60));
  const now = Date.now(), happened = pass(now - Math.min(days, 60) * DAY, now);
  return { gone: settle(), happened };
}
export { BACKDROPS, FAMILIES, FISH, FLOATS, isBetta, own, SCALES, SHAPES, stock };
