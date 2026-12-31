// Young fish, from half grown to grown: short fins that lengthen, a slimmer body that fills out, and color that comes in bit by bit, the fins last.
// Sources, December 2026: bettas show their tail type and color from about 8 weeks to 6 months (furrycritter.com), guppies color up from 4 to 6 weeks and fill in for months (scienceinsights.org),
// goldfish start grey and bronze and turn yellow, then orange, and their tails lengthen late (about-goldfish.com), dull brown young discus get their color and full fins as they grow (furrycritter.com), clown loach bands sharpen with age (furrycritter.com).
import { stock } from './fish-facts.js';
import { N, PASTELS, floor, lerp, max, min, names } from './art-core.js';

export const STEPS = 4; // how many young looks there are between a baby and a grown fish
// How far along a fish is, from 0 for just past the baby look to 1 for grown.
export const ageOf = (part, baby) => part >= 1 ? 1 : floor(max(0, (part - baby) / (1 - baby)) * STEPS) / STEPS;

// fins: how long they are at the start. fade: how pale the color is at the start. tint: the color of the baby that it grows out of. clear: the same for the fins, when they differ.
const FAMILY = {
  guppy: { fins: .42, fade: .62, tint: 'silver' }, molly: { fins: .55, fade: .55, tint: 'silver' }, tetra: { fins: .72, fade: .6, tint: 'silver' }, rasbora: { fins: .72, fade: .6, tint: 'cream' }, danio: { fins: .72, fade: .55, tint: 'cream' },
  cory: { fins: .74, fade: .55, tint: 'tan' }, loach: { fins: .75, fade: .35, tint: 'peach' }, pleco: { fins: .7, fade: .25, tint: 'tan' }, gourami: { fins: .66, fade: .6, tint: 'tan', clear: 'silver' }, cichlid: { fins: .68, fade: .55, tint: 'silver' }, goldfish: { fins: .66, fade: .75, tint: 'olive' }, killi: { fins: .55, fade: .55, tint: 'tan', clear: 'silver' }, goby: { fins: .75, fade: .45, tint: 'cream' }, knife: { fins: 1, fade: 0, tint: 'slate' },
};
const OWN = {
  betta: { fins: .38, fade: .62, tint: 'tan', clear: 'silver' }, fantail: { fins: .5 }, oranda: { fins: .45 }, angel: { fins: .62, fade: .5 }, discus: { fins: .8, fade: .72, tint: 'tan' }, blackmolly: { fade: 0 }, platy: { fins: .7, tint: 'cream' },
  endler: { fins: .55 }, l46: { fade: 0 }, clown: { fade: .4, tint: 'gold', clear: 'orange' }, sterbai: { tint: 'cream' }, yoyo: { tint: 'silver' }, convict: { fade: .35 }, yellowlab: { fade: .4, tint: 'cream' }, oscar: { fade: .35, tint: 'cream' },
};
export const youth = (kind, family, age) => { if (age >= 1) return null; const y = { ...FAMILY[family], ...OWN[stock(kind)] }; return { ...y, age, fins: lerp(y.fins, 1, age), slim: lerp(.88, 1, age), eye: lerp(1.22, 1, age) }; };
// A young fish is mostly body, so a fish with a long tail gets a longer body while its tail is short. share: how much of a grown fish is body.
export const longer = (y, share) => lerp(max(1, .76 / share), 1, y.age);

// The same picture in paler colors: every color moves toward the one of the baby, to the nearest one there is. Black markings and eyes stay.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), KEEP = new Set(['coal', 'edge', 'white']), all = Object.values(PASTELS).map(rgb), tables = new Map();
function table(tint, k) {
  const key = `${tint}/${k}`; if (tables.has(key)) return tables.get(key);
  const out = Uint8Array.from({ length: 256 }, (_, v) => v), to = names.indexOf(tint);
  for (let n = 0; n < all.length; n++) {
    const band = floor(n / N), goal = all[n].map((c, i) => lerp(c, all[band * N + to][i], k)); if (KEEP.has(names[n % N])) continue;
    let best = 1e9; for (let m = 0; m < N; m++) { const c = all[band * N + m], d = (c[0] - goal[0]) ** 2 * .9 + (c[1] - goal[1]) ** 2 * 1.2 + (c[2] - goal[2]) ** 2 * .7; if (d < best && !KEEP.has(names[m])) { best = d; out[n + 8] = band * N + m + 8; } }
  }
  tables.set(key, out); return out;
}
export function fade(s, y) {
  const k = y.fade * (1 - y.age); if (k < .04) return s;
  const body = table(y.tint, k), fins = table(y.clear ?? y.tint, min(.85, k * 1.3));
  for (let i = 0; i < s.d.length; i++) if (s.d[i] > 7) s.d[i] = (s.f?.[i] ? body : fins)[s.d[i]];
  return s;
}
