// Families: which animals breed and how, what they need for it, eggs that can be eaten, and plants that grow young ones beside them.
// Real behaviour, game speed. Sources, December 2026: seriouslyfish.com, theaquariumwiki.com, aquariumcoop.com, theshrimpfarm.com and Wikipedia; the PRD links them.
import { STRAINS, stock } from './fish-facts.js';
import * as R from './tank-rules.js';
import { plantOf } from './art-plants.js';
const { DAY, FISH, HOUR, FLOATS, part } = R;

/* ---------- animals ---------- */
// Males that blow a nest of bubbles, long before there is a female: bettas and most gouramis (animaldiversity.org, Wikipedia on bubble nests).
export const nests = i => i.group === 'fish' && !i.sex && BREEDS[i.kind] === 'nest' && part(i) === 1;
// Finds or keeps his place under a floating plant and adds some hours of work. n runs from 0 to 1.
export function foam(i, hours) {
  const on = R.here(i.tank).filter(o => FLOATS.has(o.kind)); if (!on.length) { delete i.nest; return null; }
  if (!on.some(o => o.id === i.nest?.on)) { const busy = o => R.here(i.tank).filter(q => q.nest?.on === o.id).length, o = on.reduce((a, b) => busy(b) + Math.random() * .5 < busy(a) ? b : a); i.nest = { on: o.id, x: .08 + (busy(o) * .37 + Math.random() * .2) % .84, n: 0 }; }
  i.nest.n = Math.min(1, i.nest.n + hours / 10); return i.nest;
}
const FINE = ['moss', 'mosswall', 'cabomba', 'ambulia', 'hornwort', 'grass', 'carpet', 'kelp', 'rotala'], CAVES = ['arch', 'pot', 'coco'], SLABS = ['flat', 'stone', 'boulder', 'pebble'];
const floats = [...FLOATS];
// carry: the mother carries her young or eggs. Otherwise the eggs lie on something in on, or on the glass.
// guard: who keeps egg eaters away. need: the same as on, in words.
const WAYS = {
  live: { carry: 'pregnant', on: [...floats, ...FINE], need: 'Floating or bushy plants' },
  shrimp: { carry: 'carrying eggs', on: ['moss', 'mosswall'], need: 'Moss' }, lava: { carry: 'carrying eggs', on: ['lava'], need: 'Lava rock' },
  mouth: { carry: 'keeping eggs in her mouth', on: ['stone', 'boulder', 'flat', 'ridge', 'seiryu', 'dragon', 'cliff', 'lava', 'arch'], need: 'Stones' },
  scatter: { on: FINE, need: 'Moss or fine-leaved plants' }, under: { on: ['crypt', 'anubias'], need: 'Cryptocoryne or anubias' }, bush: { on: FINE, need: 'Bushy plants' },
  glass: { on: null, need: 'A water change today' },
  nest: { on: floats, need: 'Floating plants', guard: 'dad' }, upright: { on: ['sword', 'jungle'], need: 'Amazon sword', guard: 'both' }, slab: { on: SLABS, need: 'A flat stone', guard: 'both' },
  cave: { on: CAVES, need: 'A cave, pot or coconut', guard: 'both' }, den: { on: ['log', 'hollow', ...CAVES], need: 'A hollow log or cave', guard: 'dad' }, float: { on: floats, need: 'Floating plants' },
  // Killifish eggs take two to three weeks, so they take longer here too. Pencilfish use the underside of broad leaves, licorice gouramis a roof of fallen leaves (seriouslyfish.com). Ramshorns glue on a lump of jelly, assassins one square capsule at a time (ask.ifas.ufl.edu/in1234, Wikipedia).
  mop: { on: FINE, need: 'Moss or fine-leaved plants', slow: 2.4 }, roots: { on: floats, need: 'Floating plants', slow: 1.8 }, broad: { on: ['anubias', 'fern', 'sword', 'jungle', 'lace'], need: 'Anubias, Java fern or Amazon sword' },
  leafcave: { on: ['almond', 'log', 'hollow', ...CAVES], need: 'A pile of leaves or a cave', guard: 'dad' }, jelly: { on: ['anubias', 'crypt', 'fern', 'sword', 'jungle', 'lace', 'banana', 'penny', 'tiger', ...FINE, ...SLABS], need: 'A plant or a stone' }, capsule: { on: [...SLABS, 'wood', 'log', 'ridge', 'mosslog', 'lava'], need: 'A stone or driftwood' },
};
const BREEDS = Object.fromEntries(Object.entries({
  live: ['guppy', 'cobra', 'koi', 'endler', 'molly', 'blackmolly', 'platy'], shrimp: ['cherry', 'blue', 'crystal'], lava: ['matano'], mouth: ['yellowlab'],
  scatter: ['neon', 'cardinal', 'ember', 'rummy', 'emperor', 'zebra', 'galaxy', 'giant', 'chili', 'scissor'], under: ['harlequin'], bush: ['goldfish', 'fantail', 'oranda'], glass: ['bronze', 'panda', 'pygmy', 'sterbai', 'julii'],
  nest: ['betta', ...STRAINS, 'dwarfg', 'honey', 'pearl'], upright: ['angel', 'discus'], slab: ['ram', 'oscar'], cave: ['krib', 'convict'], den: ['bristle', 'l46', 'bumble'], float: ['kuhli', 'kisser'],
  mop: ['killi'], roots: ['clownkilli'], broad: ['pencil'], leafcave: ['paro'], jelly: ['ramshorn'], capsule: ['assassin'],
}).flatMap(([way, kinds]) => kinds.map(k => [k, way])));
export const wayOf = kind => BREEDS[kind], breeders = Object.keys(BREEDS).length;
export const WHY_NOT = { clown: 'It does not breed in home tanks.', yoyo: 'It does not breed in home tanks.', pleco: 'It does not breed in home tanks.', amano: 'Its larvae need salty water.', bamboo: 'Its larvae need salty water.', vampire: 'Its larvae need salty water.', neongoby: 'Its young have to drift down to the sea to grow.', nerite: 'It lays small white eggs on wood and stone, but they only hatch in salty water.', ghost: 'Farms in Indonesia breed it in large ponds. It does not breed in home tanks.' };
const CARRY = 3 * DAY, EGGS = 36 * HOUR, REST = 7 * DAY, WAIT = 14; // WAIT: a ready pair starts after about this many hours
const EATERS = new Set(['tetra', 'danio', 'rasbora', 'cory', 'loach', 'goldfish', 'guppy', 'molly', 'cichlid', 'killi']);
const grown = i => part(i) === 1, inTank = (at, kind) => R.here(at).filter(i => stock(i.kind) === stock(kind) && i.group === 'fish');
export const eggsOf = i => R.tank.eggs.find(e => e.tank === i.tank && (e.mom === i.id || e.dad === i.id));
// Who keeps watch over these eggs, if they are still in the tank.
export const guards = e => { const g = WAYS[BREEDS[e.kind]]?.guard; return g ? R.here(e.tank).filter(i => i.id === e.dad || g === 'both' && i.id === e.mom) : []; };
const spots = (at, on) => R.here(at).filter(i => i.group !== 'fish' && on.includes(plantOf(i.kind)));
const hidden = e => R.lookOf(e.tank).floor === 'litter' || R.here(e.tank).filter(i => i.group === 'plant' && FINE.includes(i.kind)).length > 2;
const room = (kind, at) => R.used(at) + FISH[kind].room <= R.size(at).litres && R.count('fish', at) < R.MOST;

// The checklist on an animal's card: [what it needs, whether it is there].
export function needs(kind, at, now = Date.now()) {
  const way = WAYS[BREEDS[kind]], all = inTank(at, kind).filter(grown), him = all.some(i => !i.sex), her = all.some(i => i.sex), both = R.BOTH.has(kind);
  return [
    both ? ['Two grown snails', all.length > 1] : [him && !her ? 'A grown female' : her && !him ? 'A grown male' : 'A grown male and female', him && her], ['Both happy', all.length > 1 && all.every(R.happy)], ['Clear water', R.mood(at) === 0],
    [way.need, way.on ? spots(at, way.on).length > 0 : now - R.tank.water[at].changed < DAY], ...way === WAYS.nest ? [['A bubble nest, which he builds himself', all.some(i => nests(i) && i.nest?.n >= .5)]] : [], ['Room for a baby', room(kind, at)],
  ];
}
// One line about where an animal stands: carrying, guarding, resting, ready or not yet.
export function status(i, now = Date.now()) {
  const way = WAYS[BREEDS[i.kind]], left = t => { const h = Math.max(1, Math.ceil((t - now) / HOUR)); return h >= 48 ? `${Math.ceil(h / 24)} days` : h > 1 ? `${h} hours` : '1 hour'; };
  if (!way) return WHY_NOT[i.kind] ?? '';
  const e = eggsOf(i);
  if (i.carry) return i.carry.until < now ? `She is ${way.carry}, and waits until there is room.` : `She is ${way.carry}, about ${left(i.carry.until)} to go.`;
  if (e) return guards(e).includes(i) ? `Guarding ${e.n} eggs, which hatch in ${left(e.until)}.` : `Parent of ${e.n} eggs, which hatch in ${left(e.until)}.`;
  if (!grown(i)) return 'Too young to breed.';
  if (!R.tank.breeding[i.tank]) return 'Breeding is switched off in this tank.';
  if (i.rest > now) return `Resting after its last young, for ${left(i.rest)}.`;
  return needs(i.kind, i.tank).every(n => n[1]) ? 'Ready. It can start any time.' : '';
}
export const ready = (i, now = Date.now()) => !!BREEDS[i.kind] && grown(i) && !i.carry && !(i.rest > now) && !eggsOf(i) && R.tank.breeding[i.tank] && needs(i.kind, i.tank).every(n => n[1]);

const pick = a => a[Math.floor(Math.random() * a.length)];
// A baby looks like one of its parents, and one in twelve is a surprise.
const child = (mom, dad) => Math.random() < 1 / 12 ? R.looksOf(mom.kind) ? 1 + Math.floor(Math.random() * R.looksOf(mom.kind)) : 0 : (Math.random() < .5 ? mom : dad)?.special ?? 0;
export function start(kind, at, now, force = false) {
  const way = WAYS[BREEDS[kind]], free = i => grown(i) && !i.carry && (force || !(i.rest > now)) && !eggsOf(i), all = inTank(at, kind).filter(free), both = R.BOTH.has(kind), her = pick(both ? all : all.filter(i => i.sex)), him = both ? pick(all.filter(i => i !== her)) : pick(all.filter(i => !i.sex && i.nest?.n >= .5)) ?? pick(all.filter(i => !i.sex));
  if (!her || !him) return null;
  him.rest = her.rest = 0;
  if (way.carry) { her.carry = { until: now + CARRY * (.85 + Math.random() * .3), look: child(her, him) }; return { is: 'carry', kind, at }; }
  const his = way === WAYS.nest ? foam(him, 7) : null, on = his ? R.here(at).find(o => o.id === his.on) : way.on ? pick(spots(at, way.on)) : null; if (way.on && !on) return null;
  R.tank.eggs.push({ id: 1 + Math.max(0, ...R.tank.eggs.map(e => e.id)), tank: at, kind: her.kind, look: child(her, him), n: 12, laid: now, until: now + EGGS * (way.slow ?? 1) * (.7 + Math.random() * .6), on: on?.id ?? 0, x: his?.x ?? .12 + Math.random() * .76, mom: her.id, dad: him.id, ...her.kind !== him.kind && { kinds: [her.kind, him.kind] } });
  return { is: 'laid', kind: her.kind, at };
}
// kinds: when the parents are two varieties, every young one takes after its mother or its father (owner). Returns how many there are of each kind.
function born(kind, at, most, look, where, when, kinds) {
  let n = 0; const all = {};
  for (; n < most && room(kind, at); n++) { const own_ = kinds ? pick(kinds) : kind; all[own_] = (all[own_] ?? 0) + 1; const [i] = R.join(own_, n && Math.random() < .5 ? 0 : look, { tank: at, born: when, bred: true, grown: Math.max(0, (Date.now() - when) / HOUR) }); i.from = where; }
  if (n) { for (const k of Object.keys(all)) if (!R.tank.kin[k]) R.tank.kin[k] = 1; R.bump('babies', n); }
  return all;
}
// Goes through the time in steps of three hours, so a long absence brings whole families.
function breed(from, to) {
  const t = R.tank, out = [], step = 3 * HOUR;
  for (let now = from; now < to; now += step) {
    const end = Math.min(to, now + step), h = (end - now) / HOUR;
    for (const i of t.items) if (i.group === 'fish' && !i.sex && BREEDS[i.kind] === 'nest' && grown(i)) foam(i, h);
    for (const i of t.items.filter(i => i.carry && i.carry.until <= end && room(i.kind, i.tank))) { const all = born(i.kind, i.tank, 1 + Math.floor(Math.random() * 4), i.carry.look, { fish: i.id }, i.carry.until); i.rest = i.carry.until + REST; delete i.carry; for (const [kind, n] of Object.entries(all)) out.push({ is: 'born', kind, at: i.tank, n }); }
    for (const e of [...t.eggs]) {
      const eaters = R.here(e.tank).filter(i => i.group === 'fish' && EATERS.has(FISH[i.kind].family) && FISH[i.kind].room > .9 && !guards(e).includes(i)).length + (e.kind === 'ramshorn' ? R.here(e.tank).filter(i => i.kind === 'assassin' && grown(i)).length * 3 : 0), risk = Math.min(.4, eaters * .02) * (guards(e).length ? .1 : 1) * (hidden(e) ? .35 : 1) * h / 3;
      for (let k = e.n; k > 0; k--) if (Math.random() < risk) e.n--;
      const done = e.until <= end && room(e.kind, e.tank); if (e.n > 0 && !done) continue;
      t.eggs.splice(t.eggs.indexOf(e), 1); for (const i of t.items) if (i.id === e.mom || i.id === e.dad) { i.rest = end + REST; if (i.nest) i.nest.n = .25; }
      const all = Object.entries(e.n > 0 ? born(e.kind, e.tank, Math.ceil(e.n / 3), e.look, { egg: { ...e } }, e.until, e.kinds) : {}); if (!all.length) out.push({ is: 'eaten', kind: e.kind, at: e.tank, n: 0 }); for (const [kind, n] of all) out.push({ is: 'born', kind, at: e.tank, n });
    }
    for (let at = 0; at < R.TANKS.length; at++) if (t.breeding[at]) for (const kind of new Set(R.here(at).filter(i => BREEDS[i.kind] && i.group === 'fish').map(i => stock(i.kind)))) {
      if (Math.random() > 1 - Math.exp(-h / WAIT)) continue;
      if (t.eggs.some(e => e.tank === at && stock(e.kind) === kind) || inTank(at, kind).some(i => i.carry)) continue; // one brood of a kind at a time
      const pairs = inTank(at, kind).filter(i => ready(i, end)); if (R.BOTH.has(kind) ? pairs.length > 1 : pairs.some(i => i.sex) && pairs.some(i => !i.sex)) { const e = start(kind, at, end); if (e) out.push(e); }
    }
  }
  return out;
}

/* ---------- plants ---------- */
// Runners, small plants on old leaves, or side plants on the surface. The others spread by cuttings.
export const SPREADS = { grass: 'runner', val: 'runner', giantval: 'runner', sag: 'runner', crypt: 'runner', carpet: 'runner', fern: 'leaf', bolbitis: 'leaf', sword: 'leaf', jungle: 'leaf', banana: 'leaf', penny: 'runner', ...Object.fromEntries(floats.map(k => [k, 'side'])) };
const week = () => (5 + Math.random() * 4) * DAY;
function sprout(from, to) {
  const t = R.tank, out = [];
  for (const i of [...t.items]) {
    if (i.group !== 'plant' || !SPREADS[i.kind] || !grown(i)) continue;
    if (!i.baby) { i.baby = to + week() * (R.lookOf(i.tank).floor === 'soil' ? .75 : 1); continue; }
    if (i.baby > to || !t.spread[i.tank] || R.count('plant', i.tank) >= R.size(i.tank).plant) continue;
    // Beside its mother, on the side with more space.
    const others = R.here(i.tank).filter(o => o.group === 'plant' && o !== i), gap = x => x < .04 || x > .96 ? -1 : Math.min(1, ...others.map(o => Math.abs(o.x - x))), far = .05 + Math.random() * .05, x = gap(i.x - far) > gap(i.x + far) ? i.x - far : i.x + far;
    t.items.push({ id: t.next++, tank: i.tank, group: 'plant', kind: i.kind, grown: Math.max(0, (to - i.baby) / HOUR), x: Math.min(.97, Math.max(.03, x)), y: Math.min(13, Math.max(1, Math.round(i.y + Math.random() * 3 - 1))), size: Math.max(0, i.size - 1), shape: Math.floor(Math.random() * R.SHAPES), cut: 0, own: true });
    i.baby = to + week(); out.push({ is: 'sprout', kind: i.kind, at: i.tank });
  }
  return out;
}
R.later.push(breed, sprout);

// Playtest: starts a family in this tank with what is there.
export function startOne(at) {
  const kinds = [...new Set(R.here(at).filter(i => BREEDS[i.kind] && i.group === 'fish').map(i => i.kind))].sort(() => Math.random() - .5);
  for (const k of kinds) { const e = start(k, at, Date.now(), true); if (e) return e; }
  return null;
}
export const WAY_WORDS = kind => WAYS[BREEDS[kind]];
