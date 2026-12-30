// A small idle game. The tank grows in real time, also while the site is closed, and nothing in it can die.
const $ = s => document.querySelector(s);
const W = 176, H = 96, SAND = 80, TOP = 9, HOUR = 36e5, KEY = 'aquarium';
const INK = '#2f2f2a';

/* ---------- what you can put in ---------- */
// Drawn as rows of letters; each letter is a color in the thing's own palette, and "k" is ink.
const FRY = ['b.aa.', '.baka', 'b.aa.'];
const YOUNG = ['b...aa..', 'bb.aaaa.', '.baaaaka', 'bb.awwa.', 'b...aa..'];
const FISH = {
  guppy: { name: 'Guppy', price: 10, rate: 1, colors: { a: '#f2a65a', b: '#e4572e', w: '#ffe3bd' }, art: ['bb...aaaa..', 'bbb.aaaaaa.', '.bbaaaaakaa', '.bbaaaaaaaa', 'bbb.awwwwa.', 'bb...aaa...'] },
  tetra: { name: 'Neon tetra', price: 25, rate: 1.5, colors: { a: '#dfe9ee', b: '#e0383e', c: '#25c5e8', w: '#ffffff' }, art: ['b..aaaaa..', 'bbacccccka', 'bbbbbbaaaa', 'b..bbbaa..'] },
  gold: { name: 'Goldfish', price: 50, rate: 2.5, colors: { a: '#ff9a1f', b: '#ffc14d', w: '#ffe0a3' }, art: ['......bbb.....', 'bb...bbbbb....', 'bbb.aaaaaaaa..', '.bbaaaaaaaaaa.', '..baaaaaaaakaa', '.bbaaaaaaaaaaa', 'bbb.aawwwwwaa.', 'bb...awwwwa...', '......b.b.....'] },
  clown: { name: 'Clownfish', price: 100, rate: 4, colors: { a: '#ff7a2f', b: '#d9541a', w: '#ffffff' }, art: ['.....bbb.....', 'aa..aaawaaa..', 'aaawaaawwaaa.', '.aawaaawwaaka', '.aawaaawwaaaa', 'aaawaaawwaaa.', 'aa..aaawaaa..', '.....bb......'] },
  angel: { name: 'Angelfish', price: 200, rate: 7, colors: { a: '#fff3c9', b: '#e8c547', s: '#5a4a78', w: '#ffffff' }, art: ['....b.......', '....bb......', '....bbb.....', '....abaaa...', 'b..aasaaaa..', 'bb.aasaasaa.', '.bbaasaasaka', '.bbaasaasaaa', 'bb.aasaasaa.', 'b..aasaaaa..', '....abaaa...', '....bbb.....', '....bb......', '....b.......'] },
  puffer: { name: 'Pufferfish', price: 350, rate: 11, colors: { a: '#e9c46a', b: '#c98f2b', s: '#8a6a22', w: '#fffaf0' }, art: ['.....s..s....', '...aaaaaaa...', '..aasaaasaa..', 'bb.aaaaaaaaa.', '.baasaasaakaa', '.baaaaaaaaaaa', 'bb.wwwwwwwwa.', '..wwwwwwwww..', '...wwwwwww...', '.....s..s....'] },
};
const PLANTS = {
  grass: { name: 'Seagrass', price: 5, tall: 17, wide: 15 },
  kelp: { name: 'Kelp', price: 15, tall: 56, wide: 13 },
  leaf: { name: 'Broadleaf', price: 30, tall: 28, wide: 19 },
  red: { name: 'Red bush', price: 45, tall: 24, wide: 17 },
  coral: { name: 'Coral', price: 80, tall: 22, wide: 23 },
  lily: { name: 'Water lily', price: 160, tall: 0, wide: 19 },
};
const GREY = { a: '#a3a8ad', l: '#cdd1d4', s: '#767c84' };
const ROCKS = {
  pebble: { name: 'Pebbles', price: 5, colors: GREY, art: ['...lla.....', '.laaaaas...', 'laaaalaass.', 'aasaaaaasss'] },
  stone: { name: 'Stone', price: 15, colors: GREY, art: ['.....llaa.......', '...llaaaaas.....', '..laaaaaaass....', '.laaaaasaaass...', '.laaaaaaaaaassa.', 'laaaaaaaaaaassaa', 'laaasaaaaaaasssa', 'aaaaaaaaaaaassss', 'aaaaaaasaaasssss', 'saaaasssaassssss'] },
  shell: { name: 'Shell', price: 35, colors: { a: '#f7b7a3', l: '#ffe5d4', s: '#d98873' }, art: ['....l....', '..lalal..', '.lalalal.', 'lalalalal', '.alalala.', '..alala..', '...sss...'] },
  arch: { name: 'Stone arch', price: 70, colors: { a: '#b59f86', l: '#d8c5ad', s: '#846f59' }, art: ['......llllaaaa........', '....llaaaaaaaaaas.....', '...laaaaaaaaaaaass....', '..laaaaaaaaaaaaaass...', '..laaaaaaaaaaaaaasss..', '.laaaaaa.....aaaasss..', '.laaaas.......aaaasss.', '.laaaas.......aaaasss.', 'laaaaas........aaasss.', 'laaaas.........aaaasss', 'laaaas.........aaaasss', 'laaaass........aaaasss', 'laaaaass......aaaaasss', 'aaaaaasss.....aaaaasss'] },
  castle: { name: 'Castle', price: 180, colors: { a: '#c9b8d8', l: '#ebe1f3', s: '#9682ab' }, art: ['a.a.a.......a.a.a', 'aaaaa.......aaaaa', '.laas.......laas.', '.laas.a.a.a.laas.', '.lkas.aaaaa.lkas.', '.lkasaaaaaaalkas.', '.laasaaaaaaalaas.', '.laaaaaaaaaaaaas.', '.laaaaakkkaaaaas.', '.laakaakkkaakaas.', '.laaaakkkkkaaaas.', '.laaaakkkkkaaaas.', 'laaaaakkkkkaaaass'] },
};
// hours: time until fully grown. Rocks do not grow, moss does.
const GROUPS = {
  fish: { kinds: FISH, hours: 72, max: 12, one: 'fish', many: 'fish' },
  plant: { kinds: PLANTS, hours: 120, max: 14, one: 'plant', many: 'plants' },
  rock: { kinds: ROCKS, hours: 240, max: 10, one: 'rock', many: 'rocks' },
};
const VISIT = 3, FEED_EVERY = 4, FEED_GROWTH = 2, GIFT = 20, IDLE_CAP = 72;

/* ---------- saved tank ---------- */
const today = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const fresh = () => {
  const now = Date.now();
  return { born: now, last: now, day: today(now), fed: 0, bubbles: 30, next: 4, items: [
    { id: 1, group: 'fish', kind: 'guppy', grown: 24, x: 88, y: 0 },
    { id: 2, group: 'plant', kind: 'grass', grown: 30, x: 38, y: 5 },
    { id: 3, group: 'rock', kind: 'pebble', grown: 0, x: 128, y: 6 },
  ] };
};
const num = (v, or) => Number.isFinite(v) ? v : or;
function read(text) {
  const raw = JSON.parse(text), base = fresh();
  if (!Array.isArray(raw?.items)) return base;
  const items = raw.items.filter(i => i && Object.hasOwn(GROUPS, i.group) && Object.hasOwn(GROUPS[i.group].kinds, i.kind))
    .map((i, n) => ({ id: n + 1, group: i.group, kind: i.kind, grown: Math.max(0, num(i.grown, 0)), x: Math.min(W - 8, Math.max(8, num(i.x, 88))), y: Math.min(12, Math.max(1, num(i.y, 5))) }));
  return { born: num(raw.born, base.born), last: num(raw.last, base.last), day: num(raw.day, 0), fed: num(raw.fed, 0), bubbles: Math.max(0, num(raw.bubbles, 0)), next: items.length + 1, items };
}
let tank, canSave = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tank)); canSave = true; } catch { canSave = false; } };
const load = () => { try { const text = localStorage.getItem(KEY); return text ? read(text) : null; } catch { return null; } };

const spec = i => GROUPS[i.group].kinds[i.kind];
const part = i => Math.min(1, i.grown / GROUPS[i.group].hours);
const stage = i => part(i) < 1 / 3 ? 0 : part(i) < 1 ? 1 : 2;
const income = () => tank.items.reduce((sum, i) => i.group === 'fish' ? sum + spec(i).rate * (stage(i) + 1) : sum, 0);
const count = group => tank.items.filter(i => i.group === group).length;

// Moves the tank to the present. A return visit adds up to three extra hours of growth.
function advance(visit) {
  const now = Date.now(), away = Math.max(0, now - tank.last) / HOUR, earned = income() * Math.min(away, IDLE_CAP);
  tank.last = now;
  tank.bubbles += earned;
  const extra = visit ? Math.min(VISIT, away) : 0;
  for (const i of tank.items) i.grown += away + extra;
  let gift = 0;
  if (tank.day !== today(now)) { tank.day = today(now); tank.bubbles += gift = GIFT; }
  return { away, earned, gift };
}

/* ---------- drawing ---------- */
const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const made = new Map();
// Turns letters into a picture with an ink outline, one pixel larger on every side.
function sprite(name, art, colors, moss = 0) {
  const key = `${name}/${moss}`;
  if (made.has(key)) return made.get(key);
  const w = Math.max(...art.map(r => r.length)), h = art.length, c = canvas(w + 2, h + 2), g = c.getContext('2d');
  const at = (x, y) => (art[y]?.[x] ?? '.') !== '.';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (at(x, y)) {
      // Moss starts on surfaces that face up and creeps down.
      let depth = 0;
      while (depth < 4 && at(x, y - depth - 1)) depth++;
      const green = moss && art[y][x] !== 'k' && depth < 4 && mix(x * 71 + y * 13 + 5) < moss * (1 - depth / 4);
      g.fillStyle = green ? (depth ? '#4c8f3f' : '#79b851') : art[y][x] === 'k' ? INK : colors[art[y][x]];
    } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) g.fillStyle = INK;
    else continue;
    g.fillRect(x + 1, y + 1, 1, 1);
  }
  made.set(key, c);
  return c;
}
const fishArt = (kind, s) => sprite(`${kind}${s}`, [FRY, YOUNG, FISH[kind].art][s], FISH[kind].colors);
const rockArt = i => sprite(i.kind, spec(i).art, spec(i).colors, Math.round(part(i) * 10) / 10);

// Plants are drawn pixel by pixel, so a few hours already make them a little taller.
function plant(g, kind, id, x, base, grow, t) {
  const px = (dx, dy, color, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(Math.round(x + dx), Math.round(base - dy), w, h); };
  const sway = dy => Math.round(Math.sin(t / 9 + dy / 9 + id * 1.7) * Math.min(2, dy / 14));
  const tall = Math.max(2, Math.round((kind === 'lily' ? base - TOP - 1 : PLANTS[kind].tall) * (.12 + .88 * grow)));
  if (kind === 'grass') {
    for (let b = 0; b < 8; b++) {
      const high = Math.max(2, Math.round(tall * (.55 + .45 * mix(id * 31 + b)))), lean = (b - 3.5) / 9;
      for (let y = 0; y < high; y++) px((b - 3.5) * 1.5 + lean * y * .5 + sway(y * 2), y, b % 2 ? '#3f8f4f' : '#6cc06a', 1);
    }
  } else if (kind === 'kelp') {
    for (const [dx, k, dark, light] of [[-3, .72, '#2f7a4d', '#3f9a5c'], [2, 1, '#3f8f4f', '#74c365']]) {
      for (let y = 0; y < tall * k; y++) {
        const s = dx + sway(y);
        px(s, y, dark, 2);
        if (y % 6 === 3) px(s + 2, y, light, 3, 2);
        if (y % 6 === 0 && y) px(s - 3, y, light, 3, 2);
      }
    }
  } else if (kind === 'leaf' || kind === 'red') {
    const [dark, mid, light] = kind === 'leaf' ? ['#27704a', '#3fa05f', '#8fd67a'] : ['#8f2742', '#c8415a', '#f08a86'];
    for (let y = 0; y < tall; y++) px(sway(y), y, dark);
    for (let y = tall - 1, n = 0; y > 1; y -= 4, n++) {
      const reach = Math.min(kind === 'leaf' ? 7 : 6, 2 + n * 1.6), side = n % 2 ? 1 : -1;
      for (const d of [side, -side]) for (let r = 1; r <= reach; r++) {
        const up = Math.round(Math.sin(r / reach * Math.PI) * 2) - (d === side ? 0 : 1);
        px(d * r + sway(y), y + up, r > reach - 2 ? light : mid, 1, 2);
      }
    }
    if (grow === 1) { const s = sway(tall); px(s - 1, tall + 1, '#fff3c9', 3); px(s, tall + 2, '#fff3c9', 1, 3); px(s, tall + 1, '#ffc14d'); }
  } else if (kind === 'coral') {
    const branch = (bx, by, dir, len, depth) => {
      for (let s = 0; s < len; s++) px(bx + dir * s * .55, by + s, s === len - 1 && !depth ? '#ffd0dc' : dir > 0 ? '#e0678c' : '#f58bab', 2, 1);
      if (depth) for (const d of [-1, 1]) branch(bx + dir * len * .55, by + len - 1, d * (1.1 - depth * .1), len * .72, depth - 1);
    };
    const depth = grow < .3 ? 0 : grow < .65 ? 1 : 2, len = tall / [1, 1.72, 2.24][depth];
    if (depth) for (const d of [-1.2, 0, 1.2]) branch(d, 0, d, Math.max(2, len * (d ? .8 : 1)), depth);
    else branch(0, 0, 0, tall, 0);
  } else {
    for (let y = 0; y < tall; y++) px(sway(y), y, y % 7 < 3 ? '#4d9a58' : '#357a48');
    const s = sway(tall);
    if (grow < 1) { px(s - 2, tall, '#6cc06a', 5); px(s - 1, tall + 1, '#8fd67a', 3); return; }
    px(s - 9, tall, '#3f8f4f', 19); px(s - 8, tall + 1, '#6cc06a', 17);
    px(s - 3, tall + 2, '#f7a8c4', 7); px(s - 2, tall + 3, '#ffd9e6', 5); px(s - 4, tall + 3, '#f7a8c4'); px(s + 4, tall + 3, '#f7a8c4'); px(s, tall + 4, '#ffd042', 1, 2);
  }
}

const SKIES = { day: ['#c4ebf7', '#a2dcf1', '#80c8e8', '#63b2dc', '#4e9ccd'], night: ['#51689f', '#435889', '#364873', '#2b3a61', '#233052'] };
const backdrops = {};
function backdrop(name) {
  if (backdrops[name]) return backdrops[name];
  const c = canvas(W, H), g = c.getContext('2d'), sky = SKIES[name], band = (H - TOP) / sky.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // Each color fades into the next through a checker pattern.
    const at = Math.max(0, y - TOP) / band, b = Math.min(sky.length - 1, Math.floor(at)), rest = at - b;
    const next = rest > .85 ? (x + y) % 2 === 0 : rest > .6 && x % 4 === (y % 2) * 2 && y % 2 === 0;
    g.fillStyle = y < TOP - 1 ? (name === 'day' ? '#eef9fc' : '#7486b5') : y === TOP - 1 ? '#ffffff' : sky[Math.min(sky.length - 1, b + next)];
    g.fillRect(x, y, 1, 1);
  }
  const [light, mid, dark] = name === 'day' ? ['#f6e6b4', '#ead39a', '#cfb274'] : ['#a99f8c', '#94896f', '#776c56'];
  for (let x = 0; x < W; x++) {
    const top = SAND + Math.round(Math.sin(x / 19) * 1.5 + Math.sin(x / 7) * .6);
    for (let y = top; y < H; y++) { g.fillStyle = y === top ? light : mix(x * 97 + y * 389) > .93 ? dark : y > H - 5 && (x + y) % 2 ? dark : mid; g.fillRect(x, y, 1, 1); }
  }
  return backdrops[name] = c;
}

/* ---------- the window ---------- */
export function setupAquarium() {
  const win = $('#aquarium'), view = $('#aqua-tank'), g = view.getContext('2d');
  const say = $('#aqua-say'), undo = $('#aqua-undo'), shelf = $('#aqua-shelf'), list = $('#aqua-list'), feed = $('#aqua-feed'), pause = $('#aqua-pause');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const swim = new Map(); // where each fish is right now; not worth saving
  let t = 0, bubbles = [], flakes = [], paused = calm.matches, open = false, frame = 0, drawn = 0, held = null, group = 'fish', removed = null, glow = null;

  const fishAt = i => {
    if (!swim.has(i.id)) swim.set(i.id, { x: 20 + mix(i.id * 7 + tank.born % 997) * (W - 40), y: 22 + mix(i.id * 13 + 3) * 44, dir: mix(i.id) > .5 ? 1 : -1, speed: .35 + mix(i.id * 5) * .4, aim: 20 + mix(i.id * 3) * 46 });
    return swim.get(i.id);
  };
  function step() {
    t++;
    for (const i of tank.items) if (i.group === 'fish') {
      const f = fishAt(i), art = fishArt(i.kind, stage(i)), side = art.width / 2 + 2;
      const food = flakes.length && flakes.reduce((a, b) => Math.hypot(a.x - f.x, a.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? a : b);
      if (food) {
        if (Math.abs(food.x - f.x) > 3) f.dir = Math.sign(food.x - f.x);
        f.x += Math.sign(food.x - f.x) * Math.min(1.5, Math.abs(food.x - f.x));
        f.y += Math.sign(food.y - f.y) * Math.min(1, Math.abs(food.y - f.y));
        if (Math.hypot(food.x - f.x, food.y - f.y) < 5) flakes.splice(flakes.indexOf(food), 1);
      } else {
        f.x += f.dir * f.speed;
        if (Math.random() < .012) f.aim = 20 + Math.random() * 48;
        if (Math.random() < .004) f.dir *= -1;
        f.y += Math.sign(f.aim - f.y) * Math.min(.25, Math.abs(f.aim - f.y));
      }
      if (f.x < side) { f.x = side; f.dir = 1; } else if (f.x > W - side) { f.x = W - side; f.dir = -1; }
      f.y = Math.min(SAND - art.height / 2, Math.max(TOP + art.height / 2 + 1, f.y));
      if (bubbles.length < 6 && Math.random() < .004) bubbles.push({ x: f.x + f.dir * side, y: f.y, r: Math.random() < .5 ? 1 : 2 });
    }
    for (const b of bubbles) { b.y -= .45; b.x += Math.sin((t + b.r * 9) / 6) * .25; }
    bubbles = bubbles.filter(b => b.y > TOP + 2);
    for (const f of flakes) f.y = Math.min(SAND + 2, f.y + .35);
    if (glow && t > glow.until) glow = null;
  }
  function draw() {
    const hour = new Date().getHours();
    g.drawImage(backdrop(hour >= 6 && hour < 18 ? 'day' : 'night'), 0, 0);
    const still = tank.items.filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y);
    const put = i => {
      const base = SAND + i.y;
      if (i.group === 'plant') plant(g, i.kind, i.id, i.x, base, part(i), t);
      else { const c = rockArt(i); g.drawImage(c, Math.round(i.x - c.width / 2), base - c.height + 2); }
      if (i === held || i.id === glow?.id) { const b = box(i); g.fillStyle = '#ffffff'; for (let x = b.x; x < b.x + b.w; x += 3) { g.fillRect(x, b.y, 2, 1); g.fillRect(x, b.y + b.h, 2, 1); } for (let y = b.y; y < b.y + b.h; y += 3) { g.fillRect(b.x, y, 1, 2); g.fillRect(b.x + b.w, y, 1, 2); } }
    };
    still.filter(i => i.y < 6).forEach(put);
    for (const i of tank.items) if (i.group === 'fish') {
      const f = fishAt(i), c = fishArt(i.kind, stage(i)), x = Math.round(f.x), y = Math.round(f.y + Math.sin((t + i.id * 20) / 7));
      g.save(); g.translate(x, y); g.scale(f.dir, 1);
      g.drawImage(c, -Math.floor(c.width / 2), -Math.floor(c.height / 2)); g.restore();
    }
    still.filter(i => i.y >= 6).forEach(put);
    g.fillStyle = '#b5532a';
    for (const f of flakes) g.fillRect(Math.round(f.x), Math.round(f.y), 2, 1);
    for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      g.fillStyle = '#ffffff';
      g.fillRect(x - r + 1, y - r, 2 * r - 1, 1); g.fillRect(x - r + 1, y + r, 2 * r - 1, 1); g.fillRect(x - r, y - r + 1, 1, 2 * r - 1); g.fillRect(x + r, y - r + 1, 1, 2 * r - 1);
    }
  }
  const box = i => {
    if (i.group === 'rock') { const c = rockArt(i); return { x: Math.round(i.x - c.width / 2) - 1, y: SAND + i.y - c.height + 1, w: c.width + 1, h: c.height + 1 }; }
    const s = spec(i), full = i.kind === 'lily' ? SAND + i.y - TOP : s.tall, h = Math.max(8, Math.round(full * (.12 + .88 * part(i))) + 3), w = Math.round(s.wide * (.5 + .5 * part(i)));
    return { x: Math.round(i.x - w / 2), y: SAND + i.y - h, w, h: h + 1 };
  };

  // Twelve pictures a second suits the pixel look and leaves the computer alone.
  function loop(now) {
    frame = 0;
    if (!open || paused) return;
    if (now - drawn > 80) { drawn = now; step(); draw(); }
    frame = requestAnimationFrame(loop);
  }
  const run = () => { if (!frame) frame = requestAnimationFrame(loop); if (paused) draw(); };

  // Every tank pixel covers a whole number of screen pixels, so the picture stays sharp.
  function fit() {
    const room = $('#aqua-frame').clientWidth, dots = devicePixelRatio || 1;
    if (!room) return;
    const most = Math.max(180, innerHeight * .56);
    view.style.width = `${Math.max(1, Math.floor(Math.min(room / W, most / H) * dots)) * W / dots}px`;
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
    if (group !== 'mine') for (const b of shelf.children) b.setAttribute('aria-disabled', tank.bubbles < +b.dataset.price || count(group) >= GROUPS[group].max);
  }
  function showShelf() {
    document.querySelectorAll('#aqua-groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
    shelf.hidden = group === 'mine'; list.hidden = group !== 'mine';
    if (group === 'mine') return showList();
    shelf.replaceChildren(...Object.entries(GROUPS[group].kinds).map(([kind, s]) => {
      const b = document.createElement('button'), pic = canvas(30, 30), c = pic.getContext('2d'), name = document.createElement('span'), cost = document.createElement('small');
      b.type = 'button'; b.dataset.price = s.price; pic.setAttribute('aria-hidden', 'true');
      if (group === 'plant') plant(c, kind, 1, 15, 28, kind === 'kelp' ? .42 : kind === 'lily' ? 1 : .85, 0);
      else { const art = group === 'fish' ? fishArt(kind, 2) : sprite(kind, s.art, s.colors); c.drawImage(art, Math.floor((30 - art.width) / 2), group === 'fish' ? Math.floor((30 - art.height) / 2) : 29 - art.height); }
      name.textContent = s.name; cost.textContent = plural(s.price, 'bubble');
      b.append(pic, name, cost);
      b.onclick = () => buy(kind);
      return b;
    }));
    numbers();
  }
  function showList() {
    list.replaceChildren(...tank.items.map(i => {
      const li = document.createElement('li'), label = document.createElement('span'), name = spec(i).name;
      label.textContent = `${name}: ${state(i)}`;
      const button = (text, title, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = title; b.setAttribute('aria-label', `${title}: ${name}`); b.onclick = act; return b; };
      li.append(label);
      if (i.group !== 'fish') li.append(button('←', 'Move left', () => nudge(i, -6)), button('→', 'Move right', () => nudge(i, 6)));
      li.append(button('✕', 'Remove', e => remove(i, e)));
      return li;
    }));
    if (!tank.items.length) { const li = document.createElement('li'); li.textContent = 'Your tank is empty. Pick a fish, plant or rock to start again.'; list.append(li); }
    numbers();
  }
  const place = (i, x, y) => { i.x = Math.round(Math.min(W - 8, Math.max(8, x))); i.y = Math.round(Math.min(12, Math.max(1, y))); };
  function nudge(i, by) { place(i, i.x + by, i.y); glow = { id: i.id, until: t + 15 }; save(); run(); }

  function buy(kind) {
    const G = GROUPS[group], s = G.kinds[kind], short = Math.ceil(s.price - tank.bubbles);
    if (count(group) >= G.max) return tell(`The tank has room for ${G.max} ${G.many}. Remove one first.`);
    if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    const i = { id: tank.next++, group, kind, grown: 0, x: 88, y: 5 };
    if (group !== 'fish') {
      // The emptiest of a few random spots.
      const others = tank.items.filter(o => o.group !== 'fish'), gap = x => Math.min(W, ...others.map(o => Math.abs(o.x - x)));
      const spots = Array.from({ length: 12 }, () => 12 + Math.random() * (W - 24)).sort((a, b) => gap(b) - gap(a));
      place(i, spots[0], 2 + Math.random() * 9);
      glow = { id: i.id, until: t + 40 };
    }
    tank.bubbles -= s.price; tank.items.push(i);
    save(); numbers(); run();
    tell(group === 'fish' ? `A baby ${s.name.toLowerCase()} moved in. It is fully grown in 3 days.` : `${s.name} added. Drag it to where you want it.`);
  }
  function remove(i, e) {
    const at = tank.items.indexOf(i), price = spec(i).price;
    tank.items.splice(at, 1); swim.delete(i.id); tank.bubbles += price;
    save(); showList(); run();
    tell(`${spec(i).name} removed. You got ${plural(price, 'bubble')} back.`, true);
    removed = { i, at, price };
    if (!e.detail) undo.focus();
  }
  undo.onclick = () => {
    const { i, at, price } = removed;
    tank.items.splice(at, 0, i); tank.bubbles = Math.max(0, tank.bubbles - price);
    save(); if (group === 'mine') showList(); run();
    tell(`${spec(i).name} is back.`); numbers();
    $('#aqua-groups [aria-pressed=true]').focus();
  };
  document.querySelectorAll('#aqua-groups button').forEach(b => { b.onclick = () => { group = b.dataset.group; showShelf(); }; });

  feed.onclick = () => {
    if (!count('fish')) return tell('There are no fish to feed yet.');
    const left = FEED_EVERY - (Date.now() - tank.fed) / HOUR;
    if (left > 0) return tell(`Your fish are full. Feed them again in ${wait(left)}.`);
    tank.fed = Date.now();
    for (const i of tank.items) if (i.group === 'fish') i.grown += FEED_GROWTH;
    if (!paused) flakes = Array.from({ length: 6 + count('fish') * 2 }, () => ({ x: 16 + Math.random() * (W - 32), y: TOP + 1 + Math.random() * 4 }));
    save(); numbers(); run();
    tell(`Fed. Your fish grew ${FEED_GROWTH} extra hours.`);
  };
  const showPause = () => { pause.textContent = paused ? 'Play' : 'Pause'; };
  pause.onclick = () => { paused = !paused; showPause(); run(); };
  calm.addEventListener('change', () => { paused = calm.matches; showPause(); if (open) run(); });

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * W, y: (e.clientY - r.y) / r.height * H }; };
  const inside = (p, b, pad = 2) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
  const thingAt = p => {
    const near = tank.items.filter(i => i.group === 'fish').map(i => ({ i, f: fishAt(i), c: fishArt(i.kind, stage(i)) }))
      .find(({ f, c }) => inside(p, { x: f.x - c.width / 2, y: f.y - c.height / 2, w: c.width, h: c.height }));
    return near?.i ?? tank.items.filter(i => i.group !== 'fish' && inside(p, box(i))).sort((a, b) => b.y - a.y)[0];
  };
  view.addEventListener('pointerdown', e => {
    if (e.button || held) return;
    const p = point(e), pop = bubbles.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < 7);
    if (pop >= 0) { bubbles.splice(pop, 1); tank.bubbles++; save(); numbers(); return run(); }
    const i = thingAt(p);
    if (!i) return;
    tell(`${spec(i).name}: ${state(i)}.`);
    if (i.group === 'fish') return;
    held = i;
    view.setPointerCapture(e.pointerId);
    const dx = i.x - p.x, dy = i.y - p.y;
    const move = m => { const q = point(m); place(i, q.x + dx, q.y + dy); if (paused) draw(); };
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
      tell(news.join(' ') || 'Welcome back.');
    }
    if (!canSave) tell('This browser blocks saving, so this tank will be gone when you close the page.');
  }
  const refresh = () => { if (group === 'mine') { if (!list.contains(document.activeElement)) showList(); } numbers(); };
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
