// The aquarium window: buttons, tray, pages and touch. The rules are in tank-rules.js and the living picture in tank-scene.js.
import { PASTELS, tone } from './art-core.js';
import { BABY } from './art-babies.js';
import { ageOf } from './art-young.js';
import { SHELLED } from './fish-facts.js';
import { differs, fishLong, fishShape } from './art-fish.js';
import { plantOf, plantShape, rockShape } from './art-plants.js';
import { trophyShape } from './art-trophies.js';
import * as A from './tank-awards.js';
import * as F from './tank-family.js';
import * as R from './tank-rules.js';
import { WINGS } from './art-wings.js';
import { crumb, dayColors, fishColors, makeScene, plain, TOP } from './tank-scene.js';
import { makeSound } from './sound.js';
import { makeLink, spaced, tidy } from './link.js';
import qrcode from './vendor/qrcode.js';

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
  const ox = Math.floor((w - shape.w) / 2), oy = Math.floor((h - shape.h) / 2), own = shape.f && !unknown ? fishColors(shape) : null;
  for (let j = 0; j < shape.h; j++) for (let i = 0; i < shape.w; i++) {
    const v = shape.d[j * shape.w + i], x = ox + i, y = oy + j;
    if (v && v !== 3) { const q = own ? own[j * shape.w + i] : dayColors[unknown ? tone(x, y, .5) : v], solid = unknown || !shape.glass ? 1 : .55 + shape.glass[v] * .45; dots[y * w + x] = solid < 1 ? (q & 0xffffff | Math.round(255 * solid) << 24) >>> 0 : q; }
  }
  g.putImageData(img, 0, 0);
  el.setAttribute('aria-hidden', 'true');
  return el;
}
// Large fish shrink a little so they fit.
const portrait = (kind, look = 0, wide = 92, high = 70, state = 0, age = 1, sex = 0) => { const draw = L => fishShape(kind, L, 0, R.tank.color, look, state, age, sex), long = fishLong(kind, sex), s = draw(long), k = Math.min(1, wide / s.w, high / s.h); return k === 1 ? s : draw(long * k * .97); };
// A fish as it looks today: a baby, a young one with short fins, or grown.
const today = (i, wide, high, state = 0) => part(i) < BABY ? young(i.kind, i.special) : portrait(i.kind, i.special, wide, high, state, ageOf(part(i), BABY), i.sex);
const young = (kind, look = 0) => fishShape(kind, fishLong(kind) * .5, 0, R.tank.color, look, 3);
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
  const win = $('#aquarium'), view = $('#aqua-tank'), frame = $('#aqua-frame'), stage = $('#aqua-stage'), deck = $('#aqua-deck'), sheet = $('#aqua-page'), leaf = $('#aqua-leaf'), title = $('#aqua-title2'), tray = $('#aqua-tray'), top = $('#aqua-top'), inner = $('#aqua-in'), main = $('#aqua-main'), say = $('#aqua-say'), note = say.parentElement, undo = $('#aqua-undo'), lamp = $('#aqua-lamp'), call = $('#aqua-call'), near = $('#aqua-near'), tip = $('#aqua-tip'), hold = $('#aqua-hold'), bar = $('#aqua-bar');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let isOpen = false, paused = calm.matches, ticking = 0, drawnAt = 0, beat = 0, removed = null, seen = 1;
  // open: the tray on show. before: what the tray returns to after a selection. page: a page in place of the tank.
  let open = null, before = null, page = null, cat = 'fish', item = null, kind = null, chapter = 'fish', moving = null, toolTab = 'care', order = 0;
  // What the hand holds: null, or { is: 'food', food }, { is: 'cut' }, { is: 'sponge' }, { is: 'hand' }. item is an animal, plant or piece about to be placed: every tap on the tank places one.
  let tool = null;
  const holds = is => tool?.is === is;
  const scene = makeScene(view, { follow: friend, spot: () => reached('spot'), cue: is => { if (is !== 'visitor') return noise.play(is); const v = R.visitor(), key = `${v.kind}${v.special}${v.rare}`; if (key !== rang) { rang = key; ring_(); noise.play('visitor'); } },
    wing: (kind, on) => later_(`A ${plain(WINGS[kind].name)} is resting ${on ? `on the ${plain(R.PLANTS[on].name)}` : 'at the edge of the water'}.`) }), st = scene.state;
  const T = () => R.tank, noise = makeSound(() => R.tank.sound);
  let rang = ''; // the visitor that was announced already

  /* ----- the bell ----- */
  const bell = $('#aqua-bell'), panel = $('#aqua-news'), listed_ = $('#aqua-log');
  function bell_() {
    const n = T().log.filter(e => e.at > T().read).length + (R.visitor() ? 1 : 0), mark = bell.querySelector('b');
    mark.hidden = !n; mark.textContent = n > 9 ? '9+' : n; const away = others(), tanks = main.querySelector('[data-open=shelf]'); tanks.classList.toggle('news', away.length > 0); label(tanks, away.length ? `Tanks. News in ${tankList(away)}` : 'Tanks'); tanks.title = `${tanks.title} (A)`; label(bell, n ? `News: ${n} new` : 'News'); $('#tank-mini-status').textContent = n ? `${plural(n, 'new note')}` : `${plural(count('fish'), 'animal')} in tank ${T().at + 1}`;
  }
  const ring_ = () => { bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring'); };
  // Tanks other than this one with news that was not read yet.
  const others = () => [...new Set(T().log.filter(e => e.tank >= 0 && e.tank !== T().at && e.at > T().read).map(e => e.tank))].sort((a, b) => a - b), tankList = all => `tank${all.length > 1 ? 's' : ''} ${listed(all.map(n => `${n + 1}`))}`;
  const clock = at => { const d = new Date(at), same = d.toDateString() === new Date().toDateString(); return same ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en', { day: 'numeric', month: 'short' }); };
  function list() {
    listed_.replaceChildren(...T().log.map(e => { const li = make('li', '', e.at > opened ? 'new' : ''); const text = make('span', e.text); if (e.tank >= 0) text.prepend(label(button(() => { const at = e.tank; newsPanel(false); if (at === T().at && !page) return view.focus({ preventScroll: true }); st.pick = null; if (open === 'pick') open = null; before = null; putAway(false); enter(at); }, 'tank-tag', `Tank ${e.tank + 1}`), `Go to tank ${e.tank + 1}`)); li.append(make('time', clock(e.at)), text); return li; }));
    $('#aqua-none').hidden = !!T().log.length || !call.hidden;
  }
  let opened = 0; // what was new when the list was opened stays marked while it is open
  function newsPanel(on) {
    if (panel.hidden === !on) return; panel.hidden = !on; bell.setAttribute('aria-expanded', on); if (on) { opened = T().read; T().read = Date.now(); R.save(); list(); panel.scrollTop = 0; } bell_();
  }
  bell.onclick = () => newsPanel(panel.hidden);
  win.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !bell.contains(e.target)) newsPanel(false); });

  /* ----- messages ----- */
  // Messages stand under the tank and fade by themselves. One with Undo stays longer, and none fades while it is in use.
  // News that can wait, such as trophies, stands in line until the message before it is gone.
  let fade = 0;
  const line = [], next = () => { if (line.length && isOpen) tell(line.shift()); };
  const hush = () => { if (note.matches(':hover, :focus-within') && !undo.hidden) fade = setTimeout(hush, 2000); else { note.classList.add('gone'); undo.hidden = true; fade = setTimeout(() => { say.textContent = ''; bits(); next(); }, 300); } };
  const tell = (text, canUndo = false) => { say.textContent = text; undo.hidden = !canUndo; if (!canUndo) removed = null; clearTimeout(fade); note.classList.remove('gone'); bits(); if (text) fade = setTimeout(hush, canUndo ? 15000 : 4000 + text.length * 45); else next(); };
  // News also goes into the list behind the bell, so nothing is missed.
  const log = (text, tank) => { const t = T(); t.log.unshift({ at: Date.now(), text, ...tank >= 0 && { tank } }); t.log.length = Math.min(40, t.log.length); ring_(); if (!panel.hidden) list(); bell_(); };
  const news = (text, tank) => { log(text, tank); later_(text); }, later_ = text => { if (line.length < 6) line.push(text); if (!say.textContent) next(); };
  // Points are quiet: only a new level is worth a message.
  function levelUp() {
    const now = level(), open_ = [];
    if (now <= seen) return;
    let paid = 0;
    for (let n = seen + 1; n <= now; n++) { open_.push(...R.opensAt(n)); paid += n * R.LEVEL_PAY; }
    seen = now; row(); noise.play('level');
    news(`Level ${now}. ${open_.length ? `New: ${(open_.length > 3 ? open_.slice(0, 3).map((n, k) => k ? plain(n) : n).join(', ') : listed(open_.map((n, k) => k ? plain(n) : n)))}${open_.length > 3 ? `, and ${open_.length - 3} more` : ''}.` : ''} You got ${paid} bubbles.`);
  }
  // Looks for trophies that are won now, then for a new level.
  function check() {
    const won = A.award();
    if (won.length) { const names = won.map(([name, n]) => n ? `${name} ${A.ROMAN[n - 1]}` : name), pay = won.reduce((n, w) => n + w[2], 0); news(`${won.length > 1 ? `${won.length} trophies` : 'Trophy'}: ${won.length > 4 ? `${names.slice(0, 3).join(', ')} and ${won.length - 3} more` : listed(names)}. +${pay.toLocaleString('en')} bubbles.`); noise.play('trophy'); R.save(); row(); }
    levelUp();
  }
  // What happened in the families: at most one line for each kind of news.
  // What happened is told per tank, so it is always clear where to look.
  const HAPPENS = { born: ['New babies', (k, n) => `${n} ${k}`], laid: ['New eggs'], carry: ['Expecting young'], eaten: ['Eggs were eaten', undefined, ' Moss, bushy plants or leaf litter hide them.'], sprout: ['Small new plants'] };
  const unseen = new Map(); // babies in tanks that are not on show: they get their cloud when the tank is opened
  function babies(at) { for (const k of unseen.get(at) ?? []) { const i = here().filter(o => o.kind === k && o.group === 'fish' && part(o) < 1).sort((a, b) => b.born - a.born)[0]; if (i) scene.cue(`born${k}`, { pair: [i.id] }, 'baby', 110); } unseen.delete(at); }
  function families(all) {
    if (!all.length) return;
    const told = [];
    for (const e of all) { if (e.at === T().at && (e.is === 'laid' || e.is === 'carry')) scene.court(e.kind); if (e.is === 'born') unseen.set(e.at, (unseen.get(e.at) ?? new Set()).add(e.kind)); }
    for (const [is, [title_, one = k => k, more = '']] of Object.entries(HAPPENS).reverse()) for (const at of [...new Set(all.filter(e => e.is === is).map(e => e.at))].sort((a, b) => b - a)) {
      const by = new Map(); for (const e of all) if (e.is === is && e.at === at) by.set(e.kind, (by.get(e.kind) ?? 0) + (e.n || 1));
      const names = [...by].slice(0, 3).map(([k, n]) => one(plain((FISH[k] ?? R.PLANTS[k]).name), n)), rest = by.size - names.length, text = `${title_}: ${listed([...names, ...rest > 0 ? [plural(rest, 'more kind')] : []])}.${more}`;
      log(text, at); told.unshift({ is, at, text });
    }
    const where = [...new Set(told.map(e => e.at))].sort((a, b) => a - b), what = [...new Set(told.map(e => HAPPENS[e.is][0]))];
    if (told.length < 3) for (const e of told) later_(`Tank ${e.at + 1}. ${e.text}`); else later_(`${upper(tankList(where))}: ${listed(what.map(plain))}. The bell has the details.`);
    noise.play(told.some(e => e.is === 'born') ? 'born' : told.every(e => e.is === 'eaten') ? 'bye' : 'news'); babies(T().at);
    if (page === 'shelf' && !moving) paper(); if (open === 'pick' || open === 'tools') render();
  }
  const gain = (what, points) => { R.earn(what, points); check(); };
  function reached(is, test) {
    const g = A.did(is, test);
    if (g) news(`Goal done: ${plain(A.GOALS[g.is].name(g))}. +${R.POINTS.goal} points.`);
    check(); if (g) { R.save(); row(); if (open === 'goals') render(); }
  }
  function friend(i) {
    if (i.guest || i.played === R.today()) return;
    i.played = R.today(); i.trust = Math.min(12, i.trust + 1); if (i.trust === 12) R.bump('friend'); reached('lead'); R.save();
    if (i.trust === 3 || i.trust === 6 || i.trust === 12) news(`${i.called || named(i)} ${i.trust === 3 ? 'is getting used to you, and will follow your finger now' : i.trust === 6 ? 'knows you' : 'trusts you completely'}.`, i.tank);
  }

  /* ----- the row under the tank ----- */
  function row() {
    const t = T(), n = level(), from = R.LEVELS[n - 1], to = R.LEVELS[n], box = $('#aqua-level');
    box.firstElementChild.textContent = `Lv ${n}`; box.querySelector('i').style.width = `${to ? (t.xp - from) / (to - from) * 100 : 100}%`;
    label(box, to ? `Level ${n}: ${Math.floor(t.xp - from)} of ${to - from} points to level ${n + 1}. See all levels` : `Level ${n}, the highest. See all levels`);
    $('#aqua-bubbles').textContent = TEST ? 'Unlimited' : Math.floor(t.bubbles).toLocaleString('en');
    view.setAttribute('aria-label', `Tank ${t.at + 1}: ${count('fish')} animals, ${plural(count('plant'), 'plant')}, ${plural(count('rock'), 'piece')} of decor. Move the ring with the arrow keys and press Enter to select.`);
    lamp.hidden = false; label(lamp, R.lampOn() ? 'Switch the lamp off (L)' : 'Switch the lamp on (L)'); lamp.setAttribute('aria-pressed', R.lampOn());
    for (const b of main.children) b.setAttribute('aria-expanded', b.dataset.open === (page ?? open));
    const done = t.goals.filter(g => g.done).length; goals.textContent = `Goals: ${done} of ${t.goals.length} done`; goals.setAttribute('aria-expanded', open === 'goals' && !page);
    bits(); visit(); bell_(); sounds();
  }
  // The line under the tank: what the hand holds or the goals, and a message.
  const goals = $('#aqua-goals'), HELD = { cut: ['cut', 'scissors'], sponge: ['sponge', 'sponge'], hand: ['hand', 'calling hand'] };
  // A hint about what is held goes away together with it.
  let hinted = '';
  function bits() {
    if (hinted && !tool && !item) { if (say.textContent === hinted) say.textContent = ''; hinted = ''; }
    const what = !page && (item ? ['back', plain(spec(item).name)] : tool && (holds('food') ? ['food', plain(FOODS[tool.food].name)] : HELD[tool.is]));
    hold.hidden = !what; goals.hidden = !!what || !!say.textContent && !note.classList.contains('gone');
    if (what && hold.dataset.is !== what[1]) { hold.dataset.is = what[1]; hold.replaceChildren(make('span', `Holding: ${what[1]}`), icon('close')); label(hold, `Holding: ${what[1]}. Put it away`); }
    if (!what) hold.dataset.is = '';
  }
  hold.onclick = e => { putAway(); if (!e.detail) main.children[0].focus({ preventScroll: true }); };
  goals.onclick = () => { putAway(false); if (page) go(null); open = open === 'goals' ? null : 'goals'; render(); };
  function putAway(draw = true) { tool = null; item = null; st.ring = null; st.mark = null; scene.calm(); view.style.cursor = ''; if (draw) { render(); run(); } }
  // While a tray is open the tank stays pinned (see .pin in the CSS). This brings as much of the tray into view as fits below it.
  function reveal() {
    if (tray.hidden) return;
    const box = win.querySelector('.body'), own = box.scrollHeight > box.clientHeight + 1 && getComputedStyle(box).overflowY !== 'visible', foot = own ? box.getBoundingClientRect().bottom : innerHeight, r = tray.getBoundingClientRect(), s = deck.getBoundingClientRect(), pinned = getComputedStyle(deck).position === 'sticky';
    const roof = pinned ? (own ? box.getBoundingClientRect().top : 0) + (parseFloat(getComputedStyle(deck).top) || 0) + s.height : 60, by = Math.min(r.bottom + 8 - foot, r.top - roof);
    if (by > 1 || r.top < roof - 1 && pinned) (own ? box : window).scrollBy({ top: by, behavior: calm.matches ? 'auto' : 'smooth' }); else if (!pinned && s.top < 0) stage.scrollIntoView({ block: 'start' });
  }
  function take(it) { const same = tool && tool.is === it.is && tool.food === it.food; putAway(false); if (!same) tool = it; st.mark = holds('cut') ? new Set(here().filter(trimmable).map(i => i.id)) : null; render(); run(); if (!same) reveal(); return !same; }
  // Minimized, the tank lives on in a small box in the corner.
  let box_ = null; const pip = () => { if (!box_) return; if (box_.width !== view.width || box_.height !== view.height) { box_.width = view.width; box_.height = view.height; } box_.getContext('2d').drawImage(view, 0, 0); };
  const run = () => { st.calm = paused; if (!ticking) ticking = requestAnimationFrame(loop); if (paused) scene.draw(); };
  // Twelve pictures a second suits the pixel look and leaves the computer alone.
  function loop(now) {
    ticking = 0;
    if (!isOpen || paused || page || !cover.hidden) return;
    if (now - drawnAt > 80) { drawnAt = now; scene.step(); scene.draw(); pip(); if (++beat % 5 === 0) { watch(); if (filming) credits(); } if (st.pick && !near.hidden) beside(); if (beat % 40 === 0 && (open === 'tools' && toolTab === 'care' || open === 'goals') && !tray.contains(document.activeElement)) render(); }
    ticking = requestAnimationFrame(loop);
  }
  /* ----- the cinema ----- */
  // Nothing but the tank, with a camera that finds its own scenes (owner). The buttons show while the pointer moves or a key is used.
  const hall = $('#aqua-film'), cast = $('#aqua-cast'); let filming = false, wasPaused = false, shown = null, rested = 0, lock = null, asked = false, castAt = 0;
  const lights = () => { hall.classList.remove('dark'); clearTimeout(rested); rested = setTimeout(() => hall.classList.add('dark'), 3000); };
  function cinema(on) {
    if (on === filming) return; if (on) { newsPanel(false); if (page) go(null); putAway(false); st.pick = null; open = before = null; tip.hidden = true; render(); wasPaused = paused; paused = false; }
    filming = on; shown = null; cast.hidden = true; win.classList.toggle('film', on); hall.hidden = !on; scene.film(on, calm.matches); if (!on) paused = wasPaused;
    if (on) { hall.focus({ preventScroll: true }); lights(); if (win.requestFullscreen) { asked = true; win.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}).finally(() => { asked = false; if (!filming && document.fullscreenElement === win) document.exitFullscreen(); }); } navigator.wakeLock?.request('screen').then(l => { if (filming) lock = l; else l.release(); }, () => {}); }
    else { clearTimeout(rested); lock?.release().catch(() => {}); lock = null; if (document.fullscreenElement === win) document.exitFullscreen().catch(() => {}); const from = $('#aqua-cinema'); (from.offsetParent ? from : main.querySelector('[data-open=tools]')).focus({ preventScroll: true }); }
    fit(); render(); run();
  }
  document.addEventListener('fullscreenchange', () => { if (filming && !asked && document.fullscreenElement !== win) cinema(false); });
  // The icon says what kind of scene it is: love, a quarrel, food, sleep, a bubble nest, or just an animal.
  const MOOD = { court: 'heart', kiss: 'heart', flare: 'angry', eat: 'food', sneak: 'food', sleep: 'moon', nest: 'bubble' };
  // Who is on, and what it does. It stays for a few seconds and comes back with the buttons.
  function credits() {
    const q = scene.shot, who = q ? q.ids.map(id => here().find(i => i.id === id)).filter(Boolean) : [];
    if (!who.length) { cast.hidden = true; if (q) shown = q; return; }
    cast.classList.toggle('mono', !T().color); cast.classList.toggle('old', q === shown && Date.now() - castAt > 8000); if (q !== shown) { shown = q; castAt = Date.now(); const y0 = scene.toWorld(0, 0).y, high = scene.toWorld(0, view.height).y - y0; cast.classList.toggle('low', (scene.fishAt(who[0]).y - y0) / high < .48); // never over the animal it is about
      const names = [...new Set(who.map(i => i.called || (part(i) < BABY ? `Baby ${plain(named(i))}` : named(i))))]; cast.querySelector('b').textContent = listed(names); cast.querySelector('use').setAttribute('href', `#a-${MOOD[q.what] ?? 'fish'}`); }
    const what = upper(scene.fishAt(who[0]).doing || 'swimming'); if (cast.lastElementChild.textContent !== what) cast.lastElementChild.textContent = what; cast.hidden = false;
  }
  hall.onclick = e => { lights(); if (!e.target.closest('button')) scene.next(); };
  for (const type of ['pointermove', 'focusin']) hall.addEventListener(type, lights, { passive: true });
  hall.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Escape') return; const k = e.key.toLowerCase(), press = e.target.closest('button') && (k === ' ' || k === 'enter'); if (press) return;
    const act = { ' ': () => scene.next(), arrowright: () => scene.next(), n: () => scene.next(), v: () => cinema(false), l: () => light(!R.lampOn()), m: () => mute.onclick() }[k]; if (!act) return; e.preventDefault(); if (!e.repeat) act();
  };
  $('#aqua-cinema').onclick = () => cinema(true);
  $('#aqua-next').onclick = () => scene.next(); $('#aqua-leave').onclick = () => cinema(false);
  // Every tank pixel covers a whole number of screen pixels, so the picture stays sharp.
  // The tank gets as wide as the window allows. A large one on a small screen keeps its size and scrolls sideways.
  function fit() {
    const at = isOpen ? T().sizes[T().at] : 0, S = SIZES[at], dots = devicePixelRatio || 1;
    win.dataset.size = at;
    if (filming) { // the cinema fills the screen, and the water grows with it as far as a tank may
      const vw = innerWidth, vh = innerHeight, scale = Math.max(1, Math.floor(Math.min(vw * dots / S.w, vh * dots / S.h))) / dots;
      scene.resize(Math.max(at ? S.w : 200, Math.min(Math.round(S.w * 2.4), Math.ceil(vw / scale))), Math.max(S.h, Math.min(Math.round(S.h * 1.6), Math.ceil(vh / scale))), { w: Math.ceil(vw / scale), h: Math.ceil(vh / scale) });
      view.style.width = `${Math.ceil(vw / scale) * scale}px`; view.style.height = `${Math.ceil(vh / scale) * scale}px`; return scene.draw();
    }
    const room = frame.clientWidth - 3; // its padding, which leaves space for the border
    if (room <= 0) return;
    const least = Math.ceil(dots * .66), most = Math.max(least, Math.floor((innerHeight - 238) * dots / S.h)), scale = Math.min(most, Math.max(least, Math.floor(room * dots / S.w))) / dots;
    const high = win.classList.contains('full') ? Math.max(S.h, Math.min(Math.round(S.h * 1.6), Math.floor((innerHeight - (win.classList.contains('pin') ? 430 : 238)) / scale))) : S.h; // room for an open tray
    scene.resize(Math.max(at ? S.w : 200, Math.min(Math.round(S.w * (high > S.h ? 2.4 : 1.6)), Math.floor(room / scale))), high);
    view.style.width = `${scene.W * scale}px`; view.style.height = `${high * scale}px`; win.style.setProperty('--tall', `${high * scale + 3}px`);
    if (isOpen) scene.draw();
  }
  new ResizeObserver(fit).observe(frame);
  addEventListener('resize', fit);

  /* ----- the tray ----- */
  const TRAYS = { feed: feedTray, tools: toolsTray, shop: shopTray, bag: bagTray, goals: goalsTray, more: moreTray, pick: pickTray };
  const close = () => label(button(() => shut(), 'flat', icon('close')), 'Close');
  function tabs(all, on, go) {
    const box = make('div', '', 'cats');
    for (const [key, name] of Object.entries(all)) { const b = button(() => { go(key); render(); const next = top.querySelector(`[data-tab=${key}]`); next?.focus({ preventScroll: true }); row_()?.scrollTo(0, 0); }, '', name); b.dataset.tab = key; b.setAttribute('aria-pressed', key === on); box.append(b); }
    return box;
  }
  const row_ = () => inner.querySelector('.strip');
  function render() {
    const had = tray.contains(document.activeElement);
    tray.hidden = !open || !!page; const pinned_ = win.classList.contains('pin'); if (win.classList.toggle('pin', !tray.hidden) !== pinned_ && win.classList.contains('full')) fit();
    if (!tray.hidden) {
      const from = row_()?.scrollLeft ?? 0, at = `${open}/${cat}/${toolTab}/${open === 'pick' ? st.pick : ''}`, held = item?.kind ?? '', moved = inner.dataset.held !== held, same = inner.dataset.at === at, [head, ...body] = TRAYS[open]();
      top.replaceChildren(...[head].flat(), close()); inner.replaceChildren(...body); inner.dataset.at = at; inner.dataset.held = held; if (!same || moved) setTimeout(reveal);
      if (same && row_()) row_().scrollLeft = from;
    }
    if (had && !tray.contains(document.activeElement)) win.focus({ preventScroll: true }); // keys keep working after a tile is gone
    if (!item) st.ghost = null;
    aimLens(); beside(); row();
  }
  // The picture moves in on the animal whose card is open. What is on the screen of a large tank is measured first.
  function aimLens() {
    const w = view.clientWidth || 1; scene.lens(Math.max(0, frame.scrollLeft / w), Math.min(1, (frame.scrollLeft + frame.clientWidth) / w));
    const i = open === 'pick' && !page && chosen(); scene.look(i && i.group === 'fish' && T().zoom ? i.id : null); if (paused && isOpen) scene.draw(true);
  }
  // A wheel or a swipe turns the page.
  let turnedAt = 0, touchX = null;
  for (const el of [inner, leaf]) {
    el.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : el === inner ? e.deltaY : 0; if (Math.abs(d) < 12 || e.shiftKey || !win.querySelector('.turn')) return; e.preventDefault(); if (Date.now() - turnedAt > 350) { turnedAt = Date.now(); flip(d > 0 ? 1 : -1); } }, { passive: false });
    el.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    el.addEventListener('touchend', e => { if (!touchX) return; const dx = e.changedTouches[0].clientX - touchX[0], dy = e.changedTouches[0].clientY - touchX[1]; touchX = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.8) flip(dx < 0 ? 1 : -1); }, { passive: true });
  }
  function shut() {
    const was = open;
    if (open === 'pick') { st.pick = null; open = before; before = null; } else { putAway(false); open = null; }
    render(); run();
    if (!open) (main.querySelector(`[data-open=${was}]`) ?? main.children[0]).focus({ preventScroll: true }); else top.querySelector('button')?.focus({ preventScroll: true });
  }
  for (const b of main.children) b.onclick = () => {
    const to = b.dataset.open; noise.play('tap'); putAway(false); st.pick = null; before = null; moving = null;
    if (to === 'book' || to === 'shelf') return go(page === to ? null : to);
    const was = page ? null : open; if (page) go(null); open = was === to ? null : to; toolTab = 'care'; render(); run();
  };
  // Long lists come in pages. turned remembers the page of every list. Returns the part to show and the buttons to turn it.
  const turned = {}, narrow = () => innerWidth <= 480;
  function pages(key, list, per, draw) {
    const n = Math.max(1, Math.ceil(list.length / per)), at = turned[key] = Math.min(n - 1, Math.max(0, turned[key] ?? 0));
    if (n < 2) return [list, []];
    const box = make('div', '', 'turn'), go_ = d => () => { turned[key] = Math.min(n - 1, Math.max(0, at + d)); draw(); win.querySelector(`.turn [data-turn="${d}"]`)?.focus({ preventScroll: true }); };
    const one = (d, name, words) => { const b = can(label(button(go_(d), 'flat', icon(name)), words), d < 0 ? at > 0 : at < n - 1); b.dataset.turn = d; return b; }, where = make('span', `${at + 1} of ${n}`); where.setAttribute('role', 'status');
    box.append(one(-1, 'prev', 'Page before'), where, one(1, 'next', 'Next page')); return [list.slice(at * per, at * per + per), [box]];
  }
  const flip = d => win.querySelector(`.turn [data-turn="${d}"]:not([aria-disabled=true])`)?.click();
  // How many tiles of this width fit side by side, at most nine.
  const across = (wide, most = 9) => Math.max(2, Math.min(most, Math.floor((tray.clientWidth || frame.clientWidth || 900) / wide)));
  const paged = (tiles, cols, wide) => { const el = make('div', '', `strip paged${wide ? ' looks' : ''}`); el.style.setProperty('--cols', cols); el.append(...tiles); return el; };
  const perTray = look => narrow() ? look ? 4 : 6 : across(look ? 200 : 125, look ? 6 : 9), colsTray = look => narrow() ? look ? 2 : 3 : perTray(look);
  // A grid shows everything at once and wraps on a phone.
  const all_ = (tiles, more = '') => { const s = make('div', '', `strip all ${more}`); s.append(...tiles); return s; };
  const strip = (tiles, wide) => { const s = make('div', '', `strip${wide ? ' wide' : ''}`); s.append(...tiles); return s; };

  const FEED_LEFT = () => R.FEED_EVERY - (Date.now() - T().fed) / HOUR, due = () => TEST ? Date.now() - T().fed > 2500 : FEED_LEFT() <= 0;
  function feedTray() {
    const full = !TEST && !due();
    return [[make('b', 'Feed'), make('p', full ? `Everyone is full. The next meal is in ${wait(FEED_LEFT())}. A pinch for fun is free.` : 'Take a food and tap the water. The first pinch feeds all your tanks.', 'soft cats')],
      all_(Object.entries(FOODS).map(([key, f]) => {
        const fans = f.fans.map(k => FAMILIES[k] ?? FISH[k].name).map((n, k) => k ? plain(n) : n), b = button(() => { if (take({ is: 'food', food: key })) hint('Tap the water to feed.'); refocus(`[data-kind=${key}]`); }, '', foodPicture(key), make('span', f.name), small(fans.length ? `Loved by ${listed(fans.map(plain))}` : 'Everyone eats them'));
        if (!TEST) b.append(small(cost(f.price)));
        b.dataset.kind = key; b.setAttribute('aria-pressed', holds('food') && tool.food === key); return b;
      }))];
  }
  const refocus = where => inner.querySelector(where)?.focus({ preventScroll: true }), hint = text => { hinted = text; tell(text); };
  // The first pinch is the meal: it is paid once and counts for every tank. After that a pinch is only for fun.
  function feed(p) {
    noise.play('feed'); const key = tool.food, f = FOODS[key], t = T(), all = here().filter(i => i.group === 'fish');
    if (!t.items.some(i => i.group === 'fish')) return tell('There are no fish to feed yet.');
    if (!due()) { scene.feed(key, f.heavy ? 1 : 4, p.x); return run(); }
    if (!TEST && t.bubbles < f.price) return tell(`${f.name} cost ${f.price}. You need ${plural(Math.ceil(f.price - t.bubbles), 'more bubble', 'more bubbles')}.`);
    if (!TEST) t.bubbles -= f.price;
    t.fed = Date.now(); t.meals++; R.bump('meals');
    for (const i of t.items) if (TEST || i.group === 'fish') i.grown += R.FEED_GROWTH * (i.group === 'fish' && R.loves(i.kind, key) ? 2 : 1);
    if (!paused) scene.feed(key, Math.min(60, Math.round(f.n(all.length))), p.x, 170);
    const fans = [...new Set(t.items.filter(i => i.group === 'fish' && R.loves(i.kind, key)).map(i => FAMILIES[FISH[i.kind].family]))];
    tell(`${f.name}: ${TEST ? 'everything grew one day' : `everyone grew ${R.FEED_GROWTH} extra hours`}${fans.length ? `, and ${fans.length > 3 ? `${fans.slice(0, 3).map(plain).join(', ')} and others` : listed(fans.map(plain))} twice that` : ''}.`);
    R.settle(); gain('feed'); reached('fan', g => t.items.some(i => i.group === 'fish' && FISH[i.kind].family === FISH[g.kind]?.family && R.loves(i.kind, key))); R.save(); if (open === 'feed') render(); else row(); run();
  }

  /* ----- goals ----- */
  function goalsTray() {
    const box = make('div', '', 'goals');
    for (const g of T().goals) { const d = make('div', '', g.done ? 'done' : ''); d.append(icon(g.done ? 'tick' : 'box'), make('b', A.GOALS[g.is].name(g)), small(g.done ? `Done, +${R.POINTS.goal} points. A new one comes tomorrow` : A.GOALS[g.is].need > 1 ? `${g.n} of ${A.GOALS[g.is].need}` : A.GOALS[g.is].how)); box.append(d); }
    const near_ = A.nearest(3).map(o => { const b = button(() => { chapter = 'trophies'; kind = null; go('book'); }, '', trophy(o.k, o.at, false), make('span', `${A.TROPHIES[o.k].name} ${A.ROMAN[o.at]}`), small(`${o.now.toLocaleString('en')} of ${o.to.toLocaleString('en')}`)); return b; });
    const one = make('div', '', 'goal-row'), side = make('div'); side.append(small('Trophies you are closest to'), strip(near_)); one.append(box, side); return [[make('b', 'Goals'), make('p', 'Each gives 10 points and never runs out of time.', 'soft cats')], one];
  }
  // at: which stage, from 0. A trophy that is not won yet is a grey shape.
  const trophy = (k, at, won) => picture(trophyShape(k, { metal: A.METALS[at], text: A.ROMAN[at], color: T().color }), { unknown: !won, w: 82, h: 84 });

  /* ----- care ----- */
  const trimmable = i => i.group === 'plant' && part(i) === 1 && Date.now() - i.cut > 3 * R.DAY;
  const state_ = (what, words, n) => { const w = R.word(words, n); return `${what} ${w.startsWith('needs') ? '' : 'is '}${w}`; };
  const pool = () => T().water[T().at];
  const SORTS = ['kind', 'age', 'mood', 'family'];
  const rank = i => i.carry ? 4 : F.eggsOf(i) ? 3 : F.ready(i) ? 2 : F.wayOf(i.kind) ? 1 : 0;
  function toolsTray() {
    const all = here(), head = tabs({ care: 'Tools', mine: 'Who lives here' }, toolTab, k => { toolTab = k; if (tool) putAway(false); });
    if (toolTab === 'mine') {
      const all = here().filter(i => i.group === 'fish'); if (!all.length) return [head, make('p', 'No animals live here yet. Press Shop to add some.', 'one')];
      const sort = button(() => { order = (order + 1) % SORTS.length; render(); top.querySelector('.sort').focus({ preventScroll: true }); }, 'flat sort', `Sorted by ${SORTS[order]}`), feel = i => R.happy(i) ? 'Happy' : FISH[i.kind].group === 1 ? 'Wants to be alone' : `Wants ${FISH[i.kind].group - R.company(i)} more`;
      if (order) { // one tile for every animal
        const fish = all.sort((a, b) => order === 1 ? a.born - b.born : order === 2 ? R.happy(a) - R.happy(b) || a.trust - b.trust : rank(b) - rank(a));
        const [some_, turn_] = pages('mine', fish, perTray(), render); return [[head, sort, ...turn_], paged(some_.map(i => { const b = button(() => choose(i, true), '', picture(today(i)), make('span', `${i.called || named(i)}${R.sexOf(i)}`), small(order === 1 ? `${years(i)} old` : order === 2 ? feel(i) : i.carry ? 'Expecting' : F.eggsOf(i) ? 'Has eggs' : F.ready(i) ? 'Ready to breed' : F.wayOf(i.kind) ? i.rest > Date.now() ? 'Resting' : 'Not ready yet' : 'Does not breed')); b.dataset.kind = i.kind; return b; }), colsTray())];
      }
      const kinds = [...new Set(all.map(i => i.kind))], some = kinds.map(k => all.filter(i => i.kind === k));
      const [some_, turn_] = pages('mine', some, perTray(), render); return [[head, sort, ...turn_], paged(some_.map(same => {
        const i = same[0];
        const b = button(() => { const at = same.findIndex(o => o.id === st.pick); choose(same[(at + 1) % same.length], true); }, '', picture(portrait(i.kind, i.special, 92, 70, 0, 1, i.sex)), make('span', `${spec(i).name}${same.length > 1 ? ` × ${same.length}` : ''}`), small(feel(i)));
        b.dataset.kind = i.kind; return b;
      }), colsTray())];
    }
    const q = pool(), up = SIZES[T().sizes[T().at] + 1], cuts = all.filter(trimmable), soon = 20 - (Date.now() - q.changed) / HOUR;
    const tile = (act, pic, name, text, ok = true, on = null) => { const b = can(button(act, '', icon(pic), make('span', name), small(text)), ok); b.dataset.tool = pic; if (on !== null) b.setAttribute('aria-pressed', on); return b; };
    const hold_ = (is, text) => () => { if (take({ is })) hint(text); refocus(`[data-tool=${is}]`); };
    const turn = (key, name, words) => { const l = make('label'), box = make('input'), w = make('span', name); box.type = 'checkbox'; box.checked = T()[key][T().at]; box.dataset.tool = key; box.onchange = () => { T()[key][T().at] = box.checked; R.save(); render(); top.querySelector(`[data-tool=${key}]`).focus({ preventScroll: true }); tell(words[box.checked ? 0 : 1]); }; l.append(box, w); return l; };
    const turns = make('div', '', 'checks'); turns.append(turn('breeding', 'Breeding', ['Breeding is on in this tank. Ready pairs start by themselves.', 'Breeding is off in this tank. Eggs that are there still hatch.']), turn('spread', 'Baby plants', ['Grown plants make a small one beside them about once a week, until the tank is full.', 'Plants in this tank stop making small ones.']));
    // What you hold comes first, then jobs that are done at once. Switches stand apart in their own row.
    return [[head, turns], all_([
      tile(() => careAll(), 'heart', 'Care for all', 'Water, glass and plants'),
      tile(hold_('sponge', q.a < 26 ? 'The glass is clean already.' : 'Drag over the green patches.'), 'sponge', 'Sponge', `${state_('Glass', R.GLASS, q.a)}`, true, holds('sponge')),
      tile(hold_('cut', cuts.length ? 'Tap a marked plant to trim it.' : 'No plant is ready yet. Grown plants can be trimmed every 3 days.'), 'cut', 'Scissors', cuts.length ? `${plural(cuts.length, 'plant')} ready` : 'Nothing to trim', true, holds('cut')),
      ...holds('cut') && cuts.length > 1 ? [tile(() => { trim(cuts); }, 'cut', `Trim all ${cuts.length}`, 'In this tank')] : [],
      tile(hold_('hand', 'Hold it on the water and move slowly. Fish come and follow. Arrow keys work too.'), 'hand', 'Calling hand', 'Fish follow it', true, holds('hand')),
      tile(() => freshen(), 'care', 'Change water', soon > 0 && !TEST ? `Again in ${wait(soon)}` : `${state_('Water', R.WATER, q.w)}`, soon <= 0 || TEST),
      tile(() => { scene.air(scene.W * (.2 + Math.random() * .6)); run(); reached('stone'); tell('Bubbles are rising from the floor. Playful fish swim through them.'); }, 'bubble', 'Bubble stone', 'For playing'),
      tile(() => cinema(true), 'film', 'Cinema', 'The camera follows them'),
      tile(() => photo(), 'photo', 'Take a photo', 'Saves a picture'),
      up ? tile(() => enlarge(), 'grow', unlocked(up) ? `Grow to ${up.litres} litres` : `${size().litres} litre tank`, unlocked(up) ? `${R.used()} of ${size().litres} L used${TEST ? '' : `, ${up.price.toLocaleString('en')}`}` : `Bigger at level ${up.level}`, unlocked(up) && (TEST || T().bubbles >= up.price)) : tile(() => tell(`This is the largest tank. ${R.used()} of ${size().litres} litres are used.`), 'grow', '450 litre tank', `${R.used()} L used`),
    ], 'tools')];
  }
  function freshen() {
    const q = pool();
    if (scene.busy) return;
    if (!TEST && Date.now() - q.changed < 20 * HOUR) return tell('Once a day is enough. Fish like steady water.');
    q.changed = Date.now(); q.w = Math.max(0, q.w - 40); if (!paused) scene.change(); noise.play('water');
    cared(); R.save(); render(); run(); tell(`Fresh water is in. ${state_('The water', R.WATER, q.w)} now.${here().some(i => FISH[i.kind]?.family === 'cory') ? ' It feels like rain to the corydoras, so they dance.' : ''}`);
  }
  // Everything this tank needs in one tap: fresh water, clean glass and trimmed plants.
  function careAll() {
    const q = pool(), cuts = here().filter(trimmable), did = [];
    if ((TEST || Date.now() - q.changed >= 20 * HOUR) && !scene.busy && q.w >= 5) { freshen(); did.push('fresh water'); }
    if (q.a >= 26) { cleaned(); did.push('clean glass'); }
    if (cuts.length) { trim(cuts); did.push(`${plural(cuts.length, 'trimmed plant')}`); }
    refocus('[data-tool=heart]'); tell(did.length ? `All done: ${listed(did)}.` : 'This tank needs nothing right now.');
  }
  function cared() { R.bump('care'); gain('care'); reached('care'); }
  function cleaned() { pool().a = 0; scene.wipedAll(); tool = null; cared(); R.save(); render(); run(); tell('The glass is clean again.'); }
  function trim(some) {
    const t = T(), got = {}; noise.play('cut');
    for (const i of some) { i.cut = Date.now(); i.grown = GROUPS.plant.hours * .72; i.done = true; t.cuttings[i.kind] = (t.cuttings[i.kind] ?? 0) + 1; got[i.kind] = 1; }
    if (st.mark) st.mark = new Set(here().filter(trimmable).map(i => i.id));
    gain('care'); reached('care'); R.save(); render(); run(); const names = Object.keys(got).map(k => plain(R.PLANTS[k].name));
    tell(`Trimmed. You got ${plural(some.length, 'cutting')}${names.length < 4 ? ` of ${listed(names)}` : ''} to plant for free, in your backpack.`);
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
    fish: ['Fish', 'fish', () => byLevel(FISH).filter(k => !SHELLED.has(FISH[k].family))], shrimp: ['Shrimp and snails', 'fish', () => byLevel(FISH).filter(k => SHELLED.has(FISH[k].family))],
    plant: ['Plants', 'plant', () => byLevel(R.PLANTS).filter(k => !FLOATS.has(k) && !BACK.has(k))], back: ['Tall plants', 'plant', () => byLevel(R.PLANTS).filter(k => BACK.has(k))], float: ['Floating', 'plant', () => byLevel(R.PLANTS).filter(k => FLOATS.has(k))],
    rock: ['Decor', 'rock', () => byLevel(R.DECOR)], theme: ['Themes', 'theme', () => byLevel(R.THEMES)], floor: ['Floors', 'floor', () => byLevel(R.FLOORS)], light: ['Lights', 'light', () => byLevel(R.LIGHTS)], scene: ['Backdrops', 'scene', () => byLevel(R.SCENES)],
  };
  const LOOKING = new Set(['theme', 'floor', 'light', 'scene']);
  // A theme, floor, ground, light or backdrop: one tap uses it.
  function lookTile(group, k) {
    const s = kindsOf(group)[k];
    const on = group === 'scene' ? T().scenes[T().at] === k : R.lookOf()[group] === k, mine = group === 'scene' || R.owns(group, k), b = button(() => { dress(group, k); refocus(`[data-kind=${k}]`); }, '', lookPicture(group, k), make('span', s.name), small(on ? 'In this tank' : mine ? s.about ?? '' : s.theme ? `Comes with ${R.THEMES[s.theme].name}` : cost(s.price)));
    b.dataset.kind = k; b.setAttribute('aria-pressed', on); return b;
  }
  function shopTray() {
    const [, group, kinds] = SHOP[cat], look = LOOKING.has(group), open_ = (g, k) => unlocked(kindsOf(g)[k]), list = kinds(), all = [...list.filter(k => open_(group, k)).map(k => [group, k]), ...cat === 'floor' ? byLevel(R.GROUNDS).filter(k => open_('ground', k)).map(k => ['ground', k]) : [], ...list.filter(k => !open_(group, k)).slice(0, 3).map(k => [group, k, true])];
    const [some, turn_] = pages(cat, all, perTray(look), render), tiles = some.map(([g, k, shut_]) => {
      const s = kindsOf(g)[k];
      if (shut_) return can(button(() => tell(`This opens at level ${s.level}. You are at level ${level()}.`), '', look ? Object.assign(lookPicture(g, k), { className: 'look locked' }) : picture(thumb(g, k), { unknown: true }), make('span', `Level ${s.level}`)), false);
      if (look) return lookTile(g, k);
      const on = item?.kind === k && item.from === 'shop', b = button(() => pickUp({ group: g, kind: k, shape: 0, size: 2, from: 'shop' }, `[data-kind=${k}]`), '', picture(thumb(g, k, 94, 70, on ? item.shape : 1)), make('span', s.name)); b.setAttribute('aria-pressed', on);
      if (g === 'fish' && !R.bigEnough(k)) b.append(small(`Needs ${s.minTank} litres`)); else if (!TEST) b.append(small(cost(s.price)));
      b.dataset.kind = k; return b;
    });
    return [[tabs(Object.fromEntries(Object.entries(SHOP).map(([k, [n]]) => [k, n])), cat, k => { cat = k; if (item) putAway(false); }), ...look ? [] : [roomFor(group)], ...turn_], ...heldLine(), paged(tiles, colsTray(look), look)];
  }
  // Themes, floors and lights are paid once. A theme sets the water, floor, light and backdrop together.
  function dress(group, k) {
    const t = T(), look = R.lookOf(), s = kindsOf(group)[k];
    if (group === 'scene') t.scenes[t.at] = k;
    else {
      if (!R.owns(group, k)) {
        if (s.theme) return tell(`${s.name} comes with the ${R.THEMES[s.theme].name.toLowerCase()} theme.`);
        const short = Math.ceil(s.price - t.bubbles); if (short > 0) return tell(`${s.name} costs ${s.price}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
        t.bubbles -= s.price; t.owned.push(`${group}/${k}`);
      }
      if (group === 'theme') { Object.assign(look, { theme: k, floor: s.floor, light: s.light }); if (unlocked(R.SCENES[s.scene])) t.scenes[t.at] = s.scene; } else look[group] = k;
      if (group === 'light') R.switchLamp(true); // what you choose is what you see
      const fits = [...new Set(here().filter(i => i.group === 'fish' && (group === 'theme' ? R.atHome(i) : group === 'floor' && R.likesFloor(i))).map(i => FAMILIES[FISH[i.kind].family]))].slice(0, 3).map(plain);
      tell(group === 'light' ? `${s.name}. ${s.about}. The lamp is on, and its button switches it off.` : `${s.name}. ${s.about}.${fits.length ? ` Your ${listed(fits)} feel at home and make 10% more bubbles.` : ''}`);
    }
    check(); R.save(); render(); run();
  }
  const kindsOf = group => group === 'scene' ? R.SCENES : R.LOOKS[group] ?? GROUPS[group].kinds;
  // A small empty tank in that look. Floors show only the floor, and lights the evening.
  const looked = new Map();
  function lookPicture(group, k) {
    const t = T(), at = t.at, key = `${group}/${k}/${t.color}/${group !== 'floor' ? JSON.stringify(t.looks[at]) + (group === 'light' ? t.scenes[at] : '') : ''}`;
    if (!looked.has(key)) {
      const el = make('canvas'), kept = [t.eggs, t.items, t.scenes[at], t.looks[at], t.sizes[at], t.hour, t.lamp], th = R.THEMES[k];
      t.eggs = []; t.items = []; t.sizes[at] = 0; t.lamp = null; t.hour = group === 'light' ? 20 : 12;
      if (group === 'scene') t.scenes[at] = k; else if (group === 'theme') { t.looks[at] = { ...t.looks[at], theme: k, floor: th.floor, light: 'sun' }; t.scenes[at] = th.scene; } else t.looks[at] = { ...t.looks[at], [group]: k };
      try { scene.mini(at, el); } finally { [t.eggs, t.items, t.scenes[at], t.looks[at], t.sizes[at], t.hour, t.lamp] = kept; }
      if (looked.size > 60) looked.clear();
      looked.set(key, el);
    }
    const from = looked.get(key), out = make('canvas'), floor = group === 'floor'; out.width = floor ? 96 : 188; out.height = floor ? 54 : 106; out.className = 'look'; out.setAttribute('aria-hidden', 'true');
    out.getContext('2d').drawImage(from, ...floor ? [150, from.height - 54, 96, 54] : [47, 12, 376, 212], 0, 0, out.width, out.height);
    return out;
  }

  /* ----- the backpack ----- */
  // Plants and decor taken out of a tank wait here with their shape, size, growth and moss.
  function bagTray() {
    const t = T(), [some, turn_] = pages('bag', [...new Set(t.bag.map(i => i.kind)), ...Object.entries(t.cuttings)], perTray(), render), tiles = [], kinds = some.filter(k => typeof k === 'string'), cuts = some.filter(k => typeof k !== 'string');
    for (const k of kinds) { const all = t.bag.filter(i => i.kind === k), i = all[0], b = button(() => { if (item?.ref?.kind === k) return putAway(); pull(k); hint(`Tap the tank to place it.`); refocus(`[data-kind=${k}]`); }, '', picture(thumb(i.group, k, 94, 70, i.shape)), make('span', spec(i).name), small(`${all.length} here`)); b.dataset.kind = k; b.setAttribute('aria-pressed', item?.ref?.kind === k); tiles.push(b); }
    for (const [k, n] of cuts) { const b = button(() => pickUp({ group: 'plant', kind: k, shape: 0, size: 2, from: 'cut' }, `[data-kind=cut-${k}]`), '', picture(thumb('plant', k)), make('span', spec({ group: 'plant', kind: k }).name), small(plural(n, 'cutting'))); b.dataset.kind = `cut-${k}`; b.setAttribute('aria-pressed', item?.from === 'cut' && item.kind === k); tiles.push(b); }
    return [[make('b', 'Backpack'), make('p', tiles.length ? 'Pick something, then tap the tank to place it. It is free, in any tank.' : 'Empty. Select a plant or a piece of decor and press the backpack beside it to keep it here.', 'soft cats'), ...turn_], ...heldLine(), paged(tiles, colsTray())];
  }
  function pull(k, show = true) { const ref = T().bag.find(i => i.kind === k); if (!ref) return; putAway(false); item = { group: ref.group, kind: k, shape: ref.shape, size: ref.size, from: 'bag', ref }; if (show) { render(); run(); } }
  const worth = i => i.own ? Math.max(1, Math.floor(spec(i).price / 10)) : spec(i).price; // plants grown from your own cuttings are worth a tenth
  function sell() {
    const t = T(), { ref } = item, at = t.bag.indexOf(ref), paid = TEST ? 0 : worth(ref); if (at < 0) return;
    t.bag.splice(at, 1); t.bubbles += paid; item = null; R.save(); render();
    tell(`${spec(ref).name} sold${TEST ? '' : ` for ${plural(paid, 'bubble')}`}.`, true); removed = () => { t.bag.splice(at, 0, ref); t.bubbles -= paid; return `${spec(ref).name} is back in your backpack.`; }; undo.focus({ preventScroll: true });
  }
  function stash(i, e) {
    if (T().eggs.some(o => o.on === i.id)) return tell('There are eggs on it. Wait until they hatch.');
    const t = T(), at = t.items.indexOf(i), kept = { group: i.group, kind: i.kind, size: i.size, shape: i.shape, grown: i.grown, cut: i.cut ?? 0, done: i.done === true, ...i.own && { own: true } };
    t.items.splice(at, 1); t.bag.unshift(kept); if (st.pick === i.id) st.pick = null; if (open === 'pick') { open = before; before = null; } R.save(); render(); run();
    tell(`${spec(i).name} is in your backpack.`, true); removed = () => { t.bag.splice(t.bag.indexOf(kept), 1); t.items.splice(at, 0, i); return `${spec(i).name} is back in the tank.`; }; if (!e.detail) undo.focus({ preventScroll: true });
  }

  // How full this tank is, in litres for animals and in pieces for the rest.
  function roomFor(group) {
    const fish = group === 'fish', now = fish ? R.used() : count(group), most = fish ? size().litres : size()[group], el = make('p', '', 'room soft'), meter = make('span', '', 'level'), fill = make('i');
    meter.setAttribute('aria-hidden', 'true'); fill.style.width = `${Math.min(100, now / most * 100)}%`; meter.append(fill); el.append(meter, `${now} of ${most} ${fish ? 'litres' : group === 'plant' ? 'plants' : 'pieces'}`); return el;
  }

  // Taking something from the shop or the backpack works like taking food: it is in the hand, and each tap on the tank places one.
  function pickUp(it, tile) {
    const same = item?.kind === it.kind && item.from === it.from; putAway(false); if (same) { render(); run(); return refocus(tile); }
    item = it; render(); run(); refocus(tile); const s = kindsOf(it.group)[it.kind];
    hint(it.group === 'fish' && !R.fits('fish', it.kind) ? full('fish', it.kind) : it.group === 'fish' ? `Tap the water to add one${TEST ? '' : ` for ${cost(s.price)}`}.` : `Tap the tank to place it${TEST || it.from !== 'shop' ? '' : `, ${cost(s.price)} each`}.`);
  }
  // All six shapes side by side: tap one to use it.
  function shapes(o, use) {
    const box = make('div', '', 'shapes'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Shape');
    for (let n = 0; n < SHAPES; n++) { const b = label(button(() => use(n), '', picture(thumb(o.group, o.kind, 62, 48, n), { w: 62, h: 48 })), `Shape ${n + 1} of ${SHAPES}`); b.setAttribute('aria-pressed', n === o.shape); box.append(b); } return box;
  }
  // One line about what is held. Add does the same as a tap, for keys and screen readers.
  function heldLine() {
    if (!item) return [];
    const { group, kind: k } = item, s = kindsOf(group)[k], free = item.from !== 'shop', box = make('div', '', 'held'), acts = make('div', '', 'acts');
    if (group === 'fish') box.append(make('p', `${s.group === 1 ? 'Wants to be the only one of its kind' : `Happy in a group of ${s.group}`}. Takes ${plural(s.room, 'litre')}${s.minTank > 60 ? `, in a tank of ${s.minTank} litres or more` : ''}. ${s.size}.`));
    else {
      const sized = d => () => { resize(d); inner.querySelector(`[data-go="${d}"]`)?.focus({ preventScroll: true }); }, b = (d, name, words, ok) => { const el = can(label(button(sized(d), 'flat', icon(name)), words), ok); el.dataset.go = d; return el; }, pick = make('div', '', 'pickers');
      pick.append(b(-1, 'minus', 'Smaller', item.size > 0), Object.assign(make('span', NAMES[item.size]), { role: 'status' }), b(1, 'plus', 'Larger', item.size < 4));
      box.append(shapes(item, n => { reshape(n); inner.querySelectorAll('.shapes button')[n]?.focus({ preventScroll: true }); }), pick);
    }
    const add = can(button(() => buy(), 'flat add', icon('plus'), free ? 'Place one' : 'Add one'), TEST || free || T().bubbles >= s.price); acts.append(add);
    if (item.from === 'bag') acts.append(button(() => sell(), 'flat', TEST ? 'Sell' : `Sell, +${worth(item.ref).toLocaleString('en')}`));
    if (group === 'fish') acts.append(button(() => read(k), 'flat', icon('book'), 'Facts'));
    box.append(acts); return [box];
  }
  // The same for what is in the hand and for the piece that is selected. The mouse wheel over the tank also changes the size.
  function altered(act) { const o = item && item.group !== 'fish' ? item : chosen(); if (!o || o.group === 'fish') return false; act(o); if (o === item) { render(); aim(); } else { R.save(); beside(); } run(); return true; }
  const resize = d => altered(o => { o.size = Math.max(0, Math.min(SCALES.length - 1, o.size + d)); }), reshape = n => altered(o => { o.shape = (n ?? o.shape + 1) % SHAPES; });
  const place = (i, x, y) => { i.x = Math.min(.97, Math.max(.03, x)); i.y = Math.round(Math.min(13, Math.max(1, y))); };
  // The see-through copy that follows the mouse.
  let aimed = null;
  function aim(p = aimed) {
    aimed = p; st.ghost = null;
    if (!item || !p) return;
    if (item.group === 'fish') { const s = fishShape(item.kind, fishLong(item.kind) * (.36 + .64 * R.BOUGHT.fish), 0, R.tank.color, 0, R.BOUGHT.fish < BABY ? 3 : 0); st.ghost = { shape: s, x: p.x - s.w / 2, y: Math.max(TOP + 4, p.y - s.h / 2) }; if (paused) scene.draw(); return; }
    const base = scene.foot(p.x / scene.W, scene.deepAt(p.x, p.y));
    const s = drawn(item.group, item.kind, { shape: item.shape, size: item.size, room: Math.round(base) - TOP - 1, ...item.group === 'plant' && { grow: item.ref ? part({ ...item.ref, group: 'plant' }) : TEST ? 1 : item.from === 'shop' ? R.BOUGHT.plant : 0 } });
    st.ghost = { shape: s, x: p.x - s.w / 2, y: FLOATS.has(item.kind) ? TOP - s.line + 2 : Math.round(base) - s.h + 3 };
    if (paused) scene.draw();
  }
  const full = (g, k) => `${g !== 'fish' ? `This tank has room for ${size()[g]} ${GROUPS[g].many}. ` : !R.bigEnough(k) ? `${FISH[k].name} needs a tank of ${FISH[k].minTank} litres or more, and this one holds ${size().litres}. ` : count('fish') >= R.MOST ? `${R.MOST} animals is the most for one tank. ` : `Not enough room: it needs ${plural(FISH[k].room, 'litre')}, and ${Math.max(0, size().litres - R.used())} are free. `}${T().sizes[T().at] < SIZES.length - 1 ? 'You can make the tank bigger under Tools.' : 'Try another tank.'}`;
  // The shop sells the sex that is missing, so a pair takes two fish and not luck.
  const partner = k => { const same = here().filter(i => R.stock(i.kind) === R.stock(k) && i.group === 'fish'), girls = same.filter(i => i.sex).length; return girls * 2 < same.length ? 1 : girls * 2 > same.length ? 0 : Math.random() < .5 ? 1 : 0; };
  // Every new fish goes through here, bought or not. The first of each look pays a bonus.
  function welcome(k, look, grown, wild = false) {
    const [i, isNew] = R.join(k, look, { grown, born: Date.now() - (wild ? R.YEAR * .4 : 0), ...wild && { wild: true }, sex: partner(k) }); check();
    return [i, isNew ? ` New in your book: +${R.NEW_KIND} bubbles.` : ''];
  }
  function buy(at) {
    const { group, kind: k, size: z, shape, from, ref } = item, s = kindsOf(group)[k], t = T(), free = from !== 'shop', short = TEST || free ? 0 : Math.ceil(s.price - t.bubbles);
    if (!R.fits(group, k)) return tell(full(group, k));
    if (short > 0) return tell(`${s.name} costs ${s.price.toLocaleString('en')}. You need ${plural(short, 'more bubble', 'more bubbles')}.`);
    if (from === 'cut') { if (!--t.cuttings[k]) delete t.cuttings[k]; } else if (from === 'bag') t.bag.splice(t.bag.indexOf(ref), 1); else if (!TEST) t.bubbles -= s.price;
    noise.play('drop'); if (group === 'fish') {
      const look = R.randomLook(k), [i, bonus] = welcome(k, look, GROUPS.fish.hours * R.BOUGHT.fish); if (at) scene.drop(i, at);
      tell(`${look ? `Lucky, a special look: ${named(i)}. It makes double bubbles.` : `${s.name}: a ${TRAITS[i.trait][0]} young ${i.sex ? 'female' : 'male'} moved in.`}${bonus}`);
    } else {
      const i = { grown: TEST ? GROUPS[group].hours : from === 'shop' && group === 'plant' ? GROUPS.plant.hours * R.BOUGHT.plant : 0, cut: 0, ...ref, id: t.next++, tank: t.at, group, kind: k, x: .5, y: BACK.has(k) ? 2 : 6, size: z, shape, ...from === 'cut' && { own: true } }, others = here().filter(o => o.group !== 'fish');
      const gap = x => Math.min(1, ...others.map(o => Math.abs(o.x - x)));
      // Where it was tapped, or the emptiest of a few random spots.
      if (at) place(i, at.x / scene.W, scene.deepAt(at.x, at.y)); else place(i, Array.from({ length: 12 }, () => .06 + Math.random() * .88).sort((a, b) => gap(b) - gap(a))[0], BACK.has(k) ? 1 + Math.random() * 3 : 4 + Math.random() * 8);
      t.items.push(i); t.placed[k] = 1; tell(`${s.name} ${free ? 'placed' : 'added'}. ${FLOATS.has(k) ? 'Drag it along the surface' : 'Drag it to move it'}.`);
      // The next one of the same kind is ready at once. Otherwise the hand is empty again.
      if (from === 'bag') { if (t.bag.some(o => o.kind === k)) pull(k, false); else item = null; } else if (from === 'cut' && !t.cuttings[k]) item = null;
    }
    check(); R.save(); const had = inner.contains(document.activeElement); render(); if (had) (inner.querySelector('.add') ?? top.querySelector('button'))?.focus({ preventScroll: true }); run();
  }

  /* ----- what is selected ----- */
  const chosen = () => here().find(i => i.id === st.pick);
  // Animals open their card. A plant or piece gets its buttons right beside it, and the card only on request.
  function choose(i, show = false) {
    if (page) go(null);
    if (tool || item) putAway(false);
    st.pick = i.id;
    if (i.group === 'fish') { if (open !== 'pick') before = open; open = 'pick'; } else if (open === 'pick') { open = before; before = null; }
    render(); run();
    if (show && frame.scrollWidth > frame.clientWidth + 1 && !(T().zoom && i.group === 'fish')) { const x = i.group === 'fish' ? scene.fishAt(i).x / scene.W : i.x; frame.scrollTo({ left: x * frame.scrollWidth - frame.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
    if (show && i.group !== 'fish') near.querySelector('button')?.focus({ preventScroll: true });
  }
  const drop = () => { st.pick = null; render(); run(); };
  let beside_ = '', shaping = false, shapedFor = 0; // shaping: the six shapes are shown under the buttons
  function beside() {
    const i = chosen(), on = i && i.group !== 'fish' && !page && !st.held && !item && !tool;
    near.hidden = !on; if (!on) { beside_ = ''; return; }
    if (i.id !== shapedFor) shaping = false; shapedFor = i.id; const key = `${i.id}/${i.size}/${i.shape}/${shaping}/${i.y >= 6}/${trimmable(i)}`;
    if (key !== beside_) {
      const change = act => () => { const o = chosen(); if (!o) return; const n = [...near.children].indexOf(document.activeElement); act(o); R.save(); beside(); near.children[Math.max(0, n)]?.focus({ preventScroll: true }); run(); }, b = (name, words, act, ok = true) => can(label(button(act, 'flat', icon(name), make('span', { minus: 'Smaller', plus: 'Larger', shape: 'Shape', behind: 'Behind', front: 'Front', cut: 'Trim', bag: 'Pack', more: 'Info' }[name])), words), ok);
      beside_ = key;
      near.setAttribute('aria-label', `${named(i)}: change it, or move it with the arrow keys`);
      near.replaceChildren(b('minus', 'Smaller', change(o => { o.size = Math.max(0, o.size - 1); }), i.size > 0), b('plus', 'Larger', change(o => { o.size = Math.min(SCALES.length - 1, o.size + 1); }), i.size < SCALES.length - 1), b('shape', 'Choose a shape', () => { shaping = !shaping; beside(); near.children[2].focus({ preventScroll: true }); }),
        ...FLOATS.has(i.kind) ? [] : [b(i.y >= 6 ? 'behind' : 'front', i.y >= 6 ? 'Put it behind the fish' : 'Put it in front of the fish', change(o => { o.y = o.y >= 6 ? 2 : 10; }))], ...trimmable(i) ? [b('cut', 'Trim it and get a free cutting', () => { trim([chosen()]); })] : [],
        b('bag', 'Put it in your backpack', e => stash(chosen(), e)), b('more', 'More about it', () => { before = open; open = 'pick'; render(); top.querySelector('button')?.focus({ preventScroll: true }); }));
      near.children[2].setAttribute('aria-expanded', shaping);
      if (shaping) near.append(shapes(i, n => { reshape(n); near.querySelectorAll('.shapes button')[n]?.focus({ preventScroll: true }); }));
    }
    // Above the piece where there is room, otherwise below its top.
    const z = view.clientWidth / scene.W, box = scene.box(i), wide = near.offsetWidth, x = view.offsetLeft - frame.scrollLeft + (box.x + box.w / 2) * z - wide / 2, y = view.offsetTop + box.y * z - near.offsetHeight - 8;
    near.style.left = `${Math.max(4, Math.min(frame.clientWidth - wide - 4, x))}px`; near.style.top = `${Math.max(4, y)}px`;
  }
  frame.addEventListener('scroll', () => { aimLens(); if (!near.hidden) beside(); tip.hidden = true; });
  const hearts = i => `${'♥'.repeat(Math.floor(i.trust / 3))}${'♡'.repeat(4 - Math.floor(i.trust / 3))}`;
  // What an animal wants next, in a few words.
  const needs = i => `${R.happy(i) ? 'Happy' : FISH[i.kind].group === 1 ? 'Wants to be the only one of its kind' : `Wants ${FISH[i.kind].group - R.company(i)} more of its kind`}${R.mood() ? ', and cleaner water' : ''}${R.atHome(i) ? '. At home in this theme' : ''}`;
  // How its family is doing: one line, and the checklist while something is still missing.
  function family(i) {
    const box = make('div', '', 'family'), now = F.status(i), ways = F.wayOf(i.kind);
    box.append(make('b', 'Family'));
    if (now) box.append(make('p', now)); if (!ways || i.carry || F.eggsOf(i)) return box;
    const list = make('ul'), all = F.needs(i.kind, i.tank); if (all.every(n => n[1])) return box; for (const [text, ok] of all) { const li = make('li', '', ok ? 'done' : ''); li.append(icon(ok ? 'tick' : 'box'), make('span', text)); li.setAttribute('aria-label', `${text}: ${ok ? 'yes' : 'not yet'}`); list.append(li); } box.append(list); return box;
  }
  function pickTray() {
    const i = chosen(), one = make('div', '', 'one'), text = make('div'), acts = make('div', '', 'acts');
    if (!i) { open = before; before = null; return open ? TRAYS[open]() : ['', '']; }
    const change = act => () => { const o = chosen(); if (!o) return; act(o); R.save(); const at = [...acts.children].indexOf(document.activeElement); render(); tray.querySelector('.acts').children[at]?.focus({ preventScroll: true }); run(); };
    const tool_ = (name, words, act, more) => label(button(act, 'flat', icon(name), ...more ? [more] : []), words);
    if (i.group === 'fish') {
      const grown = part(i) === 1, same = here().filter(o => o.kind === i.kind && part(o) === 1), name = make('input', '', 'name-it'), fav = R.favorites(i), s = FISH[i.kind];
      name.value = i.called ?? ''; name.placeholder = 'Give it a name'; name.maxLength = 16; name.setAttribute('aria-label', 'Its name'); name.onchange = () => { i.called = name.value.trim(); if (!i.called) delete i.called; R.save(); }; name.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') name.blur(); };
      const doing = make('p'); doing.id = 'aqua-doing';
      text.append(doing, make('p', `${needs(i)}.`), make('p', `${R.age(i) * 365 < 1 ? 'New today' : `${years(i)} old`}, ${grown ? R.old(i) ? 'an old fish' : 'grown' : `${Math.floor(part(i) * 100)}% grown`}. Makes about ${plural(Math.round(R.makes(i) * 24), 'bubble')} a day.`, 'soft'), make('p', fav.length ? `Loves the ${listed([...new Set(fav.map(o => plain(spec(o).name)))])} here.` : `Would love ${listed(s.loves.map(n => plain((R.PLANTS[n] ?? R.DECOR[n]).name)))}.`, 'soft'));
      one.append(picture(today(i, 120, 90, i.carry ? 1 : 0), { w: 120, h: 92 }), text, family(i));
      acts.append(tool_('next', 'Next animal', () => { const looks = new Set(), stops = here().filter(o => o.group === 'fish' && !looks.has(named(o)) && looks.add(named(o))); choose(stops[(stops.findIndex(o => named(o) === named(i)) + 1) % stops.length], true); tray.querySelector('.acts').children[0].focus({ preventScroll: true }); }, 'Next'), tool_('book', 'Facts', () => read(i.kind), 'Facts')); const zoom = tool_('grow', T().zoom ? 'Show the whole tank' : 'Move in on it', () => { T().zoom = !T().zoom; R.save(); const at = [...acts.children].indexOf(zoom); render(); tray.querySelector('.acts').children[at]?.focus({ preventScroll: true }); run(); }, 'Zoom'); zoom.setAttribute('aria-pressed', T().zoom); acts.append(zoom);
      if (TEST) acts.append(tool_('mood', `Personality: ${TRAITS[i.trait][0]}. Try the next one`, change(o => { o.trait = (o.trait + 1) % TRAITS.length; scene.fishAt(o).gx = 0; }), 'Mood'));
      if (R.opened() > 1) acts.append(tool_('move', 'Move to another tank', () => { moving = i; go('shelf'); }, 'Move'));
      if (grown) acts.append(tool_('river', `Release it into the river for ${plural(reward(i), 'bubble')}`, e => release([i], e), `Release, +${reward(i)}`)); else acts.append(tool_('back', TEST ? 'Remove it' : i.wild || i.bred ? 'Let it go' : `Give it back for ${plural(s.price, 'bubble')}`, e => remove(i, e), i.wild || i.bred ? 'Let go' : 'Give back'));
      if (grown && same.length > 1) acts.append(button(e => release(same, e), 'flat', `All ${same.length}, +${same.reduce((sum, o) => sum + reward(o), 0)}`));
      const trust = make('span', hearts(i), 'soft trust'); label(trust, `Trust: ${Math.floor(i.trust / 3)} of 4 hearts. Let it follow your finger to grow it`); trust.setAttribute('role', 'img');
      setTimeout(watch);
      const both = R.BOTH.has(i.kind), sex = make('span', both ? '♀♂' : i.sex ? '♀' : '♂', 'sex'); label(sex, both ? 'Both male and female' : i.sex ? 'Female' : 'Male'); sex.setAttribute('role', 'img');
      return [[make('b', named(i)), sex, name, trust, acts], one];
    }
    one.append(picture(drawn(i.group, i.kind, { shape: i.shape, size: i.size, moss: part(i), grow: part(i), room: 120 }), { w: 140, h: 96 }), text);
    const fans = Object.values(FISH).filter(f => f.loves.includes(plantOf(i.kind))).slice(0, 4).map(f => plain(f.name));
    text.append(make('p', `${NAMES[i.size]}, ${i.group === 'plant' ? part(i) === 1 ? 'fully grown' : `${Math.floor(part(i) * 100)}% grown` : part(i) < .05 ? 'clean' : part(i) < 1 ? 'getting mossy' : 'covered in moss'}.`), make('p', `${fans.length ? `Loved by ${listed(fans)}. ` : ''}Drag it to move it.`, 'soft'), ...i.group === 'plant' ? [make('p', part(i) < .5 ? 'It is too young to give off oxygen.' : `It gives off oxygen in the light. The plants in this tank make about ${R.air() < 1 ? 'one bubble every ' + (R.air() < .3 ? 'few hours' : 'hour or two') : `${R.air().toFixed(1).replace('.0', '')} bubbles an hour`} together.`, 'soft')] : []);
    if (R.opened() > 1) acts.append(tool_('move', 'Move to another tank', () => { moving = i; go('shelf'); }, 'Move'));
    acts.append(tool_('bag', 'Put it in your backpack', e => stash(i, e), 'Backpack'));
    one.append(acts); return [[make('b', named(i)), make('span', '', 'cats')], one];
  }
  function watch() { const i = open === 'pick' && chosen(), el = i && i.group === 'fish' && $('#aqua-doing'); if (el) { const text = `${upper(TRAITS[i.trait][0])}, ${paused ? 'paused' : scene.fishAt(i).doing || 'looking around'}`; if (el.textContent !== text) el.textContent = text; } }
  // Dragging has a keyboard twin: arrow keys move the selected plant or piece.
  tray.onkeydown = near.onkeydown = e => { const i = chosen(), by = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by || !i || i.group === 'fish') return; e.preventDefault(); place(i, i.x + by[0], i.y + by[1]); R.save(); run(); beside(); };
  function remove(i, e) {
    const t = T(), at = t.items.indexOf(i), paid = TEST || i.wild || i.bred ? 0 : spec(i).price;
    t.items.splice(at, 1); scene.forget(i.id); t.bubbles += paid;
    gone([{ i, at }], paid, {}, `${i.called || named(i)} is gone.${!paid ? '' : ` You got ${plural(paid, 'bubble')} back.`}`, e);
  }
  // Grown animals go to the river. The first of a kind also pays its price.
  function release(some, e) {
    const out = [], river = {}, t = T(); noise.play('splash');
    let paid = 0, bonus = 0;
    for (const i of some) {
      out.push({ i, at: t.items.indexOf(i) }); t.items.splice(t.items.indexOf(i), 1);
      if (!paused) scene.leave(i);
      scene.forget(i.id); paid += reward(i);
      if (!t.river[i.kind]) bonus += FISH[i.kind].price;
      t.river[i.kind] = (t.river[i.kind] ?? 0) + 1; river[i.kind] = (river[i.kind] ?? 0) + 1;
    }
    t.bubbles += paid + bonus;
    gone(out, paid + bonus, river, `${some.length > 1 ? `${some.length} animals swam` : `${some[0].called || named(some[0])} swam`} off into the river: +${plural(paid, 'bubble')}${bonus ? `, and ${bonus.toLocaleString('en')} for the first of its kind` : ''}.`, e);
  }
  function gone(out, paid, river, text, e) {
    st.pick = null; open = before; before = null; R.save(); render(); run(); tell(text, true); if (e.detail) win.focus({ preventScroll: true }); else undo.focus();
    removed = () => {
      const t = T();
      for (const { i, at } of out.toReversed()) t.items.splice(at, 0, i);
      for (const [k, n] of Object.entries(river)) if (!(t.river[k] -= n)) delete t.river[k];
      scene.stay(); t.bubbles = Math.max(0, t.bubbles - paid); return out.length > 1 ? `${out.length} animals are back.` : `${out[0].i.called || named(out[0].i)} is back.`;
    };
    check();
  }
  undo.onclick = () => { if (!removed) return; const text = removed(); R.save(); render(); run(); tell(text); main.children[1].focus({ preventScroll: true }); };

  /* ----- visitors ----- */
  let called = '';
  function visit() {
    const v = R.visitor(), key = v ? `${v.kind}${v.special}${v.rare ? 'r' : ''}` : '';
    call.hidden = !v;
    if (key === called) return;
    called = key; scene.forget(-1); scene.forget(-2);
    if (v) $('#aqua-caller').textContent = v.rare ? `A rare visitor: ${R.nameOf(v.kind, v.special)}. It stays until ${String(R.rareToday().hour + 1).padStart(2, '0')}:00.` : `A wild visitor: ${R.nameOf(v.kind, v.special)}.`;
    if (!panel.hidden) list(); bell_();
  }
  function answer(keep, e) {
    const v = R.visitor(), t = T();
    if (!v) return;
    if (keep && !R.fits('fish', v.kind)) return tell(full('fish', v.kind));
    if (v.rare) t.met = R.rareToday().day; else t.guest = null;
    let text = `${R.nameOf(v.kind, v.special)} swam away.`;
    if (keep) { const [i, bonus] = welcome(v.kind, v.special ?? 0, 48, true); R.bump('guests'); check(); scene.adopt(v.rare ? -2 : -1, i.id); text = `${named(i)} is staying.${bonus}`; }
    log(text, keep ? t.at : undefined); T().read = Date.now(); if (keep) { scene.clouds.delete('guest'); scene.cue('stay', { pair: [t.items.at(-1).id] }, 'heart', 40); } noise.play(keep ? 'born' : 'splash'); R.save(); render(); run(); tell(text);
    if (!e.detail) bell.focus();
  }
  $('#aqua-keep').onclick = e => answer(true, e);
  $('#aqua-go').onclick = e => answer(false, e);

  /* ----- more ----- */
  const KEYS = [['F', 'Feed'], ['T', 'Tools'], ['S', 'Shop'], ['B', 'Backpack'], ['K', 'Book'], ['A', 'All tanks'], ['1-9', 'Pick a tile on the page'], ['[ ]', 'Turn the page'], ['N', 'Next animal'], ['Z', 'Zoom on or off'], ['V', 'Cinema, and Space for the next scene'], ['C', 'Care for all'], ['L', 'Lamp'], ['M', 'Sound on or off'], ['E', 'More'], ['P', 'Pause the picture'], ['R', 'Next shape'], ['+ -', 'Larger or smaller'], ['Del', 'Piece into the backpack'], ['Esc', 'Put away or close'], ['?', 'This list']];
  const light = on => { R.switchLamp(on); R.save(); row(); run(); };
  lamp.onclick = () => { light(!R.lampOn()); if (open === 'more') render(); };
  const mute = $('#aqua-sound'), sounds = () => { const s = T().sound, on = s.on && s.music + s.fx > 0; label(mute, on ? 'Switch the sound off (M)' : 'Switch the sound on (M)'); mute.setAttribute('aria-pressed', on); mute.querySelector('use').setAttribute('href', on ? '#a-loud' : '#a-mute'); };
  mute.onclick = () => { const s = T().sound; s.asked = true; s.on = !(s.on && s.music + s.fx > 0); if (s.on && !(s.music + s.fx)) { s.music = 4; s.fx = 6; } R.save(); noise.set(); sounds(); if (open === 'more') render(); tell(s.on ? 'Sound is on.' : 'Sound is off.'); };
  function moreTray() {
    const box = make('div', '', 'checks'), check = (text, more, on, act) => { const l = make('label'), i = make('input'), w = make('span', text); i.type = 'checkbox'; i.checked = on; i.onchange = () => act(i.checked); w.append(small(more)); l.append(i, w); return l; };
    box.append(check('Color', 'Off means pure black and white', T().color, on => { T().color = on; R.save(); row(); run(); }), check('Lamp', 'Comes on by itself from 18:00 to 23:00', R.lampOn(), light), check('Moving picture', 'Off pauses the fish. They still grow', !paused, on => { paused = !on; run(); }));
    const s = T().sound, slide = (name, key, on) => { const l = make('label', '', 'slide'), i = make('input'); i.type = 'range'; i.min = 0; i.max = 10; i.value = s[key]; i.setAttribute('aria-valuetext', `${s[key] * 10}%`); i.oninput = () => { s[key] = +i.value; if (+i.value && !s.on) s.on = s.asked = true; i.setAttribute('aria-valuetext', `${s[key] * 10}%`); noise.set(); sounds(); }; i.onchange = () => { R.save(); on?.(); }; l.append(make('span', name), i); return l; };
    box.append(check('Keyboard shortcuts', 'Single keys, while this window is in use', T().keys, on => { T().keys = on; R.save(); render(); }));
    const help = make('dl', '', 'keys'); if (T().keys) for (const [k, what] of KEYS) { const d = make('div'), dt = make('dt'); dt.append(...k.split(' ').map(n => make('kbd', n))); d.append(dt, make('dd', what)); help.append(d); }
    const volume = make('div', '', 'checks'); volume.append(slide('Music', 'music'), slide('Sound effects', 'fx', () => noise.play('drop')), small('Music: Gymnopédies 1 to 3 and Gnossiennes 1 to 3 by Erik Satie. The Gnossiennes are played from scores by Knute Snortum and Frédéric Duperray (Mutopia Project, CC BY-SA 4.0). Off until you press the speaker. The sound stops when you close the tank or look at another tab.'));
    const others_ = make('div', '', 'checks'); others_.append(button(() => go('link'), 'button', icon('link'), link.on ? 'Linked devices' : 'Play on another device'), small(link.on ? 'This tank is linked. The device you open last plays.' : 'Link your phone and computer, so both open this tank.'));
    if (!TEST) return [make('b', 'More'), box, others_, volume, help];
    const tests = make('div', '', 'checks'), later = (days, text) => button(() => { const { gone: dead, happened } = R.skip(days); st.pick = null; scene.clear(false); R.save(); render(); run(); farewell(dead, `${upper(text)} went by.`); families(happened); check(); }, 'button', `Skip ${text}`);
    tests.append(check('Everything open', 'Off shows the shop at your level', T().free, on => { T().free = on; R.save(); render(); }), button(() => { const n = level(); if (n < R.MAX) { T().xp = R.LEVELS[n]; levelUp(); R.save(); render(); } }, 'button', 'Next level'), button(() => { const at = [null, 12, 20, 2], t = T(); t.hour = at[(at.indexOf(t.hour) + 1) % 4]; t.lamp = null; R.save(); render(); run(); }, 'button', `Time: ${{ 12: 'day', 20: 'evening', 2: 'night' }[T().hour] ?? 'real'}`), button(() => { const e = F.startOne(T().at); if (!e) return tell('Nobody here can breed. It takes a grown pair and the right plant or cave.'); R.save(); families([e]); render(); run(); }, 'button', 'Start a family'), later(1, 'a day'), later(7, 'a week'), later(365, 'a year'), button(() => { if (T().at >= R.showrooms) return tell('This tank has no playtest setup.'); R.fill(T().at); scene.clear(); fit(); R.save(); render(); run(); tell('This tank is back to its playtest setup.'); }, 'button', 'Reset this tank'));
    return [make('b', 'More, with playtest tools'), box, others_, volume, help, tests];
  }
  // An animal that reached old age gets a quiet goodbye, and a place in the book.
  function farewell(dead, first = '') {
    if (!dead.length) return first && tell(first);
    noise.play('bye'); for (const i of dead.slice(0, 5)) log(`${i.called || named(i)} died of old age, after ${Math.max(1, Math.round(R.span(i)))} good years.`, i.tank);
    const i = dead[0], name = i.called || named(i);
    tell(`${first ? `${first} ` : ''}${dead.length === 1 ? `${name} died of old age, after ${Math.max(1, Math.round(R.span(i)))} good years` : `${name} and ${plural(dead.length - 1, 'other')} died of old age`}. You can remember ${dead.length === 1 ? 'it' : 'them'} in the book.`); levelUp();
  }

  /* ----- pages: the shelf and the book ----- */
  let minis = [], turn = 0;
  function go(to) {
    page = to; if (!to) { kind = null; moving = null; }
    stage.hidden = !!to; sheet.hidden = !to; if (to) { tool = null; item = null; st.pick = null; if (open === 'pick') open = null; before = null; st.mark = null; paper(); } else { leaf.replaceChildren(); minis = []; fit(); }
    render(); run(); if (to) title.focus({ preventScroll: true });
  }
  $('#aqua-back').onclick = () => { if (page === 'book' && kind) { const was = kind; kind = null; paper(); leaf.querySelector(`[data-kind=${was}]`)?.focus(); } else { go(null); main.children[0].focus({ preventScroll: true }); } };
  $('#aqua-level').onclick = () => { chapter = 'levels'; kind = null; go('book'); };
  function read(k) { kind = k; go('book'); }
  function paper() { minis = []; turnBox = []; const [name, ...body] = page === 'shelf' ? shelfPage() : page === 'link' ? linkPage() : bookPage(); title.textContent = name; leaf.replaceChildren(...body); leaf.scrollTop = 0; sheet.querySelector('header .turn')?.remove(); sheet.querySelector('header').append(...turnBox); }
  // Pages of the book hold as much as fits: cols by rows, for tiles of this size. used: the height of what stands above them.
  let turnBox = [];
  function sheets(key, list, wide, high, used, phone) {
    const w = (leaf.clientWidth || frame.clientWidth || sheet.clientWidth || 900) - 34, tall = Math.max(parseFloat(win.style.getPropertyValue('--tall')) || 380, Math.min(640, innerHeight - 224)) - 74 - used, small_ = innerWidth <= 992, cols = narrow() ? phone[0] : Math.max(1, Math.floor(w / wide)), rows = small_ ? phone[1] : Math.max(1, Math.floor(tall / high));
    const [some, box] = pages(key, list, cols * rows, paper); turnBox = box; return [some, cols];
  }
  const grid_ = (el, cols) => { el.classList.add('fixed'); el.style.setProperty('--cols', cols); return el; };
  // Tanks stand on boards in their real proportions, so a big one looks big. Each picture is alive: one of them is redrawn at a time.
  function shelfPage() {
    const n = R.opened(), wide = (leaf.clientWidth || sheet.clientWidth || 700) - 40, z = wide > 1000 ? .38 : wide > 700 ? .32 : .27, boards = make('div', '', 'boards'), t = T();
    let line, left = 0;
    const put = (el, w) => { if (!line || left < w + 12) { line = make('div', '', 'board'); boards.append(line); left = wide; } line.append(el); left -= w + 24; };
    for (let at = 0; at < n; at++) {
      const S = size(at), el = make('canvas'), w = Math.min(wide, Math.round(S.w * z)), ok = !moving || at !== moving.tank && R.fits(moving.group, moving.kind, at), fish = count('fish', at), care = t.water[at].w >= 80 || t.water[at].a >= 75;
      el.style.width = `${w}px`; el.style.aspectRatio = `${S.w}/${S.h}`; el.setAttribute('aria-hidden', 'true');
      const words = make('span', `Tank ${at + 1}`); words.append(small(moving ? at === moving.tank ? 'It lives here' : ok ? 'Has room' : 'No room for it' : care ? 'Needs some care' : fish ? `${plural(fish, 'animal')}, ${S.litres} L` : `Empty, ${S.litres} L`));
      const b = can(button(() => { if (!ok) return tell(at === moving.tank ? 'It lives here already.' : moving.group === 'fish' && !R.bigEnough(moving.kind, at) ? `${named(moving)} needs ${FISH[moving.kind].minTank} litres or more.` : 'That tank is full.'); if (moving) { const i = moving; if (T().eggs.some(e => e.on === i.id || F.guards(e).includes(i))) return tell('It has eggs here. Wait until they hatch.'); i.tank = at; scene.forget(i.id); R.save(); enter(at); tell(`${i.called || named(i)} moved to tank ${at + 1}.`); } else enter(at); }, '', el, words), ok);
      if (at === t.at) b.setAttribute('aria-current', 'true'); if (!moving && (others().includes(at) || at !== t.at && t.eggs.some(e => e.tank === at && !e.seen))) { const m = make('i', '!', 'alert'); m.setAttribute('aria-label', 'News here'); m.setAttribute('role', 'img'); b.append(m); }
      put(b, w); minis.push([at, el]);
    }
    if (n < R.TANKS.length) { const no = make('div', '', 'shut'), box = make('i'), w = Math.round(SIZES[0].w * z), words = make('span', `Tank ${n + 1}`); box.style.width = `${w}px`; box.style.height = `${Math.round(SIZES[0].h * z)}px`; words.append(small(`Opens at level ${R.TANKS[n]}`)); no.append(box, words); put(no, w); }
    const all = [...boards.children], [some, turn_] = pages('shelf', all, narrow() ? 3 : 2, paper); turnBox = turn_; boards.replaceChildren(...some); minis = minis.filter(([, el]) => boards.contains(el)); for (const [at, el] of minis) scene.mini(at, el);
    return [moving ? `Move ${plain(moving.called || named(moving))} to` : 'Your tanks', boards];
  }
  setInterval(() => { if (isOpen && page === 'shelf' && !paused && !document.hidden && minis.length) { const [at, el] = minis[turn++ % minis.length]; scene.mini(at, el); } }, 180);
  function enter(at) { T().at = at; scene.clear(); R.save(); go(null); fit(); row(); run(); babies(at); view.focus({ preventScroll: true }); }

  function bookPage() {
    const t = T(), CH = { fish: 'Animals', trophies: 'Trophies', levels: 'Levels', memory: 'Remembered' };
    if (kind) return [R.tank.book[kind] ? FISH[kind].name : 'Unknown', kindPage()];
    const tabs_ = make('div', '', 'cats'); tabs_.append(...Object.entries(CH).map(([key, name]) => { const b = button(() => { chapter = key; paper(); [...leaf.querySelectorAll('.cats button')].find(b => b.getAttribute('aria-pressed') === 'true').focus(); }, '', name); b.setAttribute('aria-pressed', key === chapter); return b; }));
    if (chapter === 'trophies') return ['Book', tabs_, ...trophyPage()];
    if (chapter === 'levels') {
      const list = make('ol', '', 'steps'), now = level();
      turned.levels ??= Math.floor((now - 1) / 10); const [some] = sheets('levels', Array.from({ length: R.MAX }, (_, n) => n + 1), 9999, 42, 78, [1, 8]);
      for (const n of some) { const li = make('li', '', n === now ? 'now' : n > now ? 'later' : ''); li.append(make('b', `Level ${n}`), make('span', [...R.opensAt(n), ...n % 5 ? [] : [`Level ${n} trophy`]].map((s, k) => k ? plain(s) : upper(s)).join(', '))); list.append(li); }
      return ['Book', tabs_, make('p', 'You earn points by visiting, feeding, caring for the water and glass, small goals, new animals, growing things and trophies. Bubbles never buy points.', 'soft'), list];
    }
    if (chapter === 'memory') {
      const tiles = make('div', '', 'tiles');
      const [some, cols] = sheets('memory', t.memories.toReversed(), 124, 118, 78, [3, 3]); grid_(tiles, cols);
      tiles.append(...some.map(m => { const b = button(() => { kind = m.kind; paper(); title.focus({ preventScroll: true }); }, '', picture(portrait(m.kind, m.special)), make('span', m.called || R.nameOf(m.kind, m.special)), small(`${new Date(m.born).getFullYear()} to ${new Date(m.died).getFullYear()}`)); return b; }));
      return ['Book', tabs_, make('p', t.memories.length ? 'Animals that lived a full life with you.' : 'Animals live as long as they do in nature, in real years. When one dies of old age, it is remembered here.', 'soft'), tiles];
    }
    const rare = R.rareToday(), at = h => `${String(h).padStart(2, '0')}:00`, parts = [tabs_, make('p', `You have found ${R.found()} of ${Object.keys(FISH).length} kinds. ${rare.here ? 'A rare visitor is here now.' : `Today's rare visitor comes between ${at(rare.hour)} and ${at(rare.hour + 1)}.`}`, 'soft')];
    const tiles = make('div', '', 'tiles'), order_ = Object.keys(FAMILIES), [some, cols] = sheets('kinds', Object.entries(FISH).sort(([, a], [, b]) => order_.indexOf(a.family) - order_.indexOf(b.family) || a.level - b.level), 124, 122, 112, [3, 3]);
    grid_(tiles, cols).append(...some.map(([k, f]) => {
      const known = t.book[k], all = R.looksOf(k) + 1, have = [...Array(all).keys()].filter(n => known & 2 ** n).length;
      const b = button(() => { kind = k; paper(); title.focus({ preventScroll: true }); }, '', picture(portrait(k), { unknown: !known }), make('span', known ? f.name : 'Unknown'), small(known ? all > 1 ? `${have} of ${all} looks` : '' : `Level ${f.level}`)); b.dataset.kind = k; return b;
    }));
    parts.push(make('h4', listed([...new Set(some.map(([, f]) => FAMILIES[f.family]))].map((n, k) => k ? plain(n) : n))), tiles);
    return ['Book', ...parts];
  }
  // Each trophy shows the best stage that is won, and how far it is to the next. Under it, all five stages.
  function trophyPage() {
    const t = T(), all = Object.entries(A.TROPHIES), stages = all.reduce((n, [k]) => n + (t.stages[k] ?? 0), 0), won = Object.keys(A.MILESTONES).filter(k => t.won[k]).length, grid = make('ul', '', 'trophies');
    const [some, cols] = sheets('trophies', [...all, ...Object.entries(A.MILESTONES).map(e => [...e, true])], 164, 216, 100, [2, 3]);
    for (const [k, a, once_] of some) {
      if (once_) { const m = a, has = t.won[k], li = make('li'); li.append(picture(trophyShape(k, { text: m.level ? String(m.level) : '', color: t.color }), { unknown: !has, w: 82, h: 84 }), make('b', m.name), small(has ? `Won on ${new Date(has).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}` : m.what), small(has ? '' : `+${m.pay.toLocaleString('en')} bubbles`)); grid.append(li); continue; }
      const at = t.stages[k] ?? 0, now = a.now(), to = a.at[at], li = make('li'), meter = make('span', '', 'level'), fill = make('i'), dots = make('span', '', 'stages');
      meter.setAttribute('aria-hidden', 'true'); fill.style.width = `${to ? Math.min(100, now / to * 100) : 100}%`; meter.append(fill);
      a.at.forEach((n, q) => { const d = make('i', A.ROMAN[q], q < at ? 'won' : ''); d.title = `${A.ROMAN[q]}, ${A.METALS[q]}: ${n.toLocaleString('en')} ${a.what}`; dots.append(d); }); dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `${at} of 5 stages won`);
      li.append(trophy(k, Math.max(0, at - 1), at > 0), make('b', at ? `${a.name} ${A.ROMAN[at - 1]}` : a.name), small(upper(a.what)), meter, small(to ? `${Math.min(now, to).toLocaleString('en')} of ${to.toLocaleString('en')} for ${A.ROMAN[at]}` : `${now.toLocaleString('en')}, all stages won`), dots); grid.append(li);
    }
    return [make('p', `You won ${stages} of ${all.length * 5} stages and ${won} of ${Object.keys(A.MILESTONES).length} milestones. Every stage pays bubbles and points: bronze, silver, gold, jade, then crystal.`, 'soft'), grid_(grid, cols)];
  }
  function kindPage() {
    const f = FISH[kind], known = T().book[kind] ?? 0, box = make('div', '', 'kind'), looks = make('div', '', 'fish-looks'), list = make('dl'), add = (term, text) => { const d = make('div'); d.append(make('dt', term), make('dd', text)); list.append(d); };
    for (let n = 0; n <= R.looksOf(kind); n++) { const has = known & 2 ** n, fig = make('figure'); fig.append(picture(portrait(kind, n, 140, 104), { unknown: !has, w: 144, h: 108 }), make('figcaption', has ? n ? R.nameOf(kind, n) : differs(kind) ? 'Male' : f.name : 'Not found yet')); looks.append(fig); if (!n && has && differs(kind)) { const her = make('figure'); her.append(picture(portrait(kind, 0, 140, 104, 0, 1, 1), { w: 144, h: 108 }), make('figcaption', 'Female')); looks.append(her); } }
    if (known) { const fig = make('figure'); fig.append(picture(young(kind), { w: 144, h: 108 }), make('figcaption', 'As a baby')); looks.append(fig); if (!SHELLED.has(FISH[kind].family)) { const mid = make('figure'); mid.append(picture(portrait(kind, 0, 140, 104, 0, .25), { w: 144, h: 108 }), make('figcaption', 'Growing up')); looks.append(mid); } }
    if (known) {
      const fav = Object.entries(FOODS).filter(([k]) => R.loves(kind, k)).map(([, v], k) => k ? v.name.toLowerCase() : v.name);
      add('Species', f.species); add('Comes from', f.from); add('Size', f.size); add('Lives', `${f.life[0]} to ${f.life[1]} years, in real time here too`); add('Personality', f.nature); add('With others', f.others); add('Favorite things', upper(listed(f.loves.map(n => plain((R.PLANTS[n] ?? R.DECOR[n]).name))))); if (fav.length) add('Favorite food', listed(fav)); add('Good to know', f.fact); add('Family', F.wayOf(kind) ? `${{ pregnant: 'The mother gives birth to live young.', 'carrying eggs': 'The mother carries the eggs under her tail.', 'keeping eggs in her mouth': 'The mother keeps the eggs in her mouth until they can swim.' }[F.WAY_WORDS(kind).carry] ?? { dad: 'The father guards the eggs.', both: 'Both parents guard the eggs.' }[F.WAY_WORDS(kind).guard] ?? 'The eggs are left alone, so others may eat them.'} Needs: ${plain(F.WAY_WORDS(kind).need)}.${T().kin[kind] ? ' You have bred it.' : ''}` : F.WHY_NOT[kind]);
      add('In your tank', `${f.group === 1 ? 'Happy as the only one of its kind.' : `Happy when at least ${f.group} live together.`} An adult takes ${plural(f.room, 'litre')}${f.minTank > 60 ? `, in a tank of ${f.minTank} litres or more` : ''}.${T().river[kind] ? ` You released ${T().river[kind]}.` : ''}`);
      if (R.looksOf(kind)) add('Other looks', 'One new arrival in 12 looks different and makes double bubbles. Some are varieties, others are close relatives.');
    } else add('How to find it', `The shop sells it from level ${f.level}. It may also come by as a wild visitor.`);
    box.append(looks, list); return box;
  }

  /* ----- touching the tank ----- */
  const point = e => { const r = view.getBoundingClientRect(); return scene.toWorld((e.clientX - r.x) / r.width * scene.W, (e.clientY - r.y) / r.height * scene.H); };
  let holding = false;
  // While the shop or the backpack is open, a tap goes through the animals to the plants and decor. Scissors only see plants.
  const under = p => scene.at(p.x, p.y, holds('cut') || open === 'shop' || open === 'bag' ? 'things' : undefined);
  const drag = (e, move, end) => { holding = true; try { view.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ } view.addEventListener('pointermove', move); view.addEventListener('lostpointercapture', () => { view.removeEventListener('pointermove', move); holding = false; end?.(); }, { once: true }); };
  // A tap on a cloud answers it: the visitor's question, or a closer look at the animal.
  function cloud(p) {
    const w = scene.wingAt(p.x, p.y); if (w) return () => { if (w.met) { scene.shoo(); return run(); } w.met = true; noise.play('tap'); tell(`${WINGS[w.kind].name}. ${WINGS[w.kind].fact}`); };
    const hit = scene.cueAt(p.x, p.y); if (!hit) return null; const [key, { who }] = hit;
    return () => {
      if (key === 'guest') return newsPanel(true); scene.clouds.delete(key);
      if (who.egg) { const e = T().eggs.find(o => o.id === who.egg); if (!e) return run(); e.seen = true; R.save(); const mom = here().find(i => i.id === e.dad && F.guards(e).includes(i)) ?? here().find(i => i.id === e.mom); if (mom) choose(mom); return tell(`${upper(plain(FISH[e.kind].name))} eggs: ${e.n}. They hatch in ${wait((e.until - Date.now()) / HOUR)}.`); }
      const i = here().find(o => o.id === who.pair?.[0]); if (i) choose(i); else run();
    };
  }
  view.addEventListener('pointerdown', e => {
    if (e.button || st.held || holding) return;
    tip.hidden = true;
    const p = point(e), placing = !!item;
    if (holds('sponge')) { const rub = m => { const q = point(m); st.ring = { ...q, r: scene.brush() }; const share = pool().a < 26 ? 0 : scene.wipe(q.x, q.y); if (paused) scene.draw(); if (share > .86) { holding = false; view.releasePointerCapture(e.pointerId); cleaned(); } }; drag(e, rub); return rub(e); }
    if (holds('hand')) { // fish follow while it is held; a short tap calls them once
      let at = e, timer = 0; const from = Date.now(), keep = () => { const q = point(at); st.ring = q; scene.call(q.x, q.y, true); run(); timer = setTimeout(keep, 160); };
      drag(e, m => { at = m; }, () => { clearTimeout(timer); st.ring = null; if (Date.now() - from < 350) scene.call(p.x, p.y); else scene.calm(); run(); }); return keep();
    }
    if (scene.pop(p.x, p.y)) { T().bubbles++; noise.play('pop'); R.bump('pop'); reached('pop'); R.save(); row(); return run(); }
    const over = !tool && !item && cloud(p); if (over) return tapped(e, p, over);
    if (placing || tool) return tapped(e, p, () => { if (placing) return buy(p); if (holds('food')) return feed(p); const i = under(p); snip(i); });
    const i = under(p);
    if (!i) return tapped(e, p, () => { if (st.pick) { if (open === 'pick') shut(); else drop(); } });
    if (i.guest) return tapped(e, p, () => newsPanel(true));
    if (i.group === 'fish') return choose(i);
    // A piece can be dragged right away, and shows its buttons when it is let go.
    if (st.pick !== i.id) choose(i);
    st.held = i; near.hidden = true;
    const dx = i.x * scene.W - p.x, dy = scene.foot(i.x, i.y) - p.y;
    drag(e, m => { const q = point(m); place(i, (q.x + dx) / scene.W, scene.deepAt(q.x + dx, q.y + dy)); if (paused) scene.draw(); }, () => { st.held = null; R.save(); beside(); run(); });
  });
  const snip = i => { if (!i || i.group !== 'plant') return tell('Tap a plant to trim it.'); if (trimmable(i)) return trim([i]); tell(part(i) < 1 ? `${named(i)} is still growing: ${Math.floor(part(i) * 100)}%.` : `${named(i)} can be trimmed again in ${wait((i.cut + 3 * R.DAY - Date.now()) / HOUR)}.`); };
  // A tap counts when the finger comes up in the same place, so a large tank can still be moved sideways.
  function tapped(e, p, act) {
    let moved = false;
    const from = e.clientX + frame.scrollLeft, pan = e.pointerType === 'mouse' && frame.scrollWidth > frame.clientWidth + 1;
    const move = m => { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 8) { moved = true; if (pan) frame.scrollLeft = from - m.clientX; } };
    const end = m => { view.removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!moved && m.type !== 'pointercancel') act(); };
    view.addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  // Touch: while something is held, the page must not scroll.
  view.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; const p = point(e.touches[0]), i = !tool && !item && under(p); if (holds('sponge') || holds('hand') || i && i.group !== 'fish') e.preventDefault(); }, { passive: false });
  view.addEventListener('touchmove', e => { if (holding) e.preventDefault(); }, { passive: false });
  // The tray opens under the finger. Without this the same tap would also press what appears there.
  view.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  view.addEventListener('contextmenu', e => { if (holding || e.pointerType === 'touch') e.preventDefault(); });
  // Pointing at an animal shows its name and what it needs.
  const CURSOR = { food: 'copy', cut: 'crosshair', sponge: 'cell', hand: 'grab' };
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || holding) return;
    const p = point(e); if (holds('sponge')) { st.ring = { ...p, r: scene.brush() }; if (paused) scene.draw(); } if (item) { aim(p); tip.hidden = true; view.style.cursor = 'copy'; return; }
    const i = holds('sponge') || holds('hand') ? null : under(p), fish = i && i.group === 'fish' && !tool;
    view.style.cursor = tool ? CURSOR[tool.is] : scene.wingAt(p.x, p.y) || scene.cueAt(p.x, p.y) ? 'pointer' : i ? fish ? 'pointer' : 'grab' : '';
    tip.hidden = !fish || i.id === st.pick; if (tip.hidden) return;
    const words = i.guest ? 'A wild visitor' : i.carry ? F.status(i) : needs(i); if (tip.dataset.at !== `${i.id}${words}`) { tip.dataset.at = `${i.id}${words}`; tip.replaceChildren(make('b', `${i.called || named(i)}${i.guest ? '' : R.sexOf(i)}`), small(words)); }
    const r = stage.getBoundingClientRect(), x = e.clientX - r.x + 14, y = e.clientY - r.y + 18; tip.style.left = `${Math.min(x, r.width - tip.offsetWidth - 4)}px`; tip.style.top = `${y + tip.offsetHeight > r.height ? y - tip.offsetHeight - 30 : y}px`;
  });
  view.addEventListener('pointerleave', () => { tip.hidden = true; if (holds('sponge')) st.ring = null; if (st.ghost) { st.ghost = null; aimed = null; if (paused) scene.draw(); } });
  // The same with keys: a ring moves with the arrows, and Enter uses what is held, or selects.
  view.addEventListener('keydown', e => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], step = e.shiftKey ? 30 : 12;
    if (by) { e.preventDefault(); const r = st.ring ??= { x: scene.W / 2, y: scene.SAND / 2 }; r.x = Math.max(8, Math.min(scene.W - 8, r.x + by[0] * step)); r.y = Math.max(TOP, Math.min(scene.H - 6, r.y + by[1] * step)); if (holds('sponge')) { if (pool().a >= 26 && scene.wipe(r.x, r.y) > .86) cleaned(); } else if (item) aim(r); else if (holds('hand')) scene.call(r.x, r.y, true); run(); }
    else if ((e.key === 'Enter' || e.key === ' ') && st.ring) { e.preventDefault(); const p = { ...st.ring }; if (scene.pop(p.x, p.y)) { T().bubbles++; noise.play('pop'); R.bump('pop'); reached('pop'); row(); return run(); } const over = !tool && !item && cloud(p); if (over) return over(); if (item) return buy(p); if (holds('food')) return feed(p); const i = under(p); if (holds('cut')) return snip(i); if (i?.guest && !tool) return newsPanel(true); if (i && !tool) choose(i, true); run(); }
  });
  view.addEventListener('blur', () => { if (!holding) st.ring = null; });
  view.addEventListener('wheel', e => { if (!e.ctrlKey && !e.shiftKey && Math.abs(e.deltaY) > 12 && Date.now() - turnedAt > 140 && resize(e.deltaY < 0 ? 1 : -1)) { turnedAt = Date.now(); e.preventDefault(); } else if (!e.ctrlKey && (item && item.group !== 'fish' || !near.hidden)) e.preventDefault(); }, { passive: false });

  /* ----- shortcuts ----- */
  // Single keys work while this window is in use, never while typing, and More can switch them off.
  const OPENS = { f: 'feed', t: 'tools', s: 'shop', b: 'bag', k: 'book', a: 'shelf', e: 'more' };
  const next_ = () => { const all = here().filter(i => i.group === 'fish'), at = all.findIndex(i => i.id === st.pick), i = all[(at + 1) % all.length]; if (i) choose(i, true); };
  const ACTS = {
    v: () => cinema(true),
    l: () => lamp.click(), m: () => mute.click(), c: () => { if (page) go(null); careAll(); }, n: next_, z: () => { T().zoom = !T().zoom; R.save(); render(); run(); tell(T().zoom ? 'Zoom is on. Pick an animal to move in on it.' : 'Zoom is off.'); }, p: () => { paused = !paused; render(); run(); tell(paused ? 'The picture is paused. Everything still grows.' : 'The picture moves again.'); },
    r: () => reshape(), '+': () => resize(1), '=': () => resize(1), '-': () => resize(-1), '[': () => flip(-1), ']': () => flip(1), PageUp: () => flip(-1), PageDown: () => flip(1), '?': () => { if (page) go(null); putAway(false); st.pick = null; open = open === 'more' ? null : 'more'; render(); },
    Delete: () => { const i = chosen(); if (i && i.group !== 'fish') stash(i, { detail: 0 }); }, Backspace: () => ACTS.Delete(),
  };
  document.addEventListener('keydown', e => {
    if (!isOpen || win.hidden || !cover.hidden || !T().keys || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || document.querySelector(':popover-open')) return;
    const on = document.activeElement; if (on && on !== document.body && !win.contains(on) || on?.matches('input:not([type=checkbox]), textarea, select, [contenteditable]')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (filming) return;
    const tiles = /^[1-9]$/.test(k) && [...(page ? leaf : inner).querySelectorAll('.paged > button, .tiles > button, .strip.all > button, .board > button')][k - 1];
    if (tiles) tiles.click(); else if (OPENS[k]) { if (e.repeat) return; main.querySelector(`[data-open=${OPENS[k]}]`).click(); } else if (ACTS[k]) { if (e.repeat && !['+', '=', '-', '[', ']', 'n'].includes(k)) return; ACTS[k](); } else return;
    e.preventDefault();
  });
  for (const [k, to] of Object.entries(OPENS)) { const b = main.querySelector(`[data-open=${to}]`); b.setAttribute('aria-keyshortcuts', k); b.title = `${b.textContent.trim().replace('BackpackBag', 'Backpack')} (${k.toUpperCase()})`; }
  lamp.setAttribute('aria-keyshortcuts', 'l'); mute.setAttribute('aria-keyshortcuts', 'm');
  // After half a minute of quiet the row fades, and any movement brings it back.
  let lastMove = Date.now();
  const wake = () => { lastMove = Date.now(); for (const el of [bar, note]) el.classList.remove('quiet'); };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel']) addEventListener(type, wake, { passive: true, capture: true });
  setInterval(() => { if (isOpen && !open && !page && !tool && !item && !st.pick && !say.textContent && !paused && !R.visitor() && Date.now() - lastMove > 30000) for (const el of [bar, note]) el.classList.add('quiet'); }, 1000);

  /* ----- one tank on several devices ----- */
  // link.js talks to the online storage. This part covers the tank while another device has it, and asks when two tanks meet.
  const cover = $('#aqua-cover'), body_ = win.querySelector('.body'); let ready = Promise.resolve(), linkSay = '', sure = false;
  const link = makeLink({
    onPark() { if (!isOpen) return; cinema(false); show_('Playing on another device', 'Your tank is open there. Nothing is lost: this device picks it up where you left it.', button(() => resume(), 'button', 'Play here')); },
    onEnd() { linkSay = 'The link was ended on another device. Your tank stays on this one.'; if (isOpen) { uncover(); tell(linkSay); log(linkSay); render(); run(); } },
    onChange() { const el = leaf.querySelector('.link-state'); if (page === 'link' && el) el.textContent = state_line(); },
  });
  function show_(head, text, ...things) { newsPanel(false); tip.hidden = true; const had = win.contains(document.activeElement); cover.querySelector('b').textContent = head; cover.querySelector('p').textContent = text; cover.querySelector('.aqua-two').replaceChildren(...things); cover.querySelector('.later')?.remove(); cover.hidden = false; body_.inert = true; noise.live(false); if (had) (cover.querySelector('button') ?? win).focus({ preventScroll: true }); }
  function uncover() { if (cover.hidden) return; const had = cover.contains(document.activeElement); cover.hidden = true; body_.inert = false; if (isOpen) noise.live(true); if (had) win.focus({ preventScroll: true }); }
  function begin() { arrive(); noise.live(true); fit(); render(); run(); babies(T().at); link.live(true); }
  function resume(first) { return ready = meet(first); }
  async function meet(first) {
    let slow = 0; if (first) show_('Getting your tank', 'One moment.'); else if (cover.hidden) { body_.inert = true; slow = setTimeout(() => show_('Getting your tank', 'One moment.'), 500); } else show_('Getting your tank', 'One moment.');
    const got = await link.enter(); clearTimeout(slow); body_.inert = false; if (!isOpen) return;
    if (got.text) return choose_(got, 'Both devices played apart', 'One of them had no connection. Which tank goes on? The other one is kept on this device.', first);
    settle_(got, first);
  }
  // got: what came in. A new tank is drawn from scratch.
  function settle_(got, first) {
    uncover();
    if (got === 'new') { st.pick = null; putAway(false); if (open === 'pick') open = before = null; scene.clear(); }
    if (first) begin(); else if (got === 'new' || Date.now() - T().last >= HOUR / 4) { arrive(); fit(); render(); if (page) paper(); run(); } else run();
    link.live(true); link.save(); if (got === 'off') tell('No connection to your other devices now. You can play on, and it is sent later.');
  }
  const tankCard = (name, text, act, word) => { const g = R.glance(text), a = make('article'); a.append(make('b', name), make('p', `Level ${g.level}, ${plural(g.animals, 'animal')} in ${plural(g.tanks, 'tank')}`), small(`Last played ${Date.now() - g.last < 6e4 ? 'just now' : `${wait((Date.now() - g.last) / HOUR, Math.floor)} ago`}`), button(act, 'button', word)); return a; };
  function choose_(other, head, text, first, back) {
    if (!R.glance(other.text)) return back ? (uncover(), false) : settle_('off', first);
    const pick = mine => async () => { for (const b of cover.querySelectorAll('button')) b.disabled = true; const ok = await link.pick(other, mine); if (!isOpen) return; open = before = null; if (page) go(null); render(); settle_(ok && !mine ? 'new' : 'same', first); tell(!ok ? 'That tank could not be opened.' : 'Linked. The device you open last plays.'); };
    const here_ = R.text(), two = [tankCard('From the other device', other.text, pick(false), 'Play this one')];
    if (!back || R.glance(here_)?.played) two.push(tankCard('On this device', here_, pick(true), back ? 'Use this one on both' : 'Play this one'));
    show_(head, text, ...two); if (back) cover.querySelector('.aqua-two').after(back); cover.querySelector('button').focus({ preventScroll: true });
  }
  // Looks for the tank behind a code or a link, and asks before anything changes here.
  async function search(from) {
    const code = tidy(from), done = text => { linkSay = text; go('link'); };
    if (!code) return done('That code is not complete. It has 16 letters and numbers.');
    if (code === link.code) return done('This device is already linked to that tank.');
    show_('Looking for your tank', 'One moment.'); const got = await link.find(code); if (!isOpen) return; uncover();
    if (got === 'none') return done('No tank was found for that code. Check it on the other device.');
    if (got === 'off' || !R.glance(got.text)) return done('The online storage did not answer. Please try again in a minute.');
    const no = button(() => { uncover(); run(); }, 'flat later', 'Not now'), mine = R.glance(R.text())?.played;
    choose_(got, 'Link this device', mine ? 'Both devices will share one tank. Which one? The other one is kept on this device.' : 'From now on both devices open this tank.', false, no);
  }
  const state_line = () => !link.good ? 'No connection now. It is sent when you are back online.' : link.sentAt ? 'Saved online.' : 'Linked.';
  function linkPage() {
    const box = [], words = text => make('p', text), act = (name, run_, kind_ = 'button') => button(run_, kind_, name), again = text => { linkSay = text; paper(); };
    const info = linkSay; linkSay = ''; if (info) { const p = make('p', info); p.setAttribute('role', 'status'); box.push(p); }
    if (link.on) {
      const qr = qrcode(0, 'M'); qr.addData(link.url); qr.make(); const n = qr.getModuleCount(), el = Object.assign(make('canvas'), { width: n + 8, height: n + 8 }), g = el.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n + 8, n + 8); g.fillStyle = '#2f2f2a'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(c + 4, r + 4, 1, 1); el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'QR code that opens this tank on another device');
      const side = make('div'), code = make('p', spaced(link.code), 'code'), rows = make('div', '', 'link-row'), ends = make('div', '', 'link-row'), state = make('p', state_line(), 'soft link-state'), wasSure = sure; sure = false;
      const copy = act('Copy link', async () => { try { await navigator.clipboard.writeText(link.url); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy link'; }, 2000); } catch { again('Copying is blocked here. Type the code on the other device.'); } }); rows.append(copy);
      ends.append(act('Unlink this device', () => { link.stop(); again('This device is no longer linked. Your tank stays here.'); leaf.querySelector('button')?.focus(); }), act(wasSure ? 'Yes, end it for all' : 'End the link for all', async e => { if (!wasSure) { sure = true; paper(); leaf.querySelectorAll('.link-row')[1].children[1].focus(); return; } e.target.disabled = true; again(await link.remove() ? 'The link is ended and the online copy is removed. Every device keeps the tank it has.' : 'The online storage did not answer. Please try again in a minute.'); leaf.querySelector('button')?.focus(); }));
      side.append(words('Scan this with your other device. Or open Boredom Tools there, go to More and type the code:'), code, rows, state, small('Anyone with this code can open and change your tank, so share it only with your own devices. The device you open last plays, and the others wait.'), ends);
      const two = make('div', '', 'linked'); two.append(el, side); box.push(two);
    } else {
      const a = make('div', '', 'link-in'), b = make('div', '', 'link-in'), row_ = make('form', '', 'link-row'), l = make('label', 'Code from the other device'), i = make('input'), start = act('Link this tank', async () => { start.disabled = true; start.textContent = 'One moment'; const ok = await link.start(); if (!isOpen || page !== 'link') return; again(ok ? '' : 'The online storage did not answer. Please try again in a minute.'); leaf.querySelector('button')?.focus(); });
      i.autocomplete = 'off'; i.spellcheck = false; i.maxLength = 200; i.placeholder = 'XXXX-XXXX-XXXX-XXXX'; l.append(i); const open_ = act('Open that tank', null); open_.type = 'submit'; open_.onclick = null; row_.append(l, open_); row_.onsubmit = e => { e.preventDefault(); search(i.value); };
      a.append(words('Link your devices, and they all open this tank. You get a QR code and a code to use on the other device.'), start, small('A copy of this tank goes online, locked with your code. Your PDFs and pictures still never leave this device. A tank that nobody opens for a year is removed from there.')); b.append(make('h4', 'Already linked somewhere else?'), row_); box.push(a, b);
    }
    if (link.kept) { const g = R.glance(link.kept); if (g) { const k = make('div', '', 'link-in'); k.append(make('h4', 'A kept tank'), words(`Level ${g.level}, ${plural(g.animals, 'animal')} in ${plural(g.tanks, 'tank')}. It was replaced when you linked.`), act('Swap it with this tank', () => { if (!link.swap()) return again('That tank could not be opened.'); scene.clear(); open = before = null; go(null); arrive(); fit(); render(); run(); tell('Swapped. The other tank is kept under More.'); })); box.push(k); } }
    return [link.on ? 'Linked devices' : 'Play on another device', ...box];
  }

  /* ----- time ----- */
  function arrive() {
    const isNew = R.reload(), t = T();
    t.at = Math.min(t.at, R.opened() - 1);
    seen = level(); A.refresh(); if (isNew && TEST) { for (let at = 0; at < R.showrooms; at++) for (let n = 0; n < 2; n++) F.startOne(at); A.award(); } // the finished tanks bring families and trophies along
    seen = level();
    const { away, earned, gift, happened, gone: dead } = R.advance(true);
    gain('visit'); R.save(true); looked.clear();
    if (dead.length) return farewell(dead);
    if (isNew && TEST) tell('Playtest: nine tanks to look at, and everything is free. Press Tanks to see them all.');
    else if (isNew) tell('Welcome to your tank. Fish make bubbles, and bubbles buy more. Press Feed, take the flakes and tap the water.');
    else {
      const news = [], v = R.visitor(), w = R.mood();
      if (away >= 1) news.push(`Everything grew while you were away for ${wait(away, Math.floor)}.`);
      if (Math.floor(earned)) news.push(`Your fish made ${plural(Math.floor(earned), 'bubble')}.`);
      if (gift) news.push(`Daily gift: ${gift} bubbles.`);
      if (v) news.push(`${v.rare ? 'A rare visitor is here' : 'A wild visitor came by'}: ${plain(R.nameOf(v.kind, v.special))}. Tap it or the bell to keep it.`);
      if (w === 2) news.push('The water needs a change.');
      if (away >= 1 && news.length) log(news.filter(n => !n.includes('the bell')).join(' ')); tell(news.join(' ') || 'Welcome back.');
    }
    families(happened);
    if (!R.canSave) tell('This browser blocks saving, so your tanks will be gone when you close the page.');
  }
  setInterval(() => { if (!isOpen || document.hidden || !cover.hidden) return; const { gone: dead, happened } = R.advance(false); A.refresh(); families(happened); check(); R.save(true); if (dead.length) farewell(dead); if (open === 'pick' && !chosen() || open === 'feed' && !tray.contains(document.activeElement)) render(); else row(); if (paused && !st.held && !page) scene.draw(); }, 10000);
  document.addEventListener('visibilitychange', () => { if (!isOpen) return; if (link.on) { if (document.hidden) { if (cover.hidden) { R.save(true); link.save(true); } } else resume(); return; } if (document.hidden || Date.now() - T().last < HOUR / 4) return; arrive(); render(); run(); });
  // Another tab changed the same tanks: follow it instead of overwriting it.
  addEventListener('storage', e => { if (e.key !== R.KEY || !isOpen || st.held) return; R.reload(); tell(''); render(); if (page) paper(); run(); });
  calm.addEventListener('change', () => { paused = calm.matches; if (isOpen) { render(); run(); } });

  return {
    open() { if (isOpen) return; isOpen = true; if (link.on) { R.reload(); fit(); resume(true); } else begin(); },
    // A link from another device was opened here.
    async invite(from) { await ready; if (!isOpen) return; await search(from); }, get noise() { return noise.state; },
    // Escape closes the smallest open thing first. False means nothing was open.
    back() { if (filming) cinema(false); else if (!panel.hidden) { newsPanel(false); bell.focus({ preventScroll: true }); } else if (page) $('#aqua-back').click(); else if (tool || item) putAway(); else if (open) shut(); else if (st.pick) { drop(); view.focus({ preventScroll: true }); } else return false; return true; },
    // canvas: where the small box shows the tank. null: back to the window.
    shrink(canvas) { newsPanel(false); if (page) go(null); putAway(false); st.pick = null; open = before = null; render(); box_ = canvas; if (canvas) { scene.draw(true); pip(); } run(); }, fit,
    close() { if (!isOpen) return; const away = !cover.hidden; uncover(); cinema(false); newsPanel(false); box_ = null; if (page) go(null); putAway(false); isOpen = false; noise.live(false); line.length = 0; tip.hidden = true; if (away) return link.live(false); R.advance(false); R.save(true); link.save(true); link.live(false); },
  };
}
