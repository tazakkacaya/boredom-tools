// A small idle game: freshwater tanks that grow in real time, also while the site is closed. Nothing in them can die.
import { FAMILIES, FISH } from './fish-facts.js';
import { COLOR, mix, PASTELS, tone } from './art-core.js';
import { fishLong, fishShape, VARIETY } from './art-fish.js';
import { FLOATS, plantShape, rockShape, SCALES, SHAPES } from './art-plants.js';

const $ = s => document.querySelector(s);
const TOP = 24, HOUR = 36e5;
let H = 256, SAND = 212; // the size of the tank on show; fit() sets them
// Playtest is a separate tank for trying things out: free, every kind in the shop, and each feeding is a full day of growth. boot.js decides.
export const TEST = 'playtest' in document.documentElement.dataset;
const KEY = TEST ? 'aquarium-test' : 'aquarium';
let W = 470; // the tank is as wide as the window allows, so positions are saved as a share of it

/* ---------- what you can put in ---------- */
const only = test => Object.fromEntries(Object.entries(FISH).filter(([, s]) => test(s)));
const SHOP = only(s => s.shop), RARE = only(s => s.family === 'rare'), WILD = only(s => !s.shop && s.family !== 'rare');
const PLANTS = {
  grass: { name: 'Hairgrass', price: 5 }, moss: { name: 'Marimo moss ball', price: 10 }, kelp: { name: 'Pondweed', price: 15 }, val: { name: 'Vallisneria', price: 20 }, cabomba: { name: 'Cabomba', price: 20 },
  crypt: { name: 'Cryptocoryne', price: 25 }, leaf: { name: 'Rotala', price: 30 }, fern: { name: 'Java fern', price: 35 }, red: { name: 'Red ludwigia', price: 45 }, anubias: { name: 'Anubias', price: 50 },
  sword: { name: 'Amazon sword', price: 80 }, tiger: { name: 'Tiger lotus', price: 90 }, lily: { name: 'Water lily', price: 160 },
  duck: { name: 'Duckweed', price: 5 }, salvinia: { name: 'Water spangles', price: 15 }, frogbit: { name: 'Amazon frogbit', price: 30 }, redroot: { name: 'Red root floater', price: 45 }, lettuce: { name: 'Water lettuce', price: 60 },
};
const DECOR = {
  pebble: { name: 'River pebbles', price: 5 }, stone: { name: 'River stone', price: 15 }, lava: { name: 'Lava rock', price: 25 }, wood: { name: 'Malaysian driftwood', price: 35 },
  slate: { name: 'Slate stack', price: 45 }, log: { name: 'Cholla log', price: 60 }, arch: { name: 'Rock cave', price: 70 }, dragon: { name: 'Dragon stone', price: 85 },
  spider: { name: 'Spider wood', price: 110 }, seiryu: { name: 'Seiryu stone', price: 140 }, manzanita: { name: 'Manzanita branch', price: 180 },
};
// The food menu. heavy food sinks to the sand, where only bottom animals and its fans go for it. bites: how long one piece lasts.
// Fans grow twice as much from it. Sources: fishyhub.com, aquariadise.com and gensou.sg feeding guides, December 2026.
const FOODS = {
  flake: { name: 'Flakes', price: 0, fans: [], n: m => 6 + m * 2, fall: 1 },
  wafer: { name: 'Sinking wafers', price: 6, fans: ['cory', 'shrimp'], n: m => 2 + m / 10, fall: 2.2, heavy: true, bites: 16 },
  daphnia: { name: 'Daphnia', price: 8, fans: ['guppy', 'pygmy'], n: m => 10 + m * 1.5, fall: .45 },
  brine: { name: 'Brine shrimp', price: 10, fans: ['tetra', 'angel'], n: m => 8 + m * 1.2, fall: .6 },
  veg: { name: 'Cucumber slices', price: 6, fans: ['shrimp'], n: m => 1 + m / 30, fall: 1.5, heavy: true, bites: 60 },
  blood: { name: 'Bloodworms', price: 15, fans: ['betta', 'angel', 'discus', 'cory'], n: m => 6 + m, fall: .9 },
};
const loves = (kind, food) => FOODS[food].fans.includes(kind) || FOODS[food].fans.includes(FISH[kind].family);
// Each tank can grow. litres is the stocking limit: every animal takes the litres listed as room in fish-facts.js.
const SIZES = [
  { litres: 60, w: 470, h: 256, plant: 10, rock: 6 }, { litres: 120, w: 640, h: 300, plant: 14, rock: 8, price: 200 },
  { litres: 240, w: 860, h: 350, plant: 20, rock: 11, price: 700 }, { litres: 450, w: 1120, h: 410, plant: 28, rock: 15, price: 2000 },
];
const MOST = 80; // more moving animals than this in one tank would slow down older phones
// hours: time until fully grown. Decor does not grow, moss does.
const GROUPS = {
  fish: { kinds: FISH, shop: TEST ? FISH : SHOP, hours: 72, many: 'fish and shrimp' },
  plant: { kinds: PLANTS, shop: PLANTS, hours: 120, many: 'plants' },
  rock: { kinds: DECOR, shop: DECOR, hours: 240, many: 'pieces' },
};
const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = TEST ? 24 : 2, GIFT = 20, IDLE_CAP = 72, NEW_KIND = 25, SPECIAL = TEST ? 1 / 3 : 1 / 12, CALLER_EVERY = 8, HAPPY = 1.5;
const RIVER = 12, FIRST = 50; // releasing a grown animal pays this many hours of its bubbles, and the first of a kind pays extra
// Every animal has a character, which sets its pace and what it does.
const TRAITS = [['bold', 1.15], ['shy', .85], ['curious', 1], ['lazy', .65], ['playful', 1.3], ['calm', .85]];
// How many kinds the book needs before each tank opens. The first is there from the start.
const OPENS = [0, 3, 5, 7, 9, 11, 13, 15, 17, 19];

/* ---------- saved tank ---------- */
const own = Object.hasOwn;
const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
// The playtest tank starts with grown animals of every kind, in groups large enough to show how they behave.
const GROUP = { guppy: 2, cobra: 2, tuxedo: 2, endler: 2, neon: 6, cardinal: 6, ember: 6, rummy: 6, skirt: 6, bronze: 3, panda: 3, pygmy: 4, sterbai: 3, peppered: 3, cherry: 2, blue: 2, amano: 2, crystal: 2, matano: 2, betta: 1, angel: 2, discus: 2 };
// kind, place, depth, size, shape
const SCENE = [['kelp', .05, 3, 2, 2], ['val', .1, 2, 2, 1], ['grass', .13, 10, 2, 1], ['seiryu', .17, 4, 2, 0], ['moss', .23, 11, 2, 2], ['cabomba', .26, 2, 3, 2], ['crypt', .31, 9, 2, 3], ['wood', .36, 4, 3, 5], ['fern', .4, 6, 2, 3], ['slate', .45, 3, 2, 0], ['leaf', .5, 2, 2, 3], ['log', .52, 9, 1, 1], ['anubias', .58, 8, 2, 2], ['manzanita', .61, 3, 4, 2],
  ['sword', .68, 3, 3, 2], ['lava', .72, 10, 1, 3], ['red', .76, 2, 2, 2], ['dragon', .8, 5, 2, 1], ['pebble', .85, 11, 2, 3], ['spider', .89, 4, 2, 4], ['tiger', .95, 6, 2, 2], ['duck', .08, 5, 2, 0], ['frogbit', .24, 5, 3, 1], ['redroot', .47, 5, 3, 2], ['lettuce', .7, 5, 2, 3], ['salvinia', .9, 5, 3, 1]];
const everything = (at, first) => {
  const put = (group, kind, grown, x, y, more) => ({ id: first++, tank: at, group, kind, grown, x, y, ...more });
  return [...SCENE.map(([kind, x, y, size, shape]) => own(PLANTS, kind) ? put('plant', kind, 120, x, y, { size, shape }) : put('rock', kind, 90, x, y, { size, shape })),
    ...Object.entries(GROUP).flatMap(([kind, n]) => Array.from({ length: n }, (_, k) => put('fish', kind, 72, .5, 1, { trait: first % TRAITS.length, ...k === 1 && own(VARIETY, kind) && { special: true } })))];
};
const fresh = () => {
  const now = Date.now();
  if (TEST) { const items = everything(0, 1); return { v: 3, born: now, last: now, day: today(now), fed: 0, bubbles: 0, next: items.length + 1, guest: null, met: 0, at: 0, lamp: true, color: true, river: {}, sizes: OPENS.map((_, n) => n ? 0 : 3), book: Object.fromEntries(Object.keys(FISH).map(k => [k, own(VARIETY, k) ? 2 : 1])), items }; }
  return { v: 3, born: now, last: now, day: today(now), fed: 0, bubbles: 30, next: 4, guest: null, met: 0, at: 0, lamp: false, color: true, river: {}, sizes: OPENS.map(() => 0), book: { guppy: 1 }, items: [
    { id: 1, tank: 0, group: 'fish', kind: 'guppy', grown: 24, x: .5, y: 0, trait: 2 },
    { id: 2, tank: 0, group: 'plant', kind: 'grass', grown: 30, x: .22, y: 5, size: 2, shape: 0 },
    { id: 3, tank: 0, group: 'rock', kind: 'pebble', grown: 0, x: .74, y: 6, size: 2, shape: 3 },
  ] };
};
// The first previews had sea animals; those tanks keep their size with freshwater ones.
const MOVED = { tetra: 'neon', gold: 'ember', clown: 'endler', puffer: 'bronze', koi: 'cobra', cat: 'panda', horse: 'cherry', jelly: 'amano', turtle: 'blue', angler: 'skirt', whale: 'discus', oar: 'betta', manta: 'angel', coral: 'sword', shell: 'wood' };
const RENAMED = { castle: 'seiryu' }; // the castle made way for more stones and wood
const num = (v, or) => Number.isFinite(v) ? v : or;
function read(text) {
  const raw = JSON.parse(text), base = fresh();
  if (!Array.isArray(raw?.items)) return base;
  const scale = raw.v >= 2 ? 1 : 176; // the very first version counted in its own pixels
  const items = raw.items.map(i => i && raw.v !== 3 && own(MOVED, i.kind) ? { ...i, kind: MOVED[i.kind] } : i && own(RENAMED, i.kind) ? { ...i, kind: RENAMED[i.kind] } : i).filter(i => i && own(GROUPS, i.group) && own(GROUPS[i.group].kinds, i.kind))
    .map((i, n) => ({ id: n + 1, tank: Math.min(OPENS.length - 1, Math.max(0, Math.floor(num(i.tank, 0)))), group: i.group, kind: i.kind, grown: Math.max(0, num(i.grown, 0)), x: Math.min(.97, Math.max(.03, num(i.x / scale, .5))), y: Math.min(12, Math.max(1, num(i.y, 5))), ...i.group !== 'fish' && { size: SCALES[i.size] ? i.size : 2, shape: Number.isInteger(i.shape) && i.shape >= 0 && i.shape < SHAPES ? i.shape : n % SHAPES }, ...i.group === 'fish' && { trait: TRAITS[i.trait] ? i.trait : Math.floor(mix(n * 97 + 5) * TRAITS.length) }, ...(i.special === true || i.shadow === true) && own(VARIETY, i.kind) && i.group === 'fish' && { special: true } }));
  // Book: 1 means found, 2 means its color variety was found too.
  const book = Object.fromEntries(Object.keys(FISH).filter(k => raw.v === 3 && raw.book && own(raw.book, k)).map(k => [k, raw.book[k] === 2 && own(VARIETY, k) ? 2 : 1]));
  for (const i of items) if (i.group === 'fish') book[i.kind] = Math.max(book[i.kind] ?? 0, i.special ? 2 : 1);
  const guest = raw.guest && own(FISH, raw.guest.kind) ? { kind: raw.guest.kind, special: raw.guest.special === true && own(VARIETY, raw.guest.kind) } : null;
  return { v: 3, at: Math.min(OPENS.length - 1, Math.max(0, Math.floor(num(raw.at, 0)))), lamp: raw.lamp === true, color: raw.color !== false, river: Object.fromEntries(Object.keys(FISH).filter(k => raw.river?.[k] > 0).map(k => [k, Math.floor(num(raw.river[k], 0))])), sizes: OPENS.map((_, n) => SIZES[raw.sizes?.[n]] ? raw.sizes[n] : 0), born: num(raw.born, base.born), last: num(raw.last, base.last), day: num(raw.day, 0), fed: num(raw.fed, 0), met: num(raw.met, 0), bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, guest, book, items };
}
let tank, canSave = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } };
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };

const spec = i => FISH[i.kind] ?? GROUPS[i.group].kinds[i.kind];
const named = i => i.special ? VARIETY[i.kind][i.special - 1].name : spec(i).name;
const part = i => Math.min(1, i.grown / GROUPS[i.group].hours);
const stage = i => part(i) < 1 / 3 ? 0 : part(i) < 1 ? 1 : 2;
const here = () => tank.items.filter(i => i.tank === tank.at);
const count = (group, at = tank.at) => tank.items.filter(i => i.group === group && i.tank === at).length;
const size = (at = tank.at) => SIZES[tank.sizes[at]];
const used = (at = tank.at) => tank.items.reduce((sum, i) => i.group === 'fish' && i.tank === at ? sum + FISH[i.kind].room : sum, 0);
const fits = (group, kind, at = tank.at) => group === 'fish' ? used(at) + FISH[kind].room <= size(at).litres && count('fish', at) < MOST : count(group, at) < size(at)[group];
const reward = i => Math.round(FISH[i.kind].rate * 3 * RIVER * (i.special ? 2 : 1));
const found = () => Object.keys(tank.book).length;
const opened = () => OPENS.filter(n => found() >= n).length;
// Most kinds want company of their own in the same tank; a betta wants to be the only one.
const company = i => tank.items.filter(o => o.kind === i.kind && o.tank === i.tank).length;
const happy = i => { const want = FISH[i.kind].group; return want === 1 ? company(i) === 1 : company(i) >= want; };
const income = () => tank.items.reduce((sum, i) => i.group === 'fish' ? sum + spec(i).rate * (stage(i) + 1) * (i.special ? 2 : 1) * (happy(i) ? HAPPY : 1) : sum, 0);
// Visitors are more often a kind that is not in the book yet.
const pick = kinds => { const all = Object.keys(kinds), fresh = all.filter(k => !tank.book[k]), from = fresh.length && Math.random() < .6 ? fresh : all; return from[Math.floor(Math.random() * from.length)]; };

// Once a day a rare visitor stays for one hour, at the same local time for everyone.
function rareToday(now = Date.now()) {
  const day = today(now), d = new Date(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), hour = 8 + Math.floor(mix(n * 53 + 11) * 14);
  return { day, hour, kind: Object.keys(RARE)[n % Object.keys(RARE).length], here: new Date(now).getHours() === hour && tank.met !== day };
}
// The visitor in the tank right now, if there is one.
function visitor() {
  const rare = rareToday();
  return rare.here ? { kind: rare.kind, special: false, rare: true } : tank.guest;
}

// Moves the tank to the present. A return visit adds up to three extra hours of growth.
function advance(visit) {
  const now = Date.now(), away = Math.max(0, now - tank.last) / HOUR, earned = income() * Math.min(away, IDLE_CAP);
  tank.last = now;
  tank.bubbles += earned;
  const extra = visit ? Math.min(VISIT, away) : 0;
  for (const i of tank.items) i.grown += away + extra;
  if (!tank.guest && Math.random() < away / CALLER_EVERY) { const kind = pick(WILD); tank.guest = { kind, special: own(VARIETY, kind) && Math.random() < SPECIAL }; }
  let gift = 0;
  if (tank.day !== today(now)) { tank.day = today(now); tank.bubbles += gift = GIFT; }
  return { away, earned, gift };
}

/* ---------- drawing ---------- */
// The tank is one sheet of numbers: 1 ink and 2 paper, or 8 and up for pastels.
// Black and white only ever uses the first two, so it stays pure.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const INK = [47, 47, 42], PAPER = [253, 250, 243], NIGHTS = { w1: '#7f88bd', w2: '#6f78b0', w3: '#626aa2', w4: '#565d93', w5: '#4b5184' };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const c = Object.fromEntries(Object.entries(COLOR).map(([name, i]) => [name, i + 7]));
const pack = v => new Uint32Array(new Uint8ClampedArray([...v, 255]).buffer)[0];
function palette(light) {
  const p = new Uint32Array(8 + Object.keys(COLOR).length);
  p[1] = pack(INK); p[2] = pack(PAPER);
  for (const [name, hex] of Object.entries(PASTELS)) {
    let v = rgb(light === 'night' && NIGHTS[name] || hex);
    if (light === 'night' && !NIGHTS[name]) v = blend(v, [58, 56, 110], .4);
    if (light === 'lamp') v = blend(v, [255, 226, 160], .12);
    p[c[name]] = pack(v);
  }
  return p;
}
const PALETTES = { day: palette('day'), night: palette('night'), lamp: palette('lamp') };
let sheet = new Uint8Array(W * H);
function stamp(s, x, y, { flip = false, night = false, swap = false } = {}) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < s.h; j++) {
    const row = y + j;
    if (row < 0 || row >= H) continue;
    for (let i = 0; i < s.w; i++) {
      let v = s.d[j * s.w + i];
      const col = x + (flip ? s.w - 1 - i : i);
      if (!v || col < 0 || col >= W) continue;
      if (v === 3) { if (night) continue; v = 2; } else if (v < 3 && swap && night) v = 3 - v;
      sheet[row * W + col] = v;
    }
  }
}
const waters = new Map();
function water(light, color) {
  const key = `${W}/${H}/${light}/${color}`;
  if (waters.has(key)) return waters.get(key);
  const s = new Uint8Array(W * H), night = light === 'night', lamp = light === 'lamp', bands = [c.w1, c.w2, c.w3, c.w4, c.w5];
  const edge = x => SAND + Math.round(Math.sin(x / 57) * 4.5 + Math.sin(x / 20) * 1.8);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const deep = Math.max(0, (y - TOP) / (SAND - TOP)), slant = (x + y * .45) % 177, ray = slant > 45 && slant < 72 || slant > 105 && slant < 117;
    // The lamp lights a cone; outside it the water stays dim.
    const dim = lamp ? Math.min(1, Math.max(0, (Math.abs(x - W / 2) / W - .2 - deep * .16) * 5)) : 0, grain = mix(x * 97 + y * 389), star = mix(x * 31 + y * 7) > .992;
    let v;
    if (y < TOP) v = color ? light === 'day' ? c.white : star ? c.cream : c.coal : light === 'day' ? 2 : star ? 2 : 1;
    else if (color) {
      if (y >= edge(x)) v = grain > .93 ? c.tan : tone(x, y, (y > H - 13 ? .4 : .06) + dim * .5) === 1 ? c.dune : c.sand;
      else { const at = Math.min(3.99, Math.max(0, deep * 4.2 + dim * 2.4 - (ray && !lamp ? .8 * (1 - deep * .5) : 0))), b = Math.floor(at); v = bands[b + (tone(x, y, at - b) === 1 ? 1 : 0)]; }
    } else {
      let dark;
      if (y > edge(x)) dark = grain > .93 ? 1 : night ? .3 : (y > H - 10 ? .16 : 0) + dim * .4;
      else if (y === edge(x)) dark = night ? 0 : 1;
      else dark = night ? .84 + deep * .2 - (ray ? .09 * (1 - deep) : 0) : .01 + deep * .2 + dim * .6 - (ray && !lamp ? .09 * (1 - deep * .6) : 0);
      v = tone(x, y, dark);
    }
    s[y * W + x] = v;
  }
  waters.set(key, s);
  return s;
}
// A small picture for the shop and the book.
function picture(shape, { unknown = false, w = 96, h = 72 } = {}) {
  w = Math.max(w, shape.w); h = Math.max(h, shape.h); // larger pieces are scaled down by the page
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = el.getContext('2d'), img = g.createImageData(w, h), dots = new Uint32Array(img.data.buffer);
  const ox = Math.floor((w - shape.w) / 2), oy = Math.floor((h - shape.h) / 2);
  for (let j = 0; j < shape.h; j++) for (let i = 0; i < shape.w; i++) {
    let v = shape.d[j * shape.w + i];
    const x = ox + i, y = oy + j;
    if (!v || v === 3 || x < 0 || y < 0 || x >= w || y >= h) continue;
    v = unknown ? tone(x, y, .5) : v;
    dots[y * w + x] = PALETTES.day[v];
  }
  g.putImageData(img, 0, 0);
  el.setAttribute('aria-hidden', 'true');
  return el;
}
// Large fish shrink a little so they fit the card.
const portrait = (kind, special = false, wide = 92, high = 70) => { const draw = L => fishShape(kind, L, 0, tank.color, special), long = fishLong(kind), s = draw(long), k = Math.min(1, wide / s.w, high / s.h); return k === 1 ? s : draw(long * k * .97); };

/* ---------- the window ---------- */
export function setupAquarium() {
  let img, screen;
  const win = $('#aquarium'), view = $('#aqua-tank'), g = view.getContext('2d');
  const say = $('#aqua-say'), toast = $('#aqua-toast'), undo = $('#aqua-undo'), call = $('#aqua-call'), prev = $('#aqua-prev'), next = $('#aqua-next'), lamp = $('#aqua-lamp'), box_ = $('#aqua-frame'), card = $('#aqua-pick'), panel = $('#aqua-panel'), head = $('#aqua-head'), inside_ = $('#aqua-in'), back = $('#aqua-back'), main = $('#aqua-main');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const swim = new Map(); // where each fish is right now; not worth saving
  let t = 0, bubbles = [], flakes = [], paused = calm.matches, open = false, frame = 0, drawn = 0, held = null, removed = null, glow = null, lure = null, pick = null, leaving = [];
  // The drawer: which panel is open, the shop category, and the thing or book page being looked at.
  let open_ = null, cat = 'fish', item = null, page = null;

  // The visitor swims along with the others but is not part of the saved tank yet.
  const guest = () => { const v = visitor(); return v && { id: v.rare ? -2 : -1, group: 'fish', kind: v.kind, special: v.special, trait: 2, grown: 48, guest: true }; };
  const swimmers = () => { const g = guest(), all = here().filter(i => i.group === 'fish'); return g ? [...all, g] : all; };
  const shapeOf = (i, frame = 0) => i.group === 'fish' ? fishShape(i.kind, fishLong(i.kind) * (.36 + .64 * part(i)), frame, tank.color, i.special)
    : i.group === 'plant' ? plantShape(i.kind, { shape: i.shape, size: i.size, grow: part(i), phase: t % 72 / 6 | 0, room: SAND + i.y * 3 - TOP - 1, color: tank.color }) : rockShape(i.kind, { shape: i.shape, size: i.size, moss: part(i), color: tank.color });
  const fishAt = i => {
    const seed = Math.abs(i.id) * 7 + (i.id < 0 ? 400 : 0);
    if (!swim.has(i.id)) swim.set(i.id, { x: W * (.12 + mix(seed + tank.born % 997) * .76), y: spec(i).family === 'cory' || spec(i).family === 'shrimp' ? SAND - 12 : TOP + 30 + mix(seed + 3) * (SAND - TOP - 60), vx: 0, vy: 0, dir: mix(seed + 5) > .5 ? 1 : -1, speed: .8 + mix(seed + 9) * .5, gx: 0, gy: 0, wait: 0, beat: mix(seed + 11) * 8, doing: '' });
    return swim.get(i.id);
  };
  const near = (f, list, reach) => { let best = null, d = reach; for (const o of list) { const e = fishAt(o), k = Math.hypot(e.x - f.x, (e.y - f.y) * 1.3); if (e !== f && k < d) { d = k; best = o; } } return best; };
  const plain = name => /^(German|Sulawesi|Sterbai|Amano|Amazon|Endler|Malaysian|Seiryu)/.test(name) ? name : name[0].toLowerCase() + name.slice(1);
  const a = i => `${/^[AEIOU]/.test(named(i)) ? 'an' : 'a'} ${plain(named(i))}`;
  // Where a walking shrimp stands: on the sand, or on top of the stone or wood it is climbing.
  function ground(x, i) {
    const b = box(i), s = shapeOf(i), col = Math.round(x - b.x);
    if (col < 0 || col >= s.w) return null;
    for (let y = 0; y < s.h; y++) if (s.d[y * s.w + col] && s.d[y * s.w + col] !== 3) return b.y + y + 3;
    return null;
  }
  // A large piece lasts many bites.
  const bite = food => { if (!FOODS[food.food].bites || Math.random() < .12 && --food.bites <= 0) { const at = flakes.indexOf(food); if (at >= 0) flakes.splice(at, 1); } };
  // Each family moves in its own way, and animals notice each other. Nothing ever gets hurt.
  function step() {
    t++;
    if (lure && t > lure.until) lure = null;
    const all = swimmers(), of = test => all.filter(test), still = here().filter(i => i.group !== 'fish' && !FLOATS.has(i.kind)), roof = here().filter(i => FLOATS.has(i.kind));
    const rest = isNight() && !tank.lamp, large = of(i => spec(i).family === 'rare'), angels = of(i => i.kind === 'angel'), longFins = of(i => i.kind === 'betta' || i.kind === 'angel'), rivals = of(i => ['betta', 'guppy', 'cobra', 'tuxedo'].includes(i.kind));
    const kin = {};
    for (const i of all) (kin[i.kind] ??= []).push(i);
    const corys = of(i => spec(i).family === 'cory' && i.kind !== 'pygmy'), guppies = of(i => spec(i).family === 'guppy');
    for (const i of all) {
      const f = fishAt(i), s = spec(i), art = shapeOf(i), [mood, pace] = TRAITS[i.trait ?? 5], walks = s.family === 'shrimp', low = s.family === 'cory' && i.kind !== 'pygmy', side = Math.min(W / 2, art.w * .4 + 4);
      const top = TOP + art.h / 2 + 2, bottom = SAND + (low ? 8 : -6) - art.h / 2, go = f.speed * pace * (rest && !low ? .4 : 1) * (s.family === 'rare' ? .75 : 1);
      const reach = flakes.length && !f.nip ? flakes.filter(x => Math.hypot(x.x - f.x, x.y - f.y) < 260 && (low || walks ? x.y > SAND - 60 || loves(i.kind, x.food) : !FOODS[x.food].heavy || loves(i.kind, x.food))) : [];
      const food = reach.length && reach.reduce((p, q) => Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(q.x - f.x, q.y - f.y) ? p : q);
      const mates = kin[i.kind].filter(o => o !== i), lead = kin[i.kind][0];
      let tx = 0, ty = 0; // the speed it wants right now
      const toward = (x, y, v) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1; tx = dx / d * Math.min(v, d * .2); ty = dy / d * Math.min(v, d * .2); return d; };
      if (walks) {
        const scare = near(f, large, 115), stand = 9 + mix(Math.abs(i.id) * 17) * 26;
        if (food && food.y > SAND - 40 && !scare) { f.doing = `eating ${FOODS[food.food].name.toLowerCase()}`; tx = Math.sign(food.x - f.x) * 1.5; if (Math.abs(food.x - f.x) < 9 + shapeOf(i).w * .3) { tx *= .1; bite(food); } f.on = null; }
        else if (scare && still.length) {
          const cover = still.reduce((p, q) => Math.abs(p.x * W - f.x) < Math.abs(q.x * W - f.x) ? p : q);
          f.doing = `hiding from ${a(scare)}`; f.on = null; f.wait = 30; if (Math.abs(cover.x * W - f.x) > 6) tx = Math.sign(cover.x * W - f.x) * 1.7;
        } else if (f.wait > 0) { f.wait--; if (!f.on) f.doing = 'resting'; else if (Math.random() < .03) f.nudge = Math.random() < .5 ? -1 : 1; if (f.nudge && Math.random() < .3) { tx = f.nudge * .5; if (Math.random() < .1) f.nudge = 0; } }
        else {
          // Pick something to graze on, and climb it.
          if (!f.goal || !still.includes(f.goal) || Math.random() < .002) { f.goal = still[Math.floor(Math.random() * still.length)] ?? null; f.gx = Math.random() * 24 - 12; }
          const gx = f.goal ? f.goal.x * W + f.gx : f.x + f.dir * 40;
          tx = Math.sign(gx - f.x) * go * .7; f.doing = f.goal ? `on its way to the ${plain(spec(f.goal).name)}` : 'looking for food';
          if (f.goal && Math.abs(gx - f.x) < 4) { f.wait = 120 + Math.random() * 260; f.on = f.goal.group === 'rock' ? f.goal : null; f.doing = `grazing on the ${plain(spec(f.goal).name)}`; f.at = f.goal; f.goal = null; }
        }
        if (!f.on && !f.hop && Math.random() < .002) f.hop = 26;
        f.x += tx; if (tx) f.dir = Math.sign(tx);
        const up = f.on && still.includes(f.on) ? ground(f.x, f.on) : null, floor = (up ?? SAND + stand) - art.h / 2;
        if (f.hop) { f.hop--; f.y -= f.hop > 13 ? 3 : -1; f.x += f.dir * 1.8; } else f.y += Math.max(-1.6, Math.min(1.8, floor - f.y));
        f.x = Math.min(W - side, Math.max(side, f.x)); f.y = Math.max(top, f.y); f.beat += Math.abs(tx) * 1.1 + (f.hop ? 1 : .08);
        continue;
      }
      if (f.gulp) { f.doing = 'dashing up for air'; toward(f.x + f.dir * 20, top - 5, 3.8); if (f.y < top + 2) { f.gulp = 0; bubbles.push({ x: f.x, y: f.y + 8, r: 3 }); } }
      else if (food) { f.doing = `eating ${FOODS[food.food].name.toLowerCase()}`; toward(food.x, food.y, mood === 'shy' ? 2.6 : 3.8); if (Math.abs(food.x - f.x) < 10 + art.w * .3 && Math.abs(food.y - f.y) < 12 + art.h / 2) bite(food); }
      else if (lure && mood !== 'lazy' && Math.hypot(lure.x - f.x, lure.y - f.y) < 190 && (mood === 'shy' || mood === 'curious' || mood === 'bold')) {
        if (mood === 'shy') { f.doing = 'startled by your tap'; tx = Math.sign(f.x - lure.x || 1) * 3; ty = (f.y - lure.y) * .02; }
        else { f.doing = 'coming to see who tapped'; toward(lure.x + (mix(Math.abs(i.id) * 5) - .5) * 50, lure.y + (mix(Math.abs(i.id) * 9) - .5) * 30, 2.4); }
      } else if (i.kind === 'betta' && (f.flare > 0 || Math.random() < .012 && near(f, rivals, 120))) {
        const o = f.flare > 0 && all.includes(f.foe) ? f.foe : near(f, rivals, 130);
        if (!(f.flare > 0)) { f.flare = 45; f.foe = o; }
        f.flare--; if (o) { const e = fishAt(o); f.doing = `flaring at ${a(o)}`; toward(e.x - Math.sign(e.x - f.x) * 45, e.y, 1.8); f.dir = Math.sign(e.x - f.x) || f.dir; f.beat += .6; if (o.kind !== 'betta') { e.flee = 14; e.from = f.x; } } else f.flare = 0;
      } else if (f.flee > 0) { f.flee--; f.doing = f.why ?? 'getting out of the way'; if (!f.flee) f.why = null; tx = Math.sign(f.x - f.from || 1) * 2.6; ty = (Math.random() - .5) * 1.2; }
      else if (i.kind === 'skirt' && !rest && (f.nip || Math.random() < (company(i) >= 6 ? .0006 : .0025) && near(f, longFins, 220))) {
        f.nip ??= { who: near(f, longFins, 260), until: t + 90 };
        const { who, until } = f.nip;
        if (!who || !all.includes(who) || t > until) f.nip = null;
        else { const e = fishAt(who); f.doing = `nipping at the fins of ${a(who)}`; if (toward(e.x - e.dir * shapeOf(who).w * .42, e.y, 3) < 12) { f.nip = null; f.flee = 30; f.from = e.x; f.why = `darting off after nipping ${a(who)}`; e.flee = 8; e.from = f.x; } }
      } else if (s.family === 'tetra' || i.kind === 'pygmy') {
        // A school: stay together, match the others, keep a little space, and close up when a large fish passes.
        const scare = i.kind !== 'skirt' && i.kind !== 'pygmy' && near(f, angels, 120), tight = (i.kind === 'rummy' ? .8 : i.kind === 'skirt' ? 1.35 : 1) * (scare ? .6 : 1);
        const l = fishAt(lead);
        if (f === l) {
          if (f.wait-- < 0 || Math.abs(f.gx - f.x) < 12) { f.gx = side + Math.random() * (W - side * 2); f.gy = top + (rest ? .6 : .12) * (bottom - top) + Math.random() * (bottom - top) * (rest ? .35 : .75); f.wait = 80 + Math.random() * 160; }
          toward(f.gx, f.gy, go * 1.25); f.doing = mates.length ? 'leading its school' : 'looking for others of its kind';
        } else {
          let cx = 0, cy = 0, sx = 0, sy = 0;
          for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, space = (art.w * .75 + 4) * tight; cx += e.x; cy += e.y; if (d < space) { sx += dx / d * (1 - d / space); sy += dy / d * (1 - d / space) * .8; } }
          const n = mates.length, hx = l.x * .5 + cx / n * .5 - f.x, hy = l.y * .5 + cy / n * .5 - f.y;
          tx = l.vx * .8 + hx * .022 / tight + sx * 1.3; ty = l.vy * .8 + hy * .022 / tight + sy * 1.1;
          const v = Math.hypot(tx, ty), cap = go * 1.9; if (v > cap) { tx *= cap / v; ty *= cap / v; }
          f.doing = `schooling with ${n} ${n === 1 ? 'other' : 'others'}`;
        }
        if (scare) { const e = fishAt(scare); tx += Math.sign(f.x - e.x) * .9; ty += Math.sign(f.y - e.y) * .5; f.doing = `keeping away from ${a(scare)}`; }
        else if (rest) f.doing = 'resting for the night';
      } else if (low) {
        // Corydoras stay together near the sand, search it, rest side by side and nudge each other.
        const pal = near(f, corys, 200);
        if (f.wait > 0) { f.wait--; if (!f.doing) f.doing = 'resting'; tx = 0; ty = (bottom - f.y) * .08; if (f.push && pal) { const e = fishAt(pal); if (toward(e.x - Math.sign(e.x - f.x) * art.w * .55, e.y, 1.6) < 5) { e.x += Math.sign(e.x - f.x) * 1.5; if (e.wait > 0 && Math.random() < .2) e.wait = 0; } } }
        else {
          f.push = false;
          if (Math.random() < .015) { const roll = Math.random(); f.wait = 25 + Math.random() * (mood === 'lazy' ? 160 : 70); f.push = roll < .35 && !!pal; f.doing = f.push ? `nudging ${a(pal)}` : pal ? 'resting next to a friend' : 'resting'; }
          else {
            if (f.gx === 0 || Math.abs(f.gx - f.x) < 10 || Math.random() < .006) { const c = pal && Math.random() < .7 ? fishAt(pal).x + (Math.random() - .5) * 70 : side + Math.random() * (W - side * 2); f.gx = Math.min(W - side, Math.max(side, c)); }
            toward(f.gx, bottom - (Math.abs(Math.sin(t / 9 + i.id)) * 3), go * 1.2); f.doing = 'searching the sand for food';
          }
        }
        if (Math.random() < .0006) { f.gulp = 1; f.wait = 0; }
      } else {
        // Guppies and the large visitors swim where they like; pairs and groups drift back together.
        const pals = s.family === 'guppy' ? guppies : kin[i.kind], pal = pals.length > 1 && near(f, pals, 400), high = s.family === 'guppy';
        if (high && !rest && pal && (f.show > 0 || Math.random() < (mood === 'playful' ? .006 : .002))) {
          f.show = f.show > 0 ? f.show - 1 : 60; const e = fishAt(pal), k = t / 5 + i.id;
          toward(e.x + Math.cos(k) * 34, e.y + Math.sin(k) * 14, 2.6); f.doing = `showing off to ${a(pal)}`;
        } else {
          if (f.gx === 0 || f.wait-- < 0 || Math.hypot(f.gx - f.x, f.gy - f.y) < 10) {
            const e = pal && Math.random() < (i.kind === 'betta' ? 0 : .7) ? fishAt(pal) : null, shade = roof.length && (mood === 'shy' || i.kind === 'betta') && Math.random() < .5 && roof[Math.floor(Math.random() * roof.length)], plant = !shade && mood === 'shy' && still.filter(o => o.group === 'plant');
            f.gx = e ? e.x + (Math.random() - .5) * 90 : shade ? shade.x * W + (Math.random() - .5) * 30 : plant?.length ? plant[Math.floor(Math.random() * plant.length)].x * W : side + Math.random() * (W - side * 2);
            f.gy = e ? e.y + (Math.random() - .5) * 40 : shade ? top + 26 : top + Math.random() * (bottom - top) * (high ? .6 : 1); f.wait = 70 + Math.random() * (mood === 'lazy' ? 260 : 130);
            f.plan = e ? `swimming with ${a(pal)}` : shade ? `resting in the shade of the ${plain(spec(shade).name)}` : plant?.length ? 'hiding among the plants' : mood === 'lazy' ? 'taking it easy' : 'exploring the tank';
          }
          toward(f.gx, f.gy, go * 1.15); f.doing = rest ? 'resting for the night' : f.plan;
        }
      }
      f.vx += (tx - f.vx) * .16; f.vy += (ty - f.vy) * .14;
      f.x += f.vx; f.y += f.vy;
      if (Math.abs(f.vx) > .3 && !(f.flare > 0)) f.dir = Math.sign(f.vx);
      if (f.x < side) { f.x = side; f.vx = Math.abs(f.vx); } else if (f.x > W - side) { f.x = W - side; f.vx = -Math.abs(f.vx); }
      f.y = Math.max(top, Math.min(Math.max(top, bottom), f.y));
      f.beat += .28 + Math.hypot(f.vx, f.vy) * .45;
      if (bubbles.length < 7 && Math.random() < .003) bubbles.push({ x: f.x + f.dir * art.w / 2, y: f.y, r: 2 + Math.floor(Math.random() * 4) });
    }
    for (const b of bubbles) { b.y -= 1.2; b.x += Math.sin((t + b.r * 9) / 6) * .7; }
    bubbles = bubbles.filter(b => b.y > TOP + 5);
    for (const f of flakes) {
      const down = f.y < SAND + 6, live = f.food === 'daphnia' || f.food === 'brine';
      if (down) f.y += FOODS[f.food].fall * (f.food === 'daphnia' ? (t + f.k) % 9 < 3 ? -1.4 : 1.6 : 1);
      if (down) f.x += Math.sin(t / (live ? 3 : 7) + f.k) * (live ? 1.1 : f.food === 'flake' ? .6 : .15);
    }
    flakes = flakes.filter(f => t < f.until);
    if (glow && t > glow.until) glow = null;
    // Released animals swim off to the side.
    for (const l of leaving) { l.f.dir = 1; l.f.x += 4 + l.f.speed; l.f.y += Math.sin(t / 4) * .8; l.f.beat += 1.6; }
    leaving = leaving.filter(l => l.f.x < W + 80);
    if (t % 5 === 0) watch();
  }
  const box = i => { const s = shapeOf(i); return { x: Math.round(i.x * W - s.w / 2), y: FLOATS.has(i.kind) ? TOP - s.line + 2 + Math.round(Math.sin(t / 9 + i.x * 30)) : SAND + i.y * 3 - s.h + 3, w: s.w, h: s.h }; };
  const dot = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) sheet[y * W + x] = v; };
  const isNight = () => { const hour = new Date().getHours(); return hour < 6 || hour >= 18; };
  function draw() {
    const light = !isNight() ? 'day' : tank.lamp ? 'lamp' : 'night', night = light === 'night', color = tank.color;
    const line = color ? c.white : night ? 2 : 1, back = color ? night ? c.w1 : c.w2 : night ? 1 : 2, mark = color ? c.edge : night ? 2 : 1, clear = color ? c.white : night ? 1 : 2;
    sheet.set(water(light, color));
    for (let x = 0; x < W; x++) { const y = TOP + Math.round(Math.sin(x / 16 + t / 7) * 1.1 + Math.sin(x / 40 - t / 13) * 1.4); dot(x, y, line); dot(x, y + 1, color ? back : night ? 2 : x % 5 < 2 ? 1 : 2); }
    if (light === 'lamp') {
      const half = Math.round(W * .2), mid = W >> 1;
      for (let x = mid - half; x <= mid + half; x++) for (let y = 5; y < 17; y++) {
        const rim = x === mid - half || x === mid + half || y === 5 || y === 16;
        dot(x, y, color ? y > 12 ? c.yellow : rim ? c.edge : c.lilac : y > 12 ? 2 : rim ? 2 : 1);
      }
    }
    const put = i => {
      const b = box(i);
      stamp(shapeOf(i), b.x, b.y, { night, swap: i.group === 'plant' });
      if (i !== held && i.id !== glow?.id && i.id !== pick) return;
      const [l, u, w, h] = tight(shapeOf(i)), x0 = b.x + l - 4, x1 = b.x + w + 4, y0 = b.y + u - 4, y1 = b.y + h + 4;
      for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) dot(x, y, (x + t) % 6 < 3 ? mark : clear);
      for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) dot(x, y, (y + t) % 6 < 3 ? mark : clear);
    };
    const still = here().filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y);
    still.filter(i => i.y < 6).forEach(put);
    const show = (i, f = fishAt(i)) => {
      const s = shapeOf(i, Math.floor(f.beat) % 8), y = f.y - s.h / 2;
      if (i.id === pick) { // a small arrow marks the animal on the card
        const ax = Math.round(f.x), ay = Math.round(Math.max(8, y - 7 + Math.sin(t / 3) * 1.5));
        for (let k = 0; k < 7; k++) for (let e = -6 + k; e <= 6 - k; e++) dot(ax + e, ay - 7 + k, k === 0 || Math.abs(e) >= 5 - k ? clear : mark);
      }
      stamp(s, f.x - s.w / 2, y, { flip: f.dir < 0, night });
      // Three short lines over a visitor say "look at me".
      if (i.guest && t % 16 < 11) for (const d of [-9, 0, 9]) for (let k = 0; k < 6; k++) for (const e of [0, 1]) dot(Math.round(f.x + d * (1 + k * .12)) + e, Math.round(y - 4 - k + Math.abs(d) / 4), mark);
    };
    const climbs = i => fishAt(i).on, moving = swimmers();
    moving.filter(i => !climbs(i)).forEach(i => show(i));
    still.filter(i => i.y >= 6).forEach(put);
    moving.filter(climbs).forEach(i => show(i));
    for (const l of leaving) show(l.i, l.f);
    for (const f of flakes) crumb(f, (x, y, name) => dot(Math.round(f.x) + x, Math.round(f.y) + y, color ? c[name] : name === 'white' || name === 'cream' || name === 'mint+' ? clear : mark));
    for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const d = Math.hypot(j, k); if (d > r + .2) continue; if (color) { if (d > r - .8) dot(x + k, y + j, c.white); } else dot(x + k, y + j, d > r - .8 ? mark : clear); }
    }
    const p = PALETTES[light];
    for (let k = 0; k < W * H; k++) screen[k] = p[sheet[k]];
    g.putImageData(img, 0, 0);
  }

  // The part of a picture that is really drawn: left, top, right, bottom.
  const tight = s => s.tight ??= s.d.reduce((a, v, k) => v ? [Math.min(a[0], k % s.w), Math.min(a[1], k / s.w | 0), Math.max(a[2], k % s.w), Math.max(a[3], k / s.w | 0)] : a, [s.w, s.h, 0, 0]);
  // One piece of food, also used for the pictures on the menu.
  function crumb(f, put) {
    const wave = k => Math.round(Math.sin(t / 2 + f.k + k * .8));
    if (f.food === 'flake') { const name = ['orange', 'red', 'leaf'][f.k % 3]; for (let k = 0; k < 4; k++) { put(k, 0, name); if (k && k < 3) put(k, 1, name); } }
    else if (f.food === 'wafer') for (let y = 0; y < 4; y++) for (let x = -4; x <= 4; x++) { if (Math.abs(x) + (y % 3 ? 0 : 1) < 5) put(x, y, y ? 'bark' : 'tan'); }
    else if (f.food === 'daphnia') { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) put(x, y, 'peach'); put(0, 0, 'coal'); put(-1, wave(1), 'brown'); }
    else if (f.food === 'brine') { for (let k = 0; k < 6; k++) { put(k, wave(k), 'pink'); if (k < 3) put(k, wave(k) + 1, 'rose'); } put(-1, wave(0), 'coal'); }
    else if (f.food === 'blood') for (let k = 0; k < 9; k++) { put(k, wave(k), 'red'); put(k, wave(k) + 1, 'red-'); }
    else for (let y = -4; y <= 4; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x / 9, y / 4); if (d <= 1.02) put(x, y, d > .84 ? 'leaf' : d > .7 ? 'white' : d < .5 && (x + y * 2) % 4 === 0 ? 'cream' : 'mint'); }
  }

  // Twelve pictures a second suits the pixel look and leaves the computer alone.
  function loop(now) {
    frame = 0;
    if (!open || paused) return;
    if (now - drawn > 80) { drawn = now; step(); draw(); }
    frame = requestAnimationFrame(loop);
  }
  const run = () => { if (!frame) frame = requestAnimationFrame(loop); if (paused) draw(); };

  // Every tank pixel covers a whole number of screen pixels, so the picture stays sharp.
  // The tank gets as wide as the window allows. A large one on a small screen keeps its size and scrolls sideways.
  function fit() {
    const at = open ? tank.sizes[tank.at] : 0, S = SIZES[at], dots = devicePixelRatio || 1;
    win.dataset.size = at;
    const room = box_.clientWidth - 3; // its padding, which leaves space for the border
    if (!room) return;
    const least = Math.ceil(dots * .66), most = Math.max(least, Math.floor((innerHeight - 210) * dots / S.h)), scale = Math.min(most, Math.max(least, Math.floor(room * dots / S.w))) / dots;
    const wide = Math.max(at ? S.w : 200, Math.min(Math.round(S.w * 1.6), Math.floor(room / scale)));
    if (wide !== W || S.h !== H || !img) {
      for (const f of swim.values()) { f.x *= wide / W; f.y *= S.h / H; f.gx = 0; }
      W = wide; H = S.h; SAND = H - 44; sheet = new Uint8Array(W * H); waters.clear(); bubbles = []; flakes = [];
      view.width = W; view.height = H;
      img = g.createImageData(W, H); screen = new Uint32Array(img.data.buffer);
    }
    view.style.width = `${W * scale}px`; view.style.height = `${H * scale}px`;
    win.style.setProperty('--tall', `${H * scale + 3}px`);
    const scrolls = W * scale > room + 1;
    if (scrolls) box_.tabIndex = 0; else box_.removeAttribute('tabindex');
    if (open) draw();
  }
  new ResizeObserver(fit).observe(box_);
  addEventListener('resize', fit);

  /* ----- words and buttons ----- */
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  // Time left is rounded up, time that has passed is rounded down.
  const wait = (hours, round = Math.ceil) => hours >= 48 ? `${round(hours / 24)} days` : hours >= 1 ? plural(round(hours), 'hour') : plural(Math.max(1, Math.round(hours * 60)), 'minute');
  // Messages float over the water and leave by themselves. One with Undo stays longer, and none leaves while it is in use.
  let fade = 0;
  const hush = () => { if (toast.matches(':hover, :focus-within')) fade = setTimeout(hush, 2000); else toast.classList.add('gone'); };
  const tell = (text, canUndo = false) => { say.textContent = text; undo.hidden = !canUndo; if (!canUndo) removed = null; clearTimeout(fade); toast.classList.toggle('gone', !text); if (text) fade = setTimeout(hush, canUndo ? 15000 : 4000 + text.length * 45); };
  const state = i => {
    const p = part(i), left = GROUPS[i.group].hours - i.grown;
    if (i.group === 'rock') return p < .05 ? 'clean' : p < 1 ? 'getting mossy' : 'covered in moss';
    const grown = p === 1 ? 'fully grown' : `${Math.floor(p * 100)}% grown, ${wait(left)} to go`;
    if (i.group !== 'fish') return grown;
    const want = FISH[i.kind].group, lack = want - company(i);
    return `${grown}, ${happy(i) ? 'happy' : want === 1 ? 'wants to be the only one' : `wants ${lack} more of its kind`}`;
  };
  const make = (tag, text, className) => { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; };
  const icon = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#a-${name}`); s.append(u); return s; };
  const button = (act, className, ...inside) => { const b = make('button', '', className); b.type = 'button'; b.append(...inside); b.onclick = act; return b; };
  const label = (el, text) => { el.title = text; el.setAttribute('aria-label', text); return el; };
  const can = (el, yes) => { el.setAttribute('aria-disabled', !yes); return el; };
  const cost = n => TEST || !n ? 'Free' : plural(n, 'bubble');
  const words = (title, more) => { const s = make('span', title); if (more) s.append(make('small', more)); return s; };
  const upper = s => s[0].toUpperCase() + s.slice(1);

  // The row under the tank.
  function numbers() {
    $('#aqua-bubbles').textContent = TEST ? 'Unlimited' : Math.floor(tank.bubbles).toLocaleString('en');
    view.setAttribute('aria-label', `Tank ${tank.at + 1}: ${count('fish')} fish and shrimp, ${plural(count('plant'), 'plant')}, ${plural(count('rock'), 'piece')} of decor`);
    $('#aqua-nav').hidden = opened() < 2; $('#aqua-where').textContent = `Tank ${tank.at + 1}`;
    lamp.hidden = !isNight(); lamp.setAttribute('aria-pressed', tank.lamp);
    watch(); showCaller();
  }

  /* ----- the drawer ----- */
  const PANELS = { food: ['Feed', foodPanel], shop: ['Add to your tank', shopPanel], mine: ['Your tank', minePanel], book: ['Book', bookPanel], more: ['More', morePanel] };
  function render() {
    panel.hidden = !open_;
    for (const b of main.children) b.setAttribute('aria-expanded', b.dataset.panel === open_);
    if (open_) {
      const [title, fill] = PANELS[open_], at = inside_.dataset.at === open_ ? inside_.scrollTop : 0;
      head.textContent = title; back.hidden = true;
      inside_.replaceChildren(...fill()); inside_.dataset.at = open_; inside_.scrollTop = at;
    }
    numbers();
  }
  // Goes to another page of the drawer, starting at its top. The title gets the focus, so the keyboard stays here.
  const turn = () => { render(); inside_.scrollTop = 0; head.focus({ preventScroll: true }); };
  const hide = () => { const from = open_; open_ = null; item = page = null; render(); main.querySelector(`[data-panel=${from}]`)?.focus({ preventScroll: true }); };
  for (const b of main.children) b.onclick = () => { open_ = open_ === b.dataset.panel ? null : b.dataset.panel; item = page = null; render(); inside_.scrollTop = 0; };
  $('#aqua-hide').onclick = hide;
  back.onclick = () => { item = page = null; turn(); };

  function foodPanel() {
    const left = FEED_EVERY - (Date.now() - tank.fed) / HOUR, full = left > 0 && !TEST, list = make('div', '', 'rows');
    for (const [kind, f] of Object.entries(FOODS)) {
      const fans = f.fans.map(k => FAMILIES[k] ?? FISH[k].name);
      list.append(can(button(() => feed(kind), '', menuPicture(kind), words(f.name, fans.length ? `${upper(both_(fans))} grow twice as much` : 'Everyone eats them'), TEST ? '' : make('small', cost(f.price))), !full && (TEST || tank.bubbles >= f.price)));
    }
    return [...full ? [make('p', `Everyone is full. Feed them again in ${wait(left)}.`, 'soft')] : [], list];
  }
  function menuPicture(food) {
    const el = make('canvas'), g = el.getContext('2d'); el.width = 32; el.height = 24; el.setAttribute('aria-hidden', 'true');
    const spots = food === 'veg' ? [[16, 12]] : food === 'wafer' ? [[10, 7], [20, 15]] : [[5, 6], [17, 4], [11, 12], [21, 14], [5, 18], [15, 20]];
    spots.forEach(([x, y], k) => crumb({ food, k }, (a, b, name) => { g.fillStyle = tank.color ? PASTELS[name] : ['white', 'cream', 'mint+'].includes(name) ? '#fdfaf3' : '#2f2f2a'; g.fillRect(x + a, y + b, 1, 1); }));
    return el;
  }

  const CATS = {
    fish: ['Fish', () => Object.keys(GROUPS.fish.shop).filter(k => FISH[k].family !== 'shrimp'), 'fish'], shrimp: ['Shrimp', () => Object.keys(GROUPS.fish.shop).filter(k => FISH[k].family === 'shrimp'), 'fish'],
    plant: ['Plants', () => Object.keys(PLANTS).filter(k => !FLOATS.has(k)), 'plant'], float: ['Floating', () => [...FLOATS], 'plant'], rock: ['Decor', () => Object.keys(DECOR), 'rock'],
  };
  const drawn_ = (group, kind, o) => group === 'plant' ? plantShape(kind, { ...o, color: tank.color }) : rockShape(kind, { ...o, color: tank.color });
  // The largest size that fits the space, so its pixels stay whole.
  function thumb(group, kind, wide = 94, high = 70, shape = 1) {
    if (group === 'fish') return portrait(kind, false, wide, high);
    let s; for (const size of [2, 1, 0]) { s = drawn_(group, kind, { shape, size, room: high - 14, grow: 1 }); if (s.w <= wide && s.h <= high) return s; }
    return group === 'plant' ? drawn_(group, kind, { shape, size: 0, grow: .6, room: high - 14 }) : s;
  }
  function shopPanel() {
    if (item) return itemPage();
    const cats = make('div', '', 'cats'), tiles = make('div', '', 'tiles'), group = CATS[cat][2];
    cats.append(...Object.entries(CATS).map(([key, [name]]) => { const b = button(() => { cat = key; render(); inside_.scrollTop = 0; cats_(key).focus({ preventScroll: true }); }, '', name); b.dataset.cat = key; b.setAttribute('aria-pressed', key === cat); return b; }));
    tiles.append(...CATS[cat][1]().map(kind => { const b = button(() => { item = { group, kind, shape: 0, size: 2 }; turn(); }, '', picture(thumb(group, kind)), make('span', GROUPS[group].kinds[kind].name)); b.dataset.kind = kind; if (!TEST) b.append(make('small', cost(GROUPS[group].kinds[kind].price))); return b; }));
    return [cats, tiles];
  }
  const cats_ = key => inside_.querySelector(`[data-cat=${key}]`);
  const NAMES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge'];
  // One thing from the shop: what it is, its shape and size, and one button.
  function itemPage() {
    const { group, kind } = item, s = GROUPS[group].kinds[kind], one = make('div', '', 'one'), room = 190;
    head.textContent = s.name; back.hidden = false;
    if (group === 'fish') {
      one.append(picture(portrait(kind, false, 200, 120), { w: 200, h: 124 }), make('p', `${s.size}. ${s.group === 1 ? 'Wants to be the only one of its kind.' : `Happy in a group of ${s.group}.`} Takes ${plural(s.room, 'litre')}.`));
    } else {
      const pic = picture(drawn_(group, kind, { shape: item.shape, size: item.size, room: 120 }), { w: 200, h: 124 }), pickers = make('div', '', 'pickers');
      const row = (name, value, down, up, less, more) => { const go = (d, side) => { d(); render(); const b = inside_.querySelector(`[data-go="${name}${side}"]`); b.focus({ preventScroll: true }); }, l = can(label(button(() => go(down, 0), 'flat', icon(name === 'Size' ? 'minus' : 'prev')), less), name !== 'Size' || item.size > 0), m = can(label(button(() => go(up, 1), 'flat', icon(name === 'Size' ? 'plus' : 'next')), more), name !== 'Size' || item.size < 4); l.dataset.go = `${name}0`; m.dataset.go = `${name}1`; const v = make('span', value); v.setAttribute('role', 'status'); return [make('b', name), l, v, m]; };
      pickers.append(...row('Shape', `${item.shape + 1} of ${SHAPES}`, () => { item.shape = (item.shape + SHAPES - 1) % SHAPES; }, () => { item.shape = (item.shape + 1) % SHAPES; }, 'Previous shape', 'Next shape'), ...row('Size', NAMES[item.size], () => { item.size = Math.max(0, item.size - 1); }, () => { item.size = Math.min(4, item.size + 1); }, 'Smaller', 'Larger'));
      pic.style.maxHeight = `${room}px`; one.append(pic, pickers);
    }
    const add = button(() => buy(item), 'button solid', TEST ? 'Add' : `Add for ${cost(s.price)}`); can(add, TEST || tank.bubbles >= s.price); one.append(add);
    if (group === 'fish') one.append(button(() => facts(kind), 'link', 'Read about it'));
    return [one];
  }
  function facts(kind) { open_ = 'book'; item = null; page = kind; turn(); }

  // Everything in this tank, one row per kind. A row selects the next one of its kind.
  function minePanel() {
    const all = here(), share = used() / size().litres, up = SIZES[tank.sizes[tank.at] + 1], level = make('div', '', 'level'), fill = make('i'), top = make('div', '', 'one'), sent = Object.values(tank.river).reduce((a, b) => a + b, 0), more = OPENS[opened()];
    fill.style.width = `${Math.min(100, share * 100)}%`; level.append(fill);
    top.append(make('p', `${used()} of ${size().litres} litres taken, ${share > 1 ? 'too full' : share > .85 ? 'nearly full' : share > .5 ? 'comfortable' : 'roomy'}`), level);
    if (up) { const b = button(enlarge, 'button', icon('grow'), `Grow to ${up.litres} litres${TEST ? '' : ` for ${up.price}`}`); top.append(can(b, TEST || tank.bubbles >= up.price)); }
    top.append(make('p', `Your fish make ${Math.round(income() * 10) / 10} bubbles an hour.${more ? ` Tank ${opened() + 1} opens when you have found ${more} kinds.` : ''}${sent ? ` ${plural(sent, 'animal')} released so far.` : ''}`, 'soft'));
    const out = [top];
    for (const [group, title] of [['fish', 'Animals'], ['plant', 'Plants'], ['rock', 'Wood and stone']]) {
      const some = all.filter(i => i.group === group), list = make('ul', '', 'rows');
      if (!some.length) continue;
      list.append(...[...new Set(some.map(i => i.kind))].map(kind => {
        const same = some.filter(i => i.kind === kind), grown = same.filter(i => part(i) === 1), s = spec(same[0]), li = make('li');
        const note = group === 'fish' ? `${grown.length === same.length ? 'Grown' : grown.length ? `${grown.length} grown` : `${Math.floor(Math.max(...same.map(part)) * 100)}% grown`}, ${happy(same[0]) ? 'happy' : s.group === 1 ? 'wants to be alone' : `wants ${s.group - same.length} more`}` : upper(state(same[0]).split(',')[0]);
        const b = button(() => { const at = same.findIndex(i => i.id === pick); choose(same[(at + 1) % same.length]); if (getComputedStyle(panel).position !== 'absolute') box_.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); }, '', picture(thumb(group, kind, 94, 70, same[0].shape)), words(`${s.name}${same.length > 1 ? ` × ${same.length}` : ''}`, note));
        b.dataset.kind = kind; li.append(b);
        if (group === 'fish' && grown.length) li.append(label(button(e => release(grown, e), 'flat', icon('river'), `+${grown.reduce((sum, i) => sum + reward(i), 0)}`), `Release ${grown.length === 1 ? 'the grown one' : `all ${grown.length} grown`}: ${s.name}, for ${plural(grown.reduce((sum, i) => sum + reward(i), 0), 'bubble')}`));
        return li;
      }));
      out.push(make('h4', title), list);
    }
    return out;
  }

  function morePanel() {
    const list = make('div', '', 'rows'), check = (text, on, act) => { const l = make('label'), i = make('input'); i.type = 'checkbox'; i.checked = on; i.onchange = () => act(i.checked); l.append(i, words(...text)); return l; };
    list.append(check(['Color', 'Off means pure black and white'], tank.color, on => { tank.color = on; save(); numbers(); run(); }), check(['Lamp at night', 'From 18:00 to 6:00. Fish rest in the dark'], tank.lamp, light), check(['Moving picture', 'Off pauses the fish. They still grow'], !paused, on => { paused = !on; run(); }));
    if (!TEST) return [list];
    return [list, make('h4', 'Playtest'), make('p', 'Everything is free, and each feeding is a day of growth.', 'soft'), button(fillTank, 'button', icon('fish'), 'Fill with every kind, grown')];
  }
  const light = on => { tank.lamp = on; save(); numbers(); run(); };
  lamp.onclick = () => { light(!tank.lamp); if (open_ === 'more') render(); };
  function fillTank() {
    tank.items = tank.items.filter(i => i.tank !== tank.at); tank.sizes[tank.at] = 3; tank.lamp = true; // by lamp light they stay awake in the evening too
    const all = everything(tank.at, tank.next); tank.items.push(...all); tank.next += all.length;
    for (const k of Object.keys(FISH)) tank.book[k] = own(VARIETY, k) ? 2 : 1;
    swim.clear(); choose(null); fit(); save(); render(); run(); tell('Every kind is in this tank, fully grown.');
  }

  function bookPanel() {
    if (page) return bookPage();
    const rare = rareToday(), at = h => `${String(h).padStart(2, '0')}:00`;
    const parts = [make('p', `You have found ${found()} of ${Object.keys(FISH).length} kinds. ${rare.here ? 'A rare visitor is here now.' : `Today's rare visitor comes between ${at(rare.hour)} and ${at(rare.hour + 1)}.`}`, 'soft')];
    for (const [family, title] of Object.entries(FAMILIES)) {
      const tiles = make('div', '', 'tiles');
      tiles.append(...Object.entries(FISH).filter(([, f]) => f.family === family).map(([kind, f]) => {
        const known = tank.book[kind], b = button(() => { page = kind; turn(); }, '', picture(portrait(kind), { unknown: !known }), make('span', known ? f.name : 'Unknown'));
        b.dataset.kind = kind; return b;
      }));
      parts.push(make('h4', title), tiles);
    }
    return parts;
  }
  function bookPage() {
    const kind = page, f = FISH[kind], known = tank.book[kind], list = make('dl'), add = (term, text) => list.append(make('dt', term), make('dd', text));
    head.textContent = known ? f.name : 'Unknown'; back.hidden = false;
    if (known) {
      const food = Object.entries(FOODS).filter(([k]) => loves(kind, k)).map(([, v], k) => k ? v.name.toLowerCase() : v.name).join(' and ');
      add('Species', f.species); add('Comes from', f.from); add('Size', f.size); add('Personality', f.nature); add('With others', f.others); if (food) add('Favorite food', food); add('Good to know', f.fact);
      add('In your tank', `${f.group === 1 ? 'Happy as the only one of its kind.' : `Happy when at least ${f.group} live together.`} Happy ones make half again as many bubbles. An adult needs ${plural(f.room, 'litre')}.${tank.river[kind] ? ` You released ${tank.river[kind]}.` : ''}`);
      if (own(VARIETY, kind)) add('Color variety', known === 2 ? `${VARIETY[kind][0].name}. It makes double bubbles.` : 'Not found yet. One new arrival in 12 has a different look, and makes double bubbles.');
    } else add('How to find it', f.shop ? `It is in the shop for ${plural(f.price, 'bubble')}.` : f.family === 'rare' ? 'It visits for one hour, on one day out of three.' : 'It may come by while you are away.');
    const looks = make('div', '', 'fish-looks');
    for (const special of known === 2 ? [false, true] : [false]) looks.append(picture(portrait(kind, special, 140, 120), { unknown: !known, w: 144, h: 124 }));
    return [looks, list];
  }

  // The next open tank with room for it.
  const nextTank = i => Array.from({ length: opened() - 1 }, (_, k) => (tank.at + 1 + k) % opened()).find(k => fits(i.group, i.kind, k));

  /* ----- the label of the selected animal, plant or piece ----- */
  const chosen = () => here().find(i => i.id === pick);
  function choose(i) {
    pick = i?.id ?? null;
    if (i) { const x = (i.group === 'fish' ? fishAt(i).x : i.x * W) / W * box_.scrollWidth; if (box_.scrollWidth > box_.clientWidth + 1 && i !== held) box_.scrollTo({ left: x - box_.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
    watch(); run();
  }
  function watch() {
    const i = chosen(), set = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
    card.hidden = !i;
    if (!i) { pick = null; return; }
    const fish = i.group === 'fish', to = opened() > 1 ? nextTank(i) : undefined, grown = fish && part(i) === 1, name = named(i);
    set('#aqua-name', name);
    set('#aqua-doing', fish ? `${upper(TRAITS[i.trait][0])}, ${paused ? 'paused' : fishAt(i).doing || 'looking around'}${grown ? '' : `, ${Math.floor(part(i) * 100)}% grown`}` : `${NAMES[i.size]}, ${state(i).split(',')[0]}`);
    for (const id of ['small', 'big', 'shape']) $(`#aqua-${id}`).hidden = fish;
    for (const id of ['hop', 'facts']) $(`#aqua-${id}`).hidden = !fish;
    $('#aqua-mood').hidden = !fish || !TEST;
    can($('#aqua-small'), i.size > 0); can($('#aqua-big'), i.size < SCALES.length - 1);
    $('#aqua-move').hidden = to === undefined; if (to !== undefined) label($('#aqua-move'), `Move to tank ${to + 1}`);
    set('#aqua-free span', grown ? `Release, +${reward(i)}` : 'Remove');
    $('#aqua-free use').setAttribute('href', grown ? '#a-river' : '#a-back');
    label($('#aqua-free'), grown ? `Release it into the river for ${plural(reward(i), 'bubble')}` : TEST ? 'Remove it' : `Give it back for ${plural(spec(i).price, 'bubble')}`);
  }
  const change = act => () => { const i = chosen(); if (!i) return; act(i); save(); watch(); run(); };
  $('#aqua-shut').onclick = () => { choose(null); main.children[1].focus({ preventScroll: true }); };
  $('#aqua-mood').onclick = change(i => { i.trait = (i.trait + 1) % TRAITS.length; fishAt(i).gx = 0; fishAt(i).wait = 0; });
  $('#aqua-small').onclick = change(i => { i.size = Math.max(0, i.size - 1); });
  $('#aqua-big').onclick = change(i => { i.size = Math.min(SCALES.length - 1, i.size + 1); });
  $('#aqua-shape').onclick = change(i => { i.shape = (i.shape + 1) % SHAPES; });
  $('#aqua-facts').onclick = () => facts(chosen().kind);
  // The next look in this tank, so going round shows every kind and variety once.
  $('#aqua-hop').onclick = () => { const seen = new Set(), stops = here().filter(i => i.group === 'fish' && !seen.has(named(i)) && seen.add(named(i))), at = stops.findIndex(i => named(i) === named(chosen())); choose(stops[(at + 1) % stops.length]); };
  $('#aqua-move').onclick = e => { const i = chosen(); if (i) move(i, nextTank(i), e); };
  $('#aqua-free').onclick = e => { const i = chosen(); if (i) i.group === 'fish' && part(i) === 1 ? release([i], e) : remove(i, e); };
  // Dragging has a keyboard twin: arrow keys move the selected plant or piece.
  card.onkeydown = e => { const i = chosen(), by = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by || !i || i.group === 'fish') return; e.preventDefault(); place(i, i.x + by[0], i.y + by[1]); save(); run(); };

  // Every new fish goes through here, bought or not. The first of its kind pays a bonus.
  function welcome(kind, special, grown) {
    const isNew = !tank.book[kind], firstLook = special && tank.book[kind] !== 2, before = opened();
    tank.items.push({ id: tank.next++, tank: tank.at, group: 'fish', kind, grown, x: .5, y: 1, trait: Math.floor(Math.random() * TRAITS.length), ...special && { special } });
    tank.book[kind] = Math.max(tank.book[kind] ?? 0, special ? 2 : 1);
    if (!isNew && !firstLook) return '';
    tank.bubbles += NEW_KIND;
    return ` New in your book: +${NEW_KIND} bubbles.${opened() > before ? ` Tank ${opened()} is now open.` : ''}`;
  }
  let called = '';
  function showCaller() {
    const v = visitor(), key = v ? `${v.kind}${v.special}${v.rare ? 'r' : ''}` : '';
    call.hidden = !v;
    if (key === called) return;
    called = key; swim.delete(-1); swim.delete(-2);
    if (v) $('#aqua-caller').textContent = v.rare ? `Rare visitor: ${named(v)}. It stays until ${String(rareToday().hour + 1).padStart(2, '0')}:00.` : `Wild visitor: ${named(v)}.`;
  }
  const full = (g, kind) => `${g !== 'fish' ? `This tank has room for ${size()[g]} ${GROUPS[g].many}.` : count('fish') >= MOST ? `${MOST} animals is the most for one tank.` : `Not enough room: it needs ${plural(FISH[kind].room, 'litre')}, and ${Math.max(0, size().litres - used())} are free.`} ${tank.sizes[tank.at] < SIZES.length - 1 ? 'Make the tank bigger' : 'Use another tank'}, or remove one.`;
  function answer(keep, e) {
    const v = visitor();
    if (!v) return;
    if (keep && !fits('fish', v.kind)) return tell(full('fish', v.kind));
    if (v.rare) tank.met = rareToday().day; else tank.guest = null;
    const from = swim.get(v.rare ? -2 : -1);
    let text = `${named(v)} swam away.`;
    if (keep) { const bonus = welcome(v.kind, v.special, 48); if (from) swim.set(tank.next - 1, from); text = `${named(v)} is staying.${bonus}`; }
    save(); render(); run(); tell(text);
    if (!e.detail) main.children[0].focus();
  }
  $('#aqua-keep').onclick = e => answer(true, e);
  $('#aqua-go').onclick = e => answer(false, e);
  const place = (i, x, y) => { i.x = Math.min(.97, Math.max(.03, x)); i.y = Math.round(Math.min(13, Math.max(1, y))); };

  // How much of the tank's width the drawer leaves free, so new things land where they can be seen.
  const clear_ = () => { if (panel.hidden || getComputedStyle(panel).position !== 'absolute') return 1; const v = view.getBoundingClientRect(); return Math.max(.3, Math.min(1, (panel.getBoundingClientRect().left - v.left) / v.width)); };
  function buy({ group, kind, size, shape }) {
    const G = GROUPS[group], s = G.kinds[kind], short = TEST ? 0 : Math.ceil(s.price - tank.bubbles);
    if (!fits(group, kind)) return tell(full(group, kind));
    if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (!TEST) tank.bubbles -= s.price;
    let text;
    if (group === 'fish') {
      const special = own(VARIETY, kind) && Math.random() < SPECIAL, bonus = welcome(kind, special, 0), i = tank.items.at(-1);
      text = `${special ? `Lucky, a color variety: ${named(i)}. It makes double bubbles.` : `${s.name}: a ${TRAITS[i.trait][0]} baby moved in. It is fully grown ${TEST ? 'after 3 feedings' : 'in 3 days'}.`}${bonus}`;
    } else {
      // The emptiest of a few random spots.
      const i = { id: tank.next++, tank: tank.at, group, kind, grown: TEST ? G.hours : 0, x: .5, y: 5, size, shape }, wide = clear_() - .1, others = here().filter(o => o.group !== 'fish');
      const gap = x => Math.min(1, ...others.map(o => Math.abs(o.x - x)));
      place(i, Array.from({ length: 12 }, () => .05 + Math.random() * wide).sort((a, b) => gap(b) - gap(a))[0], 2 + Math.random() * 9);
      tank.items.push(i); choose(i);
      text = `${s.name} added. ${FLOATS.has(kind) ? 'Drag it along the surface' : 'Drag it to where you want it'}.`;
    }
    save(); if (TEST) numbers(); else render(); run(); tell(text);
    if (!TEST) inside_.querySelector('.solid')?.focus({ preventScroll: true });
  }
  function move(i, to, e) {
    i.tank = to; swim.delete(i.id);
    save(); render(); run();
    tell(`${named(i)} moved to tank ${to + 1}.`);
    if (!e.detail) main.children[2].focus();
  }
  function go(by) {
    const n = opened();
    tank.at = (tank.at + by + n) % n;
    bubbles = []; flakes = []; leaving = []; glow = null; pick = null; tell('');
    swim.delete(-1); swim.delete(-2);
    fit(); save(); render(); run();
  }
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  function enlarge() {
    const up = SIZES[tank.sizes[tank.at] + 1], short = TEST || !up ? 0 : Math.ceil(up.price - tank.bubbles);
    if (!up) return;
    if (short > 0) return tell(`A ${up.litres} litre tank costs ${plural(up.price, 'bubble')}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (!TEST) tank.bubbles -= up.price;
    tank.sizes[tank.at]++; fit(); save(); render(); run();
    tell(`This tank now holds ${up.litres} litres, with room for more fish, plants and decor.`);
    head.focus({ preventScroll: true });
  }
  function remove(i, e) {
    const at = tank.items.indexOf(i), paid = TEST ? 0 : spec(i).price;
    tank.items.splice(at, 1); swim.delete(i.id); tank.bubbles += paid;
    gone([{ i, at }], paid, {}, `${named(i)} is gone.${TEST ? '' : ` You got ${plural(paid, 'bubble')} back.`}`, e);
  }
  // Grown animals go to the river. The first of a kind pays extra.
  function release(some, e) {
    const out = [], river = {};
    let paid = 0, bonus = 0;
    for (const i of some) {
      out.push({ i, at: tank.items.indexOf(i) }); tank.items.splice(tank.items.indexOf(i), 1);
      if (!paused) leaving.push({ i, f: { ...fishAt(i), on: null } });
      swim.delete(i.id); paid += reward(i);
      if (!tank.river[i.kind]) bonus = FIRST;
      tank.river[i.kind] = (tank.river[i.kind] ?? 0) + 1; river[i.kind] = (river[i.kind] ?? 0) + 1;
    }
    tank.bubbles += paid + bonus;
    gone(out, paid + bonus, river, `${some.length > 1 ? `${some.length} animals swam` : `${named(some[0])} swam`} off into the river: +${plural(paid, 'bubble')}${bonus ? `, and ${bonus} for the first of its kind` : ''}.`, e);
  }
  function gone(out, paid, river, text, e) {
    pick = null;
    save(); render(); run();
    tell(text, true); removed = { out, paid, river };
    if (e.detail) win.focus({ preventScroll: true }); else undo.focus();
  }
  undo.onclick = () => {
    const { out, paid, river } = removed;
    for (const { i, at } of out.toReversed()) tank.items.splice(at, 0, i);
    for (const [k, n] of Object.entries(river)) if (!(tank.river[k] -= n)) delete tank.river[k];
    leaving = []; tank.bubbles = Math.max(0, tank.bubbles - paid);
    save(); render(); run();
    tell(out.length > 1 ? `${out.length} animals are back.` : `${named(out[0].i)} is back.`); numbers();
    main.children[2].focus({ preventScroll: true });
  };

  const both_ = names => names.map(plain).join(', ').replace(/, ([^,]*)$/, ' and $1');
  function feed(food) {
    const f = FOODS[food], left = FEED_EVERY - (Date.now() - tank.fed) / HOUR, all = here().filter(i => i.group === 'fish');
    if (!tank.items.some(i => i.group === 'fish')) return tell('There are no fish to feed yet.');
    if (left > 0 && !TEST) return tell(`Your fish are full. Feed them again in ${wait(left)}.`);
    if (!TEST && tank.bubbles < f.price) return tell(`${f.name} cost ${f.price}. You need ${plural(Math.ceil(f.price - tank.bubbles), 'more bubble', 'more bubbles')}.`);
    if (!TEST) tank.bubbles -= f.price;
    tank.fed = Date.now();
    for (const i of tank.items) if (TEST || i.group === 'fish') i.grown += FEED_GROWTH * (i.group === 'fish' && loves(i.kind, food) ? 2 : 1);
    if (!paused) flakes = [...flakes, ...Array.from({ length: Math.min(80, Math.round(f.n(all.length))) }, (_, k) => ({ x: 24 + Math.random() * (W - 48), y: TOP + 4 + Math.random() * 12, food, k: k + (Math.random() * 3 | 0), bites: f.bites, until: t + 500 }))].slice(-120);
    save(); const at = main.children[0]; if (TEST) numbers(); else { render(); at.focus({ preventScroll: true }); } run();
    const fans = [...new Set(all.filter(i => loves(i.kind, food)).map(i => FISH[i.kind].family === 'rare' ? FISH[i.kind].name : FAMILIES[FISH[i.kind].family]))];
    tell(`${f.name}: ${TEST ? 'everything grew one day' : `all fish and shrimp grew ${FEED_GROWTH} extra hours`}${fans.length ? `, and ${both_(fans)} grew twice that` : ''}.`);
  }
  calm.addEventListener('change', () => { paused = calm.matches; if (open) { render(); run(); } });

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * W, y: (e.clientY - r.y) / r.height * H }; };
  const inside = (p, b, pad = 3) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  const thingAt = p => {
    const hit = swimmers().reverse().find(i => { const f = fishAt(i), s = shapeOf(i); return inside(p, { x: f.x - s.w / 2, y: f.y - s.h / 2, w: s.w, h: s.h }); });
    return hit ?? here().filter(i => i.group !== 'fish' && inside(p, box(i))).sort((a, b) => b.y - a.y)[0];
  };
  view.addEventListener('pointerdown', e => {
    if (e.button || held) return;
    const p = point(e), pop = bubbles.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < 11);
    if (pop >= 0) { bubbles.splice(pop, 1); tank.bubbles++; save(); numbers(); return run(); }
    const i = thingAt(p);
    if (!i) {
      // A tap on open water calls the curious ones. Dragging it moves a tank that is wider than the window.
      lure = { x: p.x, y: p.y, until: t + 45 }; choose(null);
      if (e.pointerType !== 'mouse' || box_.scrollWidth <= box_.clientWidth + 1) return;
      const from = e.clientX + box_.scrollLeft, pan = m => { box_.scrollLeft = from - m.clientX; };
      view.setPointerCapture(e.pointerId); view.addEventListener('pointermove', pan);
      return view.addEventListener('lostpointercapture', () => view.removeEventListener('pointermove', pan), { once: true });
    }
    if (i.guest) return tell(`${named(i)} is only visiting. Keep it and it joins your tank.`);
    if (i.group === 'fish') return choose(i);
    held = i; choose(i);
    view.setPointerCapture(e.pointerId);
    const dx = i.x * W - p.x, dy = i.y * 3 - p.y;
    const move = m => { const q = point(m); place(i, (q.x + dx) / W, (q.y + dy) / 3); if (paused) draw(); };
    view.addEventListener('pointermove', move);
    view.addEventListener('lostpointercapture', () => { view.removeEventListener('pointermove', move); held = null; save(); run(); }, { once: true });
    run();
  });
  // Touch: dragging decor must not scroll the page or the tank.
  view.addEventListener('touchstart', e => { const i = e.touches.length === 1 && thingAt(point(e.touches[0])); if (i && i.group !== 'fish') e.preventDefault(); }, { passive: false });
  view.addEventListener('pointermove', e => { if (!held && e.pointerType === 'mouse') { const i = thingAt(point(e)); view.style.cursor = i ? i.group === 'fish' ? 'pointer' : 'grab' : ''; } });

  /* ----- time ----- */
  function arrive() {
    const saved = load(), isNew = !tank && !saved;
    tank = saved ?? tank ?? fresh();
    tank.at = Math.min(tank.at, opened() - 1);
    const { away, earned, gift } = advance(true);
    save();
    if (isNew && TEST) tell('Playtest: every kind is here, fully grown, and everything is free. Tap a fish to follow it.');
    else if (isNew) tell('Welcome to your tank. Fish make bubbles, and bubbles buy more fish, shrimp and plants.');
    else {
      const news = [];
      if (away >= 1) news.push(`Everything grew while you were away for ${wait(away, Math.floor)}.`);
      if (Math.floor(earned)) news.push(`Your fish made ${plural(Math.floor(earned), 'bubble')}.`);
      if (gift) news.push(`Daily gift: ${gift} bubbles.`);
      const v = visitor();
      if (v) news.push(v.rare ? 'A rare visitor is here.' : 'A wild visitor came by.');
      tell(news.join(' ') || 'Welcome back.');
    }
    if (!canSave) tell('This browser blocks saving, so this tank will be gone when you close the page.');
  }
  const refresh = () => {
    // Redrawing would take the keyboard position away, so an open list in use is left alone.
    if (['food', 'mine', 'book'].includes(open_) && !page && !panel.contains(document.activeElement)) render();
    numbers();
  };
  setInterval(() => { if (!open || document.hidden) return; advance(false); save(); refresh(); if (paused && !held) draw(); }, 10000);
  document.addEventListener('visibilitychange', () => {
    if (!open || document.hidden || Date.now() - tank.last < HOUR / 4) return;
    arrive(); render(); run();
  });
  // Another tab changed the same tank: follow it instead of overwriting it.
  addEventListener('storage', e => {
    if (e.key !== KEY || !open || held) return;
    const other = load();
    if (other) { tank = other; tell(''); refresh(); run(); }
  });

  return {
    open() { if (open) return; open = true; arrive(); fit(); render(); run(); },
    // Escape closes the smallest open thing first. False means nothing was open.
    back() { if (open_) hide(); else if (pick !== null) choose(null); else return false; return true; },
    close() { if (!open) return; open = false; advance(false); save(); flakes = []; },
  };
}
