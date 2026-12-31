// Small goals and trophies: what they ask for, how far along the player is, and what they pay. Nothing here touches the page.
import { breeders } from './tank-family.js';
import * as R from './tank-rules.js';

/* ---------- small goals ---------- */
// Three are open at a time. A finished one is replaced the next day, and none of them expires.
// can: only ask for what is possible right now. kind is filled in for the favorite food goal.
const mine = () => R.tank.items.filter(i => i.group === 'fish');
export const GOALS = {
  care: { name: () => 'Change the water, wipe the glass or trim a plant', need: 1, can: () => true, how: 'All three are under Tools.' },
  fan: { name: g => `Feed your ${R.FISH[g.kind] ? R.FAMILIES[R.FISH[g.kind].family].toLowerCase() : 'fish'} a food they love`, need: 1, can: () => mine().some(i => Object.keys(R.FOODS).some(f => R.loves(i.kind, f))), how: 'Feed shows who loves what.' },
  spot: { name: () => 'See an animal at its favorite plant or decor', need: 1, can: () => mine().some(i => R.favorites(i).length), how: 'Watch the tank for a while. Its card shows what it loves.' },
  lead: { name: () => 'Lead a fish with your hand', need: 1, can: () => mine().some(i => R.FISH[i.kind].family !== 'shrimp' && !['pleco', 'snail'].includes(R.FISH[i.kind].family)), how: 'Take the hand under Tools, then hold it on the water.' },
  pop: { name: () => 'Pop 5 bubbles', need: 5, can: () => mine().length > 0, how: 'Tap the bubbles that rise in the tank.' },
  stone: { name: () => 'Play with the bubble stone', need: 1, can: () => mine().length > 0, how: 'It is under Tools.' },
};
export function refresh() {
  const t = R.tank, now = R.today();
  t.goals = t.goals.filter(g => R.own(GOALS, g.is) && (!g.done || g.done === now));
  while (t.goals.length < 3) {
    const free = Object.keys(GOALS).filter(k => !t.goals.some(g => g.is === k) && k !== t.past), ready = free.filter(k => GOALS[k].can()), from = ready.length ? ready : free, is = from[Math.floor(Math.random() * from.length)];
    const fans = mine().filter(i => Object.keys(R.FOODS).some(f => R.loves(i.kind, f)));
    t.goals.push({ is, kind: is === 'fan' && fans.length ? fans[Math.floor(Math.random() * fans.length)].kind : '', n: 0, done: 0 });
  }
}
// Something happened that a goal may ask for. Returns the finished goal, if any.
export function did(is, test = () => true) {
  const g = R.tank.goals.find(g => g.is === is && !g.done && test(g));
  if (!g || ++g.n < GOALS[is].need) return null;
  g.done = R.today(); R.bump('goals'); R.earn('goal', R.POINTS.goal);
  return g;
}

/* ---------- trophies ---------- */
export const METALS = ['bronze', 'silver', 'gold', 'jade', 'crystal'], ROMAN = ['I', 'II', 'III', 'IV', 'V'], STAGE_PAY = [10, 50, 250, 1000, 5000];
const bits = n => { let c = 0; for (; n; n >>= 1) c += n & 1; return c; }, sum = o => Object.values(o).reduce((a, b) => a + b, 0), placed = kinds => Object.keys(kinds).filter(k => R.tank.placed[k]).length, counted = what => () => R.tank.counts[what] ?? 0;
const looks = Object.keys(R.FISH).reduce((n, k) => n + R.looksOf(k), 0);
// at: how many are needed for each of the five stages. now: how many there are.
export const TROPHIES = {
  fish: { name: 'Fish collector', what: 'kinds found', at: [5, 12, 22, 35, Object.keys(R.FISH).length], now: () => R.found() },
  color: { name: 'Color hunter', what: 'color varieties found', at: [2, 8, 20, 38, looks], now: () => Object.values(R.tank.book).reduce((n, b) => n + bits(b >> 1), 0) },
  plants: { name: 'Green thumb', what: 'different plants planted', at: [5, 10, 18, 25, Object.keys(R.PLANTS).length], now: () => placed(R.PLANTS) },
  decor: { name: 'Decorator', what: 'different pieces placed', at: [5, 10, 16, 22, Object.keys(R.DECOR).length], now: () => placed(R.DECOR) },
  cook: { name: 'Fish cook', what: 'meals given', at: [5, 30, 100, 300, 700], now: counted('meals') },
  care: { name: 'Clear water', what: 'water changes and clean glass', at: [3, 15, 50, 150, 400], now: counted('care') },
  raiser: { name: 'Fish raiser', what: 'animals fully grown', at: [5, 25, 75, 200, 500], now: counted('grown') },
  garden: { name: 'Gardener', what: 'plants fully grown', at: [5, 20, 60, 150, 400], now: counted('plants') },
  friend: { name: 'Trusted friend', what: 'animals that trust you fully', at: [1, 3, 8, 15, 30], now: counted('friend') },
  pop: { name: 'Bubble popper', what: 'bubbles popped', at: [25, 100, 300, 800, 2000], now: counted('pop') },
  river: { name: 'River keeper', what: 'animals released', at: [1, 10, 40, 120, 400], now: () => sum(R.tank.river) },
  goals: { name: 'Goal keeper', what: 'small goals done', at: [5, 25, 75, 200, 500], now: counted('goals') },
  days: { name: 'Regular', what: 'days visited', at: [3, 10, 30, 100, 365], now: counted('days') },
  guests: { name: 'Open house', what: 'wild visitors kept', at: [1, 5, 15, 40, 100], now: counted('guests') },
  home: { name: 'Right at home', what: 'animals in the theme they like, at once', at: [5, 15, 40, 80, 150], now: () => mine().filter(R.atHome).length },
  breeder: { name: 'Breeder', what: 'kinds bred', at: [1, 5, 15, 30, breeders], now: () => Object.keys(R.tank.kin).filter(k => R.own(R.FISH, k)).length },
  life: { name: 'Long lives', what: 'animals that lived a full life', at: [1, 5, 15, 40, 100], now: counted('life') },
};
const reach = n => ({ name: `Level ${n}`, what: `Reach level ${n}`, met: () => R.level() >= n, level: n });
const tanks = [...R.TANKS.keys()];
export const MILESTONES = {
  l5: { ...reach(5), pay: 25 }, l10: { ...reach(10), pay: 100 }, l15: { ...reach(15), pay: 300 }, l20: { ...reach(20), pay: 1000 }, l25: { ...reach(25), pay: 3000 }, l30: { ...reach(30), pay: 10000 },
  house: { name: 'Full house', what: 'Fill one tank: litres, plants and decor', pay: 50, met: () => tanks.some(at => R.used(at) >= R.size(at).litres * .95 && R.count('plant', at) >= R.size(at).plant && R.count('rock', at) >= R.size(at).rock) },
  week: { name: 'Clear week', what: 'Keep a tank clear and clean for 7 days', pay: 100, met: () => tanks.some(at => R.count('fish', at) && Date.now() - R.tank.water[at].since >= 7 * R.DAY) },
  big: { name: 'Big water', what: 'Own a 450 litre tank', pay: 1000, met: () => R.tank.sizes.includes(R.SIZES.length - 1) },
  shelf: { name: 'Whole shelf', what: 'Have animals in all ten tanks', pay: 5000, met: () => tanks.every(at => R.count('fish', at)) },
};
// Hands out everything that is reached and not won yet. Returns the news: [name, stage from 1 or 0, bubbles].
export function award() {
  const t = R.tank, news = [];
  for (const [k, a] of Object.entries(TROPHIES)) {
    const now = a.now();
    for (let n = t.stages[k] ?? 0; n < 5 && now >= a.at[n]; n++) { t.stages[k] = n + 1; t.bubbles += STAGE_PAY[n]; R.earn('stage', R.POINTS.stage * (n + 1)); news.push([a.name, n + 1, STAGE_PAY[n]]); }
  }
  for (const [k, m] of Object.entries(MILESTONES)) if (!t.won[k] && m.met()) { t.won[k] = Date.now(); t.bubbles += m.pay; news.push([m.name, 0, m.pay]); }
  return news;
}
// The trophies that are closest to their next stage, for the goals tray.
export const nearest = n => Object.entries(TROPHIES).map(([k, a]) => { const at = R.tank.stages[k] ?? 0; return { k, at, now: a.now(), to: a.at[at] }; }).filter(o => o.at < 5).sort((a, b) => b.now / b.to - a.now / a.to).slice(0, n);
