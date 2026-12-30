// A small idle game in black and white. The tank grows in real time, also while the site is closed, and nothing in it can die.
import { fishLong, fishShape, mix, plantShape, rockShape, tone } from './tank-art.js';

const $ = s => document.querySelector(s);
const H = 192, SAND = 162, TOP = 16, HOUR = 36e5, KEY = 'aquarium';
let W = 352; // the tank is as wide as the window allows, so positions are saved as a share of it

/* ---------- what you can put in ---------- */
// rate: bubbles an hour for a baby; twice that when young, three times when grown.
const SHOP = {
  guppy: { name: 'Guppy', price: 10, rate: 1 },
  tetra: { name: 'Neon tetra', price: 25, rate: 1.5 },
  gold: { name: 'Goldfish', price: 50, rate: 2.5 },
  clown: { name: 'Clownfish', price: 100, rate: 4 },
  angel: { name: 'Angelfish', price: 200, rate: 7 },
  puffer: { name: 'Pufferfish', price: 350, rate: 11 },
};
// Not for sale: these turn up by themselves. The price is what you get back if you remove one.
const WILD = {
  koi: { name: 'Koi', price: 20, rate: 3 },
  cat: { name: 'Catfish', price: 20, rate: 3, low: true },
  horse: { name: 'Seahorse', price: 25, rate: 4, slow: true },
  jelly: { name: 'Moon jelly', price: 25, rate: 4, slow: true, drift: true },
  turtle: { name: 'Sea turtle', price: 40, rate: 6 },
  angler: { name: 'Anglerfish', price: 40, rate: 6, low: true },
};
const RARE = {
  whale: { name: 'Whale shark', price: 80, rate: 14, slow: true },
  oar: { name: 'Oarfish', price: 80, rate: 14, slow: true },
  manta: { name: 'Manta ray', price: 80, rate: 14 },
};
const FISH = { ...SHOP, ...WILD, ...RARE };
const PLANTS = {
  grass: { name: 'Seagrass', price: 5 }, kelp: { name: 'Kelp', price: 15 }, leaf: { name: 'Broadleaf', price: 30 },
  red: { name: 'Dark fern', price: 45 }, coral: { name: 'Coral', price: 80 }, lily: { name: 'Water lily', price: 160 },
};
const ROCKS = {
  pebble: { name: 'Pebbles', price: 5 }, stone: { name: 'Stone', price: 15 }, shell: { name: 'Shell', price: 35 },
  arch: { name: 'Stone arch', price: 70 }, castle: { name: 'Castle', price: 180 },
};
// hours: time until fully grown. Rocks do not grow, moss does.
const GROUPS = {
  fish: { kinds: FISH, shop: SHOP, hours: 72, max: 16, many: 'fish' },
  plant: { kinds: PLANTS, shop: PLANTS, hours: 120, max: 14, many: 'plants' },
  rock: { kinds: ROCKS, shop: ROCKS, hours: 240, max: 10, many: 'rocks' },
};
const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = 2, GIFT = 20, IDLE_CAP = 72, NEW_KIND = 25, SHADOW = 1 / 12, CALLER_EVERY = 8;

/* ---------- saved tank ---------- */
const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const fresh = () => {
  const now = Date.now();
  return { v: 2, born: now, last: now, day: today(now), fed: 0, bubbles: 30, next: 4, guest: null, met: 0, book: { guppy: 1 }, items: [
    { id: 1, group: 'fish', kind: 'guppy', grown: 24, x: .5, y: 0 },
    { id: 2, group: 'plant', kind: 'grass', grown: 30, x: .22, y: 5 },
    { id: 3, group: 'rock', kind: 'pebble', grown: 0, x: .74, y: 6 },
  ] };
};
const num = (v, or) => Number.isFinite(v) ? v : or;
const own = Object.hasOwn;
function read(text) {
  const raw = JSON.parse(text), base = fresh();
  if (!Array.isArray(raw?.items)) return base;
  const scale = raw.v === 2 ? 1 : 176; // the first version counted in its own pixels
  const items = raw.items.filter(i => i && own(GROUPS, i.group) && own(GROUPS[i.group].kinds, i.kind))
    .map((i, n) => ({ id: n + 1, group: i.group, kind: i.kind, grown: Math.max(0, num(i.grown, 0)), x: Math.min(.97, Math.max(.03, num(i.x / scale, .5))), y: Math.min(12, Math.max(1, num(i.y, 5))), ...i.shadow === true && i.group === 'fish' && { shadow: true } }));
  // Book: 1 means found, 2 means its shadow was found too.
  const book = Object.fromEntries(Object.keys(FISH).filter(k => raw.book && own(raw.book, k)).map(k => [k, raw.book[k] === 2 ? 2 : 1]));
  for (const i of items) if (i.group === 'fish') book[i.kind] = Math.max(book[i.kind] ?? 0, i.shadow ? 2 : 1);
  const guest = raw.guest && own(FISH, raw.guest.kind) ? { kind: raw.guest.kind, shadow: raw.guest.shadow === true } : null;
  return { v: 2, born: num(raw.born, base.born), last: num(raw.last, base.last), day: num(raw.day, 0), fed: num(raw.fed, 0), met: num(raw.met, 0), bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, guest, book, items };
}
let tank, canSave = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } };
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };

const spec = i => FISH[i.kind] ?? GROUPS[i.group].kinds[i.kind];
const named = i => i.shadow ? `Shadow ${spec(i).name.toLowerCase()}` : spec(i).name;
const part = i => Math.min(1, i.grown / GROUPS[i.group].hours);
const stage = i => part(i) < 1 / 3 ? 0 : part(i) < 1 ? 1 : 2;
const income = () => tank.items.reduce((sum, i) => i.group === 'fish' ? sum + spec(i).rate * (stage(i) + 1) * (i.shadow ? 2 : 1) : sum, 0);
const count = group => tank.items.filter(i => i.group === group).length;
const pick = kinds => { const k = Object.keys(kinds); return k[Math.floor(Math.random() * k.length)]; };

// Once a day a rare visitor stays for one hour, at the same local time for everyone.
function rareToday(now = Date.now()) {
  const day = today(now), d = new Date(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), hour = 8 + Math.floor(mix(n * 53 + 11) * 14);
  return { day, hour, kind: Object.keys(RARE)[n % 3], here: new Date(now).getHours() === hour && tank.met !== day };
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
// The whole tank is one sheet of ink (1) and paper (0), so it can never be anything but black and white.
const INK = [47, 47, 42], PAPER = [253, 250, 243];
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
      if (v === 3) { if (shadow || !night) sheet[row * W + col] = 0; continue; }
      if (shadow || (swap && night)) v = 3 - v;
      sheet[row * W + col] = v === 1 ? 1 : 0;
    }
  }
}
const waters = new Map();
function water(night) {
  const key = `${W}/${night}`;
  if (waters.has(key)) return waters.get(key);
  const s = new Uint8Array(W * H);
  const edge = x => SAND + Math.round(Math.sin(x / 38) * 3 + Math.sin(x / 13) * 1.2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const deep = (y - TOP) / (SAND - TOP), slant = (x + y * .45) % 118, ray = slant > 30 && slant < 48 || slant > 70 && slant < 78;
    let dark;
    if (y > edge(x)) dark = mix(x * 97 + y * 389) > .93 ? 1 : night ? .3 : y > H - 7 ? .16 : 0;
    else if (y === edge(x)) dark = night ? 0 : 1;
    else if (y < TOP) dark = night ? (mix(x * 31 + y * 7) > .992 ? 0 : 1) : 0;
    else dark = night ? .84 + deep * .2 - (ray ? .09 * (1 - deep) : 0) : .01 + deep * .2 - (ray ? .09 * (1 - deep * .6) : 0);
    s[y * W + x] = tone(x, y, dark) === 1 ? 1 : 0;
  }
  waters.set(key, s);
  return s;
}
// A small picture for the shop and the book.
function picture(shape, { shadow = false, unknown = false } = {}) {
  const w = 72, h = 60, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), img = g.createImageData(w, h);
  const ox = Math.floor((w - shape.w) / 2), oy = Math.floor((h - shape.h) / 2);
  for (let j = 0; j < shape.h; j++) for (let i = 0; i < shape.w; i++) {
    let v = shape.d[j * shape.w + i];
    const x = ox + i, y = oy + j;
    if (!v || v === 3 && !shadow || x < 0 || y < 0 || x >= w || y >= h) continue;
    v = v === 3 ? 2 : unknown ? tone(x, y, .5) : shadow ? 3 - v : v;
    img.data.set([...(v === 1 ? INK : PAPER), 255], (y * w + x) * 4);
  }
  g.putImageData(img, 0, 0);
  c.setAttribute('aria-hidden', 'true');
  return c;
}
const portrait = kind => fishShape(kind, Math.min(fishLong(kind), kind === 'horse' ? 26 : 62));

/* ---------- the window ---------- */
export function setupAquarium() {
  const pack = c => new Uint32Array(new Uint8ClampedArray([...c, 255]).buffer)[0], DARK = pack(INK), LIGHT = pack(PAPER);
  let img, screen;
  const win = $('#aquarium'), view = $('#aqua-tank'), g = view.getContext('2d');
  const say = $('#aqua-say'), undo = $('#aqua-undo'), call = $('#aqua-call'), book = $('#aqua-book'), shelf = $('#aqua-shelf'), list = $('#aqua-list'), feed = $('#aqua-feed'), pause = $('#aqua-pause');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const swim = new Map(); // where each fish is right now; not worth saving
  let t = 0, bubbles = [], flakes = [], paused = calm.matches, open = false, frame = 0, drawn = 0, held = null, group = 'fish', removed = null, glow = null;

  // The visitor swims along with the others but is not part of the saved tank yet.
  const guest = () => { const v = visitor(); return v && { id: v.rare ? -2 : -1, group: 'fish', kind: v.kind, shadow: v.shadow, grown: 48, guest: true }; };
  const swimmers = () => { const g = guest(), all = tank.items.filter(i => i.group === 'fish'); return g ? [...all, g] : all; };
  const shapeOf = (i, frame = 0) => i.group === 'fish' ? fishShape(i.kind, fishLong(i.kind) * (.36 + .64 * part(i)), frame)
    : i.group === 'plant' ? plantShape(i.kind, i.id, part(i), t % 72 / 6 | 0, SAND + i.y * 2 - TOP - 1) : rockShape(i.kind, part(i));
  const fishAt = i => {
    const seed = Math.abs(i.id) * 7 + (i.id < 0 ? 400 : 0);
    if (!swim.has(i.id)) swim.set(i.id, { x: W * (.15 + mix(seed + tank.born % 997) * .7), y: 45 + mix(seed + 3) * 85, dir: mix(seed + 5) > .5 ? 1 : -1, speed: .6 + mix(seed + 9) * .7, aim: 40 + mix(seed + 1) * 95 });
    return swim.get(i.id);
  };
  function step() {
    t++;
    for (const i of swimmers()) {
      const f = fishAt(i), s = spec(i), art = shapeOf(i), side = Math.min(W / 2, art.w / 2 + 3), slow = s.slow ? .45 : 1;
      const food = flakes.length && flakes.reduce((a, b) => Math.hypot(a.x - f.x, a.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? a : b);
      if (food) {
        const dx = food.x - f.x, dy = food.y - f.y;
        if (Math.abs(dx) > 6) f.dir = Math.sign(dx);
        f.x += Math.sign(dx) * Math.min(2.8, Math.abs(dx));
        f.y += Math.sign(dy) * Math.min(1.9, Math.abs(dy));
        if (Math.hypot(dx, dy) < 9) flakes.splice(flakes.indexOf(food), 1);
      } else {
        f.x += f.dir * f.speed * slow;
        if (Math.random() < .012) f.aim = s.low ? SAND - 34 + Math.random() * 30 : TOP + 14 + Math.random() * (SAND - TOP - 30);
        if (Math.random() < .004) f.dir *= -1;
        f.y += Math.sign(f.aim - f.y) * Math.min(s.drift ? .7 : .45, Math.abs(f.aim - f.y));
      }
      if (f.x < side) { f.x = side; f.dir = 1; } else if (f.x > W - side) { f.x = W - side; f.dir = -1; }
      f.y = Math.min(SAND + 2 - art.h / 2, Math.max(TOP + art.h / 2 + 1, f.y));
      if (bubbles.length < 7 && Math.random() < .004) bubbles.push({ x: f.x + f.dir * art.w / 2, y: f.y, r: 2 + Math.floor(Math.random() * 3) });
    }
    for (const b of bubbles) { b.y -= .8; b.x += Math.sin((t + b.r * 9) / 6) * .45; }
    bubbles = bubbles.filter(b => b.y > TOP + 4);
    for (const f of flakes) f.y = Math.min(SAND + 4, f.y + .65);
    if (glow && t > glow.until) glow = null;
  }
  const box = i => { const s = shapeOf(i); return { x: Math.round(i.x * W - s.w / 2), y: SAND + i.y * 2 - s.h + 3, w: s.w, h: s.h }; };
  const dot = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) sheet[y * W + x] = v; };
  function draw() {
    const hour = new Date().getHours(), night = hour < 6 || hour >= 18;
    sheet.set(water(night));
    for (let x = 0; x < W; x++) { const y = TOP + Math.round(Math.sin(x / 11 + t / 7) * .8 + Math.sin(x / 27 - t / 13)); dot(x, y, night ? 0 : 1); dot(x, y + 1, night ? 0 : x % 5 < 2 ? 1 : 0); }
    const put = i => {
      const b = box(i);
      stamp(shapeOf(i), b.x, b.y, { night, swap: i.group === 'plant' });
      if (i !== held && i.id !== glow?.id) return;
      for (let x = b.x; x <= b.x + b.w; x++) for (const y of [b.y, b.y + b.h]) dot(x, y, (x + t) % 6 < 3 ? 1 : 0);
      for (let y = b.y; y <= b.y + b.h; y++) for (const x of [b.x, b.x + b.w]) dot(x, y, (y + t) % 6 < 3 ? 1 : 0);
    };
    const still = tank.items.filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y);
    still.filter(i => i.y < 6).forEach(put);
    for (const i of swimmers()) {
      const f = fishAt(i), s = shapeOf(i, (t + Math.abs(i.id) * 3 >> (spec(i).slow ? 2 : 1)) % 4), y = f.y - s.h / 2 + Math.sin((t + i.id * 20) / 9) * 1.4;
      stamp(s, f.x - s.w / 2, y, { flip: f.dir < 0, shadow: i.shadow, night });
      // Three short lines over a visitor say "look at me".
      if (i.guest && t % 16 < 11) for (const d of [-6, 0, 6]) for (let k = 0; k < 4; k++) for (const e of [0, 1]) dot(Math.round(f.x + d * (1 + k * .15)) + e, Math.round(y - 4 - k + Math.abs(d) / 4), night ? 0 : 1);
    }
    still.filter(i => i.y >= 6).forEach(put);
    for (const f of flakes) for (let k = 0; k < 3; k++) { dot(Math.round(f.x) + k, Math.round(f.y), night ? 0 : 1); dot(Math.round(f.x) + 1, Math.round(f.y) + 1, night ? 0 : 1); }
    for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const d = Math.hypot(j, k); if (d <= r + .2) dot(x + k, y + j, (d > r - .8) !== night ? 1 : 0); }
    }
    for (let k = 0; k < W * H; k++) screen[k] = sheet[k] ? DARK : LIGHT;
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
    return p === 1 ? 'fully grown' : `${Math.floor(p * 100)}% grown, ${wait(left)} to go`;
  };
  function numbers() {
    const days = Math.round((today() - today(tank.born)) / (24 * HOUR)) + 1;
    $('#aqua-bubbles').textContent = plural(Math.floor(tank.bubbles), 'bubble');
    $('#aqua-rate').textContent = `+${Math.round(income() * 10) / 10} an hour`;
    $('#aqua-day').textContent = `Day ${Math.max(1, days)}`;
    const hungry = Date.now() - tank.fed >= FEED_EVERY * HOUR && count('fish') > 0;
    feed.setAttribute('aria-disabled', !hungry);
    view.setAttribute('aria-label', `Your aquarium: ${count('fish')} fish, ${plural(count('plant'), 'plant')}, ${plural(count('rock'), 'rock')}`);
    showCaller();
    if (own(GROUPS, group)) for (const b of shelf.children) b.setAttribute('aria-disabled', tank.bubbles < +b.dataset.price || count(group) >= GROUPS[group].max);
  }
  function showShelf() {
    document.querySelectorAll('#aqua-groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
    shelf.hidden = !own(GROUPS, group); list.hidden = group !== 'mine'; book.hidden = group !== 'book';
    if (group === 'mine') return showList();
    if (group === 'book') return showBook();
    shelf.replaceChildren(...Object.entries(GROUPS[group].shop).map(([kind, s]) => {
      const b = document.createElement('button'), name = document.createElement('span'), cost = document.createElement('small');
      const pic = picture(group === 'fish' ? portrait(kind) : group === 'plant' ? plantShape(kind, 1, kind === 'kelp' ? .42 : kind === 'lily' ? 1 : .9, 0, 34) : rockShape(kind));
      b.type = 'button'; b.dataset.price = s.price;
      name.textContent = s.name; cost.textContent = plural(s.price, 'bubble');
      b.append(pic, name, cost);
      b.onclick = () => buy(kind);
      return b;
    }));
    numbers();
  }
  function showList() {
    list.replaceChildren(...tank.items.map(i => {
      const li = document.createElement('li'), label = document.createElement('span'), name = named(i);
      label.textContent = `${name}: ${state(i)}`;
      const button = (text, title, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = title; b.setAttribute('aria-label', `${title}: ${name}`); b.onclick = act; return b; };
      li.append(label);
      if (i.group !== 'fish') li.append(button('←', 'Move left', () => nudge(i, -.03)), button('→', 'Move right', () => nudge(i, .03)));
      li.append(button('✕', 'Remove', e => remove(i, e)));
      return li;
    }));
    if (!tank.items.length) { const li = document.createElement('li'); li.textContent = 'Your tank is empty. Pick a fish, plant or rock to start again.'; list.append(li); }
    numbers();
  }
  function showBook() {
    const found = Object.keys(tank.book).length, rare = rareToday(), at = h => `${String(h).padStart(2, '0')}:00`;
    const intro = document.createElement('p'), cards = document.createElement('ul');
    intro.textContent = `You have found ${found} of ${Object.keys(FISH).length} fish. ${rare.here ? 'A rare visitor is here now.' : `Today's rare visitor comes between ${at(rare.hour)} and ${at(rare.hour + 1)}.`}`;
    cards.className = 'shelf';
    cards.append(...Object.entries(FISH).map(([kind, s]) => {
      const li = document.createElement('li'), name = document.createElement('span'), note = document.createElement('small'), known = tank.book[kind];
      name.textContent = known ? s.name : 'Unknown';
      note.textContent = known === 2 ? 'Shadow found too' : known ? 'Found' : own(SHOP, kind) ? 'In the shop' : own(WILD, kind) ? 'Wild visitor' : 'Rare visitor';
      li.append(picture(portrait(kind), { unknown: !known, shadow: known === 2 }), name, note);
      return li;
    }));
    book.replaceChildren(intro, cards);
    numbers();
  }
  // Every new fish goes through here, bought or not. The first of its kind pays a bonus.
  function welcome(kind, shadow, grown) {
    const isNew = !tank.book[kind], firstShadow = shadow && tank.book[kind] !== 2, i = { id: tank.next++, group: 'fish', kind, grown, x: .5, y: 1, ...shadow && { shadow } };
    tank.items.push(i);
    tank.book[kind] = Math.max(tank.book[kind] ?? 0, shadow ? 2 : 1);
    if (isNew || firstShadow) tank.bubbles += NEW_KIND;
    return isNew || firstShadow ? ` New in your book: +${NEW_KIND} bubbles.` : '';
  }
  let called = '';
  function showCaller() {
    const v = visitor(), key = v ? `${v.kind}${v.shadow}${v.rare ? 'r' : ''}` : '';
    call.hidden = !v;
    if (key === called) return;
    called = key; swim.delete(-1); swim.delete(-2);
    if (v) $('#aqua-caller').textContent = v.rare ? `Rare visitor: ${named(v)}. It stays until ${String(rareToday().hour + 1).padStart(2, '0')}:00.` : `Wild visitor: ${named(v)}.`;
  }
  function answer(keep, e) {
    const v = visitor();
    if (!v) return;
    if (keep && count('fish') >= GROUPS.fish.max) return tell(`The tank has room for ${GROUPS.fish.max} fish. Remove one first.`);
    if (v.rare) tank.met = rareToday().day; else tank.guest = null;
    const from = swim.get(v.rare ? -2 : -1);
    let text = `The ${named(v).toLowerCase()} swam away.`;
    if (keep) { const bonus = welcome(v.kind, v.shadow, 48); if (from) swim.set(tank.next - 1, from); text = `The ${named(v).toLowerCase()} is staying.${bonus}`; }
    save(); showShelf(); run(); tell(text);
    if (!e.detail) $('#aqua-groups [aria-pressed=true]').focus();
  }
  $('#aqua-keep').onclick = e => answer(true, e);
  $('#aqua-go').onclick = e => answer(false, e);
  const place = (i, x, y) => { i.x = Math.min(.97, Math.max(.03, x)); i.y = Math.round(Math.min(12, Math.max(1, y))); };
  function nudge(i, by) { place(i, i.x + by, i.y); glow = { id: i.id, until: t + 15 }; save(); run(); }

  function buy(kind) {
    const G = GROUPS[group], s = G.kinds[kind], short = Math.ceil(s.price - tank.bubbles);
    if (count(group) >= G.max) return tell(`The tank has room for ${G.max} ${G.many}. Remove one first.`);
    if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    tank.bubbles -= s.price;
    let text;
    if (group === 'fish') {
      const shadow = Math.random() < SHADOW, bonus = welcome(kind, shadow, 0);
      text = `${shadow ? `Lucky: a shadow ${s.name.toLowerCase()}. It makes double bubbles.` : `A baby ${s.name.toLowerCase()} moved in. It is fully grown in 3 days.`}${bonus}`;
    } else {
      // The emptiest of a few random spots.
      const i = { id: tank.next++, group, kind, grown: 0, x: .5, y: 5 }, others = tank.items.filter(o => o.group !== 'fish');
      const gap = x => Math.min(1, ...others.map(o => Math.abs(o.x - x)));
      place(i, Array.from({ length: 12 }, () => .07 + Math.random() * .86).sort((a, b) => gap(b) - gap(a))[0], 2 + Math.random() * 9);
      glow = { id: i.id, until: t + 40 };
      tank.items.push(i);
      text = `${s.name} added. Drag it to where you want it.`;
    }
    save(); numbers(); run(); tell(text);
  }
  function remove(i, e) {
    const at = tank.items.indexOf(i), price = spec(i).price;
    tank.items.splice(at, 1); swim.delete(i.id); tank.bubbles += price;
    save(); showList(); run();
    tell(`${named(i)} removed. You got ${plural(price, 'bubble')} back.`, true);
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
  document.querySelectorAll('#aqua-groups button').forEach(b => { b.onclick = () => { group = b.dataset.group; showShelf(); }; });

  feed.onclick = () => {
    if (!count('fish')) return tell('There are no fish to feed yet.');
    const left = FEED_EVERY - (Date.now() - tank.fed) / HOUR;
    if (left > 0) return tell(`Your fish are full. Feed them again in ${wait(left)}.`);
    tank.fed = Date.now();
    for (const i of tank.items) if (i.group === 'fish') i.grown += FEED_GROWTH;
    if (!paused) flakes = Array.from({ length: 6 + count('fish') * 2 }, () => ({ x: 24 + Math.random() * (W - 48), y: TOP + 3 + Math.random() * 8 }));
    save(); numbers(); run();
    tell(`Fed. Your fish grew ${FEED_GROWTH} extra hours.`);
  };
  const showPause = () => { pause.textContent = paused ? 'Play' : 'Pause'; };
  pause.onclick = () => { paused = !paused; showPause(); run(); };
  calm.addEventListener('change', () => { paused = calm.matches; showPause(); if (open) run(); });

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * W, y: (e.clientY - r.y) / r.height * H }; };
  const inside = (p, b, pad = 3) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  const thingAt = p => {
    const near = swimmers().reverse().find(i => { const f = fishAt(i), s = shapeOf(i); return inside(p, { x: f.x - s.w / 2, y: f.y - s.h / 2, w: s.w, h: s.h }); });
    return near ?? tank.items.filter(i => i.group !== 'fish' && inside(p, box(i))).sort((a, b) => b.y - a.y)[0];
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
    const { away, earned, gift } = advance(true);
    save();
    if (isNew) tell('Welcome to your tank. Fish make bubbles, and bubbles buy more fish, plants and rocks.');
    else {
      const news = [];
      if (away >= 1) news.push(`Everything grew while you were away for ${wait(away, Math.floor)}.`);
      if (Math.floor(earned)) news.push(`Your fish made ${plural(Math.floor(earned), 'bubble')}.`);
      if (gift) news.push(`Daily gift: ${gift} bubbles.`);
      const v = visitor();
      if (v) news.push(v.rare ? 'A rare visitor is here.' : 'A wild fish came by.');
      tell(news.join(' ') || 'Welcome back.');
    }
    if (!canSave) tell('This browser blocks saving, so this tank will be gone when you close the page.');
  }
  const refresh = () => {
    if (group === 'book') showBook();
    if (group === 'mine') { if (!list.contains(document.activeElement)) showList(); } numbers(); };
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
