// Babies. Real fry are not small adults: a big head and eye on a slim body, short round fins, and clear skin that gets its color later.
// What each looks like, December 2026: guppy fry are clear with dark eyes (tankarium.com), neon tetra fry are clear with a silver sheen (furrycritter.com),
// angelfish have 7 bars when young and 4 later (fishbase.se), young discus are long and grey-brown (furrycritter.com), goldfish start bronze (about-goldfish.com),
// young oscars wear white and orange bars (oscarfishlover.com), convict fry start with stripes along the body (Copeia 2002), corydoras fry are mottled brown (scotcat.com).
import { stock } from './fish-facts.js';
import { E, FREE, PI, abs, atan2, ceil, clamp, cos, darker, each, finish, floor, grid, hypot, line, max, min, mix, profile, put, round, sin, swimSide, tone } from './art-core.js';

export const BABY = .5; // the baby look lasts until an animal is half grown
const pale = n => E(2, n), ink = n => E(1, n), blot = (u, v, k, n) => mix(floor(u * k) * 71 + floor((v + 2) * k * .3) * 131) < n;
// deep: how high the body is. head: how high the head is. clear: the back half lets the water through.
// mark: body color, u from 0 at the tail to 1 at the nose and v from -1 at the back to 1 at the belly. back, low: [start, end, height] of a fin.
const SHAPES = {
  clear: { deep: .085, head: .115, clear: true, eye: .062, fin: 'silver', mark: (u, v) => v > .1 && u > .5 && u < .78 ? pale('peach') : v < -.55 ? pale('grey') : pale('silver') },
  tetra: { deep: .08, head: .1, clear: true, eye: .06, fin: 'white', mark: (u, v) => abs(v + .1) < .28 ? pale('w4') : v > .2 && u > .5 ? pale('white') : pale('silver') },
  rasbora: { deep: .1, head: .105, clear: true, eye: .058, fin: 'cream', mark: (u, v) => abs(v) < .24 && u < .6 ? ink('tan') : pale(v < -.4 ? 'tan' : 'cream') },
  danio: { deep: .075, head: .09, eye: .055, clear: true, fin: 'cream', mark: (u, v) => abs(abs(v) - .35) < .16 ? ink('slate') : pale('cream') },
  cory: { deep: .12, head: .15, eye: .045, clear: true, fin: 'tan', back: [.72, .5, .15], mark: (u, v) => v > .55 ? pale('cream') : blot(u, v, 13, .42) ? ink('bark') : pale('tan') },
  pleco: { deep: .1, head: .13, eye: .034, fin: 'brown', back: [.66, .42, .16], mark: (u, v) => v > .6 ? pale('tan') : blot(u, v, 15, .3) ? pale('cream') : ink('bark') },
  zebra: { deep: .1, head: .13, eye: .034, fin: 'grey', back: [.66, .42, .15], mark: (u, v) => sin(u * 26 + v * 2) > 0 ? ink('coal') : pale('white') },
  loach: { deep: .05, head: .06, eye: .036, fin: 'peach', eel: true, mark: (u, v) => u % .16 < .08 ? ink('bark') : pale('peach') },
  bars: { deep: .11, head: .12, eye: .05, fin: 'orange', mark: (u, v) => [.84, .55, .2].some(b => abs(u - b) < .07) ? ink('coal') : pale('gold') },
  betta: { deep: .085, head: .11, eye: .055, fin: 'silver', mark: (u, v) => abs(v + .15) < .17 || abs(v - .5) < .13 ? ink('bark') : pale('tan') },
  gourami: { deep: .125, head: .13, eye: .052, fin: 'silver', mark: (u, v) => abs(v) < .16 && u < .92 ? ink('coal') : pale(v < 0 ? 'tan' : 'silver') },
  angel: { deep: .2, head: .15, eye: .055, fin: 'silver', back: [.62, .2, .24], low: [.62, .2, .24], mark: u => [.86, .74, .62, .5, .38, .26, .13].some((b, k) => abs(u - b) < (k % 2 ? .02 : .032)) ? ink('coal') : pale('silver') },
  discus: { deep: .16, head: .16, eye: .062, fin: 'tan', back: [.74, .12, .07], low: [.66, .12, .07], mark: (u, v, x, y) => [.84, .66, .48, .3].some(b => abs(u - b) < .035) ? ink('bark') : tone(x, y, .3) === 1 ? pale('brown') : pale('tan') },
  goldfish: { deep: .125, head: .12, eye: .05, fin: 'olive+', back: [.66, .28, .1], mark: (u, v, x, y) => v > .5 ? pale('cream') : tone(x, y, .55 - v * .5) === 1 ? ink('olive-') : pale('olive') },
  egg: { deep: .18, head: .14, eye: .05, fin: 'olive+', back: [.66, .36, .13], mark: (u, v, x, y) => v > .45 ? pale('cream') : tone(x, y, .5 - v * .5) === 1 ? ink('olive-') : pale('olive') },
  oscar: { deep: .15, head: .15, eye: .042, fin: 'edge', back: [.72, .12, .07], low: [.45, .12, .07], mark: (u, v) => { const w = sin(u * 24 + sin(v * 4 + u * 7) * 1.5); return w > .72 ? pale('white') : w < -.82 ? pale('orange') : ink('coal'); } },
  convict: { deep: .12, head: .125, eye: .048, fin: 'silver', back: [.7, .15, .06], mark: (u, v) => abs(v + .1) < .15 ? ink('coal') : u % .2 < .07 && v < .3 ? ink('slate') : pale('silver') },
  dwarf: { deep: .13, head: .13, eye: .05, fin: 'silver', back: [.7, .15, .07], mark: (u, v) => hypot((u - .5) * 2.2, v + .1) < .24 || abs(u - .85) < .035 ? ink('slate') : blot(u, v, 14, .25) ? pale('tan') : pale('silver') },
  lab: { deep: .12, head: .13, eye: .046, fin: 'yellow', back: [.72, .14, .07], mark: (u, v) => pale(v > .5 ? 'cream' : 'yellow+') },
};
const OWN = { kuhli: 'loach', clown: 'bars', yoyo: 'betta', l46: 'zebra', betta: 'betta', angel: 'angel', discus: 'discus', oscar: 'oscar', convict: 'convict', krib: 'dwarf', ram: 'dwarf', yellowlab: 'lab', fantail: 'egg', oranda: 'egg' };
const FAMILY = { guppy: 'clear', molly: 'clear', tetra: 'tetra', rasbora: 'rasbora', danio: 'danio', cory: 'cory', loach: 'loach', pleco: 'pleco', gourami: 'gourami', cichlid: 'dwarf', goldfish: 'goldfish', killi: 'clear', goby: 'clear', knife: 'loach' };
// Livebearer babies show a first hint of what they will be.
const HINT = { blackmolly: 'coal', platy: 'peach', cobra: 'yellow', koi: 'peach' };
export const babyOf = (kind, family) => family === 'shrimp' || family === 'snail' ? null : OWN[stock(kind)] ?? FAMILY[family];

// L: how long it is, tail included. white: an albino or pale parent line, with red eyes.
export function babyShape(kind, family, L, frame, color, white = false) {
  const s = SHAPES[babyOf(kind, family)], phase = frame * PI / 4, body = L * .76, tail = L * .24, hint = HINT[kind];
  const deep = s.deep * L, head = s.head * L, up = profile([[0, .022 * L], [.25, deep * .7], [.6, deep], [.84, head * .92], [.96, head * .5], [1, 0]]), down = profile([[0, .022 * L], [.25, deep * .65], [.58, deep * 1.05], [.84, head * .85], [.96, head * .45], [1, 0]]);
  const tall = max(deep, head) + (max(s.back?.[2] ?? .05, s.low?.[2] ?? .05)) * L + 3, g = grid(L + 6, tall * 2 + 1), cy = floor(tall), root = tail + 2, u0 = x => (x - root) / body, bend = x => s.eel ? sin(phase + u0(x) * -8) * L * .02 : 0;
  const skin = cell => white ? (cell & 7) === 1 ? pale('peach') : pale('cream') : cell, fin = (f, dir, u, v) => { const [a, b, h] = f; if (u > a || u < b) return 0; const t = (a - u) / (a - b), edge = (dir < 0 ? up : down)(clamp(u, 0, 1)), q = (abs(v) - edge) / (h * L * sin(PI * t ** .6) ** .7); return v * dir > 0 && q > 0 && q < 1 ? 1 : 0; };
  each(g, (x, y) => {
    const u = u0(x), v = y - cy - bend(x);
    if (u >= 0 && u <= 1) {
      const h = v < 0 ? up(u) : down(u);
      if (abs(v) <= h) { if (s.clear && u < .34 && abs(v) > .5 + h * .35 && (round(x) + y) % 2) return 0; const c = s.mark(u, v / max(1, h), x, y); return skin(hint && u < .75 && v < h * .4 ? E(hint === 'coal' ? 1 : 2, hint) : c); }
      if (fin(s.back ?? [.6, .4, .07], -1, u, v) || fin(s.low ?? [.42, .2, .06], 1, u, v)) return (x + y) % 3 ? skin(pale(s.fin)) : darker(skin(pale(s.fin)));
    }
    // The tail is a small clear fan.
    const dx = root + 2 - x, r = hypot(dx, v), a = atan2(v, max(.01, dx)); if (dx > 0 && r < tail && abs(a) < .62) return abs(sin(a * 9)) < .3 ? darker(skin(pale(s.fin))) : skin(pale(s.fin));
    return 0;
  });
  swimSide(g, root + body * .55, L * .8, phase, .4, s.eel ? 8 : 1.8);
  // The eye is what you notice first.
  const r = max(1, s.eye * L), ex = floor(root + body * .82) + .5, ey = floor(cy - head * .18) + .5;
  for (let x = floor(ex - r - 2); x <= ex + r + 2; x++) for (let y = floor(ey - r - 2); y <= ey + r + 2; y++) { const d = hypot(x - ex, y - ey); if (d <= r) put(g, x, y, white ? ink('red') : ink('coal')); else if (d <= r + .9 && L > 15) put(g, x, y, pale('white')); }
  put(g, ex + r * .3, ey - r * .4, pale('white'));
  if (family === 'cory' || family === 'loach') for (const k of [0, 1]) line(g, root + body - 1, cy + head * .4, root + body + 1 + k, cy + head * .4 + 2 + k, E(5, 'edge') | FREE);
  return finish(g, color);
}
