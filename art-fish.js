// Every fish and shrimp in the aquarium.
import { plainOver, swimSide, tube, COLOR, E, FREE, N, PI, abs, atan2, base, both as both_, ceil, clamp, cos, crisp, curve, darker, each, finish, floor, grid, hue, hypot, lerp, lighter, line, max, min, mix, names, once, path, profile, put, recolor, round, sin, tone } from './art-core.js';
import { babyShape } from './art-babies.js';
import { fade, longer, youth } from './art-young.js';
import { BIG_BODIES, BIG_FORMS, BIG_HER, BIG_VARIETY } from './art-fish-big.js';
import { FISH, isBetta } from './fish-facts.js';

/* ---------- fish ---------- */
// The look (owner): long flowing fins and tails that wave, with natural colors: dark on the back, light below, fine darker rays.
// fat: body height. fin: fin size. trail: how far fins sweep back. wave: how far the tail swings. eye: eye size as a share of the length.
const LOOK = { fat: .94, fin: 1.4, tail: 1.32, trail: 1.9, wave: 1.7, eye: .036 };
// Two colors meet in a narrow band of dots, not all over the body.
const both = (x, y, dark, a, b, mixed = dark) => both_(x, y, dark, a, b, crisp(mixed));
const wave = (u, v, k) => sin(u * k + sin(v * 4 + u * 5) * 1.6);
const speck = (x, y, n) => mix(floor(x / 2) * 71 + floor(y / 2) * 131) < n;
// Heights are shares of the length, from u 0 at the tail to 1 at the nose.
// Dots in staggered rows, n apart and r wide.
const dots = (x, y, n, r = 1) => { const row = floor(y / n); return hypot(((x + (row & 1) * n / 2) % n + n) % n - floor(n / 2), (y % n + n) % n - floor(n / 2)) <= r; };
// Loose spots, one per square of n, each its own size up to r.
const spots = (x, y, n, r) => { const i = floor(x / n), j = floor(y / n), m = mix(i * 71 + j * 131 + 9), k = mix(i * 37 + j * 91 + 4); return hypot(x - i * n - 1 - k * (n - 2), y - j * n - 1 - m * (n - 2)) < r * (.25 + .75 * mix(i * 13 + j * 57)); };
const round_ = (tall, stalk, front) => Object.assign(u => max(u < .5 ? stalk : 0, tall * max(0, 1 - abs(2 * u - 1) ** 2) ** (u < .5 ? .52 : front)), { tall });
const BODIES = {
  guppy: { up: [[0, .055], [.3, .08], [.6, .1], [.84, .078], [.95, .045], [1, 0]], down: [[0, .055], [.35, .1], [.64, .145], [.84, .11], [.95, .062], [1, 0]] },
  tetra: { up: [[0, .044], [.22, .082], [.56, .134], [.8, .108], [.93, .062], [1, 0]], down: [[0, .044], [.2, .08], [.5, .135], [.76, .132], [.92, .076], [1, 0]] },
  torpedo: { up: [[0, .04], [.22, .07], [.56, .118], [.82, .1], [.94, .06], [1, 0]], down: [[0, .04], [.22, .076], [.55, .13], [.82, .112], [.94, .062], [1, 0]] },
  ember: { up: [[0, .04], [.16, .075], [.52, .165], [.8, .12], [.93, .062], [1, 0]], down: [[0, .04], [.14, .08], [.42, .16], [.7, .18], [.88, .11], [1, 0]] },
  galaxy: { up: [[0, .055], [.2, .105], [.55, .16], [.82, .11], [1, 0]], down: [[0, .055], [.2, .11], [.55, .185], [.82, .135], [1, 0]] },
  zebra: { up: [[0, .045], [.25, .072], [.56, .092], [.84, .062], [1, 0]], down: [[0, .045], [.25, .085], [.58, .128], [.84, .1], [.95, .055], [1, 0]] },
  tall: { up: [[0, .05], [.25, .17], [.55, .25], [.82, .15], [1, 0]], down: [[0, .05], [.25, .2], [.6, .27], [.85, .15], [1, 0]] },
  cory: { up: [[0, .048], [.3, .095], [.62, .205], [.8, .168], [.92, .096], [1, 0]], down: [[0, .042], [.25, .078], [.55, .1], [.82, .1], [.94, .078], [1, 0]] },
  pygmy: { up: [[0, .045], [.3, .08], [.6, .155], [.82, .125], [.94, .07], [1, 0]], down: [[0, .042], [.3, .075], [.6, .1], [.85, .095], [1, 0]] },
  rasbora: { up: [[0, .042], [.18, .08], [.52, .182], [.8, .112], [.93, .055], [1, 0]], down: [[0, .042], [.18, .088], [.5, .182], [.8, .132], [.93, .066], [1, 0]] },
  slim: { up: [[0, .038], [.25, .068], [.56, .1], [.84, .075], [1, 0]], down: [[0, .038], [.25, .078], [.58, .115], [.85, .08], [1, 0]] },
  molly: { up: [[0, .085], [.28, .108], [.62, .132], [.82, .082], [.94, .035], [1, 0]], down: [[0, .08], [.3, .115], [.6, .17], [.82, .135], [.94, .07], [1, 0]] },
  platy: { up: [[0, .082], [.24, .125], [.58, .185], [.82, .115], [.94, .055], [1, 0]], down: [[0, .08], [.24, .135], [.56, .21], [.82, .155], [.94, .08], [1, 0]] },
  giant: { up: [[0, .05], [.24, .092], [.56, .146], [.82, .096], [.94, .05], [1, 0]], down: [[0, .05], [.22, .11], [.56, .185], [.82, .142], [.94, .076], [1, 0]] },
  gourami: { up: [[0, .07], [.16, .14], [.5, .215], [.78, .135], [.92, .06], [1, 0]], down: [[0, .07], [.16, .15], [.55, .228], [.8, .16], [.93, .082], [1, 0]] },
  kisser: { up: [[0, .055], [.16, .115], [.5, .18], [.78, .135], [.93, .062], [1, .03]], down: [[0, .055], [.16, .12], [.5, .185], [.78, .13], [.93, .06], [1, .03]] },
  pearl: { up: [[0, .055], [.2, .11], [.52, .172], [.78, .11], [.91, .056], [1, 0]], down: [[0, .055], [.2, .135], [.58, .188], [.82, .125], [.94, .06], [1, 0]] },
  angel: { up: [[0, .06], [.28, .25], [.55, .34], [.79, .215], [.92, .105], [1, 0]], down: [[0, .06], [.28, .25], [.55, .34], [.8, .22], [.93, .1], [1, 0]] },
  // Long and round in front with a flat belly, like something that lies on stones; a pencil; and a killifish with a flat back.
  goby: { up: [[0, .058], [.3, .08], [.62, .108], [.84, .108], [.95, .066], [1, 0]], down: [[0, .055], [.3, .075], [.6, .092], [.84, .082], [.95, .052], [1, 0]] },
  pencil: { up: [[0, .036], [.25, .056], [.55, .078], [.82, .062], [.94, .03], [1, 0]], down: [[0, .036], [.25, .06], [.55, .084], [.82, .062], [.94, .03], [1, 0]] },
  killi: { up: [[0, .06], [.25, .085], [.6, .1], [.85, .085], [.95, .055], [1, .012]], down: [[0, .06], [.25, .095], [.58, .13], [.82, .108], [.94, .062], [1, .012]] },
  // Almost a circle: a steep round forehead, a small mouth, and a short stalk for the tail.
  discus: { up: round_(.392, .075, .5), down: round_(.392, .075, .54) },
};
// Fins are [front, back, height, sweep]. web is the shape of the tail, one of REACH. fan is its half height.
// Optional: fins paints a fin (n 0 back, 1 small back, 2 belly, 3 pelvic; q 0 at the body to 1 at the edge; u along the body), or returns 0 for plain rays.
// spikes cuts the skin between the rays, droop hangs the tail, feelers are threads [start, length, color], iris and brow color the ring of the eye.
const guppy = more => ({ mouth: 'up', at: [.86, .1], long: 40, body: 'guppy', tail: .42, fan: .27, web: 'fan', top: [.52, .26, .13, .16], low: [.42, .24, .08, .1], ...more });
const tetra = more => ({ peak: true, trail: 1.25, long: 38, body: 'tetra', tail: .24, fan: .17, web: 'fork', top: [.63, .4, .145, .1], low: [.46, .08, .1, .06], fat: [.2, .1, .045, .05], ...more });
const cory = more => ({ peak: true, trail: 1.1, mouth: 'low', at: [.83, .4], gill: .7, long: 54, body: 'cory', tail: .22, fan: .15, web: 'fork', top: [.74, .46, .17, .09], low: [.3, .14, .09, .06], fat: [.2, .1, .05, .04], side: [.56, .44, .09, .07], whiskers: true, ...more });
// mark: the body, with v -1 at the back and 1 at the belly. fan paint: q 0 at the root to 1 at the edge, p -1 to 1 across.
const FORMS = {
  guppy: guppy({ fin: 'rose', mark: (u, v, x, y) => v > .3 ? E(2, 'white') : both(x, y, .5 - u * .5, 'aqua', 'blue', .75 - u), paint: (q, p, x, y) => hypot((x % 5) - 2, (y % 5) - 2) < 1.3 && q > .3 ? E(1, 'rose-') : E(2, q < .35 ? 'aqua' : q > .82 ? 'rose' : 'pink') }),
  cobra: guppy({ fin: 'yellow', mark: (u, v) => wave(u, v, 30) > .3 ? E(1, 'coal') : E(2, v > .5 ? 'cream' : 'yellow'), paint: (q, p, x, y) => sin(x * .8 + sin(y * .6) * 2) > .45 ? E(1, 'coal') : E(2, 'yellow') }),
  koi: guppy({ fin: 'red', mark: (u, v, x, y, a, b) => u > .74 + v * .05 || abs(u - .4) < .1 && v < .15 ? E(1, tone(x, y, .45) === 1 ? 'red' : 'orange') : E(2, 'white'), paint: (q, p, x, y) => hypot(q - .5, p + .45) < .19 || hypot(q - .8, p - .1) < .17 || hypot(q - .42, p - .5) < .15 ? E(2, 'white') : E(tone(x, y, .6), q > .85 || tone(x, y, .6) === 1 ? 'red' : 'orange') }),
  endler: guppy({ long: 32, tail: .29, fan: .13, fin: 'yellow', mark: (u, v) => hypot((u - .42) * 2.6, v + .1) < .3 ? E(1, 'coal') : u > .55 && u < .8 && v < .25 ? E(1, 'green') : u < .25 ? E(1, 'orange') : E(2, 'peach'), paint: (q, p) => abs(p) > .55 ? E(1, 'orange') : E(2, 'yellow+') }),
  neon: tetra({ fin: 'silver', mark: (u, v) => abs(v + .18) < .27 && u < .95 && u > .12 ? E(1, v < -.2 ? 'blue+' : 'blue') : v > .1 && u < .52 ? E(2, 'red') : E(2, v < 0 ? 'slate+' : 'silver') }),
  cardinal: tetra({ long: 34, body: 'torpedo', thin: 1.04, fin: 'pink', mark: (u, v) => abs(v + .2) < .27 && u < .95 ? E(1, v < -.22 ? 'blue+' : 'blue') : v > .08 ? E(1, v > .75 ? 'pink' : 'red') : E(2, 'slate+') }),
  ember: tetra({ long: 28, body: 'ember', thin: .92, fin: 'orange', mark: (u, v, x, y) => both(x, y, v < -.2 ? .4 : .1, 'peach', 'orange', .85 - v * .5) }),
  rummy: tetra({ long: 46, body: 'torpedo', fin: 'silver', mark: (u, v) => u > .7 + abs(v) * .06 ? E(1, 'red') : E(2, abs(v + .1) < .2 ? 'silver' : v < 0 ? 'mint+' : 'white'), paint: (q, p) => q > .12 && (abs(p) < .13 || abs(abs(p) - .6) < .14) ? E(1, 'coal') : E(2, 'white') }),
  emperor: tetra({ rays: true, long: 48, body: 'rasbora', thin: .92, tail: .27, fan: .17, web: 'trident', top: [.6, .42, .24, .12], low: [.54, .05, .13, .06], fat: null, fin: 'lilac', iris: 'aqua', mark: (u, v, x, y) => v > .02 && v < .56 && u < .88 ? E(1, v < .14 ? 'deep-' : 'coal') : v > .02 ? E(2, 'cream') : v > -.24 ? E(2, 'blue+') : both(x, y, .3, 'lilac', 'violet', .5), fins: (n, q, u) => n === 2 ? q > .8 ? E(1, 'coal') : q > .5 ? E(2, 'yellow') : E(2, 'lilac+') : 0, paint: (q, p) => abs(p) < .1 ? E(1, 'coal') : E(2, abs(p) > .8 ? 'yellow' : 'lilac+') }),
  bronze: cory({ long: 58, fin: 'peach', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : u > .6 && u < .74 && v < -.42 ? E(2, 'orange-') : u > .74 ? both(x, y, v < .05 ? .55 : .1, 'tan', v < .05 ? 'slate' : 'brown', .5) : v < -.5 ? both(x, y, .5, 'slate+', 'slate', .5) : v < -.12 ? both(x, y, .5, 'gold-', 'brown', .4) : v < .2 ? both(x, y, .45, 'gold', 'tan', .3) : both(x, y, .5, 'peach', 'tan+', .3) }), // yellow to pink body, blue-grey head and back, an orange patch before the back fin (en.wikipedia.org/wiki/Corydoras_aeneus, fishbase.se/summary/7777)
  panda: cory({ long: 48, fin: 'coal', ink: true, pale: 'cream', mark: (u, v) => abs(u - .835 + v * .035) < .115 - max(0, v) * .04 && v < .66 || u < .11 ? E(1, 'coal') : E(2, v > .5 ? 'white' : 'cream'), paint: () => E(2, 'cream') }),
  pygmy: cory({ long: 30, body: 'pygmy', thin: .96, at: [.84, .2], fin: 'silver', mark: (u, v) => abs(v) < .2 ? E(1, 'coal') : v < 0 ? E(2, 'grey') : E(2, 'white') }),
  sterbai: cory({ long: 54, fin: 'orange', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : hypot((x % 5) - 2, ((y + (floor(x / 5) & 1) * 2) % 5) - 2) < (u > .6 ? 1.3 : 1.9) === u > .6 ? E(2, 'cream') : E(1, 'coal') }),
  julii: cory({ long: 52, fin: 'silver', mark: (u, v, x, y, a, b) => v > .55 ? E(2, 'white') : u > .66 ? (dots(a, b, 3, .5) ? E(1, 'coal') : E(2, 'stone')) : abs(v) < .13 && a % 4 < 3 ? E(1, 'coal') : abs(v) < .3 ? E(2, 'white') : dots(a, b, 4, .5) ? E(1, 'coal') : E(2, 'silver'), fins: (n, q) => n === 0 && q > .52 ? E(1, 'coal') : 0, paint: (q, p, x, y) => abs(q * 4.5 % 1 - .5) < .17 && q > .2 ? E(1, 'edge') : E(2, 'silver') }),
  angel: { long: 98, body: 'angel', tail: .2, fan: .13, web: 'paddle', top: [.6, .2, .44, .34], low: [.6, .2, .46, .36], side: [.7, .64, .5, .3], fin: 'cream', mark: (u, v) => abs(u - .85 + v * v * .03) < .035 || abs(u - .54) < .055 || abs(u - .12) < .045 ? E(1, 'coal') : E(2, v < -.35 && u > .55 ? 'yellow' : v > .4 ? 'white' : 'silver') },
  discus: { ribbon: true, trail: 1.3, iris: 'red', at: [.86, .12], long: 104, body: 'discus', tail: .15, fan: .125, web: 'paddle', top: [.84, .02, .08, .05], low: [.64, .02, .08, .05], side: [.72, .67, .16, .1], fin: 'aqua', mark: (u, v) => abs(u - .86 + v * v * .05) < .028 ? E(1, 'coal') : sin(v * 14 + sin(u * 11) * 1.3) > .4 ? E(1, 'aqua') : E(2, u > .73 - v * v * .05 ? 'yellow' : 'peach') },
  harlequin: tetra({ rays: true, long: 44, body: 'rasbora', top: [.6, .38, .17, .09], low: [.46, .14, .12, .07], fat: null, fin: 'orange', mark: (u, v, x, y) => u < .56 - max(0, -v) * .12 && v > -.2 - u * .9 && v < .12 + u * 1.25 ? E(1, 'coal') : both(x, y, v < -.3 ? .35 : .08, 'peach', 'orange', v < .25 ? .7 : .2), paint: (q, p) => E(2, abs(p) > .6 ? 'red' : 'peach') }),
  chili: tetra({ long: 26, body: 'slim', fat: null, tail: .22, fan: .13, top: [.58, .4, .15, .08], low: [.44, .2, .11, .06], fin: 'red', iris: 'white', mark: (u, v) => abs(v - .02) < .34 && u > .06 && u < .8 ? E(1, 'coal') : E(2, v < -.3 ? 'red' : v > .6 ? 'peach' : 'red'), fins: (n, q, u) => u > (n ? .36 : .5) ? E(1, 'coal') : 0, paint: (q, p) => E(2, abs(p) < .4 && q > .5 ? 'peach' : 'red') }),
  scissor: tetra({ rays: true, long: 74, body: 'slim', thin: 1.05, tail: .28, fan: .19, web: 'scissor', top: [.58, .42, .15, .09], low: [.4, .22, .09, .06], fat: null, side: [.56, .48, .08, .06], fin: 'silver', mark: (u, v, x, y) => abs(v + .06) < .09 && u < .8 ? E(1, 'slate') : v < -.45 ? both(x, y, .2, 'mint', 'green', .3) : E(2, v < .1 ? 'silver' : 'white'), paint: (q, p) => abs(p) < .3 ? E(2, 'silver') : q > .52 && q < .78 ? E(1, 'coal') : q >= .78 ? E(2, 'white') : E(2, q > .34 ? 'cream' : 'silver') }),
  molly: { mouth: 'up', at: [.86, .05], long: 64, body: 'molly', tail: .27, fan: .19, web: 'round', top: [.78, .2, .25, .06], low: [.42, .26, .1, .08], side: [.6, .52, .09, .08], fin: 'silver', mark: (u, v, x, y, a, b) => v > .55 ? E(2, u > .6 ? 'peach' : 'white') : dots(a, b, 4, .5) && u < .78 ? E(1, 'leaf') : E(2, v < -.3 ? 'mint' : u > .74 && v > 0 ? 'peach' : 'silver'), fins: (n, q, u, x, y) => n ? 0 : q > .86 ? E(2, 'orange') : dots(x, y, 4, 1) ? E(1, 'slate') : E(2, q > .5 ? 'aqua+' : 'silver'), paint: (q, p, x, y) => q > .84 ? E(2, 'orange') : dots(x, y, 4, 1) && q > .25 ? E(1, 'slate') : E(2, abs(p) < .45 ? 'aqua' : 'aqua+') },
  blackmolly: { mouth: 'up', at: [.86, .05], long: 60, dark: true, body: 'molly', tail: .26, fan: .18, web: 'round', top: [.62, .36, .18, .1], low: [.42, .26, .11, .08], side: [.6, .52, .09, .08], fin: 'coal', ink: true, mark: (u, v, x, y, a, b) => u < .72 && abs(v) < .55 && dots(a, b, 4, 0) ? E(2, 'slate') : abs(u - .75 + v * v * .05) < .012 ? E(2, 'edge') : E(1, 'coal'), fins: (n, q) => n === 0 && q > .84 ? E(2, 'yellow') : 0, paint: q => E(q > .9 ? 2 : 1, q > .9 ? 'edge' : 'coal') },
  platy: { mouth: 'up', at: [.85, .12], rays: true, long: 52, body: 'platy', tail: .24, fan: .17, web: 'round', top: [.62, .36, .16, .09], low: [.42, .26, .1, .07], side: [.6, .52, .09, .07], fin: 'orange', mark: (u, v, x, y) => v > .62 ? E(2, 'cream') : both(x, y, u < .3 ? .5 : .06, u < .35 ? 'orange' : 'yellow', u < .35 ? 'red' : 'orange', .8 - u * .9 - v * .2), paint: (q) => E(2, q > .75 ? 'orange' : 'red') },
  zebra: { peak: true, trail: 1.3, mouth: 'up', at: [.87, .05], gill: .76, long: 46, body: 'zebra', tail: .24, fan: .16, web: 'fork', top: [.5, .3, .13, .08], low: [.44, .12, .12, .06], side: [.6, .54, .07, .06], fin: 'yellow', mark: (u, v) => v > .72 ? E(2, 'white') : sin(v * 11.5 + .4) > 0 ? E(1, 'deep') : E(2, v < 0 ? 'yellow' : 'cream'), fins: (n, q) => n === 2 && (q > .2 && q < .42 || q > .68 && q < .9) ? E(1, 'deep') : 0, paint: (q, p) => abs(p) < .16 || abs(abs(p) - .5) < .13 ? E(1, 'deep') : E(2, 'cream') },
  galaxy: { peak: true, trail: 1, long: 30, body: 'galaxy', thin: .92, tail: .23, fan: .14, web: 'notch', top: [.56, .36, .15, .07], low: [.48, .24, .13, .06], fin: 'orange', iris: 'yellow', mark: (u, v, x, y, a, b) => v > .6 ? E(2, 'orange') : u < .74 && dots(a, b, 3, .5) ? E(2, 'white') : E(1, u > .78 ? 'slate' : 'deep-'), fins: (n, q) => q > .4 && q < .72 ? E(1, 'coal') : E(2, 'red'), paint: (q, p) => abs(abs(p) - .5) < .17 ? E(1, 'coal') : E(2, abs(p) < .4 ? 'peach' : 'red') },
  giant: { peak: true, trail: 1.3, mouth: 'up', at: [.86, .1], rays: true, long: 78, body: 'giant', tail: .23, fan: .17, web: 'fork', top: [.52, .26, .13, .08], low: [.48, .1, .13, .07], side: [.6, .54, .08, .06], fin: 'peach', mark: (u, v) => v > .7 ? E(2, 'white') : u > .78 ? E(2, v < -.3 ? 'slate' : u > .84 ? 'silver' : 'yellow') : abs(v + .08) < .14 || abs(v - .38 + u * .1) < .09 || abs(v + .52 - u * .1) < .08 ? E(1, 'deep') : v < -.62 ? E(2, 'green') : abs(v + .08) < .26 || abs(v - .5) < .07 ? E(2, 'yellow') : E(2, 'blue+'), paint: (q, p) => abs(p) < .15 ? E(1, 'deep') : E(2, 'peach') },
  // Version 14, December 2026. Licorice gourami: brown and cream stripes, fins with a pale edge, a black band and blue spots in it (seriouslyfish.com/species/parosphromenus-deissneri).
  paro: { mouth: 'up', at: [.87, .12], rays: true, long: 41, body: 'slim', thin: 1.12, tail: .26, fan: .17, web: 'spade', top: [.7, .1, .15, .09], low: [.62, .08, .16, .1], side: [.66, .6, .2, .16], fin: 'aqua', iris: 'aqua', mark: (u, v) => abs(v + .32) < .2 || abs(v - .3) < .2 ? E(1, 'bark') : E(2, v > .5 ? 'tan' : 'cream'), fins: (n, q, u, x) => n === 3 ? E(2, q > .7 ? 'white' : 'aqua') : q > .86 ? E(2, 'white') : q > .62 ? E(1, 'coal') : q > .36 ? x % 4 < 2 ? E(1, 'aqua') : E(1, 'coal') : E(1, 'wine'), paint: (q, p, x, y) => q > .88 || abs(p) > .93 ? E(2, 'white') : q > .68 ? E(1, 'coal') : q > .46 ? (x + y) % 4 < 2 ? E(1, 'aqua') : E(1, 'coal') : E(1, 'wine') },
  // Hockeystick pencilfish: a broad brown stripe that runs on into the lower half of the tail, silver-grey above it (seriouslyfish.com/species/nannostomus-eques). night: the bars it wears after dark.
  pencil: tetra({ mouth: 'up', at: [.88, .1], long: 42, body: 'pencil', trail: 1, tail: .2, fan: .13, top: [.6, .46, .13, .05], low: [.34, .2, .08, .04], fat: null, side: [.54, .47, .08, .05], fin: 'silver', mark: (u, v) => v > .02 && v < .62 ? E(1, 'bark') : v >= .62 ? E(2, 'white') : v > -.35 ? E(2, 'silver') : v > -.6 ? E(1, 'brown') : E(2, 'tan'), night: (u, v) => [.2, .45, .7].some(b => abs(u - b) < .06) ? E(1, 'brown') : E(2, v > .5 ? 'cream' : 'tan'), fins: n => n === 2 ? E(1, 'red') : 0, paint: (q, p) => p > .06 ? E(1, q > .3 && q < .62 ? 'red' : 'coal') : E(2, 'silver') }),
  // Clown killifish: four dark bands on cream, and a tail like a small flame (aquariumcoop.com, tfhmagazine.com).
  clownkilli: { mouth: 'up', at: [.87, .02], rays: true, long: 36, body: 'killi', thin: .78, tail: .3, fan: .125, web: 'flame', top: [.36, .2, .15, .13], low: [.42, .2, .15, .1], side: [.56, .5, .09, .07], fin: 'aqua', iris: 'aqua', mark: (u, v) => u > .74 && u < .9 || u > .47 && u < .62 || u > .23 && u < .36 || u < .1 ? E(1, 'coal') : E(2, v < 0 ? 'yellow' : 'cream'), fins: (n, q) => n === 0 ? E(1, q > .5 ? 'red' : 'orange') : n === 2 ? E(2, q > .7 ? 'red' : 'aqua') : 0, paint: (q, p) => abs(p) < .2 ? E(1, q > .5 ? 'orange' : 'red') : abs(p) < .52 ? E(2, 'aqua') : E(1, 'deep') },
  // Gardneri killifish: steel blue with rows of red dots, yellow edges on the fins.
  killi: { mouth: 'up', at: [.87, .06], rays: true, long: 64, body: 'killi', tail: .25, fan: .175, web: 'notch', top: [.42, .16, .15, .12], low: [.46, .18, .15, .11], side: [.58, .52, .08, .07], fin: 'aqua', iris: 'yellow', mark: (u, v, x, y, a, b) => dots(a, b, 5, 1) && v < .7 ? E(1, 'red') : u < .5 ? E(1, v < -.2 ? 'blue' : 'aqua') : both(a, b, .3, 'aqua', 'green', v < 0 ? .5 : .2), fins: (n, q, u, x, y) => n === 3 ? 0 : q > .84 ? E(2, 'yellow') : q > .68 ? E(1, 'red') : dots(x, y, 5, 1) ? E(1, 'red') : E(2, 'aqua'), paint: (q, p, x, y) => abs(p) > .8 ? E(2, 'yellow') : abs(p) > .64 ? E(1, 'red') : dots(x, y, 5, 1) ? E(1, 'red') : E(2, 'aqua') },
  // Bumblebee goby: black and yellow bands, and two back fins.
  bumble: { at: [.84, .28], long: 36, body: 'goby', thin: 1.12, tail: .2, fan: .13, web: 'round', top: [.7, .5, .12, .05], fat: [.44, .2, .11, .05], low: [.42, .2, .09, .05], side: [.7, .62, .07, .05], fin: 'cream', mark: (u, v) => u > .78 + v * .03 && u < .9 || u > .5 && u < .68 || u > .22 && u < .38 || u < .06 ? E(1, 'coal') : E(2, u > .68 ? 'orange' : 'yellow'), fins: (n, q, u) => n === 0 ? E(1, 'coal') : n < 3 && u > .22 && u < .4 ? E(1, 'coal') : 0 },
  // Blue neon goby: the male shines blue-green to violet and has a narrow red edge on his back fins (fishbase.se/summary/51779).
  neongoby: { at: [.86, .3], long: 52, body: 'goby', thin: .86, tail: .19, fan: .13, web: 'round', top: [.7, .5, .13, .06], fat: [.46, .14, .12, .05], low: [.44, .14, .08, .05], side: [.72, .64, .08, .05], fin: 'slate', iris: 'aqua', mark: (u, v) => v < -.5 ? E(1, 'slate') : v < .12 ? E(1, u > .8 ? 'aqua' : v < -.15 ? 'blue+' : 'blue') : v < .55 ? E(1, 'deep') : E(2, 'silver'), fins: (n, q) => n < 2 ? E(1, q > .82 ? 'red' : q > .4 ? 'deep' : 'blue') : 0, paint: (q, p) => E(1, q > .86 ? 'red' : abs(p) < .5 ? 'deep' : 'blue') },
  // A flat, high body, long low fins that mirror each other, and thick lips.
  kisser: { rays: true, long: 114, body: 'kisser', tail: .17, fan: .13, web: 'notch', top: [.74, .06, .075, .05], low: [.62, .05, .08, .05], side: [.66, .58, .07, .06], lips: true, fin: 'pink', mark: (u, v, x, y, a, b) => abs(u - .72 + v * v * .05) < .012 ? E(2, 'rose') : v > .5 ? E(2, 'white') : v < .3 && u < .68 && dots(a, b, 7, .5) ? E(2, 'silver') : both(x, y, v < -.4 ? .35 : .08, 'peach+', 'pink', .3 - v * .5) },
  dwarfg: { mouth: 'up', at: [.84, .12], long: 60, body: 'gourami', tail: .2, fan: .16, web: 'round', top: [.76, .1, .13, .07], low: [.68, .06, .14, .07], feelers: [.74, .42, 'orange'], fin: 'red', mark: (u, v, x, y) => u > .76 ? (v > .15 ? E(1, 'blue') : both(x, y, .3, 'orange', 'red', .5)) : sin((u - v * .05) * 48 + sin(v * 9) * .5) > .05 ? E(1, 'red') : E(2, v > .5 ? 'blue' : 'aqua'), fins: (n, q, u, x, y) => q > .84 ? E(1, 'red') : dots(x, y, 4, 1) ? E(1, 'red') : E(2, 'aqua'), paint: (q, p, x, y) => q > .85 ? E(1, 'red') : dots(x, y, 4, 1) ? E(2, 'aqua') : E(1, 'red') },
  honey: { mouth: 'up', at: [.84, .12], rays: true, long: 48, dark: true, body: 'gourami', thin: .9, tail: .21, fan: .15, web: 'round', top: [.72, .12, .12, .07], low: [.66, .06, .14, .07], feelers: [.74, .4, 'gold'], fin: 'yellow', mark: (u, v, x, y) => v > .28 + (.9 - u) * .55 && u > .3 && u < .97 ? E(1, 'coal') : both(x, y, .08, 'gold', 'orange', u < .5 && v < .2 ? .25 : .06), fins: (n, q, u) => n === 2 ? (u > .42 && q < .55 ? E(1, 'coal') : E(2, 'orange')) : q > .7 ? E(2, 'yellow+') : 0, paint: q => E(2, q > .8 ? 'yellow+' : 'gold') },
  pearl: { mouth: 'up', at: [.85, .1], rays: true, long: 82, body: 'pearl', tail: .2, fan: .15, web: 'notch', top: [.5, .24, .2, .14], low: [.7, .05, .16, .1], feelers: [.74, .5, 'orange'], fin: 'tan', mark: (u, v, x, y, a, b) => abs(v + .06) < .085 && u < .93 && (a % 7 < 6) ? E(1, 'coal') : u > .56 && v > .3 && v > 1.5 - u * 1.35 ? both(x, y, .15, 'orange', 'red', u > .8 ? .1 : .3) : abs(v) < .84 && u < .8 && dots(a, b, 5, 1) ? E(2, 'white') : E(v < .5 && (x + y) % 2 ? 1 : 2, v < -.3 ? 'brown' : 'tan'), fins: (n, q, u, x, y) => n === 2 && u > .5 ? E(2, 'orange') : dots(x, y, 5, 1) ? E(2, 'white') : 0, paint: (q, p, x, y) => dots(x, y, 5, 1) ? E(2, 'white') : E(2, 'tan') },
};
// Real varieties, one or more per kind. A variety may replace any part of its form: mark, body, web, tail, top, low, fins, paint and so on.
// swap changes colors, pale turns dark patterns light, eye is the pupil, long stretches the fins.
const PALE = { coal: 'cream', edge: 'peach', brown: 'cream', tan: 'white', green: 'pink', leaf: 'pink', slate: 'pink', grey: 'white', mint: 'white', silver: 'white' };
export const VARIETY = {
  guppy: [{ name: 'Albino guppy', pale: true, eye: 'red', swap: { aqua: 'cream', blue: 'peach', rose: 'red', pink: 'peach' } }],
  cobra: [{ name: 'Red cobra guppy', swap: { yellow: 'red', coal: 'cream', cream: 'peach' } }],
  koi: [{ name: 'Tuxedo koi guppy', mark: (u, v, x, y, a, b) => u < .56 + v * .05 ? E(1, 'coal') : FORMS.koi.mark(u, v, x, y, a, b) }],
  neon: [{ name: 'Black neon tetra', brow: 'red', thin: 1.1, mark: (u, v) => v > -.05 && v < .42 && u < .93 ? E(1, 'coal') : v > -.36 && v < 0 ? E(2, 'white') : E(2, v < 0 ? 'olive' : v > .75 ? 'white' : 'grey') }],
  cardinal: [{ name: 'Green neon tetra', fin: 'silver', mark: (u, v) => abs(v + .06) < .34 && u < .95 ? E(1, v < -.12 ? 'aqua' : 'blue') : v > .28 && u < .42 ? E(2, 'rose') : E(2, v < 0 ? 'olive' : 'silver') }],
  ember: [{ name: 'Serpae tetra', iris: 'cream', body: 'rasbora', thin: 1.05, fin: 'red', fat: null, mark: (u, v, x, y) => abs(u - .65 + v * .03) < .035 - max(0, v) * .05 && v < .35 && v > -.7 ? E(1, 'coal') : both(x, y, v < -.2 ? .35 : .1, 'red', 'wine', .35 - v * .5), fins: (n, q) => n === 0 ? q > .8 ? E(2, 'white') : E(1, 'coal') : n === 2 && q > .82 ? E(1, 'coal') : 0, paint: () => E(2, 'red') }],
  rummy: [{ name: 'Albino rummy-nose', pale: true, eye: 'red', swap: { ...PALE, mint: 'cream' } }],
  emperor: [{ name: 'Black emperor tetra', dark: true, fin: 'coal', mark: (u, v, x, y) => v > .7 ? E(2, 'slate') : v > -.35 && v < -.1 && u < .9 ? E(2, 'deep') : E(1, v < -.35 ? 'edge-' : 'coal'), fins: (n, q) => q > .8 ? E(2, 'yellow') : E(1, 'coal'), paint: (q, p) => abs(p) < .1 ? E(1, 'coal') : E(2, abs(p) > .8 ? 'yellow' : 'edge') }],
  bronze: [{ name: 'Albino cory', pale: true, eye: 'red', swap: { ...PALE, peach: 'pink' } }],
  pygmy: [{ name: 'Albino pygmy cory', pale: true, eye: 'red', swap: { ...PALE, coal: 'peach' } }],
  sterbai: [{ name: 'Albino Sterbai cory', pale: true, eye: 'red', swap: { coal: 'peach', cream: 'white' } }],
  julii: [{ name: 'Three-line cory', mark: (u, v, x, y, a, b) => v > .6 ? E(2, 'white') : u > .64 ? (sin(a * 1.15 + sin(b * 1.3) * 1.6) > .25 ? E(1, 'coal') : E(2, 'cream')) : abs(v + .02) < .15 ? E(1, 'coal') : abs(v + .02) < .36 ? E(2, 'white') : (floor(a / 2) + floor(b / 2)) % 3 === 0 ? E(1, 'coal') : E(2, 'stone') }],
  cherry: [{ name: 'Yellow shrimp', swap: { red: 'yellow', rose: 'yellow' } }, { name: 'Green jade shrimp', swap: { red: 'leaf', rose: 'green' } }],
  blue: [{ name: 'Blue rili shrimp', skin: (s, v, x, y) => s > .3 && s < .66 ? E(2, 'w1') : SHRIMP.blue.skin(s, v, x, y) }],
  matano: [{ name: 'Blue bolt shrimp', legs: 'blue', skin: (s, v, x, y) => both(x, y, s > .62 ? .8 : .1, s > .62 ? 'blue' : 'w2', s > .62 ? 'deep' : 'blue', s > .62 ? s - .2 : s * .8) }],
  amano: [{ name: 'Snow Amano shrimp', pale: true, swap: { tan: 'white', bark: 'stone', silver: 'white', grey: 'silver' } }],
  crystal: [{ name: 'Crystal black shrimp', swap: { red: 'coal', pink: 'grey' } }],
  angel: [{ name: 'Koi angelfish', mark: (u, v) => u > .62 && v < .1 ? E(2, 'orange') : wave(u, v, 8) > .62 ? E(1, 'coal') : E(2, 'white'), swap: { cream: 'white' } }],
  discus: [{ name: 'Blue diamond discus', mark: (u, v, x, y) => both(x, y, .2, 'aqua', 'blue', .55 - v * .4), swap: {} }],
  harlequin: [{ name: 'Black harlequin rasbora', mark: (u, v, x, y) => u < .74 && v < .72 ? E(1, 'coal') : E(2, v < 0 ? 'orange' : 'peach') }],
  chili: [{ name: 'Phoenix rasbora', fin: 'orange', iris: 'white', mark: (u, v) => abs(v) < .4 && (u > .48 && u < .74 || u > .3 && u < .38 || u < .1) ? E(1, 'coal') : E(2, v > .5 ? 'peach' : 'orange'), fins: () => 0, paint: () => E(2, 'peach') }],
  scissor: [{ name: 'Albino scissortail rasbora', pale: true, eye: 'red', swap: { ...PALE, coal: 'peach', slate: 'peach', mint: 'cream', green: 'peach' } }],
  molly: [{ name: 'Dalmatian molly', mark: (u, v, x, y, a, b) => spots(a, b, 5, 2.4) ? E(1, 'coal') : E(2, 'white'), fins: (n, q, u, x, y) => spots(x, y, 5, 2.4) ? E(1, 'coal') : E(2, 'white'), paint: (q, p, x, y) => spots(x, y, 5, 2.4) ? E(1, 'coal') : E(2, 'white') }],
  blackmolly: [{ name: 'Lyretail black molly', web: 'lyre', tail: .4, fan: .23, fins: () => 0 }],
  platy: [
    { name: 'Red wag platy', fin: 'coal', ink: true, mark: (u, v, x, y) => both(x, y, .15, 'red', 'wine', .45 - v * .4), paint: () => E(1, 'coal') },
    { name: 'Mickey Mouse platy', fin: 'yellow', mark: (u, v, x, y) => hypot((u - .11) * 1.1, v * .11) < .085 || hypot((u - .22) * 1.1, (abs(v) - .62) * .13) < .045 ? E(1, 'coal') : v > .6 ? E(2, 'white') : both(x, y, .05, 'yellow', 'gold', .3 - v * .4), paint: () => E(2, 'yellow+') },
  ],
  killi: [{ name: 'Gold gardneri killifish', mark: (u, v, x, y, a, b) => dots(a, b, 5, 1) && v < .7 ? E(1, 'red') : E(2, v < -.3 ? 'gold' : 'yellow'), fins: (n, q, u, x, y) => n === 3 ? 0 : q > .84 ? E(2, 'white') : dots(x, y, 5, 1) ? E(1, 'red') : E(2, 'yellow'), paint: (q, p, x, y) => abs(p) > .8 ? E(2, 'white') : dots(x, y, 5, 1) ? E(1, 'red') : E(2, 'yellow') }],
  nerite: [{ name: 'Red spotted nerite', skin: 'spots' }, { name: 'Olive nerite', skin: 'olive' }], ramshorn: [{ name: 'Blue ramshorn snail', shell: 'slate', foot: 'grey' }, { name: 'Pink ramshorn snail', shell: 'pink', foot: 'pink' }],
  zebra: [{ name: 'Longfin zebra danio', long: 1.7 }, { name: 'Leopard danio', mark: (u, v, x, y, a, b) => v > .65 ? E(2, 'white') : dots(a, b, 3, .5) ? E(1, 'deep') : E(2, 'yellow'), fins: () => 0, paint: (q, p, x, y) => dots(x, y, 3, .5) ? E(1, 'deep') : E(2, 'cream') }],
  galaxy: [{ name: 'Emerald dwarf danio', fin: 'peach', mark: (u, v) => v > .65 ? E(2, 'peach') : u < .08 ? E(1, 'coal') : u < .8 && sin(u * 48) > .1 ? E(1, 'deep') : E(2, u > .8 ? 'orange' : 'green'), fins: () => 0, paint: () => E(2, 'peach') }],
  giant: [{ name: 'Golden giant danio', fin: 'cream', pale: true, swap: { deep: 'peach', blue: 'cream', green: 'gold', slate: 'peach', silver: 'cream' } }],
  kisser: [
    { name: 'Green kissing gourami', fin: 'brown', mark: (u, v, x, y, a, b) => v > .6 ? E(2, 'silver') : (b % 4 === 0 && a % 3 < 2 && u < .8) ? E(1, 'olive-') : both(x, y, .12 - v * .2, 'mint+', 'olive', .4 - v * .3), fins: (n, q) => q < .3 ? E(1, 'bark') : E(1, 'brown'), paint: () => E(2, 'olive') },
    { name: 'Balloon kissing gourami', thin: 1.42, fan: .15 },
  ],
  dwarfg: [
    { name: 'Powder blue dwarf gourami', fin: 'blue', mark: (u, v, x, y, a, b) => u > .82 ? E(2, 'silver') : sin(u * 48) > .72 ? E(1, 'rose') : E(2, dots(a, b, 3, .5) ? 'w1' : 'aqua'), fins: (n, q, u, x, y) => q > .84 ? E(1, 'rose') : E(2, 'aqua'), paint: (q) => E(2, q > .85 ? 'rose' : 'aqua') },
    { name: 'Flame dwarf gourami', mark: (u, v, x, y) => v > .3 && u > .72 ? E(1, 'blue') : both(x, y, .2, 'orange', 'red', .7 - v * .3), fins: (n, q) => n ? 0 : E(2, q > .75 ? 'red' : 'blue'), paint: () => E(2, 'red') },
  ],
  honey: [{ name: 'Sunset honey gourami', fin: 'orange', mark: (u, v, x, y) => v > .7 ? E(2, 'yellow') : both(x, y, .1, 'orange', 'red', u < .5 ? .5 : .15), fins: (n, q) => q > .7 ? E(2, 'yellow') : E(2, 'orange'), paint: q => E(2, q > .8 ? 'orange' : 'red') }],
  pearl: [{ name: 'Leucistic pearl gourami', pale: true, belly: 'white', swap: { coal: 'peach', brown: 'cream', tan: 'cream' } }],
};
Object.assign(BODIES, BIG_BODIES); Object.assign(FORMS, BIG_FORMS); Object.assign(VARIETY, BIG_VARIETY);
// The outline of a fin, from front to back: a rounded sail, or the short triangle of tetras, rasboras, danios and corys.
const rise = t => sin(PI * t ** .75) ** .85, peak = t => t < .3 ? sin(PI / 2 * t / .3) ** .8 : max(0, 1 - ((t - .3) / .7) ** 1.35) * (1 - .12 * (t - .3));
// The fins of a discus run along the whole body and get a little higher toward the tail, so body and fins make one disc.
const ribbon = t => min(1, t / .12) ** .7 * (.55 + .45 * t) * (t > .86 ? max(0, 1 - ((t - .86) / .14) ** 2) ** .5 : 1);
// How far the tail reaches at p, from 0 in the middle to 1 at the outer edge.
const REACH = {
  trident: p => p < .16 ? 1 : (.5 + .32 * sin(PI / 2 * min(1, p / .72)) ** 2) * (p > .72 ? 1 - ((p - .72) / .28) ** 2 * .45 : 1),
  scissor: p => (.3 + .7 * sin(PI / 2 * min(1, p / .72)) ** 2.2) * (p > .72 ? 1 - ((p - .72) / .28) ** 2 * .5 : 1),
  notch: p => (.84 + .16 * sin(PI / 2 * min(1, p / .7)) ** 2) * (p > .7 ? 1 - ((p - .7) / .3) ** 2 * .35 : 1),
  flame: p => 1 - .62 * p ** .85, round: p => 1 - .3 * p ** 4, spade: p => 1 - .5 * p ** 1.4, delta: p => 1 - .05 * p ** 2 - .12 * p ** 12, lyre: p => .5 + .5 * p ** 2.6 - .2 * p ** 14,
  split: p => (.22 + .78 * sin(PI / 2 * min(1, p / .34)) ** .8) * (1 - .3 * max(0, (p - .6) / .4) ** 3),
  fork: p => (.42 + .58 * sin(PI / 2 * min(1, p / .7)) ** 1.6) * (p > .7 ? 1 - ((p - .7) / .3) ** 2 * .5 : 1),
  fan: p => 1 - .32 * p ** 5, moon: p => 1 - .1 * p ** 6, paddle: p => .9 + .1 * p - .4 * p ** 7,
};
// state 1: a mother with a round belly. state 5: fins spread wide.
function fish(s, L, frame, color, variety, state, y) {
  // A variety may change anything about its form. Its long stretches the fins, and its belly replaces pale.
  if (variety) s = { ...s, ...variety, long: s.long, pale: variety.belly ?? s.pale };
  if (y) L *= longer(y, 1 - s.tail);
  const st = LOOK, B = BODIES[s.body], fat = st.fat * (s.thin ?? 1) * (y?.slim ?? 1), grow = st.fin * (state === 5 ? 1.22 : 1) * (variety?.long ?? 1) * (y?.fins ?? 1), up0 = B.up.tall ? B.up : profile(B.up), flat0 = B.down.tall ? B.down : profile(B.down), tallest = b => b.tall ?? max(...b.map(p => p[1])), down0 = state === 1 ? u => flat0(u) + .125 * Math.exp(-(((u - .43) / .2) ** 2)) : flat0;
  // Deep fish are round already, so Storybook does not blow them up as much.
  const deep = s.body === 'discus' || s.body === 'angel', wide = deep ? (1 + (fat - 1) * .25) * (y?.slim ?? 1) : fat, up = u => up0(u) * L * wide, down = u => down0(u) * L * wide;
  const tail = L * s.tail * st.tail * (variety?.long ? 1.35 : 1) * (y?.fins ?? 1), body = L * (1 - s.tail), fan = L * s.fan * ((y ? grow / y.fins : grow) + 1) / 2 * 1.12 * (y ? lerp(y.fins, 1, .25) : 1), reach = f => f ? f[2] * L * grow : 0;
  const cy = ceil(max(tallest(B.up) * L * wide + reach(s.top) * .95, (tallest(B.down) + (state === 1 ? .12 : 0)) * L * wide + max(reach(s.low), reach(s.side) * .8, s.feelers ? s.feelers[1] * L * .85 : 0), fan) + 5 + L * (s.droop ?? 0) * .7), trail = s.trail ?? (deep ? 1 + (st.trail - 1) * .22 : st.trail), rises = s.ribbon ? ribbon : s.peak ? peak : rise, over = max(0, ...[s.top, s.low].filter(Boolean).map(f => f[3] * L * trail - f[1] * body - tail)), g = grid(tail + body + over + 8 + ceil(tail * .08) + (s.lips ? L * .06 : 0), cy * 2 + 1), root = tail + over + 3 + ceil(tail * .08), nose = root + body;
  // Discus, angelfish and gouramis hold the body still and row with their side fins.
  const glides = deep || s.body === 'gourami' || s.body === 'pearl' || s.body === 'kisser', phase = frame * PI / 4, bend = x => { const k = max(0, (nose - x) / L); return sin(phase + k * 3.4) * L * .062 * st.wave * k ** 1.8 * .1; }; // almost still from the side: swimSide does the swinging
  const mark = state === 9 && s.night ? s.night : variety?.mark ?? s.mark, swap = variety?.swap;
  const tint = (cell, ray) => { if (!cell) return cell; const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && !ray && (cell & 7) === 1 ? cell + 1 : cell; };
  // A fin: its outline follows the body and rises by rise(), leaning back. Points run from front to back.
  const fin = (f, dir) => {
    if (!f) return null;
    const [a, b, tall, sweep] = f, edge = dir < 0 ? up : down, pts = [], h = tall * L * grow, lean = sweep * L * trail;
    const steps = s.spikes ? 56 : 20;
    for (let i = 0; i <= steps; i++) { const t = i / steps, u = lerp(a, b, t), r = rises(t) * (1 - (s.spikes ?? 0) * abs(sin(t * PI * 7))); pts.push([root + u * body - lean * r, dir * (edge(u) * .9 + h * r)]); }
    for (let i = 10; i >= 0; i--) { const u = lerp(a, b, i / 10); pts.push([root + u * body, dir * edge(u) * .55]); }
    return { a, b, pts, h, lean, dir, x0: min(...pts.map(p => p[0])) - 1, x1: max(...pts.map(p => p[0])) + 1, y0: min(...pts.map(p => p[1])), y1: max(...pts.map(p => p[1])) };
  };
  const inside = (f, x, y) => { if (!f || x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1) return false; let hit = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
  const fins = [fin(s.top, -1), fin(s.fat, -1), fin(s.low, 1), fin(s.side, 1)], gap = 3;
  fins.forEach((f, n) => f && (f.n = n));
  const finPaint = (f, x, y, pale) => {
    let u = (x - root) / body, q = 0;
    for (let i = 0; i < 4; i++) { q = clamp((abs(y) - (f.dir < 0 ? up : down)(clamp(u, 0, 1)) * .9) / max(1, f.h), 0, 1); u = (x + f.lean * q - root) / body; } // where this ray starts on the body
    const k = floor(u * body * (L > 60 ? .8 : 1) + 99) % gap, name = pale ?? s.fin;
    const own = s.fins?.(f.n, clamp(q / max(.2, rises(clamp((f.a - u) / (f.a - f.b), 0, 1))), 0, 1), u, round(x - root) + 200, round(y) + 200);
    const tip = q / max(.2, rises(clamp((f.a - u) / (f.a - f.b), 0, 1)));
    if (own) return k === 0 && tip > .12 ? darker(own) : own;
    const cell = E(s.ink && !pale ? 1 : k === 0 ? 1 : 2, name);
    return k === 0 && tip < .86 ? darker(cell) : color && tip > .7 && L > 30 && !s.ink ? lighter(cell) : cell; // thin and pale toward the edge
  };
  // The tail opens from a point inside the body, so it starts as wide as the body ends.
  const half = clamp(atan2(fan, tail * .9), .3, 1.45) + (s.web === 'moon' ? .28 : 0), start = up(0) * .9, far = tail + start;
  const tailAt = (x, y) => {
    if (s.droop) y -= s.droop * L * (max(0, root + start - x) / far) ** 2;
    const dx = root + start - x, r = hypot(dx, y), flow = sin(phase + r / far * 4) * .12 * r / far, a = atan2(y, dx) + flow, p = a / half;
    if (dx <= 0 || abs(p) > 1) return 0;
    const ray = abs(sin(a * (s.web === 'fan' || s.web === 'moon' ? 15 : 11) * (L > 60 ? 1.5 : 1))), out = far * REACH[s.web](abs(p)) * (1 + (s.web === 'fork' ? .15 * abs(p) : .06 * cos(a * 16))) * (s.spikes ? 1 - s.spikes * abs(sin(a * 11.25)) : 1), q = r / out;
    if (q > 1) return 0;
    const cell = s.paint ? s.paint(q, p, round(x), round(y) + 200) : E(ray < .3 ? 1 : 2, s.fin);
    return ray < .28 && q > .2 ? darker(s.rays && ray < .2 && (cell & 7) === 2 ? cell - 1 : cell) : cell;
  };
  const column = Array.from({ length: g.w }, (_, x) => { const u = clamp((x - root) / body, 0, 1); return [bend(x), up(u), down(u)]; });
  const part = new Uint8Array(g.w * g.h); g.f = new Int8Array(g.w * g.h);
  each(g, (x, y) => {
    const [sway, above, below] = column[x], v = y - cy - sway, u = (x - root) / body;
    if (u >= 0 && u <= 1) { const h = v < 0 ? above : below; if (abs(v) <= h) { part[y * g.w + x] = 1; g.f[y * g.w + x] = tube(v / max(1, h), x, y); return state === 1 && hypot((u - .27) * 2.4, v / max(1, h) - .45) < .2 ? E(1, 'edge') : tint(mark(u, v / max(1, h), x, y, round(x - root) + 200, round(v) + 200)); } }
    // Fins ripple too, more toward their tips.
    for (const f of fins) if (f && v * f.dir > 0) { const out = clamp((abs(v) - (f.dir < 0 ? above : below)) / f.h, 0, 1), fx = x + sin(phase - out * 3) * L * .035 * out; if (!inside(f, fx, v)) continue; const cell = tint(finPaint(f, fx, v, f.dir > 0 ? s.pale : undefined), true); if (cell) { part[y * g.w + x] = 2; return cell; } }
    return x < root + start ? tint(tailAt(x, v)) : 0;
  });
  // A darker row where a fin leaves the body, and the edge of the gill cover.
  if (color && L > 30) for (let y = 1; y < g.h - 1; y++) for (let x = 0; x < g.w - 1; x++) { const k = y * g.w + x; if (g.d[k] && part[k] !== 1 && (part[k] === 2 && (part[k - g.w] === 1 || part[k + g.w] === 1) || !part[k] && part[k + 1] === 1)) g.d[k] = darker(g.d[k]); }
  if (color && L > 38 && s.gill !== 0) for (let v = -.42; v <= .6; v += .6 / L) { const u = (s.gill ?? .72) - .05 * cos(v * 2.4), h = v < 0 ? up(u) : down(u), k = round(cy + bend(root + u * body) + h * v) * g.w + round(root + u * body), c = g.d[k]; if (c && hue(c) <= N && base(hue(c)) !== COLOR.coal) g.d[k] = darker(c); }
  const at = u => root + u * body, mid = u => cy + bend(at(u)), draw = (x, y, name, ink = 1) => put(g, x, y, E(ink, name));
  if (s.whiskers) for (const [dx, dy] of [[.045, .06], [-.01, .1]]) line(g, nose - 1, mid(1) + down(.92) * .7, nose - 1 + L * dx, mid(1) + down(.92) * .7 + L * dy, E(5, 'edge') | FREE);
  // Threads under a gourami, felt forward and back.
  if (s.feelers) for (const k of [0, 1]) {
    const [u, len, name] = s.feelers, x = at(u - k * .03), y = mid(u) + down(u) * .85, l = len * L * (1 - k * .15), sway = sin(phase + k * 1.4) * L * .03;
    path(g, curve([[x, y], [x - l * .22 - sway * .4, y + l * .4], [x - l * .62 - sway, y + l * .72 + k * 2], [x - l - sway, y + l * .8 + k * 3 + sway]], 6), tint(E(5, name)) | FREE);
  }
  swimSide(g, at(.62), L * .9, phase, glides ? .12 : state === 6 ? .6 : s.web === 'fan' ? .3 : .38); // state 6: hard tail beats in a dart
  const was = g.d.slice();
  // Side fin: a small leaf that flaps.
  if (L > 24) {
    const n = L * .135, flap = .55 + sin(phase * (glides ? 1 : 2)) * (glides ? .5 : .22), x0 = at(.64), y0 = mid(.64) + down(.64) * .3, base_ = tint(E(2, s.pale ?? (s.ink ? 'silver' : s.fin)));
    for (let i = 0; i <= n; i++) { const w = sin(PI * min(1, (i + 1) / (n + 1)) ** .7) * n * .3; for (let k = -w; k <= w; k++) put(g, x0 - i, y0 + i * flap + k, k > w - 1 || i > n - 1 ? darker(base_) - 1 : lighter(base_)); }
  }
  // Eye: a pupil in a light ring, with a glint.
  const r = max(.7, L * st.eye * (deep ? .7 : 1) * (y?.eye ?? 1)), snap = v => r < 2.2 ? floor(v) + .5 : round(v), ex = snap(at(s.at?.[0] ?? .845)), ey = snap(mid(s.at?.[0] ?? .845) - up(s.at?.[0] ?? .845) * (s.at?.[1] ?? .22)), ring = r + .9;
  for (let x = floor(ex) - 6; x <= ex + 6; x++) for (let y = floor(ey) - 6; y <= ey + 6; y++) { const d = hypot(x - ex, y - ey); if (d <= r) draw(x, y, variety?.eye ?? 'coal', 1); else if (d <= ring && (!color || L > 30 || s.iris && L > 18)) draw(x, y, y < ey && s.brow || s.iris || (color && y > ey + r * .6 ? 'silver' : 'white'), 2); } // the ring is a little darker below, so the eye looks round
  if (L > 24) { const gx = ex + (r < 2.2 ? .5 : r * .45), gy = ey - (r < 2.2 ? .5 : r * .45); draw(gx, gy, 'white', 2); if (r > 2.6) { draw(gx - 1, gy, 'white', 2); draw(gx, gy + 1, 'white', 2); } }
  // Kissing gouramis push out their lips. state 2: a kiss.
  if (s.lips) { const out = state === 2 ? L * .055 : L * .02, y0 = mid(1); for (let x = -L * .02; x <= out; x += .5) { const h = L * (state === 2 ? .02 + .016 * max(0, x / out) : .026); for (let k = -h; k <= h; k++) put(g, nose + x, y0 + k, tint(E(2, abs(k) < .8 && x > out - 2 ? 'rose-' : x > out - 3 ? 'rose' : 'pink'))); } }
  // The mouth: turned up in fish that eat at the surface, under the snout in bottom feeders.
  else if (L > 34) { const y = mid(.98) + (s.mouth === 'low' ? down(.93) * .62 : s.mouth === 'up' ? -.4 : 1), x = nose - (s.mouth === 'low' ? L * .02 : 1); line(g, x, y, x - L * .035, y + L * (s.mouth === 'up' ? .035 : s.mouth === 'low' ? 0 : .015), E(1, s.inkMouth ?? 'edge')); }
  plainOver(g, was);
  return finish(g, color, true, true);
}

/* ---------- shrimp ---------- */
// Sizes follow real ones, with the 4 cm neon tetra as the ruler: Amano 4 to 5 cm, cherry and blue dream 3 to 4 (drawn a fifth smaller than that, owner), crystal 3, Sulawesi 2.5 at most.
// skin: the shell, from s 0 at the tail to 1 at the head.
const SHRIMP = {
  cherry: { long: 26.4, legs: 'rose', skin: (s, v, x, y) => both(x, y, .5 - v * .25, 'red', 'rose', v > .4 ? .8 : .2) },
  blue: { long: 26.4, legs: 'blue', skin: (s, v, x, y) => both(x, y, .72 - v * .2, 'blue', 'deep', .55 - v * .3) },
  amano: { long: 45, legs: 'grey', skin: (s, v, x) => abs(v - .3) < .17 && x % 5 < 2 || abs(v + .22) < .13 && x % 6 === 3 && s < .72 ? E(1, 'bark') : s > .74 && s < .9 && abs(v + .05) < .5 ? E(2, 'tan') : E(2, v < -.45 ? 'tan' : 'silver') }, // the stomach shows through the shell of the head
  crystal: { long: 29, legs: 'pink', skin: s => s < .14 || s > .3 && s < .5 || s > .72 && s < .9 ? E(1, 'red') : E(2, 'white') },
  matano: { long: 24, legs: 'white', skin: (s, v, x, y) => hypot((x % 5) - 2, ((y + (floor(x / 5) & 1) * 2) % 5) - 2) < 1.1 ? E(2, 'white') : E(1, 'rose') },
  bamboo: { long: 62, big: { slim: .74, slope: .75, leg: .52, arm: .95 }, legs: 'brown', near: 'brown', arm: 'bark', fans: 'cream', hair: 'tan', skin: (t, v, x, y) => v < -.42 ? E(2, 'cream') : v < -.3 ? E(1, 'bark-') : t > .5 && abs(v - .12) < .09 || t > .56 && abs(v - .5) < .08 ? E(1, 'bark-') : t <= .5 && t * 11 % 1 < .3 && v > -.1 ? E(2, 'tan') : both(x, y, .3, 'brown', 'bark', v > .3 ? .5 : .2) },
  vampire: { long: 84, big: { slim: 1, slope: 1, leg: 1, arm: 1 }, legs: 'shade', near: 'grey', arm: 'slate', fans: 'silver', hair: 'grey', spots: true, skin: (t, v, x, y) => v > .62 ? E(2, 'stone') : both(x, y, .35, v < -.2 ? 'slate' : 'shade', v < -.2 ? 'shade' : 'grey', v < -.2 ? .25 : .3 + v * .4) },
};
// The two large filter shrimp have a build of their own, drawn after photographs (commons.wikimedia.org: Atya gabonensis by Citron and Ray eye, Atyopsis moluccensis):
// the head is held high, the back slopes down to a tail that touches the ground, the shell of the head covers half the body, and five rounded plates follow. The front walking legs are the thickest, most of all in the vampire shrimp.
// Four arms end in fine bristles instead of claws. Open, they stand in the current like small umbrellas; one after another they fold and go to the mouth.
function fanShrimp(s, L, frame, color, variety, state) {
  const young = state === 3, { slim, slope, leg, arm } = s.big, phase = frame * PI / 4, swap = variety?.swap, skin = variety?.skin ?? s.skin, pale = cell => young ? lighter(cell) : cell;
  const tint = cell => { const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return pale(cell); };
  const x0 = ceil(L * .1), up = ceil(L * .16), floor_ = up + round(L * .56), g = grid(L * 1.52 + x0, floor_ + 1), P = (u, v) => [x0 + u * L, up + v * L];
  const back = curve([[0, .5], [.12, .42], [.27, .335], [.43, .262], [.6, .212], [.76, .19], [.9, .205], [.98, .235]].map(([u, v]) => P(u, .24 + (v - .24) * slope + (1 - slope) * .06)), 9), last = back.length - 1, at = t => back[round(clamp(t, 0, 1) * last)];
  const thick = profile([[0, .034], [.18, .062], [.42, .092], [.5, .104], [.68, .126], [.82, .112], [.94, .072], [1, .02]].map(([t, h]) => [t, h * slim * L]));
  const blob = (x, y, r, v) => { for (let a = -ceil(r); a <= r; a++) for (let b = -ceil(r); b <= r; b++) if (a * a + b * b <= r * r + .3) put(g, x + a, y + b, v); };
  const limb = (pts, r0, r1, name, dots) => { const c = curve(pts, 9); c.forEach(([x, y], k) => { const r = lerp(r0, r1, k / (c.length - 1)); blob(x, y, r, tint(E(2, name))); }); if (dots) c.forEach(([x, y], k) => { if (k % 3 === 1) put(g, x + (k % 2 ? 1 : -1) * r0 * .3, y, tint(E(1, 'edge'))); }); };
  // A leg: a thick upper half that goes out and down, a knee with a dark ring, and a thin lower half that ends in a claw.
  const foot = (u, bend, step, r, name, dots) => {
    const [x, y] = at(u), lift = max(0, cos(phase + step)) * L * .022, dx = sin(phase + step) * L * .024, top = y + thick(u) * .5, kx = x + L * bend, ky = top + (floor_ - top) * .56, ex = x + L * (bend * 1.12 + .012) + dx, ey = floor_ - 1 - lift;
    limb([[kx, ky], [(kx + ex) / 2 + L * .012, (ky + ey) / 2], [ex, ey]], r * .8, .3, name, false); limb([[x, top], [(x + kx) / 2 + L * bend * .3, (top + ky) / 2], [kx, ky]], r * 1.35, r * .95, name, dots);
    for (let q = -r * .9; q <= r * .9; q++) put(g, kx + q, ky + 1, tint(E(1, color ? `${name.replace('-', '')}_` : 'edge')));
  };
  const hair = tint(E(5, s.legs)) | FREE, r = max(.7, L * .026 * leg), [hx, hy] = at(.96);
  // The far side first: legs, arms and one feeler.
  path(g, curve([[hx, hy - 1], [hx + L * .2, hy - L * .16], [hx + L * .46, hy - L * .1 + sin(phase + 1)]], 8), hair);
  const far = darker(E(2, s.legs)); for (const [u, bend, step] of [[.82, .17, 2], [.7, .085, 3.6], [.58, -.03, 5]]) { const name = names[base(hue(far)) - 1]; foot(u, bend, step, r * .8, `${name}-`, false); }
  const fan = (u, v, turn, k, near) => { // one arm with its bristles
    const wave = sin(phase + k * 1.6), open = clamp(.66 + wave * .6, .14, 1), [sx, sy] = [hx - L * .09, hy + thick(.9) * .75], shut = 1 - open, wx = hx + L * (u - shut * .06) * arm, wy = hy + L * (v + shut * .04) * arm, R = L * .19 * (.8 + .2 * open), wide = .16 + open * .5, a0 = turn + shut * .5;
    const rays = 10; for (let q = 0; q <= rays; q++) { const p = q / rays - .5, a = a0 + p * 2 * wide + p * p * p * 1.6 * open, long_ = R * (1 - .5 * p * p * 2), n = ceil(long_ * 1.4); for (let e = 1; e <= n; e++) { const c = e / n; if (c > .78 && q % 2) continue; put(g, wx + cos(a) * e / 1.4, wy + sin(a) * e / 1.4, tint(q % 2 ? E(2, near ? `${s.fans}+` : s.fans) : E(5, near ? s.hair : `${s.hair}-`)) | FREE); } }
    limb([[sx, sy], [(sx + wx) / 2 - L * .01, max(sy, wy) + L * .02], [wx, wy]], r * .6, r * .4, near ? s.arm : `${s.arm}-`, false);
  };
  fan(.1, -.04, -.9, 0, false); fan(.13, .16, .5, 2, false);
  // The tail: four narrow leaves that open on the ground.
  for (const d of [.55, .25, -.05, -.32]) { const [x, y] = at(.03), a = PI - .42 * slope - d, n = L * .125; for (let e = 0; e <= n; e++) { const w = sin(PI * min(1, (e + 1) / (n + 1)) ** .7) * L * .026; for (let k = -w; k <= w; k += .5) { const px = x + cos(a) * e - sin(a) * k, py = y + sin(a) * -e * -1 + cos(a) * k; put(g, px, min(floor_ - 1, py), tint(k > w - 1 ? darker(skin(.02, .2, e, k)) : skin(.02, .2, floor(px), floor(py)))); } } }
  for (let i = 0; i < 4; i++) { const u = .16 + i * .09, [x, y] = at(u), step = sin(phase * 2 + i) * L * .012; limb([[x, y + thick(u) * .8], [x - L * .012 + step, y + thick(u) + L * .05]], r * .7, r * .45, `${s.legs}-`, false); }
  const plates = [.09, .17, .255, .34, .425], neck = .5;
  each(g, (x, y) => {
    let best = 1e9, k = 0; for (let i = 0; i <= last; i++) { const d = (x - back[i][0]) ** 2 + (y - back[i][1]) ** 2; if (d < best) { best = d; k = i; } }
    const t = k / last, R = thick(t), a = back[max(0, k - 1)], b = back[min(last, k + 1)], v = best ** .5 / R * ((b[0] - a[0]) * (y - back[k][1]) - (b[1] - a[1]) * (x - back[k][0]) > 0 ? 1 : -1); if (abs(v) > (t < neck && v > 0 ? 1 + .16 * abs(sin(t * 37)) : 1)) return 0;
    const cell = tint(skin(t, v, x, y)), bow = t - (v - .1) ** 2 * .035; // the edges of the plates are bows, not straight lines
    if (abs(bow - neck) < .0065) return tint(E(1, color ? `${s.legs}_` : 'edge'));
    const p = plates.find(q => bow >= q && bow < q + .028); if (p !== undefined) return bow < p + .011 ? darker(cell) : v < .5 ? lighter(cell) : cell;
    return v < -.45 && v > -.8 && t > neck + .04 && t < .92 ? lighter(cell) : cell;
  });
  if (state === 1) for (let k = 0; k < 14; k++) { const u = .17 + (k % 7) * .04, [x, y] = at(u); put(g, x, y + thick(u) + 1 + (k > 6 ? 2 : 0), E(2, k % 3 ? 'gold' : 'yellow+')); put(g, x + 1, y + thick(u) + 1 + (k > 6 ? 2 : 0), E(2, 'gold')); }
  // The near side: three legs, the first one heavy and speckled, then two arms.
  foot(.56, -.07, 0, r * .85, s.near, s.spots); foot(.68, .05, 1.7, r * .95, s.near, s.spots); foot(.8, .13, 3.3, r * 1.55, s.near, s.spots);
  fan(.13, .05, -.25, 1, true); fan(.06, .19, 1.05, 3, true);
  const [ex, ey] = at(.93), qx = floor(ex) + .5, qy = floor(ey - thick(.93) * .35) + .5, nose = at(1);
  line(g, ex - L * .02, ey - thick(.93) * .95, nose[0] + L * .055, nose[1] - thick(.96) * .75, tint(E(1, `${s.legs}_`))); line(g, ex, ey - thick(.93) * .8, nose[0] + L * .03, nose[1] - thick(.96) * .55, tint(E(1, s.legs)));
  if (L > 45) for (const [a, b] of [[-1.5, -.5], [-1.5, .5], [-.5, -1.5], [.5, -1.5], [-.5, 1.5], [.5, 1.5], [1.5, .5], [1.5, -.5]]) put(g, qx + a, qy + b, E(1, 'coal'));
  for (const a of [-.5, .5]) for (const b of [-.5, .5]) put(g, qx + a, qy + b, a > 0 && b < 0 ? E(2, 'white') : E(1, 'coal'));
  path(g, curve([[hx, hy], [hx + L * .16, hy - L * .24 + sin(phase) * .6], [hx + L * .4, hy - L * .3 + sin(phase) * 1.4]], 8), hair);
  return finish(g, color);
}
function shrimp(s, L, frame, color, variety, state) {
  if (s.big) return fanShrimp(s, L, frame, color, variety, state);
  if (state === 3) { const skin = variety?.skin ?? s.skin; s = { ...s, skin: (a, v, x, y) => (floor(x) + floor(y)) % 2 && a < .55 ? E(2, 'white') : lighter(skin(a, v, x, y)) }; variety = variety && { ...variety, skin: s.skin }; state = 0; } // young shrimp are almost clear
  if (variety) s = { ...s, ...variety, long: s.long };
  const phase = frame * PI / 4, skin = variety?.skin ?? s.skin, swap = variety?.swap;
  const g = grid(L * 1.62 + 5 + ceil(L * .08), L * .86 + 2), oy = L * .1, tint = cell => { const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && (cell & 7) === 1 ? cell + 1 : cell; };
  const spine = curve([[.08, .46], [.2, .4], [.36, .355], [.54, .345], [.72, .365], [.9, .39]].map(([x, y]) => [x * L + 1 + ceil(L * .08), y * L + oy]), 10), thick = t => (s.fat ?? 1) * L * (t < .5 ? .048 + t * .118 : t < .78 ? .107 : .107 - .078 * ((t - .78) / .22) ** 1.15); // the head narrows toward the beak
  const limb = tint(E(5, s.legs === 'white' ? 'edge' : s.legs)) | FREE, leg = color ? darker(limb) : limb, at = t => spine[round(t * (spine.length - 1))];
  // Feelers first, then legs, so the shell covers where they start.
  const head = at(1), long = L * .66;
  for (const [k, rise] of [[1, .12], [.86, .62]]) path(g, curve([[head[0], head[1] + L * .035], [head[0] + L * .26, head[1] + L * (.045 - .03 * rise)], [head[0] + long * .68 * k, head[1] - long * rise * .3 + sin(phase) * .6], [head[0] + long * k, head[1] - long * (rise * .42 - .06) + sin(phase + 1) * 1.4]], 6), limb);
  const legs = L < 30 ? 3 : 5, floor_ = L * .66 + oy;
  for (let i = 0; i < legs; i++) { const [x, y] = at(.58 + i * .32 / (legs - 1)), step = sin(phase + i * 1.6) * L * .035; path(g, [[x, y + L * .05], [x + L * .05 + step, y + L * .2], [x + L * .02 + step, floor_ - max(0, cos(phase + i * 1.6)) * L * .03]], leg); }
  for (let i = 0; i < 4; i++) { const [x, y] = at(.2 + i * .1), step = sin(phase * 2 + i) * L * .02; line(g, x, y + L * .04, x - L * .03 + step, y + L * .15, leg); }
  // Tail fan: three leaves.
  for (const d of [-.5, 0, .5]) for (let i = 0; i <= L * .13; i++) { const w = sin(PI * min(1, (i + 1) / (L * .13 + 1)) ** .8) * L * .028; for (let k = -w; k <= w; k++) put(g, spine[0][0] - i * cos(d - .7) + 1, spine[0][1] - i * sin(d - .7) + k, tint(k > w - 1 ? darker(skin(.02, 0, i, 3)) : skin(.02, 0, i, 3))); }
  each(g, (x, y) => {
    let bestD = 1e9, bi = 0;
    for (let i = 0; i < spine.length; i++) { const d = (x - spine[i][0]) ** 2 + (y - spine[i][1]) ** 2; if (d < bestD) { bestD = d; bi = i; } }
    const t = bi / (spine.length - 1), r = thick(t), d = bestD ** .5; if (d > r) return 0;
    const a = spine[max(0, bi - 1)], b = spine[min(spine.length - 1, bi + 1)], v = d / r * (((b[0] - a[0]) * (y - spine[bi][1]) - (b[1] - a[1]) * (x - spine[bi][0])) > 0 ? 1 : -1), cell = tint(skin(t, v, x, y));
    const joint = t < .56 && t > .05 && (t * 9 % 1) < (L < 30 ? .22 : .14);
    return joint ? darker(cell) - (variety?.pale || (cell & 7) === 1 ? 0 : 1) : v < -.35 && v > -.75 && t > .15 && t < .9 ? lighter(cell) : cell;
  });
  // A mother carries her eggs under her tail and fans them.
  if (state) for (let k = 0; k < 11; k++) { const [x, y] = at(.2 + (k % 6) * .062), py = y + thick(.3) + 1 + (k > 5 ? 2 : 0) + sin(phase * 2 + k) * .5, tone_ = s.legs === 'white' ? 'tan' : 'gold'; put(g, x, py, E(2, k % 3 ? tone_ : 'yellow+')); put(g, x + 1, py, E(2, tone_)); if (L > 26) put(g, x, py + 1, E(1, `${tone_}-`)); }
  // The beak: a sharp point that runs on from the back, over the eyes and past them (owner; Wikipedia, Rostrum, and the photographs of Caridina multidentata). Under it a short pair of mouth parts.
  const rx = at(.86)[0], ry = at(.86)[1] - thick(.86) * .82, tip = head[0] + L * (L < 25 ? .13 : .21), ty = head[1] - L * .06, shell = tint(skin(.95, -.5, 1, 1)), sharp = recolor(shell, base(hue(shell)) + 3 * N) | FREE;
  for (let x = rx; x <= tip; x += .5) { const q = (x - rx) / (tip - rx), y = lerp(ry, ty, q), thin = L * .055 * (1 - q); if (thin > 1) for (let k = 0; k <= thin; k += .5) put(g, x, y + k, shell); else put(g, x, y, sharp); }
  if (L > 25) for (const k of [0, 1]) { const mx = head[0] - L * .03 - k * L * .045; path(g, [[mx, head[1] + thick(1) * .7], [mx + L * .055, head[1] + L * .075], [mx + L * .035, head[1] + L * .115 + sin(phase * 2 + k) * .5]], leg); }
  const [ax, ay] = at(.91), hx = floor(ax) + .5, ey = floor(ay) + .5;
  for (const a of [-.5, .5]) for (const b of [-.5, .5]) put(g, hx + a, ey + b, a > 0 && b < 0 ? E(2, 'white') : E(1, 'coal'));
  if (L > 55) for (const [a, b] of [[-1.5, -.5], [-1.5, .5], [-.5, -1.5], [.5, -1.5], [-.5, 1.5], [.5, 1.5], [1.5, .5], [1.5, -.5]]) put(g, hx + a, ey + b, E(1, 'coal'));
  return finish(g, color);
}

// Cherry and Amano shrimp have a shell you can look through (owner), unlike the solid colors of a crystal shrimp. Photographs: commons.wikimedia.org, categories Caridina multidentata and Neocaridina davidi.
// How solid each color of the picture is, from 0 to 1: the pale parts of the shell let the most through, marks and outlines less, eyes and eggs nothing.
const SEEN = {
  cherry: { rest: .55, red: .77, coal: 1, gold: .95, 'yellow+': .75 },
  amano: { rest: .61, silver: .59, white: .71, tan: .77, bark: 1, stone: .85, grey: .85, coal: 1, gold: 1, 'yellow+': 1 },
};
const glass = Object.fromEntries(Object.entries(SEEN).map(([kind, how]) => { const all = new Float32Array(256).fill(1); for (const [name, i] of Object.entries(COLOR)) { const plain = name.replace(/[-+_]$/, ''), k = how[name] ?? how[plain] ?? how.rest; all[i + 7] = k === 1 ? 1 : min(1, k + ({ '-': .1, '+': .04, _: .24 }[name.slice(plain.length)] ?? 0)); } return [kind, all]; }));
export const glassOf = kind => glass[kind] ?? null;

const families = Object.fromEntries(Object.entries(FISH).map(([k, f]) => [k, f.family]));
// Females that look different from males (0 or 1 for sex, 1 is a female). Everyone not listed looks the same to the eye.
// Sources, December 2026: guppies are plain, bigger and rounder with short fins and a dark spot by the belly fin (a-z-animals.com, Wikipedia); dwarf gouramis silver with faint stripes, honey gouramis beige, pearl gouramis with a silver breast,
// all with a rounded, shorter back fin (gensou.sg); sailfin mollies without the sail; emperor tetras without the long middle tail ray, with a green eye instead of a blue one.
const HER = {
  // Licorice gourami females are pale with clear fins, killifish females plain with small round fins and dots, pencilfish females a little stouter; bumblebee goby females are rounder and yellower,
  // and blue neon goby females cream with two dark stripes (seriouslyfish.com, fishkeeper.co.uk, aquariumcoop.com, fishbase.se).
  paro: { long: 38, fan: .14, web: 'round', top: [.7, .12, .1, .06], low: [.62, .1, .1, .06], side: [.66, .6, .13, .09], fin: 'cream', iris: 'white', mark: (u, v) => abs(v + .32) < .14 || abs(v - .3) < .14 ? E(1, 'brown') : E(2, v > .5 ? 'white' : 'cream'), fins: (n, q) => E(2, q > .8 && n < 3 ? 'tan' : 'cream'), paint: () => E(2, 'cream') },
  clownkilli: { long: 32, tail: .22, fan: .11, web: 'round', top: [.36, .22, .1, .06], low: [.42, .24, .1, .06], fin: 'silver', fins: () => E(2, 'silver'), paint: () => E(2, 'silver') },
  killi: { long: 53, tail: .22, fan: .14, web: 'round', top: [.42, .2, .1, .06], low: [.46, .22, .1, .06], fin: 'cream', iris: 'white', mark: (u, v, x, y, a, b) => dots(a, b, 5, .8) && v < .6 ? E(1, 'brown') : E(2, v > .4 ? 'white' : v < -.3 ? 'olive+' : 'tan+'), fins: (n, q, u, x, y) => dots(x, y, 5, .8) ? E(1, 'brown') : E(2, 'cream'), paint: (q, p, x, y) => dots(x, y, 5, .8) ? E(1, 'brown') : E(2, 'cream') },
  bumble: { long: 36, thin: 1.34, mark: (u, v) => u > .78 + v * .03 && u < .9 || u > .5 && u < .66 || u > .22 && u < .36 || u < .05 ? E(1, 'edge') : E(2, 'yellow') },
  neongoby: { long: 47, fin: 'silver', iris: 'white', mark: (u, v) => abs(v + .42) < .17 || abs(v - .12) < .17 ? E(1, 'coal') : E(2, v > .5 ? 'white' : 'cream'), fins: () => E(2, 'silver'), paint: () => E(2, 'silver') },
  guppy: { long: 45, tail: .27, fan: .17, thin: 1.3, web: 'round', top: [.5, .3, .1, .08], low: [.42, .26, .1, .06], mark: (u, v) => hypot((u - .3) * 2.6, v - .5) < .2 ? E(1, 'grey') : E(2, v > .4 ? 'white' : v < -.35 ? 'olive+' : 'silver') },
  cobra: { long: 45, tail: .27, fan: .17, thin: 1.3, web: 'round', top: [.5, .3, .1, .08], low: [.42, .26, .1, .06], mark: (u, v) => hypot((u - .3) * 2.6, v - .5) < .2 ? E(1, 'grey') : E(2, v > .4 ? 'white' : v < -.35 ? 'olive+' : 'cream') },
  koi: { long: 45, tail: .27, fan: .17, thin: 1.3, web: 'round', top: [.5, .3, .1, .08], low: [.42, .26, .1, .06], mark: (u, v) => u > .78 + v * .05 ? E(2, 'orange') : hypot((u - .3) * 2.6, v - .5) < .2 ? E(1, 'grey') : E(2, 'white') },
  endler: { long: 37, tail: .23, fan: .13, thin: 1.25, web: 'round', fin: 'silver', mark: (u, v) => hypot((u - .3) * 2.6, v - .5) < .2 ? E(1, 'grey') : E(2, v > .4 ? 'white' : v < -.35 ? 'olive+' : 'cream'), paint: () => E(2, 'silver') },
  molly: { long: 62, top: [.6, .32, .12, .07], fan: .165 },
  emperor: { long: 43, tail: .24, web: 'fork', top: [.6, .42, .15, .1], iris: 'green' },
  dwarfg: { long: 52, top: [.72, .14, .09, .05], low: [.68, .08, .11, .05], fin: 'silver', feelers: [.74, .38, 'peach'], mark: (u, v) => u < .76 && sin((u - v * .05) * 48 + sin(v * 9) * .5) > .45 ? E(2, 'mint') : E(2, v > .45 ? 'white' : v < -.5 ? 'olive+' : 'silver'), fins: (n, q) => E(2, q > .84 ? 'peach' : 'silver'), paint: q => E(2, q > .85 ? 'peach' : 'silver') },
  honey: { long: 46, dark: false, top: [.7, .14, .09, .05], fin: 'cream', mark: (u, v, x, y) => abs(v - .02) < .13 && u < .92 ? E(1, 'brown') : v > .45 ? E(2, 'silver') : both(x, y, .08, 'cream', 'tan', v < 0 ? .5 : .1), fins: (n, q) => E(2, n === 2 && q > .8 ? 'peach' : 'cream'), paint: () => E(2, 'cream') },
  pearl: { long: 74, top: [.5, .28, .12, .07], low: [.7, .07, .13, .07], feelers: [.74, .44, 'cream'], mark: (u, v, x, y, a, b) => u > .56 && v > .3 && v > 1.5 - u * 1.35 ? E(2, 'silver') : FORMS.pearl.mark(u, v, x, y, a, b), fins: (n, q, u, x, y) => dots(x, y, 5, 1) ? E(2, 'white') : 0 },
};
// Her shape, and of a variety what is left of it: her own colors stand back for a variety with its own pattern, which only gets paler.
const PAINTED = ['mark', 'fins', 'paint', 'fin', 'iris'];
const she = (kind, variety) => { const s = FORMS[kind], h = HER[kind]; if (!variety) return [{ ...s, ...h }]; const v = { ...variety }, own = {}; for (const k in h) { if (!PAINTED.includes(k)) delete v[k]; if (!PAINTED.includes(k) || !variety.mark) own[k] = h[k]; } return [{ ...s, ...own }, v]; };
const PALER = { fade: .38, age: 0, tint: 'silver', clear: 'silver' }, SOFTER = { ...PALER, fade: .2 };
export const differs = kind => kind in HER || kind in BIG_HER;
export const fishLong = (kind, sex = 0) => sex && (HER[kind] ?? BIG_HER[kind])?.long || (FORMS[kind] ?? SHRIMP[kind] ?? SNAILS[kind]).long;
// frame runs from 0 to 7. look is 0 for the usual one, or 1 and up for a variety from the list.
// state: 1 for a mother that carries her young or eggs, 2 for a kiss, 3 for a baby, 4 and 5 for spread fins. age: from 0 for half grown to 1 for grown. sex: 1 for a female.
/* ---------- snails ---------- */
// L is the length of the shell. They face right and stand on their foot. state 3: a young one, 7: pulled into the shell, 8: buried in the sand with only the shell tip and the siphon out.
// Sizes: nerite 2.5 cm, ramshorn up to 2.5, assassin 1.8 to 3.2 (buceplant.com, Wikipedia). Assassin snails have brown and yellow bands and a siphon in front (business.qld.gov.au, aquariumcoop.com).
const SNAILS = { nerite: { long: 24 }, ramshorn: { long: 21, shell: 'red', foot: 'wine' }, assassin: { long: 27 } };
export const isSnail = kind => kind in SNAILS;
function snail(kind, L, frame, color, variety, state) {
  const s = { ...SNAILS[kind], ...variety }, g = grid(L * 1.75 + 8, L * 1.05 + 8), base_ = g.h - 1, X = L * .42 + 4, ph = frame * PI / 4, shut = state === 7, dug = state === 8, small = state === 3, foot = { nerite: 'slate', ramshorn: s.foot, assassin: 'tan' }[kind], tone_ = c => small ? lighter(c) : c;
  if (!shut && !dug) { // the foot glides: its edge ripples from the back to the front
    const from = X - L * .5, to = X + L * .78; for (let x = from; x <= to; x++) { const t = (x - from) / (to - from), h = (1.4 + L * .075 * sin(PI * min(1, t * 1.05)) ** .6) * (kind === 'ramshorn' ? .8 : 1) + (sin(x * .9 + ph * 2) > .6 ? .6 : 0); for (let y = 0; y <= h; y++) put(g, x, base_ - y, E(y < 1 ? 2 : 1, y < 1 ? `${foot}+` : foot)); }
    const hx = X + L * .74, hy = base_ - L * .1; for (let x = -3; x <= 2; x++) for (let y = -2; y <= 2; y++) if (hypot(x / 3, y / 2.2) <= 1) put(g, hx + x, hy + y, E(1, foot));
    for (const [a, l] of [[.55, 5.5], [1.15, 5]]) { const w = sin(ph + a * 3) * .14; line(g, hx, hy - 1, hx + cos(a + w) * l * L / 22, hy - 1 - sin(a + w) * l * L / 22, E(5, kind === 'ramshorn' ? 'red' : 'edge') | FREE); } put(g, hx, hy - 2, E(1, 'coal'));
    if (kind === 'assassin') { const w = sin(ph) * .2; for (let q = 0; q < 8; q++) { put(g, hx + 1 + cos(.7 + w) * q, hy - 1 - sin(.7 + w) * q, E(q > 5 ? 1 : 2, q > 5 ? 'coal' : 'cream')); put(g, hx + 1 + cos(.7 + w) * q, hy - sin(.7 + w) * q, E(2, 'tan')); } }
  }
  const low = shut || dug ? 0 : L * .07;
  if (kind === 'nerite') each(g, (x, y) => { // half a ball with zigzag lines that run from the tip at the back to the opening
    const u = (x - X) / (L * .5), v = (base_ - low - y) / (L * .62); if (v < 0 || u * u + v * v > 1) return 0; const a = atan2(v, -u + .25), r = hypot(u - .72, v - .16), z = r * 5.4 + abs(((a * 2.4) % 1 + 1) % 1 - .5) * 1.9;
    return tone_(s.skin === 'spots' ? dots(x + 9, y + 9, 5, 1.15) ? E(1, 'coal') : E(1, v < .3 ? 'red-' : 'orange') : s.skin === 'olive' ? abs(r * 6 % 1) < .16 ? E(1, 'olive-') : E(1, 'olive') : z % 1.7 < .8 ? E(1, 'coal') : E(2, v > .5 ? 'yellow' : 'gold'));
  });
  else if (kind === 'ramshorn') each(g, (x, y) => { // a flat coil like the horn of a ram
    const R = L * .46, dx = x - X, dy = y - (base_ - low - R), r = hypot(dx, dy), a = atan2(dy, dx); if (r > R) return dx > 0 && dx < R * 1.12 && dy > 0 && dy < R * .92 && r < R * 1.3 ? tone_(E(1, s.shell)) : 0;
    const turn = ((r / R) ** .8 * 3 - a / (2 * PI) + 4) % 1; return tone_(r < 1.6 ? E(1, `${s.shell}-`) : turn < .2 ? E(1, `${s.shell}-`) : turn > .52 && turn < .74 ? E(2, `${s.shell}+`) : E(1, s.shell));
  });
  else { // a cone with bands, its tip up and back
    const an = dug ? 1.35 : .34, ca = cos(an), sa = sin(an), ox = X + L * (dug ? .12 : .44), oy = base_ - low - (dug ? -L * .42 : L * .15), long = L * 1.02;
    each(g, (x, y) => { const dx = ox - x, dy = oy - y, t = (dx * ca + dy * sa) / long, q = -dx * sa + dy * ca; if (t < 0 || t > 1) return 0; const w = L * .23 * (1 - t) ** .8 * (1 + .07 * abs(sin(t * 17))) + .5; if (abs(q) > w || y > base_) return 0; const band = (t * 5.2 + q / w * .12) % 1; return tone_(band < .5 ? E(2, 'yellow') : band < .56 || band > .95 ? E(1, 'gold-') : E(1, 'bark')); });
    if (dug) { const w = sin(ph) * .25; for (let q = 0; q < 9; q++) { put(g, X + L * .5 + sin(w) * q, base_ - q, E(q > 6 ? 1 : 2, q > 6 ? 'coal' : 'cream')); put(g, X + L * .5 + 1 + sin(w) * q, base_ - q, E(2, 'tan')); } }
  }
  g.f = null; return finish(g, color, true, true);
}

/* ---------- the black ghost ---------- */
// A stiff black blade: no back fin, one long ribbon along the belly that does all the swimming, a white blaze on the nose and two white rings on the thin tail (Wikipedia, fishkeeper.co.uk).
const KNIFE = { long: 186, draw(L, frame, color, variety, state) {
  const g = grid(L + 8, L * .3 + 10), ph = frame * PI / 4, nose = L + 3, cy = L * .09 + 5, up = profile([[0, 1.1], [.12, L * .012], [.3, L * .03], [.62, L * .062], [.84, L * .06], [.95, L * .038], [1, 0]]), down = profile([[0, 1.1], [.12, L * .012], [.3, L * .032], [.62, L * .075], [.84, L * .064], [.95, L * .034], [1, 0]]), young = state === 3;
  g.f = new Int8Array(g.w * g.h);
  each(g, (x, y) => {
    const u = 1 - (nose - x) / L; if (u < 0 || u > 1) return 0; const v = y - cy, h = v < 0 ? up(u) : down(u);
    if (abs(v) <= h) { const w = v / max(1, h); g.f[y * g.w + x] = u > .16 ? tube(w, x, y) : 0; if (u > .055 && u < .085 || u > .15 && u < .19) return E(2, 'white'); if (u > .972 && w < .5 || w < -.8 && u > .8) return E(2, 'white'); return E(1, w > .55 && u > .3 ? 'edge' : 'coal'); }
    if (u < .04) { const p = v / (L * .017); return abs(p) < 1 ? E(1, 'coal') : 0; }
    if (v > 0 && u > .2 && u < .86) { const r = (u - .2) / .66, deep = L * .05 * sin(PI * r ** .8) ** .55, wave = sin(ph + u * 46), q = (v - h) / deep; if (q > .82 + wave * .18) return 0; return E(1, wave > .25 ? 'edge' : wave < -.55 ? 'coal-' : 'coal'); } // the ribbon: light and dark folds run along it
    return 0;
  });
  const at = u => nose - (1 - u) * L, n = L * .045; for (let i = 0; i <= n; i++) for (let k = -i * .5; k <= i * .5; k++) put(g, at(.85) - i, cy + L * .035 + i * (.35 + sin(ph * 2) * .25) + k, E(1, i > n - 1.5 ? 'edge' : 'slate-'));
  const ex = floor(at(.945)), ey = floor(cy - L * .012); put(g, ex, ey, E(2, 'silver')); put(g, ex + 1, ey, E(1, 'coal')); put(g, ex, ey - 1, E(2, 'silver')); line(g, nose - 2, cy + 2, nose - L * .04, cy + L * .018, E(1, 'edge'));
  if (young) for (let k = 0; k < g.d.length; k++) if (g.d[k] && base(hue(g.d[k])) === COLOR.coal) g.d[k] = recolor(g.d[k], COLOR.slate);
  return finish(g, color, true, true);
} };
FORMS.ghost = KNIFE;
export function fishShape(kind, long, frame = 0, color = false, look = 0, state = 0, age = 1, sex = 0) {
  const L = max(12, round(long)), variety = look ? VARIETY[kind]?.[look - 1] : undefined;
  if (SNAILS[kind]) return once(`${kind}/${L}/${frame}/${color}/${variety ? look : 0}/${state}`, () => snail(kind, L, frame, color, variety, state));
  if (state === 3 && kind === 'ghost') return once(`ghost/${L}/${frame}/${color}/young`, () => KNIFE.draw(L, frame, color, null, 3));
  if (state === 3 && !SHRIMP[kind]) return once(`baby/${kind}/${L}/${frame}/${color}/${!!variety?.pale}`, () => babyShape(kind, families[kind], L, frame, color, !!variety?.pale || variety?.eye?.pupil === 'red'));
  const her = !!sex && differs(kind), y = SHRIMP[kind] ? null : youth(kind, families[kind], age), grow = s => { if (her && color && (variety?.mark || isBetta(kind) && age === 1)) s = fade(s, isBetta(kind) ? SOFTER : PALER); return y && color ? fade(s, y) : s; };
  if (her && y) y.fins = max(y.fins, .84); // her fins are short from the start
  const [form, look_] = her && HER[kind] ? she(kind, variety) : [FORMS[kind], variety];
  return once(`${kind}/${L}/${frame}/${color}/${variety ? look : 0}/${state}/${y ? age : 1}/${her}`, () => FORMS[kind]?.draw ? grow(FORMS[kind].draw(L, frame, color, variety, state, y, her)) : FORMS[kind] ? grow(fish(form, L, frame, color, look_, state, y)) : Object.assign(shrimp(SHRIMP[kind], L, frame, color, variety, state), { glass: color ? glassOf(kind) : null }));
}
