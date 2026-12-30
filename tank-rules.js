// The rules of the aquarium: what exists, what it costs, how time, levels, water and age work, and how a tank is saved. Nothing here touches the page.
import { mix } from './art-core.js';
import { VARIETY } from './art-fish.js';
import { BACKDROPS, FLOATS, SCALES, SHAPES } from './art-plants.js';
import { FAMILIES, FISH } from './fish-facts.js';

export const HOUR = 36e5, DAY = 24 * HOUR, YEAR = 365.25 * DAY;
// Playtest is a separate set of tanks for trying things out: free, unlocked, and each feeding is a full day of growth. boot.js decides.
export const TEST = 'playtest' in document.documentElement.dataset;
export const KEY = TEST ? 'aquarium-test' : 'aquarium';
const own = Object.hasOwn;

/* ---------- what you can put in ---------- */
// [name, price, level]
const list = rows => Object.fromEntries(Object.entries(rows).map(([k, [name, price, level]]) => [k, { name, price, level }]));
export const PLANTS = list({
  grass: ['Hairgrass', 5, 1], moss: ['Marimo moss ball', 10, 1], kelp: ['Pondweed', 15, 1], cabomba: ['Cabomba', 20, 1], val: ['Vallisneria', 20, 2], crypt: ['Cryptocoryne', 25, 2], fern: ['Java fern', 35, 3], leaf: ['Rotala', 30, 3], anubias: ['Anubias', 50, 4], red: ['Red ludwigia', 45, 5],
  sword: ['Amazon sword', 80, 6], tiger: ['Tiger lotus', 90, 8], lily: ['Water lily', 160, 9], sag: ['Dwarf sagittaria', 40, 3], carpet: ['Monte Carlo carpet', 60, 5],
  duck: ['Duckweed', 5, 2], salvinia: ['Water spangles', 15, 2], frogbit: ['Amazon frogbit', 30, 3], redroot: ['Red root floater', 45, 5], lettuce: ['Water lettuce', 60, 7],
  ambulia: ['Ambulia', 45, 1], hygro: ['Giant hygrophila', 55, 2], bacopa: ['Bacopa', 60, 3], hornwort: ['Hornwort', 70, 4], rotala: ['Rotala bush', 90, 6], giantval: ['Giant vallisneria', 100, 7], mosswall: ['Java moss wall', 110, 8], bamboo: ['Lucky bamboo', 120, 9], bolbitis: ['African water fern', 130, 10], ludwigia: ['Ludwigia super red', 150, 11], crinum: ['Crinum', 170, 12], jungle: ['Amazon sword thicket', 200, 13],
});
export const DECOR = list({
  pebble: ['River pebbles', 5, 1], stone: ['River stone', 15, 1], wood: ['Malaysian driftwood', 35, 1], lava: ['Lava rock', 25, 2], slate: ['Slate stack', 45, 3], log: ['Cholla log', 60, 4], pot: ['Terracotta pot', 50, 4], arch: ['Rock cave', 70, 5], coco: ['Coconut cave', 75, 6], dragon: ['Dragon stone', 85, 6], spider: ['Spider wood', 110, 7], seiryu: ['Seiryu stone', 140, 8], manzanita: ['Manzanita branch', 180, 9],
  ridge: ['Stone ridge', 120, 3], stump: ['Old tree stump', 150, 5], poles: ['Bamboo poles', 160, 7], petrified: ['Petrified wood', 180, 9], span: ['Driftwood arch', 220, 10], cliff: ['Standing stone', 260, 11], roots: ['Mangrove roots', 300, 12], bonsai: ['Bonsai driftwood', 400, 14],
});
// Tall or wide things for the back of the tank.
export const BACK = new Set(['ambulia', 'hygro', 'bacopa', 'hornwort', 'rotala', 'giantval', 'mosswall', 'bamboo', 'bolbitis', 'ludwigia', 'crinum', 'jungle', 'ridge', 'stump', 'poles', 'petrified', 'span', 'cliff', 'roots', 'bonsai']);
const SCENE_AT = { none: 1, haze: 1, cliff: 3, roots: 5, bamboo: 7, valley: 9, film: 4 };
export const SCENES = Object.fromEntries(Object.entries(BACKDROPS).map(([k, name]) => [k, { name, price: 0, level: SCENE_AT[k] ?? 1 }]));
// Each tank can grow. litres is the stocking limit: every animal takes the litres listed as room in fish-facts.js.
export const SIZES = [
  { litres: 60, w: 470, h: 256, plant: 14, rock: 8, level: 1 }, { litres: 120, w: 640, h: 300, plant: 20, rock: 10, price: 200, level: 4 },
  { litres: 240, w: 860, h: 350, plant: 28, rock: 14, price: 700, level: 8 }, { litres: 450, w: 1120, h: 410, plant: 40, rock: 18, price: 2000, level: 12 },
];
export const MOST = 80; // more moving animals than this in one tank would slow down older phones
export const TANKS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19]; // the level that opens each place on the shelf
export const FOODS = {
  // heavy food sinks to the sand, where only bottom animals and its fans go for it. bites: how long one piece lasts. Fans grow twice as much from it.
  // Sources: fishyhub.com, aquariadise.com and gensou.sg feeding guides, December 2026.
  flake: { name: 'Flakes', price: 0, fans: [], n: m => 6 + m * 2, fall: 1 },
  wafer: { name: 'Sinking wafers', price: 6, fans: ['cory', 'shrimp', 'pleco', 'loach'], n: m => 2 + m / 10, fall: 2.2, heavy: true, bites: 16 },
  daphnia: { name: 'Daphnia', price: 8, fans: ['guppy', 'pygmy', 'rasbora', 'danio'], n: m => 10 + m * 1.5, fall: .45 },
  brine: { name: 'Brine shrimp', price: 10, fans: ['tetra', 'gourami', 'angel'], n: m => 8 + m * 1.2, fall: .6 },
  veg: { name: 'Cucumber slices', price: 6, fans: ['shrimp', 'pleco', 'molly', 'goldfish'], n: m => 1 + m / 30, fall: 1.5, heavy: true, bites: 60 },
  blood: { name: 'Bloodworms', price: 15, fans: ['betta', 'cichlid', 'cory', 'loach'], n: m => 6 + m, fall: .9 },
};
export const loves = (kind, food) => FOODS[food].fans.includes(kind) || FOODS[food].fans.includes(FISH[kind].family);
// hours: time until fully grown. Decor does not grow, moss does.
export const GROUPS = {
  fish: { kinds: FISH, hours: 72, many: 'fish and shrimp' }, plant: { kinds: PLANTS, hours: 120, many: 'plants' }, rock: { kinds: DECOR, hours: 240, many: 'pieces' },
};
export const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = TEST ? 24 : 2, GIFT = 20, IDLE_CAP = 72, NEW_KIND = 25, SPECIAL = TEST ? 1 / 3 : 1 / 12, CALLER_EVERY = 8, HAPPY = 1.5;
export const RIVER = 12, FIRST = 50; // releasing a grown animal pays this many hours of its bubbles, and the first of a kind pays extra
// Every animal has a character, which sets its pace and what it does.
export const TRAITS = [['bold', 1.15], ['shy', .85], ['curious', 1], ['lazy', .65], ['playful', 1.3], ['calm', .85]];

/* ---------- levels ---------- */
// Points needed for each level. Two short visits a day reach level 20 in about 80 days.
export const LEVELS = [0, 20, 50, 90, 150, 230, 330, 460, 620, 810, 1030, 1290, 1590, 1930, 2310, 2730, 3190, 3690, 4240, 4840];
export const levelAt = xp => LEVELS.filter(n => xp >= n).length;
export const level = () => levelAt(tank.xp);
const PAY = { visit: [10, 1], feed: [5, 3], care: [5, 3], play: [2, 6] }; // points, and how often a day they count
// Everything that opens at one level, by name.
export const opensAt = n => [
  ...Object.values(FISH).filter(f => f.level === n).map(f => f.name), ...[...Object.values(PLANTS), ...Object.values(DECOR), ...Object.values(SCENES)].filter(s => s.level === n).map(s => s.name),
  ...SIZES.filter(s => s.level === n && n > 1).map(s => `${s.litres} litre tanks`), ...TANKS.includes(n) && n > 1 ? [`tank ${TANKS.indexOf(n) + 1}`] : [],
];
// Adds points and returns the new level, or 0 if it stayed the same.
export function earn(what, points) {
  const now = today(), before = level();
  if (tank.today.day !== now) tank.today = { day: now, visit: 0, feed: 0, care: 0, play: 0 };
  if (own(PAY, what)) { const [pay, most] = PAY[what]; if (tank.today[what] >= most) return 0; tank.today[what]++; points = pay; }
  tank.xp += points;
  const after = level();
  for (let n = before + 1; n <= after; n++) tank.bubbles += n * 10;
  return after > before ? after : 0;
}
export const unlocked = s => tank.free || level() >= s.level;
export const opened = () => tank.free ? TANKS.length : Math.max(tank.had, TANKS.filter(n => level() >= n).length);

/* ---------- saved tanks ---------- */
export const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const looksOf = kind => VARIETY[kind]?.length ?? 0;
export const randomLook = kind => looksOf(kind) && Math.random() < SPECIAL ? 1 + Math.floor(Math.random() * looksOf(kind)) : 0;
// Years this animal will live, between the shortest and longest usual age of its kind.
export const span = i => { const [a, b] = FISH[i.kind].life; return a + (b - a) * mix(Math.round(i.born / 1000) % 1e6 * 7 + i.id * 31); };
export const age = i => (Date.now() - i.born) / YEAR;
const water = () => ({ w: 0, a: 0, changed: 0 });
const pots = n => Array.from({ length: TANKS.length }, () => n());

// The playtest shelf starts with six finished tanks, each around one group of fish.
const SHOW = [
  { size: 3, scene: 'haze', fish: { neon: 8, rummy: 8, cardinal: 6, ember: 6, emperor: 5, guppy: 3, cobra: 2, koi: 3, endler: 3, bronze: 4, panda: 4, julii: 3, sterbai: 3, pygmy: 4, angel: 2, cherry: 3, amano: 2, crystal: 2, blue: 2, matano: 2 },
    items: [['giantval', .05, 1, 3, 1], ['ambulia', .15, 1, 2, 2], ['rotala', .24, 2, 2, 3], ['hygro', .33, 1, 2, 1], ['wood', .3, 7, 4, 5], ['anubias', .27, 9, 2, 2], ['fern', .37, 9, 2, 3], ['slate', .42, 4, 2, 0], ['carpet', .16, 12, 3, 1], ['sword', .47, 2, 3, 2], ['moss', .43, 12, 2, 2], ['crypt', .5, 11, 2, 3], ['stone', .57, 10, 1, 2], ['span', .72, 5, 3, 1], ['ludwigia', .66, 1, 2, 2], ['hornwort', .84, 1, 2, 4], ['mosswall', .77, 2, 2, 2], ['bacopa', .9, 2, 2, 1], ['bamboo', .97, 1, 2, 3], ['log', .79, 11, 1, 1], ['sag', .9, 12, 2, 2], ['pebble', .63, 13, 2, 3], ['salvinia', .1, 5, 3, 1], ['frogbit', .27, 5, 3, 1], ['redroot', .62, 5, 2, 2], ['lettuce', .88, 5, 2, 3]] },
  { size: 2, scene: 'roots', fish: { harlequin: 8, chili: 8, scissor: 6, zebra: 6, galaxy: 6, dwarfg: 2, honey: 4, pearl: 2, kuhli: 5, bamboo: 2 },
    items: [['roots', .16, 2, 2, 1], ['crinum', .3, 1, 2, 2], ['bolbitis', .1, 7, 2, 1], ['crypt', .24, 10, 3, 2], ['wood', .42, 8, 2, 3], ['stump', .68, 3, 2, 2], ['rotala', .56, 1, 1, 2], ['giantval', .8, 1, 2, 3], ['jungle', .92, 2, 2, 1], ['fern', .74, 10, 2, 4], ['carpet', .52, 12, 2, 2], ['stone', .86, 11, 1, 1], ['moss', .37, 13, 1, 1], ['frogbit', .2, 5, 3, 2], ['salvinia', .5, 5, 3, 1], ['lettuce', .82, 5, 2, 1]] },
  { size: 1, scene: 'bamboo', fish: { betta: 1 }, looks: true, items: [['bamboo', .08, 1, 2, 2], ['lily', .28, 3, 2, 0], ['anubias', .32, 9, 3, 1], ['spider', .52, 5, 2, 1], ['mosswall', .72, 1, 2, 1], ['lily', .66, 4, 2, 4], ['poles', .92, 2, 2, 2], ['anubias', .78, 10, 2, 3], ['pebble', .45, 13, 2, 3], ['salvinia', .5, 5, 2, 1], ['redroot', .9, 5, 2, 0]] },
  { size: 3, scene: 'valley', fish: { goldfish: 3, fantail: 2, oranda: 3 }, items: [['cliff', .32, 2, 2, 1], ['ridge', .42, 6, 2, 2], ['stone', .22, 9, 2, 3], ['anubias', .36, 9, 3, 1], ['giantval', .06, 1, 3, 2], ['bacopa', .15, 2, 2, 3], ['bonsai', .76, 4, 3, 2], ['carpet', .7, 11, 3, 1], ['crypt', .9, 8, 3, 2], ['hygro', .96, 1, 2, 2], ['pebble', .55, 12, 3, 3], ['sag', .12, 12, 2, 1], ['frogbit', .1, 5, 3, 1]] },
  { size: 3, scene: 'cliff', fish: { oscar: 2, pleco: 1, clown: 5 }, items: [['stump', .18, 3, 4, 1], ['cliff', .84, 2, 3, 3], ['ridge', .72, 8, 3, 1], ['log', .36, 9, 4, 2], ['wood', .55, 6, 4, 0], ['giantval', .05, 1, 4, 1], ['jungle', .95, 1, 3, 2], ['anubias', .46, 10, 3, 2], ['pebble', .3, 13, 3, 1]] },
  { size: 3, scene: 'haze', fish: { ram: 2, krib: 2, yellowlab: 4, convict: 2, yoyo: 5, giant: 6, molly: 3, blackmolly: 2, platy: 3, bristle: 1, l46: 1, vampire: 1, discus: 2 }, items: [['seiryu', .2, 4, 4, 2], ['arch', .4, 6, 3, 1], ['slate', .52, 9, 2, 5], ['coco', .3, 11, 2, 1], ['pot', .64, 10, 2, 2], ['petrified', .82, 4, 3, 1], ['val', .06, 2, 3, 1], ['cabomba', .12, 2, 3, 3], ['hygro', .72, 1, 2, 3], ['ludwigia', .94, 1, 2, 1], ['log', .88, 11, 2, 3], ['sword', .28, 2, 3, 1], ['grass', .58, 12, 3, 2], ['stone', .46, 12, 1, 4], ['salvinia', .15, 5, 3, 1]] },
];
function showroom(at, first) {
  const { size, scene, fish, looks, items } = SHOW[at], out = [], now = Date.now();
  const put = (group, kind, grown, x, y, more) => out.push({ id: first++, tank: at, group, kind, grown, x, y, ...more });
  for (const [kind, x, y, s, shape] of items) own(PLANTS, kind) ? put('plant', kind, 120, x, y, { size: s, shape, cut: 0, done: true }) : put('rock', kind, 90, x, y, { size: s, shape });
  for (const [kind, n] of Object.entries(fish)) { const all = looks ? looksOf(kind) + 1 : n; for (let k = 0; k < all; k++) { const look = looks ? k : k > 0 && k <= looksOf(kind) && k < n ? k : 0; put('fish', kind, 72, .5, 1, { trait: first % TRAITS.length, trust: first % 13, done: true, born: now - (.1 + mix(first * 13) * .8) * FISH[kind].life[0] * YEAR, ...look && { special: look } }); } }
  return { size, scene, items: out };
}
export const showrooms = SHOW.length;
export function fill(at, which = at % SHOW.length) {
  const s = showroom(which, tank.next);
  for (const i of s.items) i.tank = at;
  tank.items = [...tank.items.filter(i => i.tank !== at), ...s.items]; tank.next += s.items.length; tank.sizes[at] = s.size; tank.scenes[at] = s.scene; tank.water[at] = water();
}
const blank = now => ({ v: 4, born: now, last: now, day: today(now), fed: 0, meals: 0, bubbles: 30, xp: 0, had: 1, free: TEST, next: 4, guest: null, met: 0, at: 0, lamp: false, color: true, river: {}, cuttings: {}, memories: [], today: { day: 0, visit: 0, feed: 0, care: 0, play: 0 }, sizes: pots(() => 0), scenes: pots(() => 'haze'), water: pots(water), book: { guppy: 1 }, items: [
  { id: 1, tank: 0, group: 'fish', kind: 'guppy', grown: 24, x: .5, y: 0, trait: 2, trust: 0, born: now - 20 * DAY },
  { id: 2, tank: 0, group: 'plant', kind: 'grass', grown: 30, x: .22, y: 9, size: 2, shape: 0 },
  { id: 3, tank: 0, group: 'rock', kind: 'pebble', grown: 0, x: .74, y: 6, size: 2, shape: 3 },
] });
function fresh() {
  tank = blank(Date.now());
  if (TEST) {
    tank.items = []; tank.lamp = true; tank.xp = 900; // by lamp light they stay awake in the evening too
    for (let n = 0; n < SHOW.length; n++) fill(n);
    tank.water[1] = { w: 62, a: 55, changed: 0 }; tank.water[3] = { w: 85, a: 80, changed: 0 };
    for (const k of Object.keys(FISH)) tank.book[k] = 2 ** (looksOf(k) + 1) - 1;
  }
  return tank;
}
const MOVED = { tetra: 'neon', gold: 'ember', clown: 'endler', puffer: 'bronze', koi: 'cobra', cat: 'panda', horse: 'cherry', jelly: 'amano', turtle: 'blue', angler: 'emperor', whale: 'discus', oar: 'betta', manta: 'angel', coral: 'sword', shell: 'wood' }; // the first previews had sea animals
const RENAMED = { castle: 'seiryu', tuxedo: 'koi', skirt: 'emperor', peppered: 'julii' };
const num = (v, or) => Number.isFinite(v) ? v : or, whole = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function read(text) {
  const raw = JSON.parse(text), base = blank(Date.now()), now = Date.now(), old = raw?.v !== 4;
  if (!Array.isArray(raw?.items)) return base;
  const scale = raw.v >= 2 ? 1 : 176, name = k => { const was = !(raw.v >= 3) && own(MOVED, k) ? MOVED[k] : k; return old && own(RENAMED, was) ? RENAMED[was] : was; };
  const items = raw.items.filter(Boolean).map(i => ({ ...i, kind: name(i.kind) })).filter(i => own(GROUPS, i.group) && own(GROUPS[i.group].kinds, i.kind)).map((i, n) => {
    const grown = Math.max(0, num(i.grown, 0)), out = { id: n + 1, tank: clamp(Math.floor(num(i.tank, 0)), 0, TANKS.length - 1), group: i.group, kind: i.kind, grown, x: clamp(num(i.x / scale, .5), .03, .97), y: clamp(num(i.y, 5), 1, 13) };
    if (i.group !== 'fish') return { ...out, size: SCALES[i.size] ? i.size : 2, shape: whole(i.shape, SHAPES) ? i.shape : n % SHAPES, cut: num(i.cut, 0) };
    const look = i.special === true || i.shadow === true ? 1 : whole(i.special, looksOf(i.kind) + 1) ? i.special : 0;
    return { ...out, trait: TRAITS[i.trait] ? i.trait : Math.floor(mix(n * 97 + 5) * TRAITS.length), trust: clamp(Math.floor(num(i.trust, 0)), 0, 12), played: num(i.played, 0), born: Math.min(now, num(i.born, now - grown * HOUR)), done: i.done === true || old && grown >= 72, ...typeof i.called === 'string' && i.called && { called: i.called.slice(0, 16) }, ...look && look <= looksOf(i.kind) && { special: look } };
  });
  // The book holds one bit per look: 1 for the usual one, 2 for the first variety, and so on.
  const book = {};
  for (const [k, v] of Object.entries(raw.v >= 3 && raw.book || {})) { const to = name(k); if (own(FISH, to)) book[to] = clamp(old && v === 2 ? 3 : Math.floor(num(v, 1)), 1, 511) & 2 ** (looksOf(to) + 1) - 1; }
  for (const i of items) if (i.group === 'fish') book[i.kind] = (book[i.kind] ?? 0) | 1 | 2 ** (i.special ?? 0);
  const guest = raw.guest && own(FISH, name(raw.guest.kind)) ? { kind: name(raw.guest.kind), special: clamp(Math.floor(num(raw.guest.special === true ? 1 : raw.guest.special, 0)), 0, looksOf(name(raw.guest.kind))) } : null;
  const counts = (o, keys) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [name(k), v]).filter(([k, v]) => own(keys, k) && v > 0).map(([k, v]) => [k, Math.floor(num(v, 0))]));
  const xp = old ? Object.keys(book).length * 30 : Math.max(0, num(raw.xp, 0)), had = Math.max(1, ...items.map(i => i.tank + 1), old ? [0, 3, 5, 7, 9, 11, 13, 15, 17, 19].filter(n => Object.keys(book).length >= n).length : num(raw.had, 1));
  return { ...base, at: clamp(Math.floor(num(raw.at, 0)), 0, TANKS.length - 1), lamp: raw.lamp === true, color: raw.color !== false, free: TEST && raw.free !== false, xp, had: Math.min(TANKS.length, had), river: counts(raw.river, FISH), cuttings: counts(raw.cuttings, PLANTS),
    memories: (Array.isArray(raw.memories) ? raw.memories : []).filter(m => m && own(FISH, m.kind)).slice(-60).map(m => ({ kind: m.kind, special: whole(m.special, 10) ? m.special : 0, called: typeof m.called === 'string' ? m.called.slice(0, 16) : '', born: num(m.born, now), died: num(m.died, now) })),
    today: { ...base.today, ...Object.fromEntries(Object.keys(base.today).map(k => [k, num(raw.today?.[k], 0)])) }, sizes: base.sizes.map((_, n) => SIZES[raw.sizes?.[n]] ? raw.sizes[n] : 0), scenes: base.scenes.map((s, n) => own(SCENES, raw.scenes?.[n] ?? '') ? raw.scenes[n] : s),
    water: base.water.map((w, n) => ({ w: clamp(num(raw.water?.[n]?.w, 0), 0, 100), a: clamp(num(raw.water?.[n]?.a, 0), 0, 100), changed: num(raw.water?.[n]?.changed, 0) })), born: num(raw.born, now), last: num(raw.last, now), day: num(raw.day, 0), fed: num(raw.fed, 0), meals: num(raw.meals, 0), met: num(raw.met, 0), bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, guest, book, items };
}
export let tank;
export let canSave = true;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } };
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };
// Reads the saved tanks again. Returns true if there were none and new ones were made.
export function reload() { const saved = load(); if (saved) { tank = saved; return false; } if (tank) return false; fresh(); return true; }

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
export const reward = i => Math.round(FISH[i.kind].rate * 3 * RIVER * (i.special ? 2 : 1));
export const found = () => Object.keys(tank.book).length;
// Most kinds want company of their own in the same tank; some want to be the only one. A favorite plant or piece makes any of them happier.
export const company = i => tank.items.filter(o => o.kind === i.kind && o.tank === i.tank).length;
export const happy = i => { const want = FISH[i.kind].group; return want === 1 ? company(i) === 1 : company(i) >= want; };
export const favorites = i => tank.items.filter(o => o.tank === i.tank && o.group !== 'fish' && FISH[i.kind].loves.includes(o.kind));
export const old = i => age(i) > span(i) * .85;

/* ---------- water ---------- */
// Two values from 0 to 100, shown only as words. Fish and food cloud the water, plants clear it, and light turns the glass green.
// Neglect makes fish slower and their bubbles fewer. It never makes them ill. Numbers are the game's own, after real weekly care.
export const WATER = [[50, 'clear'], [80, 'a little cloudy'], [101, 'needs a change']], GLASS = [[40, 'clean'], [75, 'a bit green'], [101, 'needs a wipe']];
export const word = (table, v) => table.find(([to]) => v < to)[1];
export const mood = (at = tank.at) => tank.water[at].w < 50 ? 0 : tank.water[at].w < 80 ? 1 : 2; // 0 good, 1 cloudy, 2 needs a change
const LESS = [1, .7, .4];
export const pace = (at = tank.at) => [1, .9, .75][mood(at)];
export const income = () => tank.items.reduce((sum, i) => { if (i.group !== 'fish') return sum; const p = part(i); return sum + FISH[i.kind].rate * (p < 1 / 3 ? 1 : p < 1 ? 2 : 3) * (i.special ? 2 : 1) * (happy(i) ? HAPPY : 1) * (favorites(i).length ? 1.2 : 1) * LESS[mood(i.tank)]; }, 0);
function flow(days) {
  for (let n = 0; n < TANKS.length; n++) {
    const all = here(n), fish = all.filter(i => i.group === 'fish'), q = tank.water[n], litres = size(n).litres;
    if (!fish.length) continue;
    const plants = Math.min(.5, all.reduce((sum, i) => i.group === 'plant' && part(i) > .5 ? sum + (FLOATS.has(i.kind) || BACK.has(i.kind) ? .1 : .05) : sum, 0) * 60 / litres);
    const cleaners = Math.min(3, fish.reduce((sum, i) => sum + (FISH[i.kind].family === 'pleco' ? 1 : i.kind === 'amano' ? .4 : FISH[i.kind].family === 'shrimp' ? .15 : 0), 0) * 60 / litres);
    const food = 1 + Math.min(.6, Math.max(0, tank.meals - 3) * .3) * (cleaners ? .5 : 1);
    q.w = Math.min(100, q.w + days * (1 + 7 * used(n) / litres * food * (1 - plants)));
    q.a = Math.min(100, Math.max(q.a, q.a + days * (4 * (tank.lamp ? 1.4 : 1) * (1 + q.w / 100) * (1 - plants) - cleaners)));
  }
}

/* ---------- time ---------- */
// The rare visitor of the day stays for one hour, at the same local time for everyone, and always comes in one of its varieties.
const RARE = Object.keys(FISH).filter(k => looksOf(k));
export function rareToday(now = Date.now()) {
  const day = today(now), d = new Date(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), hour = 8 + Math.floor(mix(n * 53 + 11) * 14), can = RARE.filter(k => FISH[k].level <= Math.max(5, level() + 3)), kind = can[Math.floor(mix(n * 17 + 3) * can.length)];
  return { day, hour, kind, special: 1 + Math.floor(mix(n * 29 + 7) * looksOf(kind)), here: new Date(now).getHours() === hour && tank.met !== day };
}
export function visitor() { const rare = rareToday(); return rare.here ? { kind: rare.kind, special: rare.special, rare: true } : tank.guest; }
// Moves everything to the present. Returns what happened, for the welcome message.
export function advance(visit) {
  const now = Date.now(), away = Math.max(0, now - tank.last) / HOUR, earned = income() * Math.min(away, IDLE_CAP);
  tank.last = now; tank.bubbles += earned;
  const extra = visit ? Math.min(VISIT, away) : 0, before = level();
  for (const i of tank.items) i.grown += away + extra;
  flow(away / 24);
  // A wild visitor may be a kind the shop does not sell yet, up to three levels ahead.
  if (!tank.guest && Math.random() < away / CALLER_EVERY) { const all = Object.keys(FISH).filter(k => FISH[k].level <= level() + 3), fresh = all.filter(k => !tank.book[k]), from = fresh.length && Math.random() < .6 ? fresh : all, kind = from[Math.floor(Math.random() * from.length)]; tank.guest = { kind, special: randomLook(kind) }; }
  let gift = 0;
  if (tank.day !== today(now)) { tank.day = today(now); tank.meals = 0; tank.bubbles += gift = GIFT; }
  return { away, earned, gift, gone: settle(), up: level() > before ? level() : 0 };
}
// Grown animals and plants give points once. Animals that reached the end of their life are remembered in the book.
export function settle() {
  const gone = [];
  for (const i of tank.items) if (!i.done && i.group !== 'rock' && part(i) === 1) { i.done = true; earn('grown', i.group === 'fish' ? 15 : 10); }
  for (const i of tank.items.filter(i => i.group === 'fish' && age(i) >= span(i))) {
    gone.push(i); earn('life', 25);
    tank.memories.push({ kind: i.kind, special: i.special ?? 0, called: i.called ?? '', born: i.born, died: Math.round(i.born + span(i) * YEAR) });
  }
  if (gone.length) { tank.items = tank.items.filter(i => !gone.includes(i)); tank.memories = tank.memories.slice(-60); }
  return gone;
}
// Playtest only: moves the whole shelf forward in time.
export function skip(days) {
  for (const i of tank.items) { i.grown += days * 24; if (i.born) i.born -= days * DAY; if (i.cut) i.cut -= days * DAY; }
  for (const q of tank.water) q.changed -= days * DAY;
  flow(Math.min(days, 60));
  return settle();
}
export { BACKDROPS, FAMILIES, FISH, FLOATS, own, SCALES, SHAPES };
