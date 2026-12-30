// The aquarium window: buttons, tray, pages and touch. The rules are in tank-rules.js and the living picture in tank-scene.js.
import { PASTELS, tone } from './art-core.js';
import { fishLong, fishShape } from './art-fish.js';
import { plantShape, rockShape } from './art-plants.js';
import * as R from './tank-rules.js';
import { crumb, dayColors, makeScene, nightTime, plain, TOP } from './tank-scene.js';

export const TEST = R.TEST;
const { BACK, count, FAMILIES, FISH, FLOATS, FOODS, GROUPS, here, HOUR, level, named, part, reward, SCALES, SHAPES, SIZES, size, spec, TRAITS, unlocked } = R;
const $ = s => document.querySelector(s);

/* ---------- words ---------- */
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// Time left is rounded up, time that has passed is rounded down.
const wait = (hours, round = Math.ceil) => hours >= 48 ? `${round(hours / 24)} days` : hours >= 1 ? plural(round(hours), 'hour') : plural(Math.max(1, Math.round(hours * 60)), 'minute');
const years = i => { const y = R.age(i), days = Math.floor(y * 365.25); return days < 60 ? plural(days, 'day') : y < 2 ? plural(Math.floor(y * 12), 'month') : plural(Math.floor(y), 'year'); };
const upper = s => s[0].toUpperCase() + s.slice(1);
const listed = names => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const cost = n => TEST || !n ? 'Free' : plural(n, 'bubble');
const NAMES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge'];

/* ---------- small building blocks ---------- */
const make = (tag, text, className) => { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; };
const icon = name => { const at = 'http://www.w3.org/2000/svg', s = document.createElementNS(at, 'svg'), u = document.createElementNS(at, 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `#a-${name}`); s.append(u); return s; };
const button = (act, className, ...inside) => { const b = make('button', '', className); b.type = 'button'; b.append(...inside); b.onclick = act; return b; };
const label = (el, text) => { el.title = text; el.setAttribute('aria-label', text); return el; };
const can = (el, yes) => { el.setAttribute('aria-disabled', !yes); return el; };
const small = text => make('small', text);
// A small picture for the shop and the book.
function picture(shape, { unknown = false, w = 96, h = 72 } = {}) {
  w = Math.max(w, shape.w); h = Math.max(h, shape.h); // larger pieces are scaled down by the page
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = el.getContext('2d'), img = g.createImageData(w, h), dots = new Uint32Array(img.data.buffer);
  const ox = Math.floor((w - shape.w) / 2), oy = Math.floor((h - shape.h) / 2);
  for (let j = 0; j < shape.h; j++) for (let i = 0; i < shape.w; i++) {
    const v = shape.d[j * shape.w + i], x = ox + i, y = oy + j;
    if (v && v !== 3) dots[y * w + x] = dayColors[unknown ? tone(x, y, .5) : v];
  }
  g.putImageData(img, 0, 0);
  el.setAttribute('aria-hidden', 'true');
  return el;
}
// Large fish shrink a little so they fit.
const portrait = (kind, look = 0, wide = 92, high = 70) => { const draw = L => fishShape(kind, L, 0, R.tank.color, look), long = fishLong(kind), s = draw(long), k = Math.min(1, wide / s.w, high / s.h); return k === 1 ? s : draw(long * k * .97); };
const drawn = (group, kind, o) => (group === 'plant' ? plantShape : rockShape)(kind, { ...o, color: R.tank.color });
// The largest size that fits the space, so its pixels stay whole.
function thumb(group, kind, wide = 94, high = 70, shape = 1) {
  if (group === 'fish') return portrait(kind, 0, wide, high);
  let s;
  for (const size of [2, 1, 0]) { s = drawn(group, kind, { shape, size, room: high - 14, grow: 1 }); if (s.w <= wide && s.h <= high) return s; }
  return s;
}
function foodPicture(food) {
  const el = Object.assign(make('canvas'), { width: 48, height: 36 }), g = el.getContext('2d'), spots = food === 'veg' ? [[24, 18]] : food === 'wafer' ? [[14, 10], [32, 22]] : [[8, 8], [26, 6], [16, 18], [34, 20], [8, 28], [24, 30]];
  el.setAttribute('aria-hidden', 'true');
  spots.forEach(([x, y], k) => crumb({ food, k }, 0, (a, b, name) => { g.fillStyle = R.tank.color ? PASTELS[name] : ['white', 'cream', 'mint+', 'mint'].includes(name) ? '#fdfaf3' : '#2f2f2a'; g.fillRect(x + a, y + b, 1, 1); }));
  return el;
}

/* ---------- the window ---------- */
export function setupAquarium() {
  const win = $('#aquarium'), view = $('#aqua-tank'), frame = $('#aqua-frame'), stage = $('#aqua-stage'), sheet = $('#aqua-page'), leaf = $('#aqua-leaf'), title = $('#aqua-title2'), tray = $('#aqua-tray'), top = $('#aqua-top'), inner = $('#aqua-in'), main = $('#aqua-main'), say = $('#aqua-say'), note = say.parentElement, undo = $('#aqua-undo'), lamp = $('#aqua-lamp'), call = $('#aqua-call');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let isOpen = false, paused = calm.matches, ticking = 0, drawnAt = 0, beat = 0, removed = null, seen = 1;
  // open: the tray on show. before: what the tray returns to after a selection. page: a page in place of the tank.
  let open = null, before = null, page = null, cat = 'fish', item = null, kind = null, chapter = 'fish', food = 'flake', moving = null, careTab = 'care';
  const scene = makeScene(view, { follow: friend }), st = scene.state;
  const T = () => R.tank;

  /* ----- messages ----- */
  // Messages stand beside the buttons and fade by themselves. One with Undo stays longer, and none fades while it is in use.
  let fade = 0;
  const hush = () => { if (note.matches(':hover, :focus-within')) fade = setTimeout(hush, 2000); else { note.classList.add('gone'); undo.hidden = true; fade = setTimeout(() => { say.textContent = ''; }, 300); } };
  const tell = (text, canUndo = false) => { say.textContent = text; undo.hidden = !canUndo; if (!canUndo) removed = null; clearTimeout(fade); note.classList.remove('gone'); if (text) fade = setTimeout(hush, canUndo ? 15000 : 5000 + text.length * 45); };
  // Points are quiet: only a new level is worth a message.
  function levelUp() {
    const now = level(), news = [];
    if (now <= seen) return;
    for (let n = seen + 1; n <= now; n++) news.push(...R.opensAt(n));
    seen = now; row();
    setTimeout(() => tell(`Level ${now}. ${news.length ? `New: ${(news.length > 3 ? news.slice(0, 3).map((n, k) => k ? plain(n) : n).join(', ') : listed(news.map((n, k) => k ? plain(n) : n)))}${news.length > 3 ? `, and ${news.length - 3} more` : ''}.` : ''} You got ${now * 10} bubbles.`), 2600);
  }
  const gain = (what, points) => { R.earn(what, points); levelUp(); };
  function friend(i) {
    if (i.guest || i.played === R.today()) return;
    i.played = R.today(); i.trust = Math.min(12, i.trust + 1); gain('play'); R.save();
    if ((i.trust === 3 || i.trust === 6 || i.trust === 12) && (!say.textContent || note.classList.contains('gone'))) tell(`${i.called || named(i)} ${i.trust === 3 ? 'is getting used to you, and will follow your finger now' : i.trust === 6 ? 'knows you' : 'trusts you completely'}.`);
  }

  /* ----- the row under the tank ----- */
  function row() {
    const t = T(), n = level(), from = R.LEVELS[n - 1], to = R.LEVELS[n], box = $('#aqua-level');
    box.firstElementChild.textContent = `Lv ${n}`; box.querySelector('i').style.width = `${to ? (t.xp - from) / (to - from) * 100 : 100}%`;
    label(box, to ? `Level ${n}: ${Math.floor(t.xp - from)} of ${to - from} points to level ${n + 1}. See all levels` : `Level ${n}, the highest. See all levels`);
    $('#aqua-bubbles').textContent = TEST ? 'Unlimited' : Math.floor(t.bubbles).toLocaleString('en');
    view.setAttribute('aria-label', `Tank ${t.at + 1}: ${count('fish')} fish and shrimp, ${plural(count('plant'), 'plant')}, ${plural(count('rock'), 'piece')} of decor. Move the ring with the arrow keys and press Enter to select.`);
    lamp.hidden = !nightTime(); lamp.setAttribute('aria-pressed', t.lamp);
    for (const b of main.children) b.setAttribute('aria-expanded', b.dataset.open === (page ?? open));
    visit();
  }
  const run = () => { if (!ticking) ticking = requestAnimationFrame(loop); if (paused) scene.draw(); };
  // Twelve pictures a second suits the pixel look and leaves the computer alone.
  function loop(now) {
    ticking = 0;
    if (!isOpen || paused || page) return;
    if (now - drawnAt > 80) { drawnAt = now; scene.step(); scene.draw(); if (++beat % 5 === 0) watch(); if (beat % 40 === 0 && open === 'care' && careTab === 'care' && !tray.contains(document.activeElement)) render(); }
    ticking = requestAnimationFrame(loop);
  }
  // Every tank pixel covers a whole number of screen pixels, so the picture stays sharp.
  // The tank gets as wide as the window allows. A large one on a small screen keeps its size and scrolls sideways.
  function fit() {
    const at = isOpen ? T().sizes[T().at] : 0, S = SIZES[at], dots = devicePixelRatio || 1;
    win.dataset.size = at;
    const room = frame.clientWidth - 3; // its padding, which leaves space for the border
    if (room <= 0) return;
    const least = Math.ceil(dots * .66), most = Math.max(least, Math.floor((innerHeight - 210) * dots / S.h)), scale = Math.min(most, Math.max(least, Math.floor(room * dots / S.w))) / dots;
    scene.resize(Math.max(at ? S.w : 200, Math.min(Math.round(S.w * 1.6), Math.floor(room / scale))), S.h);
    view.style.width = `${scene.W * scale}px`; view.style.height = `${S.h * scale}px`; win.style.setProperty('--tall', `${S.h * scale + 3}px`);
    if (isOpen) scene.draw();
  }
  new ResizeObserver(fit).observe(frame);
  addEventListener('resize', fit);

  /* ----- the tray ----- */
  const TRAYS = { feed: feedTray, care: careTray, shop: shopTray, more: moreTray, pick: pickTray };
  const close = () => label(button(() => shut(), 'flat', icon('close')), 'Close');
  function tabs(all, on, go) {
    const box = make('div', '', 'cats');
    for (const [key, name] of Object.entries(all)) { const b = button(() => { go(key); render(); const next = top.querySelector(`[data-tab=${key}]`); next?.focus({ preventScroll: true }); inner.firstElementChild?.scrollTo(0, 0); }, '', name); b.dataset.tab = key; b.setAttribute('aria-pressed', key === on); box.append(b); }
    return box;
  }
  function render() {
    tray.hidden = !open || !!page;
    if (!tray.hidden) {
      const from = inner.firstElementChild?.scrollLeft ?? 0, same = inner.dataset.at === `${open}${cat}${careTab}`, [head, ...body] = TRAYS[open]();
      top.replaceChildren(...[head].flat(), close()); inner.replaceChildren(...body); inner.dataset.at = `${open}${cat}${careTab}`;
      if (same && inner.firstElementChild) inner.firstElementChild.scrollLeft = from;
    }
    if (open !== 'shop' || !item) st.ghost = null;
    if (open !== 'care') st.sponge = false;
    row();
  }
  // A wheel turns the row sideways.
  inner.addEventListener('wheel', e => { const s = inner.firstElementChild; if (s?.classList.contains('strip') && s.scrollWidth > s.clientWidth && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { s.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  function shut() {
    const was = open;
    if (open === 'pick') { st.pick = null; open = before; before = null; } else if (item) { item = null; } else open = null;
    render(); run();
    if (!open) (main.querySelector(`[data-open=${was}]`) ?? main.children[0]).focus({ preventScroll: true }); else top.querySelector('button')?.focus({ preventScroll: true });
  }
  for (const b of main.children) b.onclick = () => {
    const to = b.dataset.open; item = null; st.pick = null; before = null; moving = null;
    if (to === 'book' || to === 'shelf') return go(page === to ? null : to);
    const was = page ? null : open; if (page) go(null); open = was === to ? null : to; careTab = 'care'; render(); run();
    if (open && tray.getBoundingClientRect().bottom > innerHeight) tray.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const strip = (tiles, wide) => { const s = make('div', '', `strip${wide ? ' wide' : ''}`); s.append(...tiles); return s; };

  function feedTray() {
    const left = FEED_LEFT(), full = left > 0 && !TEST;
    return [[make('b', 'Feed'), make('p', full ? `Everyone is full. Next meal in ${wait(left)}. You can still drop a pinch: tap the water.` : 'Pick a food for everyone, then tap the water to drop a pinch where you want it.', 'soft cats')],
      strip(Object.entries(FOODS).map(([key, f]) => {
        const fans = f.fans.map(k => FAMILIES[k] ?? FISH[k].name).map((n, k) => k ? plain(n) : n), b = button(() => feed(key), '', foodPicture(key), make('span', f.name), small(fans.length ? `Loved by ${listed(fans.map(plain))}` : 'Everyone eats them'));
        if (!TEST) b.append(small(cost(f.price)));
        b.setAttribute('aria-pressed', false); return can(b, !full && (TEST || T().bubbles >= f.price));
      }), true)];
  }
  const FEED_LEFT = () => R.FEED_EVERY - (Date.now() - T().fed) / HOUR;
  function feed(key) {
    const f = FOODS[key], left = FEED_LEFT(), t = T(), all = here().filter(i => i.group === 'fish');
    if (!t.items.some(i => i.group === 'fish')) return tell('There are no fish to feed yet.');
    food = key;
    if (left > 0 && !TEST) return tell(`Your fish are full. Feed them again in ${wait(left)}.`);
    if (!TEST && t.bubbles < f.price) return tell(`${f.name} cost ${f.price}. You need ${plural(Math.ceil(f.price - t.bubbles), 'more bubble', 'more bubbles')}.`);
    if (!TEST) t.bubbles -= f.price;
    t.fed = Date.now(); t.meals++;
    for (const i of t.items) if (TEST || i.group === 'fish') i.grown += R.FEED_GROWTH * (i.group === 'fish' && R.loves(i.kind, key) ? 2 : 1);
    if (!paused) scene.feed(key, Math.min(80, Math.round(f.n(all.length))));
    R.settle(); gain('feed'); R.save(); if (TEST) row(); else { render(); main.children[0].focus({ preventScroll: true }); } run();
    const fans = [...new Set(all.filter(i => R.loves(i.kind, key)).map(i => FAMILIES[FISH[i.kind].family]))];
    tell(`${f.name}: ${TEST ? 'everything grew one day' : `everyone grew ${R.FEED_GROWTH} extra hours`}${fans.length ? `, and ${listed(fans.slice(0, 3).map(plain))}${fans.length > 3 ? ' and others' : ''} twice that` : ''}.`);
  }

  /* ----- care ----- */
  const trimmable = i => i.group === 'plant' && part(i) === 1 && Date.now() - i.cut > 3 * R.DAY;
  const pool = () => T().water[T().at];
  function careTray() {
    const all = here(), head = tabs({ care: 'Care', mine: 'Who lives here' }, careTab, k => { careTab = k; });
    if (careTab === 'mine') {
      const kinds = [...new Set(all.map(i => i.kind))], some = kinds.map(k => all.filter(i => i.kind === k)).sort((a, b) => ['fish', 'plant', 'rock'].indexOf(a[0].group) - ['fish', 'plant', 'rock'].indexOf(b[0].group));
      if (!some.length) return [head, make('p', 'This tank is empty. Press Add to put something in.', 'one')];
      return [head, strip(some.map(same => {
        const i = same[0], grown = same.filter(o => part(o) === 1).length;
        const b = button(() => { const at = same.findIndex(o => o.id === st.pick); choose(same[(at + 1) % same.length], true); }, '', picture(thumb(i.group, i.kind, 94, 70, i.shape)), make('span', `${spec(i).name}${same.length > 1 ? ` × ${same.length}` : ''}`), small(i.group === 'fish' ? R.happy(i) ? 'Happy' : FISH[i.kind].group === 1 ? 'Wants to be alone' : `Wants ${FISH[i.kind].group - same.length} more` : i.group === 'plant' ? grown === same.length ? 'Grown' : 'Growing' : ''));
        b.dataset.kind = i.kind; return b;
      }))];
    }
    const q = pool(), share = R.used() / size().litres, up = SIZES[T().sizes[T().at] + 1], cuts = all.filter(trimmable), soon = 20 - (Date.now() - q.changed) / HOUR;
    const tile = (act, pic, name, text, ok = true, on = null) => { const b = can(button(act, '', icon(pic), make('span', name), small(text)), ok); if (on !== null) b.setAttribute('aria-pressed', on); return b; };
    return [head, strip([
      tile(() => freshen(), 'care', 'Change water', soon > 0 && !TEST ? `Done, again in ${wait(soon)}` : `Water is ${R.word(R.WATER, q.w)}`, soon <= 0 || TEST),
      tile(() => { if (pool().a < 26) return tell('The glass is clean already.'); st.sponge = !st.sponge; render(); if (st.sponge) tell('Drag over the green patches. Or press Wipe it all.'); }, 'sponge', 'Wipe glass', `Glass is ${R.word(R.GLASS, q.a)}`, true, st.sponge),
      ...st.sponge ? [tile(() => cleaned(), 'sponge', 'Wipe it all', 'Without dragging')] : [],
      tile(() => cuts.length ? trim(cuts) : tell('Nothing to trim. Grown plants can be trimmed every 3 days.'), 'cut', 'Trim plants', cuts.length ? `${plural(cuts.length, 'plant')} ready` : 'Nothing to trim', cuts.length > 0),
      tile(() => { st.ring = st.ring ? null : { x: scene.W / 2, y: scene.SAND / 2 }; if (st.ring) { tell('Hold your finger or mouse on the water and move it slowly. Fish come and follow. Arrow keys work too.'); view.focus({ preventScroll: true }); } run(); }, 'hand', 'Call the fish', 'Hold and move'),
      tile(() => { scene.air(scene.W * (.2 + Math.random() * .6)); run(); tell('Bubbles are rising from the sand. Playful fish swim through them.'); }, 'bubble', 'Bubble stone', 'For playing'),
      tile(() => photo(), 'photo', 'Take a photo', 'Saves a picture'),
      up ? tile(() => enlarge(), 'grow', unlocked(up) ? `Grow to ${up.litres} litres` : `${size().litres} litre tank`, unlocked(up) ? `${R.used()} of ${size().litres} L used${TEST ? '' : `, ${up.price}`}` : `Bigger at level ${up.level}`, unlocked(up) && (TEST || T().bubbles >= up.price)) : tile(() => tell(`This is the largest tank. ${R.used()} of ${size().litres} litres are used.`), 'grow', '450 litre tank', `${R.used()} L used, ${share > .85 ? 'nearly full' : 'room left'}`),
    ], true)];
  }
  function freshen() {
    const q = pool();
    if (scene.busy) return;
    if (!TEST && Date.now() - q.changed < 20 * HOUR) return tell('Once a day is enough. Fish like steady water.');
    q.changed = Date.now(); q.w = Math.max(0, q.w - 40); if (!paused) scene.change();
    gain('care'); R.save(); render(); run(); tell(`Fresh water is in. The water is ${R.word(R.WATER, q.w)} now.${here().some(i => FISH[i.kind]?.family === 'cory') ? ' It feels like rain to the corydoras, so they dance.' : ''}`);
  }
  function cleaned() { pool().a = 0; scene.wipedAll(); st.sponge = false; gain('care'); R.save(); render(); run(); tell('The glass is clean again.'); }
  function trim(some) {
    const t = T(), got = {};
    for (const i of some) { i.cut = Date.now(); i.grown = GROUPS.plant.hours * .72; i.done = true; t.cuttings[i.kind] = (t.cuttings[i.kind] ?? 0) + 1; got[i.kind] = 1; }
    gain('care'); R.save(); render(); run(); const names = Object.keys(got).map(k => plain(R.PLANTS[k].name));
    tell(`Trimmed. You got ${plural(some.length, 'cutting')}${names.length < 4 ? ` of ${listed(names)}` : ''} to plant for free, under Add.`);
  }
  function photo() {
    const z = Math.max(1, Math.round(1600 / scene.W)), el = Object.assign(make('canvas'), { width: scene.W * z, height: scene.H * z }), g = el.getContext('2d'), pick = st.pick, ring = st.ring;
    st.pick = st.ring = st.ghost = null; scene.draw(); g.imageSmoothingEnabled = false; g.drawImage(view, 0, 0, el.width, el.height); st.pick = pick; st.ring = ring;
    el.toBlob(b => { const a = make('a'); a.href = URL.createObjectURL(b); a.download = `my-tank-${new Date().toLocaleDateString('sv')}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }, 'image/png');
    tell('Your picture is saved in your downloads.');
  }
  function enlarge() {
    const t = T(), up = SIZES[t.sizes[t.at] + 1];
    if (!unlocked(up)) return tell(`A ${up.litres} litre tank opens at level ${up.level}.`);
    const short = TEST ? 0 : Math.ceil(up.price - t.bubbles);
    if (short > 0) return tell(`A ${up.litres} litre tank costs ${plural(up.price, 'bubble')}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (!TEST) t.bubbles -= up.price;
    t.sizes[t.at]++; fit(); R.save(); render(); run(); tell(`This tank now holds ${up.litres} litres, with room for ${up.litres >= 240 ? 'bigger fish' : 'more fish and plants'}.`);
  }

  /* ----- the shop ----- */
  const byLevel = kinds => Object.keys(kinds).sort((a, b) => kinds[a].level - kinds[b].level);
  const SHOP = {
    fish: ['Fish', 'fish', () => byLevel(FISH).filter(k => FISH[k].family !== 'shrimp' && (FISH[k].minTank ?? 60) < 240)], big: ['Big fish', 'fish', () => byLevel(FISH).filter(k => FISH[k].minTank >= 240)], shrimp: ['Shrimp', 'fish', () => byLevel(FISH).filter(k => FISH[k].family === 'shrimp')],
    plant: ['Plants', 'plant', () => byLevel(R.PLANTS).filter(k => !FLOATS.has(k) && !BACK.has(k))], back: ['Background', 'plant', () => byLevel(R.PLANTS).filter(k => BACK.has(k))], float: ['Floating', 'plant', () => byLevel(R.PLANTS).filter(k => FLOATS.has(k))],
    rock: ['Wood and stone', 'rock', () => byLevel(R.DECOR)], scene: ['Backdrop', 'scene', () => byLevel(R.SCENES)],
  };
  function shopTray() {
    if (item) return itemTray();
    const [, group, kinds] = SHOP[cat], all = kinds(), have = all.filter(k => unlocked(kindsOf(group)[k])), next = all.filter(k => !have.includes(k)).slice(0, 3);
    const tiles = have.map(k => {
      const s = kindsOf(group)[k], free = T().cuttings[k];
      if (group === 'scene') { const b = button(() => { T().scenes[T().at] = k; R.save(); render(); run(); }, '', scenePicture(k), make('span', s.name)); b.setAttribute('aria-pressed', T().scenes[T().at] === k); return b; }
      const b = button(() => { item = { group, kind: k, shape: 0, size: 2 }; render(); inner.querySelector('.solid')?.focus({ preventScroll: true }); }, '', picture(thumb(group, k)), make('span', s.name));
      if (group === 'fish' && !R.bigEnough(k)) b.append(small(`Needs ${s.minTank} litres`)); else if (free) b.append(small(plural(free, 'cutting'))); else if (!TEST) b.append(small(cost(s.price)));
      b.dataset.kind = k; return b;
    });
    for (const k of next) { const s = kindsOf(group)[k]; tiles.push(can(button(() => tell(`This opens at level ${s.level}. You are at level ${level()}.`), '', group === 'scene' ? scenePicture('none') : picture(thumb(group, k), { unknown: true }), make('span', `Level ${s.level}`)), false)); }
    return [tabs(Object.fromEntries(Object.entries(SHOP).map(([k, [n]]) => [k, n])), cat, k => { cat = k; }), strip(tiles)];
  }
  const kindsOf = group => group === 'scene' ? R.SCENES : GROUPS[group].kinds;
  function scenePicture(k) { const t = T(), el = make('canvas'), at = t.at, kept = [t.items, t.scenes[at]]; t.items = []; t.scenes[at] = k; try { scene.mini(at, el); } finally { [t.items, t.scenes[at]] = kept; } el.style.imageRendering = 'auto'; el.setAttribute('aria-hidden', 'true'); return el; }
  // One thing from the shop: what it is, its shape and size, and one button. Plants and decor can also be placed by tapping the tank.
  function itemTray() {
    const { group, kind: k } = item, s = kindsOf(group)[k], one = make('div', '', 'one'), text = make('div'), free = T().cuttings[k] > 0 && group === 'plant';
    const head = [label(button(() => { item = null; render(); inner.querySelector(`[data-kind=${k}]`)?.focus({ preventScroll: true }); }, 'flat', icon('prev')), 'Back to the shop'), make('b', s.name), make('span', '', 'cats')];
    if (group === 'fish') {
      one.append(picture(portrait(k, 0, 170, 104), { w: 170, h: 108 }));
      text.append(make('p', `${s.size}. ${s.group === 1 ? 'Wants to be the only one of its kind.' : `Happy in a group of ${s.group}.`}`), make('p', `Takes ${plural(s.room, 'litre')}${s.minTank > 60 ? `, in a tank of ${s.minTank} litres or more` : ''}. Lives ${s.life[0]} to ${s.life[1]} years, in real time.`, 'soft'), make('p', `Loves ${listed(s.loves.map(n => plain((R.PLANTS[n] ?? R.DECOR[n]).name)))}.`, 'soft'));
      one.append(text);
    } else {
      const pickers = make('div', '', 'pickers'), row_ = (name, value, change, words, ends) => [0, 1].map(d => { const b = can(label(button(() => { change(d ? 1 : -1); render(); aim(); inner.querySelector(`[data-go="${name}${d}"]`).focus({ preventScroll: true }); }, 'flat', icon(name === 'Size' ? d ? 'plus' : 'minus' : d ? 'next' : 'prev')), words[d]), !ends[d]); b.dataset.go = `${name}${d}`; return b; }).flatMap((b, d) => d ? [Object.assign(make('span', value), { role: 'status' }), b] : [make('b', name), b]);
      one.append(picture(drawn(group, k, { shape: item.shape, size: item.size, room: 120 }), { w: 150, h: 104 }));
      text.append(make('p', 'Tap the tank to put it there, or press Add.'), make('p', `Loved by ${listed(Object.values(FISH).filter(f => f.loves.includes(k)).slice(0, 4).map(f => plain(f.name))) || 'nobody in particular'}.`, 'soft'));
      pickers.append(...row_('Shape', `${item.shape + 1} of ${SHAPES}`, d => { item.shape = (item.shape + d + SHAPES) % SHAPES; }, ['Previous shape', 'Next shape'], [false, false]), ...row_('Size', NAMES[item.size], d => { item.size = Math.max(0, Math.min(4, item.size + d)); }, ['Smaller', 'Larger'], [item.size === 0, item.size === 4]));
      one.append(text, pickers);
    }
    const acts = make('div', '', 'acts'); acts.append(can(button(() => buy(), 'button solid', TEST ? 'Add' : free ? 'Plant a cutting, free' : `Add for ${cost(s.price)}`), TEST || free || T().bubbles >= s.price));
    if (group === 'fish') acts.append(button(() => read(k), 'flat', icon('book'), 'Facts'));
    one.append(acts); return [head, one];
  }
  const place = (i, x, y) => { i.x = Math.min(.97, Math.max(.03, x)); i.y = Math.round(Math.min(13, Math.max(1, y))); };
  // The see-through copy that follows the mouse.
  let aimed = null;
  function aim(p = aimed) {
    aimed = p; st.ghost = null;
    if (!item || item.group === 'fish' || !p) return;
    const s = drawn(item.group, item.kind, { shape: item.shape, size: item.size, room: p.y > scene.SAND ? p.y - TOP : scene.SAND - TOP + 15 }), foot = Math.min(scene.H - 4, Math.max(scene.SAND + 4, p.y));
    st.ghost = { shape: s, x: p.x - s.w / 2, y: FLOATS.has(item.kind) ? TOP - s.line + 2 : foot - s.h + 3 };
    if (paused) scene.draw();
  }
  const full = (g, k) => `${g !== 'fish' ? `This tank has room for ${size()[g]} ${GROUPS[g].many}. ` : !R.bigEnough(k) ? `${FISH[k].name} needs a tank of ${FISH[k].minTank} litres or more, and this one holds ${size().litres}. ` : count('fish') >= R.MOST ? `${R.MOST} animals is the most for one tank. ` : `Not enough room: it needs ${plural(FISH[k].room, 'litre')}, and ${Math.max(0, size().litres - R.used())} are free. `}${T().sizes[T().at] < SIZES.length - 1 ? 'You can make the tank bigger under Care.' : 'Try another tank.'}`;
  // Every new fish goes through here, bought or not. The first of each look pays a bonus.
  function welcome(k, look, grown) {
    const t = T(), bit = 2 ** look, isNew = !((t.book[k] ?? 0) & bit), i = { id: t.next++, tank: t.at, group: 'fish', kind: k, grown, x: .5, y: 1, trait: Math.floor(Math.random() * TRAITS.length), trust: 0, born: Date.now() - (grown ? R.YEAR * .4 : 0), ...grown && { done: false }, ...look && { special: look } };
    t.items.push(i); t.book[k] = (t.book[k] ?? 0) | 1 | bit;
    if (isNew) { t.bubbles += R.NEW_KIND; gain('new', look ? 40 : 30); }
    return [i, isNew ? ` New in your book: +${R.NEW_KIND} bubbles.` : ''];
  }
  function buy(at) {
    const { group, kind: k, size: z, shape } = item, s = kindsOf(group)[k], t = T(), free = group === 'plant' && t.cuttings[k] > 0, short = TEST || free ? 0 : Math.ceil(s.price - t.bubbles);
    if (!R.fits(group, k)) return tell(full(group, k));
    if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (free) { if (!--t.cuttings[k]) delete t.cuttings[k]; } else if (!TEST) t.bubbles -= s.price;
    if (group === 'fish') {
      const look = R.randomLook(k), [i, bonus] = welcome(k, look, 0);
      tell(`${look ? `Lucky, a special look: ${named(i)}. It makes double bubbles.` : `${s.name}: a ${TRAITS[i.trait][0]} baby moved in.`}${bonus}`);
    } else {
      const i = { id: t.next++, tank: t.at, group, kind: k, grown: TEST ? GROUPS[group].hours : 0, x: .5, y: BACK.has(k) ? 2 : 6, size: z, shape, cut: 0 }, others = here().filter(o => o.group !== 'fish');
      const gap = x => Math.min(1, ...others.map(o => Math.abs(o.x - x)));
      // Where it was tapped, or the emptiest of a few random spots.
      if (at) place(i, at.x / scene.W, (at.y - scene.SAND) / 3); else place(i, Array.from({ length: 12 }, () => .06 + Math.random() * .88).sort((a, b) => gap(b) - gap(a))[0], BACK.has(k) ? 1 + Math.random() * 3 : 4 + Math.random() * 8);
      t.items.push(i); tell(`${s.name} added. ${FLOATS.has(k) ? 'Drag it along the surface' : 'Drag it to move it'}.`);
    }
    R.save(); if (at) row(); else { render(); inner.querySelector('.solid')?.focus({ preventScroll: true }); } run();
  }

  /* ----- what is selected ----- */
  const chosen = () => here().find(i => i.id === st.pick);
  function choose(i, show = false) {
    if (page) go(null);
    if (open !== 'pick') before = open;
    st.pick = i.id; open = 'pick'; render(); run();
    if (show && frame.scrollWidth > frame.clientWidth + 1) { const x = i.group === 'fish' ? scene.fishAt(i).x / scene.W : i.x; frame.scrollTo({ left: x * frame.scrollWidth - frame.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
  }
  const hearts = i => `${'♥'.repeat(Math.floor(i.trust / 3))}${'♡'.repeat(4 - Math.floor(i.trust / 3))}`;
  function pickTray() {
    const i = chosen(), one = make('div', '', 'one'), text = make('div'), acts = make('div', '', 'acts');
    if (!i) { open = before; before = null; return open ? TRAYS[open]() : ['', '']; }
    const change = act => () => { const o = chosen(); if (!o) return; act(o); R.save(); const at = [...acts.children].indexOf(document.activeElement); render(); inner.querySelector('.acts').children[at]?.focus({ preventScroll: true }); run(); };
    const tool = (name, words, act, more) => label(button(act, 'flat', icon(name), ...more ? [more] : []), words);
    if (i.group === 'fish') {
      const grown = part(i) === 1, same = here().filter(o => o.kind === i.kind && part(o) === 1), name = make('input', '', 'name-it'), fav = R.favorites(i), s = FISH[i.kind];
      name.value = i.called ?? ''; name.placeholder = 'Give it a name'; name.maxLength = 16; name.setAttribute('aria-label', 'Its name'); name.onchange = () => { i.called = name.value.trim(); if (!i.called) delete i.called; R.save(); }; name.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') name.blur(); };
      const doing = make('p'); doing.id = 'aqua-doing';
      text.append(doing, make('p', `${R.age(i) * 365 < 1 ? 'New today' : `${years(i)} old`}, ${grown ? R.old(i) ? 'an old fish' : 'grown' : `${Math.floor(part(i) * 100)}% grown`}. ${s.name.includes('shrimp') ? 'They' : 'This kind can'} live ${s.life[0]} to ${s.life[1]} years.`, 'soft'), make('p', fav.length ? `Loves the ${listed([...new Set(fav.map(o => plain(spec(o).name)))])} here.` : `Would love ${listed(s.loves.map(n => plain((R.PLANTS[n] ?? R.DECOR[n]).name)))}.`, 'soft'));
      one.append(picture(portrait(i.kind, i.special, 120, 90), { w: 120, h: 92 }), text);
      acts.append(tool('next', 'Next animal', () => { const looks = new Set(), stops = here().filter(o => o.group === 'fish' && !looks.has(named(o)) && looks.add(named(o))); choose(stops[(stops.findIndex(o => named(o) === named(i)) + 1) % stops.length], true); [...inner.querySelector('.acts').children][0].focus({ preventScroll: true }); }), tool('book', 'Facts', () => read(i.kind)));
      if (TEST) acts.append(tool('mood', `Personality: ${TRAITS[i.trait][0]}. Try the next one`, change(o => { o.trait = (o.trait + 1) % TRAITS.length; scene.fishAt(o).gx = 0; })));
      if (R.opened() > 1) acts.append(tool('move', 'Move to another tank', () => { moving = i; go('shelf'); }));
      if (grown) acts.append(tool('river', `Release it into the river for ${plural(reward(i), 'bubble')}`, e => release([i], e), `Release, +${reward(i)}`)); else acts.append(tool('back', TEST ? 'Remove it' : `Give it back for ${plural(s.price, 'bubble')}`, e => remove(i, e), 'Give back'));
      if (grown && same.length > 1) acts.append(button(e => release(same, e), 'flat', `All ${same.length}, +${same.reduce((sum, o) => sum + reward(o), 0)}`));
      one.append(acts); const trust = make('span', hearts(i), 'soft'); label(trust, `Trust: ${Math.floor(i.trust / 3)} of 4 hearts. Let it follow your finger to grow it`); trust.setAttribute('role', 'img');
      setTimeout(watch);
      return [[make('b', named(i)), name, trust, make('span', '', 'cats')], one];
    }
    one.append(picture(drawn(i.group, i.kind, { shape: i.shape, size: i.size, moss: part(i), grow: part(i), room: 120 }), { w: 140, h: 96 }), text);
    text.append(make('p', `${NAMES[i.size]}, ${i.group === 'plant' ? part(i) === 1 ? 'fully grown' : `${Math.floor(part(i) * 100)}% grown` : part(i) < .05 ? 'clean' : part(i) < 1 ? 'getting mossy' : 'covered in moss'}.`), make('p', 'Drag it, or use the arrow keys.', 'soft'));
    acts.append(can(tool('minus', 'Smaller', change(o => { o.size = Math.max(0, o.size - 1); })), i.size > 0), can(tool('plus', 'Larger', change(o => { o.size = Math.min(SCALES.length - 1, o.size + 1); })), i.size < SCALES.length - 1), tool('shape', 'Next shape', change(o => { o.shape = (o.shape + 1) % SHAPES; })));
    if (trimmable(i)) acts.append(tool('cut', 'Trim it and get a free cutting', () => { trim([i]); }, 'Trim'));
    if (R.opened() > 1) acts.append(tool('move', 'Move to another tank', () => { moving = i; go('shelf'); }));
    acts.append(tool('back', TEST ? 'Remove it' : `Give it back for ${plural(spec(i).price, 'bubble')}`, e => remove(i, e), 'Remove'));
    one.append(acts); return [[make('b', named(i)), make('span', '', 'cats')], one];
  }
  function watch() { const i = open === 'pick' && chosen(), el = i && i.group === 'fish' && $('#aqua-doing'); if (el) { const text = `${upper(TRAITS[i.trait][0])}, ${paused ? 'paused' : scene.fishAt(i).doing || 'looking around'}`; if (el.textContent !== text) el.textContent = text; } }
  // Dragging has a keyboard twin: arrow keys move the selected plant or piece.
  tray.onkeydown = e => { const i = open === 'pick' && chosen(), by = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by || !i || i.group === 'fish') return; e.preventDefault(); place(i, i.x + by[0], i.y + by[1]); R.save(); run(); };
  function remove(i, e) {
    const t = T(), at = t.items.indexOf(i), paid = TEST ? 0 : spec(i).price;
    t.items.splice(at, 1); scene.forget(i.id); t.bubbles += paid;
    gone([{ i, at }], paid, {}, `${i.called || named(i)} is gone.${TEST ? '' : ` You got ${plural(paid, 'bubble')} back.`}`, e);
  }
  // Grown animals go to the river. The first of a kind pays extra.
  function release(some, e) {
    const out = [], river = {}, t = T();
    let paid = 0, bonus = 0;
    for (const i of some) {
      out.push({ i, at: t.items.indexOf(i) }); t.items.splice(t.items.indexOf(i), 1);
      if (!paused) scene.leave(i);
      scene.forget(i.id); paid += reward(i);
      if (!t.river[i.kind]) bonus = R.FIRST;
      t.river[i.kind] = (t.river[i.kind] ?? 0) + 1; river[i.kind] = (river[i.kind] ?? 0) + 1;
    }
    t.bubbles += paid + bonus;
    gone(out, paid + bonus, river, `${some.length > 1 ? `${some.length} animals swam` : `${some[0].called || named(some[0])} swam`} off into the river: +${plural(paid, 'bubble')}${bonus ? `, and ${bonus} for the first of its kind` : ''}.`, e);
  }
  function gone(out, paid, river, text, e) {
    st.pick = null; open = before; before = null; R.save(); render(); run(); tell(text, true); removed = { out, paid, river };
    if (e.detail) win.focus({ preventScroll: true }); else undo.focus();
  }
  undo.onclick = () => {
    const { out, paid, river } = removed, t = T();
    for (const { i, at } of out.toReversed()) t.items.splice(at, 0, i);
    for (const [k, n] of Object.entries(river)) if (!(t.river[k] -= n)) delete t.river[k];
    scene.stay(); t.bubbles = Math.max(0, t.bubbles - paid); R.save(); render(); run();
    tell(out.length > 1 ? `${out.length} animals are back.` : `${out[0].i.called || named(out[0].i)} is back.`); main.children[1].focus({ preventScroll: true });
  };

  /* ----- visitors ----- */
  let called = '';
  function visit() {
    const v = R.visitor(), key = v ? `${v.kind}${v.special}${v.rare ? 'r' : ''}` : '';
    call.hidden = !v || !!page;
    if (key === called) return;
    called = key; scene.forget(-1); scene.forget(-2);
    if (v) $('#aqua-caller').textContent = v.rare ? `A rare visitor: ${R.nameOf(v.kind, v.special)}. It stays until ${String(R.rareToday().hour + 1).padStart(2, '0')}:00.` : `A wild visitor: ${R.nameOf(v.kind, v.special)}.`;
  }
  function answer(keep, e) {
    const v = R.visitor(), t = T();
    if (!v) return;
    if (keep && !R.fits('fish', v.kind)) return tell(full('fish', v.kind));
    if (v.rare) t.met = R.rareToday().day; else t.guest = null;
    let text = `${R.nameOf(v.kind, v.special)} swam away.`;
    if (keep) { const [i, bonus] = welcome(v.kind, v.special ?? 0, 48); scene.adopt(v.rare ? -2 : -1, i.id); text = `${named(i)} is staying.${bonus}`; }
    R.save(); render(); run(); tell(text);
    if (!e.detail) main.children[0].focus();
  }
  $('#aqua-keep').onclick = e => answer(true, e);
  $('#aqua-go').onclick = e => answer(false, e);

  /* ----- more ----- */
  const light = on => { T().lamp = on; R.save(); row(); run(); };
  lamp.onclick = () => { light(!T().lamp); if (open === 'more') render(); };
  function moreTray() {
    const box = make('div', '', 'checks'), check = (text, more, on, act) => { const l = make('label'), i = make('input'), w = make('span', text); i.type = 'checkbox'; i.checked = on; i.onchange = () => act(i.checked); w.append(small(more)); l.append(i, w); return l; };
    box.append(check('Color', 'Off means pure black and white', T().color, on => { T().color = on; R.save(); row(); run(); }), check('Lamp at night', 'From 18:00 to 6:00', T().lamp, light), check('Moving picture', 'Off pauses the fish. They still grow', !paused, on => { paused = !on; run(); }));
    if (!TEST) return [make('b', 'More'), box];
    const tests = make('div', '', 'checks'), later = (days, text) => button(() => { const dead = R.skip(days); st.pick = null; scene.clear(false); R.save(); render(); run(); farewell(dead, `${upper(text)} went by.`); }, 'button', `Skip ${text}`);
    tests.append(check('Everything open', 'Off shows the shop at your level', T().free, on => { T().free = on; R.save(); render(); }), button(() => { const n = level(); if (n < 20) { T().xp = R.LEVELS[n]; levelUp(); R.save(); render(); } }, 'button', 'Next level'), later(7, 'a week'), later(365, 'a year'), button(() => { T().lamp = true; R.fill(T().at); scene.clear(); fit(); R.save(); render(); run(); tell('This tank is back to its playtest setup.'); }, 'button', 'Reset this tank'));
    return [make('b', 'More, with playtest tools'), box, tests];
  }
  // An animal that reached old age gets a quiet goodbye, and a place in the book.
  function farewell(dead, first = '') {
    if (!dead.length) return first && tell(first);
    const i = dead[0], name = i.called || named(i);
    tell(`${first ? `${first} ` : ''}${dead.length === 1 ? `${name} died of old age, after ${Math.max(1, Math.round(R.span(i)))} good years` : `${name} and ${plural(dead.length - 1, 'other')} died of old age`}. You can remember ${dead.length === 1 ? 'it' : 'them'} in the book.`); levelUp();
  }

  /* ----- pages: the shelf and the book ----- */
  let minis = [], turn = 0;
  function go(to) {
    page = to; if (!to) { kind = null; moving = null; }
    stage.hidden = !!to; sheet.hidden = !to; if (to) { st.sponge = false; paper(); } else { leaf.replaceChildren(); minis = []; fit(); }
    render(); run(); if (to) title.focus({ preventScroll: true });
  }
  $('#aqua-back').onclick = () => { if (page === 'book' && kind) { const was = kind; kind = null; paper(); leaf.querySelector(`[data-kind=${was}]`)?.focus(); } else { go(null); main.children[0].focus({ preventScroll: true }); } };
  $('#aqua-level').onclick = () => { chapter = 'levels'; kind = null; go('book'); };
  function read(k) { kind = k; go('book'); }
  function paper() { minis = []; const [name, ...body] = page === 'shelf' ? shelfPage() : bookPage(); title.textContent = name; leaf.replaceChildren(...body); leaf.scrollTop = 0; }
  // Tanks stand on boards in their real proportions, so a big one looks big. Each picture is alive: one of them is redrawn at a time.
  function shelfPage() {
    const n = R.opened(), wide = (leaf.clientWidth || sheet.clientWidth || 700) - 40, z = wide > 1000 ? .38 : wide > 700 ? .32 : .27, boards = make('div', '', 'boards'), t = T();
    let line, left = 0;
    const put = (el, w) => { if (!line || left < w + 12) { line = make('div', '', 'board'); boards.append(line); left = wide; } line.append(el); left -= w + 24; };
    for (let at = 0; at < n; at++) {
      const S = size(at), el = make('canvas'), w = Math.min(wide, Math.round(S.w * z)), ok = !moving || at !== moving.tank && R.fits(moving.group, moving.kind, at), fish = count('fish', at), care = t.water[at].w >= 80 || t.water[at].a >= 75;
      el.style.width = `${w}px`; el.style.aspectRatio = `${S.w}/${S.h}`; el.setAttribute('aria-hidden', 'true');
      const words = make('span', `Tank ${at + 1}`); words.append(small(moving ? at === moving.tank ? 'It lives here' : ok ? 'Has room' : 'No room for it' : care ? 'Needs some care' : fish ? `${plural(fish, 'animal')}, ${S.litres} L` : `Empty, ${S.litres} L`));
      const b = can(button(() => { if (!ok) return tell(at === moving.tank ? 'It lives here already.' : moving.group === 'fish' && !R.bigEnough(moving.kind, at) ? `${named(moving)} needs ${FISH[moving.kind].minTank} litres or more.` : 'That tank is full.'); if (moving) { const i = moving; i.tank = at; scene.forget(i.id); R.save(); enter(at); tell(`${i.called || named(i)} moved to tank ${at + 1}.`); } else enter(at); }, '', el, words), ok);
      if (at === t.at) b.setAttribute('aria-current', 'true');
      put(b, w); minis.push([at, el]);
    }
    if (n < R.TANKS.length) { const no = make('div', '', 'shut'), box = make('i'), w = Math.round(SIZES[0].w * z), words = make('span', `Tank ${n + 1}`); box.style.width = `${w}px`; box.style.height = `${Math.round(SIZES[0].h * z)}px`; words.append(small(`Opens at level ${R.TANKS[n]}`)); no.append(box, words); put(no, w); }
    for (const [at, el] of minis) scene.mini(at, el);
    return [moving ? `Move ${plain(moving.called || named(moving))} to` : 'Your tanks', boards];
  }
  setInterval(() => { if (isOpen && page === 'shelf' && !paused && !document.hidden && minis.length) { const [at, el] = minis[turn++ % minis.length]; scene.mini(at, el); } }, 180);
  function enter(at) { T().at = at; scene.clear(); R.save(); go(null); fit(); row(); run(); view.focus({ preventScroll: true }); }

  function bookPage() {
    const t = T(), CH = { fish: 'Animals', levels: 'Levels', memory: 'Remembered' };
    if (kind) return [R.tank.book[kind] ? FISH[kind].name : 'Unknown', kindPage()];
    const tabs_ = make('div', '', 'cats'); tabs_.append(...Object.entries(CH).map(([key, name]) => { const b = button(() => { chapter = key; paper(); [...leaf.querySelectorAll('.cats button')].find(b => b.getAttribute('aria-pressed') === 'true').focus(); }, '', name); b.setAttribute('aria-pressed', key === chapter); return b; }));
    if (chapter === 'levels') {
      const list = make('ol', '', 'steps'), now = level();
      for (let n = 1; n <= 20; n++) { const li = make('li', '', n === now ? 'now' : n > now ? 'later' : ''); li.append(make('b', `Level ${n}`), make('span', R.opensAt(n).map((s, k) => k ? plain(s) : upper(s)).join(', '))); list.append(li); }
      return ['Book', tabs_, make('p', 'You earn points by visiting, feeding, caring for the water and glass, playing, finding new animals and growing things. Bubbles never buy points.', 'soft'), list];
    }
    if (chapter === 'memory') {
      const tiles = make('div', '', 'tiles');
      tiles.append(...t.memories.toReversed().map(m => { const b = button(() => { kind = m.kind; paper(); title.focus({ preventScroll: true }); }, '', picture(portrait(m.kind, m.special)), make('span', m.called || R.nameOf(m.kind, m.special)), small(`${new Date(m.born).getFullYear()} to ${new Date(m.died).getFullYear()}`)); return b; }));
      return ['Book', tabs_, make('p', t.memories.length ? 'Animals that lived a full life with you.' : 'Animals live as long as they do in nature, in real years. When one dies of old age, it is remembered here.', 'soft'), tiles];
    }
    const rare = R.rareToday(), at = h => `${String(h).padStart(2, '0')}:00`, parts = [tabs_, make('p', `You have found ${R.found()} of ${Object.keys(FISH).length} kinds. ${rare.here ? 'A rare visitor is here now.' : `Today's rare visitor comes between ${at(rare.hour)} and ${at(rare.hour + 1)}.`}`, 'soft')];
    for (const [family, name] of Object.entries(FAMILIES)) {
      const tiles = make('div', '', 'tiles');
      tiles.append(...Object.entries(FISH).filter(([, f]) => f.family === family).sort(([, a], [, b]) => a.level - b.level).map(([k, f]) => {
        const known = t.book[k], all = R.looksOf(k) + 1, have = all && [...Array(all).keys()].filter(n => known & 2 ** n).length;
        const b = button(() => { kind = k; paper(); title.focus({ preventScroll: true }); }, '', picture(portrait(k), { unknown: !known }), make('span', known ? f.name : 'Unknown'), small(known ? all > 1 ? `${have} of ${all} looks` : '' : `Level ${f.level}`)); b.dataset.kind = k; return b;
      }));
      parts.push(make('h4', name), tiles);
    }
    return ['Book', ...parts];
  }
  function kindPage() {
    const f = FISH[kind], known = T().book[kind] ?? 0, box = make('div', '', 'kind'), looks = make('div', '', 'fish-looks'), list = make('dl'), add = (term, text) => { const d = make('div'); d.append(make('dt', term), make('dd', text)); list.append(d); };
    for (let n = 0; n <= R.looksOf(kind); n++) { const has = known & 2 ** n, fig = make('figure'); fig.append(picture(portrait(kind, n, 140, 104), { unknown: !has, w: 144, h: 108 }), make('figcaption', has ? n ? R.nameOf(kind, n) : f.name : 'Not found yet')); looks.append(fig); }
    if (known) {
      const fav = Object.entries(FOODS).filter(([k]) => R.loves(kind, k)).map(([, v], k) => k ? v.name.toLowerCase() : v.name);
      add('Species', f.species); add('Comes from', f.from); add('Size', f.size); add('Lives', `${f.life[0]} to ${f.life[1]} years, in real time here too`); add('Personality', f.nature); add('With others', f.others); add('Favorite things', upper(listed(f.loves.map(n => plain((R.PLANTS[n] ?? R.DECOR[n]).name))))); if (fav.length) add('Favorite food', listed(fav)); add('Good to know', f.fact);
      add('In your tank', `${f.group === 1 ? 'Happy as the only one of its kind.' : `Happy when at least ${f.group} live together.`} An adult takes ${plural(f.room, 'litre')}${f.minTank > 60 ? `, in a tank of ${f.minTank} litres or more` : ''}.${T().river[kind] ? ` You released ${T().river[kind]}.` : ''}`);
      if (R.looksOf(kind)) add('Other looks', 'One new arrival in 12 looks different and makes double bubbles. Some are varieties, others are close relatives.');
    } else add('How to find it', `The shop sells it from level ${f.level}. It may also come by as a wild visitor.`);
    box.append(looks, list); return box;
  }

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.x) / r.width * scene.W, y: (e.clientY - r.y) / r.height * scene.H }; };
  let holding = false;
  view.addEventListener('pointerdown', e => {
    if (e.button || st.held) return;
    const p = point(e);
    if (st.sponge) { // drag to wipe
      view.setPointerCapture(e.pointerId); holding = true;
      const rub = m => { const q = point(m), share = scene.wipe(q.x, q.y); if (paused) scene.draw(); if (share > .86) { stop(); cleaned(); } }, stop = () => { holding = false; view.removeEventListener('pointermove', rub); };
      view.addEventListener('pointermove', rub); view.addEventListener('lostpointercapture', stop, { once: true }); return rub(e);
    }
    if (scene.pop(p.x, p.y)) { T().bubbles++; R.save(); row(); return run(); }
    if (item && item.group !== 'fish') return buy(p);
    const i = scene.at(p.x, p.y);
    if (!i) return water(e, p);
    if (i.guest) return tell(`${named(i)} is only visiting. Keep it and it joins your tank.`);
    choose(i);
    if (i.group === 'fish') return;
    st.held = i; holding = true; view.setPointerCapture(e.pointerId);
    const dx = i.x * scene.W - p.x, dy = i.y * 3 - p.y, move = m => { const q = point(m); place(i, (q.x + dx) / scene.W, (q.y + dy) / 3); if (paused) scene.draw(); };
    view.addEventListener('pointermove', move);
    view.addEventListener('lostpointercapture', () => { view.removeEventListener('pointermove', move); st.held = null; holding = false; R.save(); run(); }, { once: true });
  });
  // Open water: a tap calls the curious ones or drops a pinch of food, and holding on leads them around.
  function water(e, p) {
    let led = false, at = e, moved = false;
    const from = e.clientX + frame.scrollLeft, pan = e.pointerType === 'mouse' && frame.scrollWidth > frame.clientWidth + 1;
    if (e.pointerType === 'mouse') view.setPointerCapture(e.pointerId);
    const begin = setTimeout(() => { if (moved) return; led = holding = true; if (e.pointerType !== 'mouse') try { view.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ } keep(); }, 450);
    const keep = () => { if (!led) return; const q = point(at); scene.call(q.x, q.y, true); st.ring = q; run(); follow = setTimeout(keep, 160); }; let follow = 0;
    const move = m => { at = m; if (!led && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 8) { moved = true; if (pan) frame.scrollLeft = from - m.clientX; } };
    const end = m => {
      clearTimeout(begin); clearTimeout(follow); holding = false; view.removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (led) { led = false; st.ring = null; return scene.calm(); }
      if (moved || m.type === 'pointercancel') return;
      if (open === 'feed') scene.feed(food, 3, p.x); else { scene.call(p.x, p.y); if (open === 'pick') shut(); }
      run();
    };
    view.addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  // Touch: while something is held, the page must not scroll.
  view.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; const p = point(e.touches[0]), i = !st.sponge && scene.at(p.x, p.y); if (st.sponge || i && i.group !== 'fish') e.preventDefault(); }, { passive: false });
  view.addEventListener('touchmove', e => { if (holding) e.preventDefault(); }, { passive: false });
  view.addEventListener('contextmenu', e => { if (holding || e.pointerType === 'touch') e.preventDefault(); });
  view.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || holding) return; const p = point(e); if (item) { aim(p); view.style.cursor = 'copy'; return; } const i = !st.sponge && scene.at(p.x, p.y); view.style.cursor = st.sponge ? 'cell' : i ? i.group === 'fish' ? 'pointer' : 'grab' : ''; });
  view.addEventListener('pointerleave', () => { if (st.ghost) { st.ghost = null; aimed = null; if (paused) scene.draw(); } });
  // The same with keys: a ring moves with the arrows, leads the fish, wipes the glass, and Enter selects or places.
  view.addEventListener('keydown', e => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], step = e.shiftKey ? 30 : 12;
    if (by) { e.preventDefault(); const r = st.ring ??= { x: scene.W / 2, y: scene.SAND / 2 }; r.x = Math.max(8, Math.min(scene.W - 8, r.x + by[0] * step)); r.y = Math.max(TOP, Math.min(scene.H - 6, r.y + by[1] * step)); if (st.sponge) { if (scene.wipe(r.x, r.y) > .86) cleaned(); } else if (item) aim(r); else scene.call(r.x, r.y, true); run(); }
    else if ((e.key === 'Enter' || e.key === ' ') && st.ring) { e.preventDefault(); const { x, y } = st.ring; if (item && item.group !== 'fish') return buy({ x, y }); const i = scene.at(x, y); if (i && !i.guest) choose(i); else if (open === 'feed') scene.feed(food, 3, x); run(); }
  });
  view.addEventListener('blur', () => { st.ring = null; });

  /* ----- time ----- */
  function arrive() {
    const isNew = R.reload(), t = T();
    t.at = Math.min(t.at, R.opened() - 1);
    seen = level();
    const { away, earned, gift, gone: dead } = R.advance(true);
    gain('visit'); R.save();
    if (dead.length) return farewell(dead);
    if (isNew && TEST) tell('Playtest: six tanks to look at, and everything is free. Press Tanks to see them all.');
    else if (isNew) tell('Welcome to your tank. Fish make bubbles, and bubbles buy more fish, plants and decor.');
    else {
      const news = [], v = R.visitor(), w = R.mood();
      if (away >= 1) news.push(`Everything grew while you were away for ${wait(away, Math.floor)}.`);
      if (Math.floor(earned)) news.push(`Your fish made ${plural(Math.floor(earned), 'bubble')}.`);
      if (gift) news.push(`Daily gift: ${gift} bubbles.`);
      if (v) news.push(v.rare ? 'A rare visitor is here.' : 'A wild visitor came by.');
      if (w === 2) news.push('The water needs a change.');
      tell(news.join(' ') || 'Welcome back.');
    }
    if (!R.canSave) tell('This browser blocks saving, so your tanks will be gone when you close the page.');
  }
  setInterval(() => { if (!isOpen || document.hidden) return; const { gone: dead } = R.advance(false); R.save(); if (dead.length) farewell(dead); levelUp(); if (open === 'pick' && !chosen() || open === 'feed' && !tray.contains(document.activeElement)) render(); else row(); if (paused && !st.held && !page) scene.draw(); }, 10000);
  document.addEventListener('visibilitychange', () => { if (!isOpen || document.hidden || Date.now() - T().last < HOUR / 4) return; arrive(); render(); run(); });
  // Another tab changed the same tanks: follow it instead of overwriting it.
  addEventListener('storage', e => { if (e.key !== R.KEY || !isOpen || st.held) return; R.reload(); tell(''); render(); if (page) paper(); run(); });
  calm.addEventListener('change', () => { paused = calm.matches; if (isOpen) { render(); run(); } });

  return {
    open() { if (isOpen) return; isOpen = true; arrive(); fit(); render(); run(); },
    // Escape closes the smallest open thing first. False means nothing was open.
    back() { if (page) $('#aqua-back').click(); else if (st.sponge) { st.sponge = false; render(); } else if (open) shut(); else return false; return true; },
    close() { if (!isOpen) return; if (page) go(null); isOpen = false; R.advance(false); R.save(); },
  };
}
