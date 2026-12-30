// A small idle game: freshwater tanks that grow in real time, also while the site is closed. Nothing in them can die.
import { FAMILIES, FISH } from './fish-facts.js';
import { COLOR, fishLong, fishShape, mix, PASTELS, plantShape, rockShape, tone } from './tank-art.js';

const $ = s => document.querySelector(s);
const H = 192, SAND = 162, TOP = 16, HOUR = 36e5;
// ?playtest opens a separate tank for trying things out: free, every kind in the shop, and each feeding is a full day of growth.
export const TEST = location.search === '?playtest';
const KEY = TEST ? 'aquarium-test' : 'aquarium';
let W = 352; // the tank is as wide as the window allows, so positions are saved as a share of it

/* ---------- what you can put in ---------- */
const only = test => Object.fromEntries(Object.entries(FISH).filter(([, s]) => test(s)));
const SHOP = only(s => s.shop), RARE = only(s => s.family === 'rare'), WILD = only(s => !s.shop && s.family !== 'rare');
const PLANTS = {
  grass: { name: 'Hairgrass', price: 5 }, kelp: { name: 'Pondweed', price: 15 }, leaf: { name: 'Rotala', price: 30 },
  red: { name: 'Red ludwigia', price: 45 }, sword: { name: 'Amazon sword', price: 80 }, lily: { name: 'Water lily', price: 160 },
};
const DECOR = {
  pebble: { name: 'Pebbles', price: 5 }, stone: { name: 'Stone', price: 15 }, wood: { name: 'Driftwood', price: 35 },
  arch: { name: 'Stone arch', price: 70 }, castle: { name: 'Castle', price: 180 },
};
// hours: time until fully grown. Decor does not grow, moss does. max: how many fit in one tank.
const GROUPS = {
  fish: { kinds: FISH, shop: TEST ? FISH : SHOP, hours: 72, max: 12, many: 'fish and shrimp' },
  plant: { kinds: PLANTS, shop: PLANTS, hours: 120, max: 10, many: 'plants' },
  rock: { kinds: DECOR, shop: DECOR, hours: 240, max: 6, many: 'pieces' },
};
const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = TEST ? 24 : 2, GIFT = 20, IDLE_CAP = 72, NEW_KIND = 25, SHADOW = 1 / 12, CALLER_EVERY = 8, HAPPY = 1.5;
// How many kinds the book needs before each tank opens. The first is there from the start.
const OPENS = [0, 3, 5, 7, 9, 11, 13, 15, 17, 19];

/* ---------- saved tank ---------- */
const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const fresh = () => {
  const now = Date.now();
  return { v: 3, born: now, last: now, day: today(now), fed: 0, bubbles: 30, next: 4, guest: null, met: 0, at: 0, lamp: false, color: false, book: { guppy: 1 }, items: [
    { id: 1, tank: 0, group: 'fish', kind: 'guppy', grown: 24, x: .5, y: 0 },
    { id: 2, tank: 0, group: 'plant', kind: 'grass', grown: 30, x: .22, y: 5 },
    { id: 3, tank: 0, group: 'rock', kind: 'pebble', grown: 0, x: .74, y: 6 },
  ] };
};
// The first previews had sea animals; those tanks keep their size with freshwater ones.
const MOVED = { tetra: 'neon', gold: 'ember', clown: 'endler', puffer: 'bronze', koi: 'cobra', cat: 'panda', horse: 'cherry', jelly: 'amano', turtle: 'blue', angler: 'skirt', whale: 'discus', oar: 'betta', manta: 'angel', coral: 'sword', shell: 'wood' };
const num = (v, or) => Number.isFinite(v) ? v : or;
const own = Object.hasOwn;
function read(text) {
  const raw = JSON.parse(text), base = fresh();
  if (!Array.isArray(raw?.items)) return base;
  const scale = raw.v >= 2 ? 1 : 176; // the very first version counted in its own pixels
  const items = raw.items.map(i => i && raw.v !== 3 && own(MOVED, i.kind) ? { ...i, kind: MOVED[i.kind] } : i).filter(i => i && own(GROUPS, i.group) && own(GROUPS[i.group].kinds, i.kind))
    .map((i, n) => ({ id: n + 1, tank: Math.min(OPENS.length - 1, Math.max(0, Math.floor(num(i.tank, 0)))), group: i.group, kind: i.kind, grown: Math.max(0, num(i.grown, 0)), x: Math.min(.97, Math.max(.03, num(i.x / scale, .5))), y: Math.min(12, Math.max(1, num(i.y, 5))), ...i.shadow === true && i.group === 'fish' && { shadow: true } }));
  // Book: 1 means found, 2 means its shadow was found too.
  const book = Object.fromEntries(Object.keys(FISH).filter(k => raw.v === 3 && raw.book && own(raw.book, k)).map(k => [k, raw.book[k] === 2 ? 2 : 1]));
  for (const i of items) if (i.group === 'fish') book[i.kind] = Math.max(book[i.kind] ?? 0, i.shadow ? 2 : 1);
  const guest = raw.guest && own(FISH, raw.guest.kind) ? { kind: raw.guest.kind, shadow: raw.guest.shadow === true } : null;
  return { v: 3, at: Math.min(OPENS.length - 1, Math.max(0, Math.floor(num(raw.at, 0)))), lamp: raw.lamp === true, color: raw.color === true, born: num(raw.born, base.born), last: num(raw.last, base.last), day: num(raw.day, 0), fed: num(raw.fed, 0), met: num(raw.met, 0), bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, guest, book, items };
}
let tank, canSave = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } };
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };

const spec = i => FISH[i.kind] ?? GROUPS[i.group].kinds[i.kind];
const named = i => i.shadow ? `Shadow ${spec(i).name[0].toLowerCase()}${spec(i).name.slice(1)}` : spec(i).name;
const part = i => Math.min(1, i.grown / GROUPS[i.group].hours);
const stage = i => part(i) < 1 / 3 ? 0 : part(i) < 1 ? 1 : 2;
const here = () => tank.items.filter(i => i.tank === tank.at);
const count = (group, at = tank.at) => tank.items.filter(i => i.group === group && i.tank === at).length;
const found = () => Object.keys(tank.book).length;
const opened = () => OPENS.filter(n => found() >= n).length;
// Most kinds want company of their own in the same tank; a betta wants to be the only one.
const company = i => tank.items.filter(o => o.kind === i.kind && o.tank === i.tank).length;
const happy = i => { const want = FISH[i.kind].group; return want === 1 ? company(i) === 1 : company(i) >= want; };
const income = () => tank.items.reduce((sum, i) => i.group === 'fish' ? sum + spec(i).rate * (stage(i) + 1) * (i.shadow ? 2 : 1) * (happy(i) ? HAPPY : 1) : sum, 0);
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
  return rare.here ? { kind: rare.kind, shadow: false, rare: true } : tank.guest;
}

// Moves the tank to the present. A return visit adds up to three extra hours of growth.
function advance(visit) {
  const now = Date.now(), away = Math.max(0, now - tank.last) / HOUR, earned = income() * Math.min(away, IDLE_CAP);
  tank.last = now;
  tank.bubbles += earned;
  const extra = visit ? Math.min(VISIT, away) : 0;
  for (const i of tank.items) i.grown += away + extra;
  if (!tank.guest && Math.random() < away / CALLER_EVERY) tank.guest = { kind: pick(WILD), shadow: Math.random() < SHADOW };
  let gift = 0;
  if (tank.day !== today(now)) { tank.day = today(now); tank.bubbles += gift = GIFT; }
  return { away, earned, gift };
}

/* ---------- drawing ---------- */
// The tank is one sheet of numbers: 1 ink and 2 paper, or 8 and up for pastels. Shadows sit 32 higher.
// Black and white only ever uses the first two, so it stays pure.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const INK = [47, 47, 42], PAPER = [253, 250, 243], NIGHTS = { w1: '#7f88bd', w2: '#6f78b0', w3: '#626aa2', w4: '#565d93', w5: '#4b5184' };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const c = Object.fromEntries(Object.entries(COLOR).map(([name, i]) => [name, i + 7]));
const pack = v => new Uint32Array(new Uint8ClampedArray([...v, 255]).buffer)[0];
function palette(light) {
  const p = new Uint32Array(80);
  p[1] = pack(INK); p[2] = pack(PAPER);
  for (const [name, hex] of Object.entries(PASTELS)) {
    let v = rgb(light === 'night' && NIGHTS[name] || hex);
    if (light === 'night' && !NIGHTS[name]) v = blend(v, [58, 56, 110], .4);
    if (light === 'lamp') v = blend(v, [255, 226, 160], .12);
    p[c[name]] = pack(v);
    p[c[name] + 32] = pack(blend(v, [62, 56, 96], .66));
  }
  return p;
}
const PALETTES = { day: palette('day'), night: palette('night'), lamp: palette('lamp') };
let sheet = new Uint8Array(W * H);
function stamp(s, x, y, { flip = false, shadow = false, night = false, swap = false } = {}) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < s.h; j++) {
    const row = y + j;
    if (row < 0 || row >= H) continue;
    for (let i = 0; i < s.w; i++) {
      let v = s.d[j * s.w + i];
      const col = x + (flip ? s.w - 1 - i : i);
      if (!v || col < 0 || col >= W) continue;
      if (v >= 8) v += shadow ? 32 : 0;
      else if (v === 3) { if (night && !shadow) continue; v = 2; } else if (shadow || (swap && night)) v = 3 - v;
      sheet[row * W + col] = v;
    }
  }
}
const waters = new Map();
function water(light, color) {
  const key = `${W}/${light}/${color}`;
  if (waters.has(key)) return waters.get(key);
  const s = new Uint8Array(W * H), night = light === 'night', lamp = light === 'lamp', bands = [c.w1, c.w2, c.w3, c.w4, c.w5];
  const edge = x => SAND + Math.round(Math.sin(x / 38) * 3 + Math.sin(x / 13) * 1.2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const deep = Math.max(0, (y - TOP) / (SAND - TOP)), slant = (x + y * .45) % 118, ray = slant > 30 && slant < 48 || slant > 70 && slant < 78;
    // The lamp lights a cone; outside it the water stays dim.
    const dim = lamp ? Math.min(1, Math.max(0, (Math.abs(x - W / 2) / W - .2 - deep * .16) * 5)) : 0, grain = mix(x * 97 + y * 389), star = mix(x * 31 + y * 7) > .992;
    let v;
    if (y < TOP) v = color ? light === 'day' ? c.white : star ? c.cream : c.coal : light === 'day' ? 2 : star ? 2 : 1;
    else if (color) {
      if (y >= edge(x)) v = grain > .93 ? c.tan : tone(x, y, (y > H - 9 ? .4 : .06) + dim * .5) === 1 ? c.dune : c.sand;
      else { const at = Math.min(3.99, Math.max(0, deep * 4.2 + dim * 2.4 - (ray && !lamp ? .8 * (1 - deep * .5) : 0))), b = Math.floor(at); v = bands[b + (tone(x, y, at - b) === 1 ? 1 : 0)]; }
    } else {
      let dark;
      if (y > edge(x)) dark = grain > .93 ? 1 : night ? .3 : (y > H - 7 ? .16 : 0) + dim * .4;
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
function picture(shape, { shadow = false, unknown = false, w = 72, h = 60 } = {}) {
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = el.getContext('2d'), img = g.createImageData(w, h), dots = new Uint32Array(img.data.buffer);
  const ox = Math.floor((w - shape.w) / 2), oy = Math.floor((h - shape.h) / 2);
  for (let j = 0; j < shape.h; j++) for (let i = 0; i < shape.w; i++) {
    let v = shape.d[j * shape.w + i];
    const x = ox + i, y = oy + j;
    if (!v || v === 3 && !shadow || x < 0 || y < 0 || x >= w || y >= h) continue;
    v = unknown ? tone(x, y, .5) : v >= 8 ? v + (shadow ? 32 : 0) : v === 3 ? 2 : shadow ? 3 - v : v;
    dots[y * w + x] = PALETTES.day[v];
  }
  g.putImageData(img, 0, 0);
  el.setAttribute('aria-hidden', 'true');
  return el;
}
// Tall fish shrink a little so their fins fit the card.
const portrait = (kind, room = 58) => { const s = fishShape(kind, fishLong(kind), 0, tank.color); return s.h <= room ? s : fishShape(kind, fishLong(kind) * room / s.h * .98, 0, tank.color); };

/* ---------- the window ---------- */
export function setupAquarium() {
  let img, screen;
  const win = $('#aquarium'), view = $('#aqua-tank'), g = view.getContext('2d');
  const say = $('#aqua-say'), undo = $('#aqua-undo'), call = $('#aqua-call'), book = $('#aqua-book'), prev = $('#aqua-prev'), next = $('#aqua-next'), lamp = $('#aqua-lamp'), tint = $('#aqua-tint'), shelf = $('#aqua-shelf'), list = $('#aqua-list'), feed = $('#aqua-feed'), pause = $('#aqua-pause');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const swim = new Map(); // where each fish is right now; not worth saving
  let t = 0, bubbles = [], flakes = [], paused = calm.matches, open = false, frame = 0, drawn = 0, held = null, group = 'fish', removed = null, glow = null;

  // The visitor swims along with the others but is not part of the saved tank yet.
  const guest = () => { const v = visitor(); return v && { id: v.rare ? -2 : -1, group: 'fish', kind: v.kind, shadow: v.shadow, grown: 48, guest: true }; };
  const swimmers = () => { const g = guest(), all = here().filter(i => i.group === 'fish'); return g ? [...all, g] : all; };
  const shapeOf = (i, frame = 0) => i.group === 'fish' ? fishShape(i.kind, fishLong(i.kind) * (.36 + .64 * part(i)), frame, tank.color)
    : i.group === 'plant' ? plantShape(i.kind, i.id, part(i), t % 72 / 6 | 0, SAND + i.y * 2 - TOP - 1, tank.color) : rockShape(i.kind, part(i), tank.color);
  const fishAt = i => {
    const seed = Math.abs(i.id) * 7 + (i.id < 0 ? 400 : 0);
    if (!swim.has(i.id)) swim.set(i.id, { x: W * (.15 + mix(seed + tank.born % 997) * .7), y: 45 + mix(seed + 3) * 85, dir: mix(seed + 5) > .5 ? 1 : -1, speed: .6 + mix(seed + 9) * .7, aim: 40 + mix(seed + 1) * 95 });
    return swim.get(i.id);
  };
  // Each family moves in its own way: tetras school, corydoras stay low and dash up for air, shrimp walk and hop.
  function step() {
    t++;
    const all = swimmers(), leaders = {};
    for (const i of all) leaders[i.kind] ??= i;
    for (const i of all) {
      const f = fishAt(i), s = spec(i), art = shapeOf(i), side = Math.min(W / 2, art.w / 2 + 3), walks = s.family === 'shrimp', low = s.family === 'cory' && i.kind !== 'pygmy';
      const floor = walks ? SAND + 6 + mix(Math.abs(i.id) * 17) * 18 - art.h / 2 : SAND + (low ? 5 : -4) - art.h / 2;
      const food = flakes.length && flakes.reduce((a, b) => Math.hypot(a.x - f.x, a.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? a : b);
      if (food && !(walks && food.y < SAND - 12)) {
        const dx = food.x - f.x, dy = food.y - f.y;
        if (Math.abs(dx) > 6) f.dir = Math.sign(dx);
        f.x += Math.sign(dx) * Math.min(walks ? 1 : 2.8, Math.abs(dx));
        f.y += Math.sign(dy) * Math.min(1.9, Math.abs(dy));
        if (Math.hypot(dx, dy) < 9 || walks && Math.abs(dx) < 6) flakes.splice(flakes.indexOf(food), 1);
      } else if (walks) {
        if (f.hop > 0) { f.hop--; f.y -= f.hop > 12 ? 2.2 : -1.2; f.x += f.dir * 1.4; }
        else {
          if (Math.random() < .02) f.rest = !f.rest;
          if (!f.rest) f.x += f.dir * f.speed * .35;
          if (Math.random() < .0025) f.hop = 24 + Math.random() * 14;
          if (Math.random() < .005) f.dir *= -1;
          f.y += Math.sign(floor - f.y) * Math.min(1.2, Math.abs(floor - f.y));
        }
      } else {
        const lead = leaders[i.kind], l = lead !== i && s.group >= 3 && fishAt(lead);
        f.x += f.dir * f.speed * (s.family === 'rare' ? .6 : 1);
        if (l) {
          // Follow the first of the kind, loosely for guppies and tightly for tetras.
          const tight = s.family === 'tetra' ? .06 : .015, gap = l.x - f.x;
          if (Math.random() < tight) f.dir = Math.abs(gap) > 34 ? Math.sign(gap) : l.dir;
          if (Math.abs(gap) > 34 && Math.sign(gap) === f.dir) f.x += f.dir * .5;
          if (Math.random() < tight) f.aim = l.aim + (mix(Math.abs(i.id) * 41 + 7) - .5) * 44;
        } else {
          if (Math.random() < .012) f.aim = low ? SAND - 16 + Math.random() * 16 : TOP + 14 + Math.random() * (SAND - TOP - 34);
          if (Math.random() < .004) f.dir *= -1;
        }
        if (low && Math.random() < .0006) f.gulp = 1;
        if (f.gulp) { f.y -= 2.4; if (f.y < TOP + art.h / 2 + 3) { f.gulp = 0; f.aim = SAND - 8; bubbles.push({ x: f.x, y: f.y + 6, r: 2 }); } }
        else f.y += Math.sign(f.aim - f.y) * Math.min(low ? .9 : .45, Math.abs(f.aim - f.y));
      }
      if (f.x < side) { f.x = side; f.dir = 1; } else if (f.x > W - side) { f.x = W - side; f.dir = -1; }
      f.y = Math.min(floor, Math.max(TOP + art.h / 2 + 1, f.y));
      if (bubbles.length < 7 && !walks && Math.random() < .004) bubbles.push({ x: f.x + f.dir * art.w / 2, y: f.y, r: 2 + Math.floor(Math.random() * 3) });
    }
    for (const b of bubbles) { b.y -= .8; b.x += Math.sin((t + b.r * 9) / 6) * .45; }
    bubbles = bubbles.filter(b => b.y > TOP + 4);
    for (const f of flakes) f.y = Math.min(SAND + 4, f.y + .65);
    if (glow && t > glow.until) glow = null;
  }
  const box = i => { const s = shapeOf(i); return { x: Math.round(i.x * W - s.w / 2), y: SAND + i.y * 2 - s.h + 3, w: s.w, h: s.h }; };
  const dot = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) sheet[y * W + x] = v; };
  const isNight = () => { const hour = new Date().getHours(); return hour < 6 || hour >= 18; };
  function draw() {
    const light = !isNight() ? 'day' : tank.lamp ? 'lamp' : 'night', night = light === 'night', color = tank.color;
    const line = color ? c.white : night ? 2 : 1, back = color ? night ? c.w1 : c.w2 : night ? 1 : 2, mark = color ? c.edge : night ? 2 : 1, clear = color ? c.white : night ? 1 : 2;
    sheet.set(water(light, color));
    for (let x = 0; x < W; x++) { const y = TOP + Math.round(Math.sin(x / 11 + t / 7) * .8 + Math.sin(x / 27 - t / 13)); dot(x, y, line); dot(x, y + 1, color ? back : night ? 2 : x % 5 < 2 ? 1 : 2); }
    if (light === 'lamp') {
      const half = Math.round(W * .2), mid = W >> 1;
      for (let x = mid - half; x <= mid + half; x++) for (let y = 3; y < 11; y++) {
        const rim = x === mid - half || x === mid + half || y === 3 || y === 10;
        dot(x, y, color ? y > 7 ? c.yellow : rim ? c.edge : c.lilac : y > 7 ? 2 : rim ? 2 : 1);
      }
    }
    const put = i => {
      const b = box(i);
      stamp(shapeOf(i), b.x, b.y, { night, swap: i.group === 'plant' });
      if (i !== held && i.id !== glow?.id) return;
      for (let x = b.x; x <= b.x + b.w; x++) for (const y of [b.y, b.y + b.h]) dot(x, y, (x + t) % 6 < 3 ? mark : clear);
      for (let y = b.y; y <= b.y + b.h; y++) for (const x of [b.x, b.x + b.w]) dot(x, y, (y + t) % 6 < 3 ? mark : clear);
    };
    const still = here().filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y);
    still.filter(i => i.y < 6).forEach(put);
    for (const i of swimmers()) {
      const f = fishAt(i), walks = spec(i).family === 'shrimp', s = shapeOf(i, f.rest && !f.hop ? 0 : (t + Math.abs(i.id) * 3 >> (spec(i).family === 'rare' ? 2 : 1)) % 4), y = f.y - s.h / 2 + (walks ? 0 : Math.sin((t + i.id * 20) / 9) * 1.4);
      stamp(s, f.x - s.w / 2, y, { flip: f.dir < 0, shadow: i.shadow, night });
      // Three short lines over a visitor say "look at me".
      if (i.guest && t % 16 < 11) for (const d of [-6, 0, 6]) for (let k = 0; k < 4; k++) for (const e of [0, 1]) dot(Math.round(f.x + d * (1 + k * .15)) + e, Math.round(y - 4 - k + Math.abs(d) / 4), mark);
    }
    still.filter(i => i.y >= 6).forEach(put);
    for (const f of flakes) for (let k = 0; k < 3; k++) { dot(Math.round(f.x) + k, Math.round(f.y), color ? c.orange : mark); dot(Math.round(f.x) + 1, Math.round(f.y) + 1, color ? c.orange : mark); }
    for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const d = Math.hypot(j, k); if (d > r + .2) continue; if (color) { if (d > r - .8) dot(x + k, y + j, c.white); } else dot(x + k, y + j, d > r - .8 ? mark : clear); }
    }
    const p = PALETTES[light];
    for (let k = 0; k < W * H; k++) screen[k] = p[sheet[k]];
    g.putImageData(img, 0, 0);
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
  // Phones show the tank at about one pixel each, larger windows at two, and the tank gets as wide as fits.
  function fit() {
    const room = $('#aqua-frame').clientWidth, dots = devicePixelRatio || 1;
    if (!room) return;
    const big = room >= 520 && innerHeight >= 600 ? 2 : room >= 400 ? 1.5 : 1, scale = Math.max(1, Math.round(big * dots)) / dots;
    const wide = Math.max(200, Math.min(420, Math.floor(room / scale)));
    if (wide !== W || !img) {
      for (const f of swim.values()) f.x *= wide / W;
      W = wide; sheet = new Uint8Array(W * H); waters.clear(); bubbles = []; flakes = [];
      view.width = W; view.height = H;
      img = g.createImageData(W, H); screen = new Uint32Array(img.data.buffer);
    }
    view.style.width = `${W * scale}px`; view.style.height = `${H * scale}px`;
    if (open) draw();
  }
  new ResizeObserver(fit).observe($('#aqua-frame'));
  addEventListener('resize', fit);

  /* ----- words and buttons ----- */
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  // Time left is rounded up, time that has passed is rounded down.
  const wait = (hours, round = Math.ceil) => hours >= 48 ? `${round(hours / 24)} days` : hours >= 1 ? plural(round(hours), 'hour') : plural(Math.max(1, Math.round(hours * 60)), 'minute');
  const tell = (text, canUndo = false) => { say.textContent = text; undo.hidden = !canUndo; if (!canUndo) removed = null; };
  const state = i => {
    const p = part(i), left = GROUPS[i.group].hours - i.grown;
    if (i.group === 'rock') return p < .05 ? 'clean' : p < 1 ? 'getting mossy' : 'covered in moss';
    const grown = p === 1 ? 'fully grown' : `${Math.floor(p * 100)}% grown, ${wait(left)} to go`;
    if (i.group !== 'fish') return grown;
    const want = FISH[i.kind].group, lack = want - company(i);
    return `${grown}, ${happy(i) ? 'happy' : want === 1 ? 'wants to be the only one' : `wants ${lack} more of its kind`}`;
  };
  function numbers() {
    const days = Math.round((today() - today(tank.born)) / (24 * HOUR)) + 1;
    $('#aqua-bubbles').textContent = TEST ? 'Unlimited bubbles' : plural(Math.floor(tank.bubbles), 'bubble');
    $('#aqua-rate').textContent = `+${Math.round(income() * 10) / 10} an hour`;
    $('#aqua-day').textContent = `Day ${Math.max(1, days)}`;
    const hungry = (TEST || Date.now() - tank.fed >= FEED_EVERY * HOUR) && tank.items.some(i => i.group === 'fish');
    feed.setAttribute('aria-disabled', !hungry);
    view.setAttribute('aria-label', `Tank ${tank.at + 1}: ${count('fish')} fish and shrimp, ${plural(count('plant'), 'plant')}, ${plural(count('rock'), 'piece')} of decor`);
    const n = opened();
    $('#aqua-where').textContent = `Tank ${tank.at + 1} of ${n}: ${count('fish')} of ${GROUPS.fish.max} fish and shrimp`;
    for (const b of [prev, next]) b.hidden = n < 2;
    lamp.hidden = !isNight(); lamp.textContent = tank.lamp ? 'Lamp off' : 'Lamp on';
    tint.textContent = tank.color ? 'No color' : 'Color';
    showCaller();
    if (own(GROUPS, group)) for (const b of shelf.children) b.setAttribute('aria-disabled', !TEST && tank.bubbles < +b.dataset.price || count(group) >= GROUPS[group].max);
  }
  function showShelf() {
    document.querySelectorAll('#aqua-groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
    shelf.hidden = !own(GROUPS, group); list.hidden = group !== 'mine'; book.hidden = group !== 'book';
    if (group === 'mine') return showList();
    if (group === 'book') return showBook();
    shelf.replaceChildren(...Object.entries(GROUPS[group].shop).map(([kind, s]) => {
      const b = document.createElement('button'), name = document.createElement('span'), cost = document.createElement('small');
      const pic = picture(group === 'fish' ? portrait(kind) : group === 'plant' ? plantShape(kind, 1, kind === 'kelp' ? .4 : kind === 'lily' ? 1 : .8, 0, 34, tank.color) : rockShape(kind, 0, tank.color));
      b.type = 'button'; b.dataset.price = s.price;
      name.textContent = s.name; cost.textContent = TEST ? 'Free' : plural(s.price, 'bubble');
      b.append(pic, name, cost);
      b.onclick = () => buy(kind);
      return b;
    }));
    numbers();
  }
  function showList() {
    const n = opened();
    list.replaceChildren(...here().map(i => {
      const li = document.createElement('li'), label = document.createElement('span'), name = named(i);
      label.textContent = `${name}: ${state(i)}`;
      const button = (text, title, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = title; b.setAttribute('aria-label', `${title}: ${name}`); b.onclick = act; return b; };
      li.append(label);
      if (i.group !== 'fish') li.append(button('←', 'Move left', () => nudge(i, -.03)), button('→', 'Move right', () => nudge(i, .03)));
      if (n > 1) {
        // The next open tank with room for it.
        const to = Array.from({ length: n - 1 }, (_, k) => (tank.at + 1 + k) % n).find(k => count(i.group, k) < GROUPS[i.group].max);
        if (to !== undefined) { const b = button(`Tank ${to + 1}`, `Move to tank ${to + 1}`, e => move(i, to, e)); b.className = 'wide'; li.append(b); }
      }
      li.append(button('✕', 'Remove', e => remove(i, e)));
      return li;
    }));
    if (!list.children.length) { const li = document.createElement('li'); li.textContent = 'This tank is empty. Pick some fish, plants or decor for it.'; list.append(li); }
    numbers();
  }
  const make = (tag, text, className) => { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; };
  let page = null; // the kind whose page is open in the book
  function showBook() {
    if (page) return showPage();
    const rare = rareToday(), at = h => `${String(h).padStart(2, '0')}:00`, more = OPENS[opened()];
    const parts = [make('p', `You have found ${found()} of ${Object.keys(FISH).length} kinds. ${more ? `Tank ${opened() + 1} opens at ${more}. ` : 'All 10 tanks are open. '}${rare.here ? 'A rare visitor is here now.' : `Today's rare visitor comes between ${at(rare.hour)} and ${at(rare.hour + 1)}.`}`)];
    for (const [family, title] of Object.entries(FAMILIES)) {
      const cards = make('div', '', 'shelf');
      cards.append(...Object.entries(FISH).filter(([, f]) => f.family === family).map(([kind, f]) => {
        const b = make('button'), known = tank.book[kind];
        b.type = 'button'; b.dataset.kind = kind;
        b.append(picture(portrait(kind), { unknown: !known, shadow: known === 2 }), make('span', known ? f.name : 'Unknown'), make('small', known === 2 ? 'Shadow found too' : known ? 'Read more' : f.shop ? 'In the shop' : family === 'rare' ? 'Rare visitor' : 'Wild visitor'));
        b.onclick = () => { page = kind; showBook(); book.querySelector('button').focus({ preventScroll: true }); book.scrollIntoView({ block: 'nearest' }); };
        return b;
      }));
      parts.push(make('h3', title), cards);
    }
    book.replaceChildren(...parts);
    numbers();
  }
  function showPage() {
    const kind = page, f = FISH[kind], known = tank.book[kind], back = make('button', 'Back to the book', 'button'), card = make('div', '', 'fish-page'), facts = make('dl');
    back.type = 'button';
    back.onclick = () => { page = null; showBook(); book.querySelector(`[data-kind=${kind}]`).focus(); };
    const add = (term, text) => facts.append(make('dt', term), make('dd', text));
    if (known) {
      add('Species', f.species); add('Comes from', f.from); add('Size', f.size); add('Personality', f.nature); add('Good to know', f.fact);
      add('In your tank', `${f.group === 1 ? 'Happy as the only one of its kind.' : `Happy when at least ${f.group} live together.`} Happy ones make half again as many bubbles.`);
    } else add('How to find it', f.shop ? `It is in the shop for ${plural(f.price, 'bubble')}.` : f.family === 'rare' ? 'It visits for one hour, on one day out of three.' : 'It may come by while you are away.');
    const looks = make('div', '', 'fish-looks');
    looks.append(picture(portrait(kind, 74), { unknown: !known, w: 72, h: 76 }));
    if (known === 2) looks.append(picture(portrait(kind, 74), { shadow: true, w: 72, h: 76 }));
    card.append(looks, make('h3', known ? f.name : 'Unknown'), facts);
    book.replaceChildren(back, card);
    numbers();
  }
  // Every new fish goes through here, bought or not. The first of its kind pays a bonus.
  function welcome(kind, shadow, grown) {
    const isNew = !tank.book[kind], firstShadow = shadow && tank.book[kind] !== 2, before = opened();
    tank.items.push({ id: tank.next++, tank: tank.at, group: 'fish', kind, grown, x: .5, y: 1, ...shadow && { shadow } });
    tank.book[kind] = Math.max(tank.book[kind] ?? 0, shadow ? 2 : 1);
    if (!isNew && !firstShadow) return '';
    tank.bubbles += NEW_KIND;
    return ` New in your book: +${NEW_KIND} bubbles.${opened() > before ? ` Tank ${opened()} is now open.` : ''}`;
  }
  let called = '';
  function showCaller() {
    const v = visitor(), key = v ? `${v.kind}${v.shadow}${v.rare ? 'r' : ''}` : '';
    call.hidden = !v;
    if (key === called) return;
    called = key; swim.delete(-1); swim.delete(-2);
    if (v) $('#aqua-caller').textContent = v.rare ? `Rare visitor: ${named(v)}. It stays until ${String(rareToday().hour + 1).padStart(2, '0')}:00.` : `Wild visitor: ${named(v)}.`;
  }
  const full = g => `This tank is full: ${GROUPS[g].max} ${GROUPS[g].many} is the most. ${opened() > 1 ? 'Try another tank, or remove one.' : 'Remove one first.'}`;
  function answer(keep, e) {
    const v = visitor();
    if (!v) return;
    if (keep && count('fish') >= GROUPS.fish.max) return tell(full('fish'));
    if (v.rare) tank.met = rareToday().day; else tank.guest = null;
    const from = swim.get(v.rare ? -2 : -1);
    let text = `${named(v)} swam away.`;
    if (keep) { const bonus = welcome(v.kind, v.shadow, 48); if (from) swim.set(tank.next - 1, from); text = `${named(v)} is staying.${bonus}`; }
    save(); showShelf(); run(); tell(text);
    if (!e.detail) $('#aqua-groups [aria-pressed=true]').focus();
  }
  $('#aqua-keep').onclick = e => answer(true, e);
  $('#aqua-go').onclick = e => answer(false, e);
  const place = (i, x, y) => { i.x = Math.min(.97, Math.max(.03, x)); i.y = Math.round(Math.min(12, Math.max(1, y))); };
  function nudge(i, by) { place(i, i.x + by, i.y); glow = { id: i.id, until: t + 15 }; save(); run(); }

  function buy(kind) {
    const G = GROUPS[group], s = G.kinds[kind], short = TEST ? 0 : Math.ceil(s.price - tank.bubbles);
    if (count(group) >= G.max) return tell(full(group));
    if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (!TEST) tank.bubbles -= s.price;
    let text;
    if (group === 'fish') {
      const shadow = Math.random() < SHADOW, bonus = welcome(kind, shadow, 0);
      text = `${shadow ? `Lucky: a ${named({ kind, shadow }).toLowerCase()}. It makes double bubbles.` : `${s.name}: a baby moved in. It is fully grown ${TEST ? 'after 3 feedings' : 'in 3 days'}.`}${bonus}`;
    } else {
      // The emptiest of a few random spots.
      const i = { id: tank.next++, tank: tank.at, group, kind, grown: 0, x: .5, y: 5 }, others = here().filter(o => o.group !== 'fish');
      const gap = x => Math.min(1, ...others.map(o => Math.abs(o.x - x)));
      place(i, Array.from({ length: 12 }, () => .07 + Math.random() * .86).sort((a, b) => gap(b) - gap(a))[0], 2 + Math.random() * 9);
      glow = { id: i.id, until: t + 40 };
      tank.items.push(i);
      text = `${s.name} added. Drag it to where you want it.`;
    }
    save(); numbers(); run(); tell(text);
  }
  function move(i, to, e) {
    const row = here().indexOf(i);
    i.tank = to; swim.delete(i.id);
    save(); showList(); run();
    tell(`${named(i)} moved to tank ${to + 1}.`);
    if (!e.detail) (list.children[Math.min(row, list.children.length - 1)].querySelector('.wide') ?? $('#aqua-groups [aria-pressed=true]')).focus();
  }
  function go(by) {
    const n = opened();
    tank.at = (tank.at + by + n) % n;
    bubbles = []; flakes = []; glow = null; removed = null; undo.hidden = true;
    swim.delete(-1); swim.delete(-2);
    save(); if (group === 'mine') showList(); else numbers(); run();
  }
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  lamp.onclick = () => { tank.lamp = !tank.lamp; save(); numbers(); run(); };
  tint.onclick = () => { tank.color = !tank.color; save(); showShelf(); run(); };
  function remove(i, e) {
    const at = tank.items.indexOf(i), price = TEST ? 0 : spec(i).price;
    tank.items.splice(at, 1); swim.delete(i.id); tank.bubbles += price;
    save(); showList(); run();
    tell(`${named(i)} removed.${TEST ? '' : ` You got ${plural(price, 'bubble')} back.`}`, true);
    removed = { i, at, price };
    if (!e.detail) undo.focus();
  }
  undo.onclick = () => {
    const { i, at, price } = removed;
    tank.items.splice(at, 0, i); tank.bubbles = Math.max(0, tank.bubbles - price);
    save(); if (group === 'mine') showList(); run();
    tell(`${named(i)} is back.`); numbers();
    $('#aqua-groups [aria-pressed=true]').focus();
  };
  document.querySelectorAll('#aqua-groups button').forEach(b => { b.onclick = () => { group = b.dataset.group; page = null; showShelf(); }; });

  feed.onclick = () => {
    if (!tank.items.some(i => i.group === 'fish')) return tell('There are no fish to feed yet.');
    const left = FEED_EVERY - (Date.now() - tank.fed) / HOUR;
    if (left > 0 && !TEST) return tell(`Your fish are full. Feed them again in ${wait(left)}.`);
    tank.fed = Date.now();
    for (const i of tank.items) if (TEST || i.group === 'fish') i.grown += FEED_GROWTH;
    if (!paused) flakes = Array.from({ length: 6 + count('fish') * 2 }, () => ({ x: 24 + Math.random() * (W - 48), y: TOP + 3 + Math.random() * 8 }));
    save(); if (group === 'mine') showList(); else numbers(); run();
    tell(TEST ? 'Fed. Everything grew one day.' : `Fed. The fish and shrimp in ${opened() > 1 ? 'all your tanks' : 'your tank'} grew ${FEED_GROWTH} extra hours.`);
  };
  const showPause = () => { pause.textContent = paused ? 'Play' : 'Pause'; };
  pause.onclick = () => { paused = !paused; showPause(); run(); };
  calm.addEventListener('change', () => { paused = calm.matches; showPause(); if (open) run(); });

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * W, y: (e.clientY - r.y) / r.height * H }; };
  const inside = (p, b, pad = 3) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  const thingAt = p => {
    const near = swimmers().reverse().find(i => { const f = fishAt(i), s = shapeOf(i); return inside(p, { x: f.x - s.w / 2, y: f.y - s.h / 2, w: s.w, h: s.h }); });
    return near ?? here().filter(i => i.group !== 'fish' && inside(p, box(i))).sort((a, b) => b.y - a.y)[0];
  };
  view.addEventListener('pointerdown', e => {
    if (e.button || held) return;
    const p = point(e), pop = bubbles.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < 11);
    if (pop >= 0) { bubbles.splice(pop, 1); tank.bubbles++; save(); numbers(); return run(); }
    const i = thingAt(p);
    if (!i) return;
    tell(i.guest ? `${named(i)} is only visiting. Keep it and it joins your tank.` : `${named(i)}: ${state(i)}.`);
    if (i.group === 'fish') return;
    held = i;
    view.setPointerCapture(e.pointerId);
    const dx = i.x * W - p.x, dy = i.y * 2 - p.y;
    const move = m => { const q = point(m); place(i, (q.x + dx) / W, (q.y + dy) / 2); if (paused) draw(); };
    view.addEventListener('pointermove', move);
    view.addEventListener('lostpointercapture', () => { view.removeEventListener('pointermove', move); held = null; save(); run(); }, { once: true });
    run();
  });
  view.addEventListener('pointermove', e => { if (!held && e.pointerType === 'mouse') { const i = thingAt(point(e)); view.style.cursor = i ? i.group === 'fish' ? 'pointer' : 'grab' : ''; } });

  /* ----- time ----- */
  function arrive() {
    const saved = load(), isNew = !tank && !saved;
    tank = saved ?? tank ?? fresh();
    tank.at = Math.min(tank.at, opened() - 1);
    const { away, earned, gift } = advance(true);
    save();
    if (isNew && TEST) tell('This is the playtest tank. Everything is free, and each feeding grows everything by one day. Your own tank is not touched.');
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
    const busy = el => el.contains(document.activeElement);
    if (group === 'book' && !page && !busy(book)) showBook();
    if (group === 'mine' && !busy(list)) showList();
    numbers();
  };
  setInterval(() => { if (!open || document.hidden) return; advance(false); save(); refresh(); if (paused && !held) draw(); }, 10000);
  document.addEventListener('visibilitychange', () => {
    if (!open || document.hidden || Date.now() - tank.last < HOUR / 4) return;
    arrive(); showShelf(); run();
  });
  // Another tab changed the same tank: follow it instead of overwriting it.
  addEventListener('storage', e => {
    if (e.key !== KEY || !open || held) return;
    const other = load();
    if (other) { tank = other; removed = null; undo.hidden = true; refresh(); run(); }
  });
  showPause();

  return {
    open() { if (open) return; open = true; arrive(); showShelf(); fit(); run(); },
    close() { if (!open) return; open = false; advance(false); save(); flakes = []; },
  };
}
