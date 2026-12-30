// Every fish and shrimp in the aquarium.
import { COLOR, E, FREE, N, PI, abs, atan2, base, both, ceil, clamp, cos, curve, darker, each, finish, floor, grid, hue, hypot, lerp, lighter, line, max, min, mix, names, once, path, profile, put, recolor, round, sin, tone } from './art-core.js';
import { BIG_BODIES, BIG_FORMS, BIG_VARIETY } from './art-fish-big.js';

/* ---------- fish ---------- */
// The look (owner): long flowing fins and tails that wave, with natural colors: dark on the back, light below, fine darker rays.
// fat: body height. fin: fin size. trail: how far fins sweep back. wave: how far the tail swings. eye: eye size as a share of the length.
const LOOK = { fat: .94, fin: 1.4, tail: 1.32, trail: 1.9, wave: 1.7, eye: .036 };
const wave = (u, v, k) => sin(u * k + sin(v * 4 + u * 5) * 1.6);
const speck = (x, y, n) => mix(floor(x / 2) * 71 + floor(y / 2) * 131) < n;
// Heights are shares of the length, from u 0 at the tail to 1 at the nose.
const BODIES = {
  guppy: { up: [[0, .045], [.3, .085], [.62, .115], [.86, .085], [1, 0]], down: [[0, .045], [.35, .105], [.62, .14], [.86, .09], [1, 0]] },
  tetra: { up: [[0, .04], [.22, .085], [.56, .145], [.82, .1], [1, 0]], down: [[0, .04], [.22, .09], [.55, .15], [.82, .105], [1, 0]] },
  tall: { up: [[0, .05], [.25, .17], [.55, .25], [.82, .15], [1, 0]], down: [[0, .05], [.25, .2], [.6, .27], [.85, .15], [1, 0]] },
  cory: { up: [[0, .05], [.3, .1], [.58, .2], [.8, .16], [1, 0]], down: [[0, .045], [.3, .085], [.6, .115], [.86, .1], [1, 0]] },
  betta: { up: [[0, .055], [.35, .09], [.68, .095], [.88, .065], [1, 0]], down: [[0, .055], [.35, .1], [.66, .11], [.88, .07], [1, 0]] },
  angel: { up: [[0, .06], [.28, .25], [.55, .34], [.82, .2], [1, 0]], down: [[0, .06], [.28, .25], [.55, .34], [.82, .2], [1, 0]] },
  discus: { up: [[0, .08], [.14, .27], [.48, .42], [.8, .32], [1, 0]], down: [[0, .08], [.14, .27], [.48, .42], [.8, .32], [1, 0]] },
};
// Fins are [front, back, height, sweep]. web is the shape of the tail: fan, fork, moon or paddle. fan is its half height.
const guppy = more => ({ long: 42, body: 'guppy', tail: .42, fan: .27, web: 'fan', top: [.52, .26, .13, .16], low: [.42, .24, .08, .1], ...more });
const tetra = more => ({ long: 38, body: 'tetra', tail: .24, fan: .17, web: 'fork', top: [.62, .4, .16, .1], low: [.44, .08, .12, .08], fat: [.2, .1, .045, .05], ...more });
const cory = more => ({ long: 54, body: 'cory', tail: .22, fan: .15, web: 'fork', top: [.74, .46, .17, .09], low: [.3, .14, .09, .06], fat: [.2, .1, .05, .04], side: [.56, .44, .09, .07], whiskers: true, ...more });
// mark: the body, with v -1 at the back and 1 at the belly. fan paint: q 0 at the root to 1 at the edge, p -1 to 1 across.
const FORMS = {
  guppy: guppy({ fin: 'rose', mark: (u, v, x, y) => v > .3 ? E(2, 'white') : both(x, y, .5 - u * .5, 'aqua', 'blue', .75 - u), paint: (q, p, x, y) => hypot((x % 5) - 2, (y % 5) - 2) < 1.3 && q > .3 ? E(1, 'rose-') : E(2, q < .35 ? 'aqua' : q > .82 ? 'rose' : 'pink') }),
  cobra: guppy({ fin: 'yellow', mark: (u, v) => wave(u, v, 30) > .3 ? E(1, 'coal') : E(2, v > .5 ? 'cream' : 'yellow'), paint: (q, p, x, y) => sin(x * .8 + sin(y * .6) * 2) > .45 ? E(1, 'coal') : E(2, 'yellow') }),
  tuxedo: guppy({ fin: 'peach', mark: (u, v) => u < .56 + v * .05 ? E(1, 'coal') : E(2, 'silver'), paint: (q) => E(2, q > .78 ? 'orange' : 'peach') }),
  endler: guppy({ long: 28, tail: .29, fan: .13, fin: 'yellow', mark: (u, v) => hypot((u - .42) * 2.6, v + .1) < .3 ? E(1, 'coal') : u > .55 && u < .8 && v < .25 ? E(1, 'green') : u < .25 ? E(1, 'orange') : E(2, 'peach'), paint: (q, p) => abs(p) > .55 ? E(1, 'orange') : E(2, 'yellow+') }),
  neon: tetra({ fin: 'silver', mark: (u, v) => abs(v + .18) < .27 && u < .95 && u > .12 ? E(1, v < -.2 ? 'blue+' : 'blue') : v > .1 && u < .52 ? E(2, 'red') : E(2, v < 0 ? 'slate+' : 'silver') }),
  cardinal: tetra({ long: 33, fin: 'pink', mark: (u, v) => abs(v + .2) < .27 && u < .95 ? E(1, v < -.22 ? 'blue+' : 'blue') : v > .08 ? E(1, v > .75 ? 'pink' : 'red') : E(2, 'slate+') }),
  ember: tetra({ long: 29, fin: 'orange', mark: (u, v, x, y) => both(x, y, v < -.2 ? .4 : .1, 'peach', 'orange', .85 - v * .5) }),
  rummy: tetra({ long: 44, thin: .86, fin: 'silver', mark: (u, v) => u > .7 + abs(v) * .06 ? E(1, 'red') : E(2, abs(v + .1) < .2 ? 'silver' : v < 0 ? 'mint+' : 'white'), paint: (q, p) => q > .12 && (abs(p) < .13 || abs(abs(p) - .6) < .14) ? E(1, 'coal') : E(2, 'white') }),
  skirt: tetra({ long: 52, body: 'tall', tail: .22, fan: .15, top: [.62, .4, .17, .1], low: [.55, .04, .24, .1], fin: 'coal', ink: true, mark: (u, v, x, y) => abs(u - .74) < .04 || abs(u - .56) < .045 ? E(1, 'coal') : u < .44 ? both(x, y, .9 - u, 'grey', 'coal') : E(2, 'silver'), paint: () => E(2, 'silver') }),
  bronze: cory({ long: 56, fin: 'peach', mark: (u, v, x, y) => v > .4 ? E(2, 'cream') : both(x, y, .5 - abs(v + .1) * .3, u > .45 && v < .1 ? 'green' : 'tan', u > .45 && v < .1 ? 'leaf' : 'brown', .35) }),
  panda: cory({ long: 48, fin: 'coal', ink: true, pale: 'cream', mark: (u, v) => hypot((u - .85) * 2.6, v + .15) < .3 || u < .09 ? E(1, 'coal') : E(2, v > .5 ? 'white' : 'cream'), paint: () => E(2, 'cream') }),
  pygmy: cory({ long: 25, thin: .82, fin: 'silver', mark: (u, v) => abs(v) < .2 ? E(1, 'coal') : v < 0 ? E(2, 'grey') : E(2, 'white') }),
  sterbai: cory({ long: 54, fin: 'orange', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : hypot((x % 5) - 2, ((y + (floor(x / 5) & 1) * 2) % 5) - 2) < (u > .6 ? 1.3 : 1.9) === u > .6 ? E(2, 'cream') : E(1, 'coal') }),
  peppered: cory({ long: 57, fin: 'silver', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : wave(u, v, 17) > .4 ? E(1, 'edge') : both(x, y, .25, 'mint', 'grey', .4) }),
  betta: { long: 74, body: 'betta', tail: .42, fan: .34, web: 'moon', top: [.6, .1, .28, .22], low: [.68, .04, .28, .2], side: [.72, .66, .24, .1], fin: 'violet', mark: (u, v, x, y) => both(x, y, .7, u > .82 ? 'violet' : 'deep', 'violet', .7 - u), paint: (q, p, x, y) => q > .86 ? E(2, 'pink') : both(x, y, q * .35, 'lilac', 'violet', .75 - q) },
  angel: { long: 92, body: 'angel', tail: .2, fan: .13, web: 'paddle', top: [.6, .2, .44, .34], low: [.6, .2, .46, .36], side: [.7, .64, .5, .3], fin: 'cream', mark: (u, v) => abs(u - .85 + v * v * .03) < .035 || abs(u - .54) < .055 || abs(u - .12) < .045 ? E(1, 'coal') : E(2, v < -.35 && u > .55 ? 'yellow' : v > .4 ? 'white' : 'silver') },
  discus: { long: 92, body: 'discus', tail: .15, fan: .13, web: 'paddle', top: [.86, .06, .08, .03], low: [.72, .06, .08, .03], side: [.66, .58, .14, .08], fin: 'aqua', mark: (u, v) => abs(u - .86 + v * v * .05) < .028 ? E(1, 'coal') : sin(v * 14 + sin(u * 11) * 1.3) > .4 ? E(1, 'aqua') : E(2, u > .7 ? 'yellow' : 'peach') },
};
// Real varieties, one or more per kind. swap changes colors, pale turns dark patterns light, eye is the pupil, long stretches the fins.
const PALE = { coal: 'cream', edge: 'peach', brown: 'cream', tan: 'white', green: 'pink', leaf: 'pink', slate: 'pink', grey: 'white', mint: 'white', silver: 'white' };
export const VARIETY = {
  guppy: [{ name: 'Albino guppy', pale: true, eye: 'red', swap: { aqua: 'cream', blue: 'peach', rose: 'red', pink: 'peach' } }],
  cobra: [{ name: 'Red cobra guppy', swap: { yellow: 'red', coal: 'cream', cream: 'peach' } }],
  tuxedo: [{ name: 'German yellow tuxedo', swap: { peach: 'yellow', orange: 'cream', silver: 'cream' } }],
  neon: [{ name: 'Diamond head neon', mark: (u, v) => u > .6 && v < .25 ? E(2, mix(round(u * 40) * 7 + round(v * 9)) < .35 ? 'white' : 'aqua') : FORMS.neon.mark(u, v) }],
  cardinal: [{ name: 'Gold cardinal tetra', pale: true, swap: { slate: 'yellow', silver: 'cream', red: 'peach' } }],
  rummy: [{ name: 'Albino rummy-nose', pale: true, eye: 'red', swap: { ...PALE, mint: 'cream' } }],
  skirt: [{ name: 'White skirt tetra', pale: true, swap: { coal: 'white', grey: 'white', silver: 'cream' } }],
  bronze: [{ name: 'Albino cory', pale: true, eye: 'red', swap: { ...PALE, peach: 'pink' } }],
  pygmy: [{ name: 'Albino pygmy cory', pale: true, eye: 'red', swap: { ...PALE, coal: 'peach' } }],
  sterbai: [{ name: 'Albino Sterbai cory', pale: true, eye: 'red', swap: { coal: 'peach', cream: 'white' } }],
  peppered: [{ name: 'High-fin peppered cory', long: 1.75 }],
  cherry: [{ name: 'Yellow shrimp', swap: { red: 'yellow', rose: 'yellow' } }],
  blue: [{ name: 'Blue rili shrimp', skin: (s, v, x, y) => s > .3 && s < .66 ? E(2, 'w1') : SHRIMP.blue.skin(s, v, x, y) }],
  amano: [{ name: 'Snow Amano shrimp', pale: true, swap: { tan: 'white', brown: 'silver', silver: 'white', grey: 'silver' } }],
  crystal: [{ name: 'Crystal black shrimp', swap: { red: 'coal', pink: 'grey' } }],
  betta: [{ name: 'Koi betta', mark: (u, v, x, y) => wave(u, v, 9) > .5 ? E(1, 'coal') : wave(u + .3, v, 7) > .35 ? E(1, 'orange') : E(2, 'white'), swap: { violet: 'orange', lilac: 'white', pink: 'peach' } }],
  angel: [{ name: 'Koi angelfish', mark: (u, v) => u > .62 && v < .1 ? E(2, 'orange') : wave(u, v, 8) > .62 ? E(1, 'coal') : E(2, 'white'), swap: { cream: 'white' } }],
  discus: [{ name: 'Blue diamond discus', mark: (u, v, x, y) => both(x, y, .2, 'aqua', 'blue', .55 - v * .4), swap: {} }],
};
Object.assign(BODIES, BIG_BODIES); Object.assign(FORMS, BIG_FORMS); Object.assign(VARIETY, BIG_VARIETY);
const rise = t => sin(PI * t ** .75) ** .85; // the outline of a fin, from front to back
// How far the tail reaches at p, from 0 in the middle to 1 at the outer edge.
const REACH = {
  fork: p => (.42 + .58 * sin(PI / 2 * min(1, p / .7)) ** 1.6) * (p > .7 ? 1 - ((p - .7) / .3) ** 2 * .5 : 1),
  fan: p => 1 - .32 * p ** 5, moon: p => 1 - .1 * p ** 6, paddle: p => .9 + .1 * p - .4 * p ** 7,
};
function fish(s, L, frame, color, variety) {
  const st = LOOK, B = BODIES[s.body], fat = st.fat * (s.thin ?? 1), grow = st.fin * (variety?.long ?? 1), up0 = profile(B.up), down0 = profile(B.down);
  // Deep fish are round already, so Storybook does not blow them up as much.
  const deep = s.body === 'discus' || s.body === 'angel', wide = deep ? 1 + (fat - 1) * .25 : fat, up = u => up0(u) * L * wide, down = u => down0(u) * L * wide;
  const tail = L * s.tail * st.tail * (variety?.long ? 1.35 : 1), body = L * (1 - s.tail), fan = L * s.fan * (grow + 1) / 2 * 1.12, reach = f => f ? f[2] * L * grow : 0;
  const cy = ceil(max(max(...B.up.map(p => p[1])) * L * wide + reach(s.top) * .95, max(...B.down.map(p => p[1])) * L * wide + max(reach(s.low), reach(s.side) * .8), fan) + 5), trail = deep ? 1 + (st.trail - 1) * .22 : st.trail, over = max(0, ...[s.top, s.low].filter(Boolean).map(f => f[3] * L * trail - f[1] * body - tail)), g = grid(tail + body + over + 8, cy * 2 + 1), root = tail + over + 3, nose = root + body;
  const phase = frame * PI / 4, bend = x => { const k = max(0, (nose - x) / L); return sin(phase + k * 3.4) * L * .062 * st.wave * k ** 1.8; };
  const mark = variety?.mark ?? s.mark, swap = variety?.swap;
  const tint = cell => { if (!cell) return cell; const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && (cell & 7) === 1 ? cell + 1 : cell; };
  const shaded = (cell, v, x, y) => v < (deep ? -.9 : -.75) || v < (deep ? -.7 : -.5) && tone(x, y, .45) === 1 ? darker(cell) : v > .78 && !deep ? lighter(cell) : cell;
  // A fin: its outline follows the body and rises by rise(), leaning back. Points run from front to back.
  const fin = (f, dir) => {
    if (!f) return null;
    const [a, b, tall, sweep] = f, edge = dir < 0 ? up : down, pts = [], h = tall * L * grow, lean = sweep * L * trail;
    for (let i = 0; i <= 20; i++) { const t = i / 20, u = lerp(a, b, t), r = rise(t); pts.push([root + u * body - lean * r, dir * (edge(u) * .9 + h * r)]); }
    for (let i = 10; i >= 0; i--) { const u = lerp(a, b, i / 10); pts.push([root + u * body, dir * edge(u) * .55]); }
    return { pts, h, lean, dir, x0: min(...pts.map(p => p[0])) - 1, x1: max(...pts.map(p => p[0])) + 1 };
  };
  const inside = (f, x, y) => { if (!f || x < f.x0 || x > f.x1) return false; let hit = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
  const fins = [fin(s.top, -1), fin(s.fat, -1), fin(s.low, 1), fin(s.side, 1)], gap = 3;
  const finPaint = (f, x, y, pale) => {
    let u = (x - root) / body, q = 0;
    for (let i = 0; i < 4; i++) { q = clamp((abs(y) - (f.dir < 0 ? up : down)(clamp(u, 0, 1)) * .9) / max(1, f.h), 0, 1); u = (x + f.lean * q - root) / body; } // where this ray starts on the body
    const k = floor(u * body * (L > 60 ? .8 : 1) + 99) % gap, name = pale ?? s.fin;
    const cell = E(s.ink && !pale ? 1 : k === 0 ? 1 : 2, name);
    return k === 0 ? darker(cell) : cell;
  };
  // The tail opens from a point inside the body, so it starts as wide as the body ends.
  const half = clamp(atan2(fan, tail * .9), .3, 1.45) + (s.web === 'moon' ? .28 : 0), start = up(0) * .9, far = tail + start;
  const tailAt = (x, y) => {
    const dx = root + start - x, r = hypot(dx, y), flow = sin(phase + r / far * 4) * .12 * r / far, a = atan2(y, dx) + flow, p = a / half;
    if (dx <= 0 || abs(p) > 1) return 0;
    const ray = abs(sin(a * (s.web === 'fan' || s.web === 'moon' ? 15 : 11) * (L > 60 ? 1.5 : 1))), out = far * REACH[s.web](abs(p)) * (1 + (s.web === 'fork' ? .15 * abs(p) : .06 * cos(a * 16))), q = r / out;
    if (q > 1) return 0;
    const cell = s.paint ? s.paint(q, p, round(x), round(y) + 200) : E(ray < .3 ? 1 : 2, s.fin);
    return ray < .28 && q > .2 ? darker(cell) : cell;
  };
  each(g, (x, y) => {
    const v = y - cy - bend(x), u = (x - root) / body;
    if (u >= 0 && u <= 1) { const h = v < 0 ? up(u) : down(u); if (abs(v) <= h) return tint(shaded(mark(u, v / max(1, h), x, y), v / max(1, h), x, y)); }
    // Fins ripple too, more toward their tips.
    for (const f of fins) if (f) { const out = clamp((abs(v) - (f.dir < 0 ? up : down)(clamp(u, 0, 1))) / f.h, 0, 1), fx = x + sin(phase - out * 3) * L * .035 * out; if (!inside(f, fx, v)) continue; const cell = tint(finPaint(f, fx, v, f.dir > 0 ? s.pale : undefined)); if (cell) return cell; }
    return x < root + start ? tint(tailAt(x, v)) : 0;
  });
  const at = u => root + u * body, mid = u => cy + bend(at(u)), draw = (x, y, name, ink = 1) => put(g, x, y, E(ink, name));
  if (s.whiskers) for (const [dx, dy] of [[.045, .06], [-.01, .1]]) line(g, nose - 1, mid(1) + down(.92) * .7, nose - 1 + L * dx, mid(1) + down(.92) * .7 + L * dy, E(5, 'edge') | FREE);
  // Side fin: a small leaf that flaps.
  if (L > 24) {
    const n = L * .15, flap = .55 + sin(phase * 2) * .22, x0 = at(.64), y0 = mid(.64) + down(.64) * .3, base_ = tint(E(2, s.pale ?? (s.ink ? 'silver' : s.fin)));
    for (let i = 0; i <= n; i++) { const w = sin(PI * min(1, (i + 1) / (n + 1)) ** .7) * n * .3; for (let k = -w; k <= w; k++) put(g, x0 - i, y0 + i * flap + k, k > w - 1 || i > n - 1 ? darker(base_) - 1 : lighter(base_)); }
  }
  // Eye: a pupil in a light ring, with a glint.
  const r = max(.7, L * st.eye * (deep ? .7 : 1)), snap = v => r < 2.2 ? floor(v) + .5 : round(v), ex = snap(at(.845)), ey = snap(mid(.845) - up(.845) * .22), ring = r + .9;
  for (let x = floor(ex) - 6; x <= ex + 6; x++) for (let y = floor(ey) - 6; y <= ey + 6; y++) { const d = hypot(x - ex, y - ey); if (d <= r) draw(x, y, variety?.eye ?? 'coal', 1); else if (d <= ring && (!color || L > 30)) draw(x, y, 'white', 2); }
  if (L > 24) { const gx = ex + (r < 2.2 ? .5 : r * .45), gy = ey - (r < 2.2 ? .5 : r * .45); draw(gx, gy, 'white', 2); if (r > 2.6) { draw(gx - 1, gy, 'white', 2); draw(gx, gy + 1, 'white', 2); } }
  if (L > 34) line(g, nose - 1, mid(.98) + 1, nose - 1 - L * .035, mid(.98) + 1 + L * .015, E(1, 'edge'));
  return finish(g, color);
}

/* ---------- shrimp ---------- */
// Sizes follow real ones, with the 4 cm neon tetra as the ruler: Amano 4 to 5 cm, cherry 3 to 4, crystal 3, Sulawesi 2.5 at most.
// skin: the shell, from s 0 at the tail to 1 at the head.
const SHRIMP = {
  cherry: { long: 33, legs: 'rose', skin: (s, v, x, y) => both(x, y, .5 - v * .25, 'red', 'rose', v > .4 ? .8 : .2) },
  blue: { long: 33, legs: 'blue', skin: (s, v, x, y) => both(x, y, .72 - v * .2, 'blue', 'deep', .55 - v * .3) },
  amano: { long: 45, legs: 'grey', skin: (s, v, x) => abs(v - .25) < .2 && x % 4 === 0 ? E(1, 'brown') : E(2, v < -.45 ? 'tan' : 'silver') },
  crystal: { long: 29, legs: 'pink', skin: s => s < .14 || s > .3 && s < .5 || s > .72 && s < .9 ? E(1, 'red') : E(2, 'white') },
  matano: { long: 24, legs: 'white', skin: (s, v, x, y) => hypot((x % 5) - 2, ((y + (floor(x / 5) & 1) * 2) % 5) - 2) < 1.1 ? E(2, 'white') : E(1, 'rose') },
};
function shrimp(s, L, frame, color, variety) {
  const phase = frame * PI / 4, skin = variety?.skin ?? s.skin, swap = variety?.swap;
  const g = grid(L * 1.62 + 3, L * .86 + 2), oy = L * .1, tint = cell => { const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && (cell & 7) === 1 ? cell + 1 : cell; };
  const spine = curve([[.08, .46], [.2, .4], [.36, .355], [.54, .345], [.72, .365], [.9, .39]].map(([x, y]) => [x * L + 1, y * L + oy]), 10), thick = t => L * (t < .5 ? .048 + t * .118 : t < .78 ? .107 : .107 * (1 - ((t - .78) / .22) ** 2) ** .5 + .012);
  const limb = tint(E(5, s.legs === 'white' ? 'edge' : s.legs)) | FREE, leg = color ? darker(limb) : limb, at = t => spine[round(t * (spine.length - 1))];
  // Feelers first, then legs, so the shell covers where they start.
  const head = at(1), long = L * .66;
  for (const [k, rise] of [[1, .5], [.8, .8]]) path(g, curve([[head[0] - 1, head[1] - 1], [head[0] + long * .4 * k, head[1] - long * rise * .55 + sin(phase) * .6], [head[0] + long * k, head[1] - long * rise * .35 + sin(phase + 1) * 1.4]], 6), limb);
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
  line(g, head[0] - 2, head[1] - thick(.9) * .7, head[0] + L * .08, head[1] - thick(.9) - L * .02, tint(E(1, 'edge')));
  const [ax, ay] = at(.89), hx = floor(ax) + .5, ey = floor(ay - thick(.89) * .3) + .5;
  for (const a of [-.5, .5]) for (const b of [-.5, .5]) put(g, hx + a, ey + b, a > 0 && b < 0 ? E(2, 'white') : E(1, 'coal'));
  return finish(g, color);
}

export const fishLong = kind => (FORMS[kind] ?? SHRIMP[kind]).long;
// frame runs from 0 to 7. look is 0 for the usual one, or 1 and up for a variety from the list.
export function fishShape(kind, long, frame = 0, color = false, look = 0) {
  const L = max(12, round(long)), variety = look ? VARIETY[kind]?.[look - 1] : undefined;
  return once(`${kind}/${L}/${frame}/${color}/${variety ? look : 0}`, () => FORMS[kind]?.draw ? FORMS[kind].draw(L, frame, color, variety) : FORMS[kind] ? fish(FORMS[kind], L, frame, color, variety) : shrimp(SHRIMP[kind], L, frame, color, variety));
}
