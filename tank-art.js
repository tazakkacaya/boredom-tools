// Drawings for the aquarium, in black and white or in pastel colors.
// Everything is computed, not stored, so a fish can be any size, grow a pixel at a time and wave its fins.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const tone = (x, y, dark) => dark > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 2;
export const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };
const { PI, sin, cos, abs, round, ceil, max, min, floor, hypot, atan2 } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));

/* ---------- colors ---------- */
// Pictures hold two versions at once: ink or paper for black and white, and a pastel for color.
// A cell is the black and white value (1 ink, 2 paper, 5 a thin ink line) plus eight times the color number. FREE cells get no outline.
const BASE = { edge: '#7a708f', coal: '#5d5872', white: '#fffdf8', cream: '#fbeecb', silver: '#dfe6ee', pink: '#f9c3d0', rose: '#f08fa6', red: '#ec7f86', peach: '#fbbd98', orange: '#f7a072', yellow: '#fbe08f', mint: '#bfe8c8', green: '#8fcfa5', leaf: '#6fb58c', aqua: '#a5e0e2', blue: '#8fb9f0', deep: '#7593dc', lilac: '#d3c2f2', violet: '#ab97e0', tan: '#e6cba6', brown: '#c09d7d', bark: '#94755f', grey: '#b9bccb', stone: '#d3d4e0', shade: '#a6a7bd', slate: '#8c93ab', sand: '#f8e8cc', dune: '#ecd3ae', w1: '#e6f6f9', w2: '#d5eff4', w3: '#c3e6ef', w4: '#b0dbea', w5: '#9dcfe4' };
const names = Object.keys(BASE), N = names.length, FREE = 4096;
const toward = (hex, to, k) => `#${[1, 3, 5].map((i, n) => round(lerp(parseInt(hex.slice(i, i + 2), 16), to[n], k)).toString(16).padStart(2, '0')).join('')}`;
// Every color comes with a darker and a lighter step, for shading and soft outlines.
export const PASTELS = { ...BASE, ...Object.fromEntries(names.map(n => [`${n}-`, toward(BASE[n], [78, 66, 118], .3)])), ...Object.fromEntries(names.map(n => [`${n}+`, toward(BASE[n], [255, 255, 250], .5)])) };
export const COLOR = Object.fromEntries(Object.keys(PASTELS).map((name, i) => [name, i + 1]));
const E = (v, color) => v | COLOR[color] << 3;
const hue = cell => (cell & 4095) >> 3, base = i => (i - 1) % N + 1;
const recolor = (cell, i) => cell & 7 | cell & FREE | i << 3;
const darker = cell => recolor(cell, hue(cell) > 2 * N ? base(hue(cell)) : base(hue(cell)) + N), lighter = cell => recolor(cell, hue(cell) > N && hue(cell) <= 2 * N ? base(hue(cell)) : base(hue(cell)) + 2 * N);
// Dotted from color a to color b, with its own black and white value.
const both = (x, y, dark, a, b, mixed = dark) => E(tone(x, y, dark), tone(x, y, mixed) === 1 ? b : a);

const grid = (w, h) => ({ w: max(1, round(w)), h: max(1, round(h)), d: new Uint16Array(max(1, round(w)) * max(1, round(h))) });
const put = (g, x, y, v) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = v; };
const each = (g, f) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = f(x, y); if (v) g.d[y * g.w + x] = v; } };
const line = (g, x0, y0, x1, y1, v) => { const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); };
// A smooth curve through the points.
function curve(pts, steps = 8) {
  const out = [], at = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, pts.at(-1)];
}
const path = (g, pts, v) => { for (let i = 1; i < pts.length; i++) line(g, ...pts[i - 1], ...pts[i], v); };
// Reads a height from [position, height] pairs with soft steps between them.
const profile = pts => u => { if (u <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const t = (u - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return i === pts.length - 1 ? pts[i][1] + (pts[i - 1][1] - pts[i][1]) * (1 - t * t) ** .5 : lerp(pts[i - 1][1], pts[i][1], t * t * (3 - 2 * t)); } return 0; };

// Picks one version and adds an outline in a darker step of the color beside it. The result holds 0 empty, 1 ink, 2 paper, 3 halo, or 8 and up for colors.
// The halo is a paper ring that keeps black and white shapes readable on dotted water.
function finish(g, color, solid = true) {
  const w = g.w + 4, h = g.h + 4, d = new Uint8Array(w * h), at = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h ? g.d[y * g.w + x] : 0;
  const ringed = v => color ? v && !(v & FREE) && (solid ? (v & 7) !== 5 : (v & 7) === 2) : (v & 7) === 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = x - 2, b = y - 2, v = at(a, b);
    if (v) d[y * w + x] = color ? 7 + (hue(v) || COLOR.coal) : (v & 7) === 5 ? 1 : v & 7;
    else { const n = [at(a, b + 1), at(a, b - 1), at(a - 1, b), at(a + 1, b)].find(ringed); if (n) d[y * w + x] = color ? 7 + hue(darker(n)) : 1; }
  }
  if (!color) {
    const was = d.slice(), o = (x, y) => x >= 0 && y >= 0 && x < w && y < h && was[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!was[y * w + x] && (o(x - 1, y) || o(x + 1, y) || o(x, y - 1) || o(x, y + 1))) d[y * w + x] = 3;
  }
  return { w, h, d };
}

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
// Real color varieties. swap changes colors, pale turns dark patterns light, eye is the pupil, long stretches the fins.
const PALE = { coal: 'cream', edge: 'peach', brown: 'cream', tan: 'white', green: 'pink', leaf: 'pink', slate: 'pink', grey: 'white', mint: 'white', silver: 'white' };
export const VARIETY = {
  guppy: { name: 'Albino guppy', pale: true, eye: 'red', swap: { aqua: 'cream', blue: 'peach', rose: 'red', pink: 'peach' } },
  cobra: { name: 'Red cobra guppy', swap: { yellow: 'red', coal: 'cream', cream: 'peach' } },
  tuxedo: { name: 'German yellow tuxedo', swap: { peach: 'yellow', orange: 'cream', silver: 'cream' } },
  neon: { name: 'Diamond head neon', mark: (u, v) => u > .6 && v < .25 ? E(2, mix(round(u * 40) * 7 + round(v * 9)) < .35 ? 'white' : 'aqua') : FORMS.neon.mark(u, v) },
  cardinal: { name: 'Gold cardinal tetra', pale: true, swap: { slate: 'yellow', silver: 'cream', red: 'peach' } },
  rummy: { name: 'Albino rummy-nose', pale: true, eye: 'red', swap: { ...PALE, mint: 'cream' } },
  skirt: { name: 'White skirt tetra', pale: true, swap: { coal: 'white', grey: 'white', silver: 'cream' } },
  bronze: { name: 'Albino cory', pale: true, eye: 'red', swap: { ...PALE, peach: 'pink' } },
  pygmy: { name: 'Albino pygmy cory', pale: true, eye: 'red', swap: { ...PALE, coal: 'peach' } },
  sterbai: { name: 'Albino Sterbai cory', pale: true, eye: 'red', swap: { coal: 'peach', cream: 'white' } },
  peppered: { name: 'High-fin peppered cory', long: 1.75 },
  cherry: { name: 'Yellow shrimp', swap: { red: 'yellow', rose: 'yellow' } },
  blue: { name: 'Blue rili shrimp', skin: (s, v, x, y) => s > .3 && s < .66 ? E(2, 'w1') : SHRIMP.blue.skin(s, v, x, y) },
  amano: { name: 'Snow Amano shrimp', pale: true, swap: { tan: 'white', brown: 'silver', silver: 'white', grey: 'silver' } },
  crystal: { name: 'Crystal black shrimp', swap: { red: 'coal', pink: 'grey' } },
  betta: { name: 'Koi betta', mark: (u, v, x, y) => wave(u, v, 9) > .5 ? E(1, 'coal') : wave(u + .3, v, 7) > .35 ? E(1, 'orange') : E(2, 'white'), swap: { violet: 'orange', lilac: 'white', pink: 'peach' } },
  angel: { name: 'Koi angelfish', mark: (u, v) => u > .62 && v < .1 ? E(2, 'orange') : wave(u, v, 8) > .62 ? E(1, 'coal') : E(2, 'white'), swap: { cream: 'white' } },
  discus: { name: 'Blue diamond discus', mark: (u, v, x, y) => both(x, y, .2, 'aqua', 'blue', .55 - v * .4), swap: {} },
};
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

const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 3500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
export const fishLong = kind => (FORMS[kind] ?? SHRIMP[kind]).long;
// frame runs from 0 to 7. special draws the color variety of this kind.
export function fishShape(kind, long, frame = 0, color = false, special = false) {
  const L = max(12, round(long)), variety = special ? VARIETY[kind] : undefined;
  return once(`${kind}/${L}/${frame}/${color}/${!!variety}`, () => FORMS[kind] ? fish(FORMS[kind], L, frame, color, variety) : shrimp(SHRIMP[kind], L, frame, color, variety));
}

/* ---------- plants ---------- */
// Every plant and piece of decor comes in SHAPES arrangements and in the sizes of SCALES.
export const SHAPES = 6, SCALES = [.6, .8, 1, 1.3, 1.65];
// [width, height] at full growth. The floating ones hang from the surface: their height is the length of the roots.
export const PLANT_SIZE = { grass: [54, 40], moss: [30, 24], kelp: [52, 150], crypt: [62, 36], val: [44, 170], leaf: [62, 84], cabomba: [60, 112], fern: [66, 58], red: [60, 74], anubias: [62, 40], sword: [112, 80], tiger: [80, 76], lily: [66, 0], duck: [72, 7], salvinia: [70, 12], frogbit: [78, 34], redroot: [70, 26], lettuce: [64, 40] };
export const FLOATS = new Set(['duck', 'salvinia', 'frogbit', 'redroot', 'lettuce']);
// room is the way up to the surface, for the lily. phase runs from 0 to 11 and sways the plant.
// The result of a floating plant has line, the row that sits on the water.
export function plantShape(kind, { shape = 0, size = 2, grow = 1, phase = 0, room = 180, color = false } = {}) {
  const z = SCALES[size], [wide, full] = PLANT_SIZE[kind], tall = max(5, round((full * z || room) * (.12 + .88 * grow))), floats = FLOATS.has(kind);
  return once(`${kind}/${shape}/${size}/${tall}/${phase}/${grow === 1}/${color}`, () => {
    const g = grid(wide * z + 30, tall + 24), cx = g.w / 2, ground = floats ? 13 : g.h - 1, dark = E(1, 'leaf'), stem = E(1, 'green'), k = z ** .6;
    const R = n => mix(shape * 977 + n * 61 + 17), pickN = (n, a, b) => a + floor(R(n) * (b - a + 1));
    const sway = dy => sin(phase * PI / 6 + dy / 26 + shape * 1.7) * min(6, abs(dy) / 14), dot = (dx, dy, v) => put(g, cx + dx, ground - dy, v);
    // A leaf along a curve from (x, y), turned by angle, bending by droop, with a darker vein.
    const leaf = (x, y, angle, len, fat, droop, v, vein = true, wavy = 0) => { let px = x, py = y; for (let i = 0; i <= len; i += .5) { const t = i / len, a = angle - droop * t, w = fat * sin(PI * t ** .75) ** .8 * (1 + wavy * sin(i * 1.3)); px += cos(a) * .5; py += sin(a) * .5; for (let q = -w; q <= w; q += .5) dot(px - sin(a) * q, py + cos(a) * q, v); if (vein && t > .05 && t < .85 && w > 1.2) dot(px, py, darker(v) - (v & 1 ? 0 : 1)); } return [px, py]; };
    const stalk = (x, high, lean, v, thick = 1) => { const at = y => x + lean * y + sway(y); for (let y = 0; y < high; y += .6) for (let q = 0; q < thick; q++) dot(at(y) + q, y, v); return at; };
    const flower = (x, y, petal) => { for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const r = hypot(a, b), q = abs(sin(atan2(b, a) * 2.5)); if (r < 3 + 3.2 * q) dot(x + a, y + b, r < 1.8 ? E(1, 'orange') : r > 5 ? E(2, petal) : E(2, `${petal}+`)); } };
    const pad = (x, y, rx, ry, v) => { for (let a = -rx; a <= rx; a++) for (let b = -ry; b <= ry; b++) if ((a / rx) ** 2 + (b / ry) ** 2 <= 1) dot(x + a, y + b, b < -ry * .3 ? darker(v) : v); };
    const root = (x, len, v) => { for (let y = 0; y < len; y += .8) dot(x + sin(phase * PI / 6 + y / 6 + x) * min(2.5, y / 7), -y, v); };
    // A few stems of different heights, spread around the middle.
    const stems = (n, gap, low) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * gap * k + (R(i + 20) - .5) * gap * .5, high: tall * (i === floor(R(9) * n) ? 1 : lerp(low, .92, R(i + 30))), lean: (i - (n - 1) / 2) * .05 + (R(i + 40) - .5) * .12, i }));
    if (kind === 'grass') {
      const n = round(pickN(1, 14, 24) * z), fan = .5 + R(2) * .9;
      for (let b = 0; b < n; b++) { const u = b / (n - 1) - .5, high = tall * (.45 + .55 * R(b + 50)), lean = u * fan * 1.5 + (R(b + 90) - .5) * .5, x0 = u * wide * z * .72; for (let y = 0; y < high; y += .6) { const x = x0 + lean * y * y / (32 * z) + sway(y * 1.6); dot(x, y, b % 3 ? stem : dark); if (b % 2 && y < high * .5) dot(x + 1, y, b % 4 === 1 ? E(1, 'mint') : dark); } }
    } else if (kind === 'moss') {
      const balls = shape % 3 === 0 ? [[0, 1]] : shape % 3 === 1 ? [[-8 * z, 1], [9 * z, .65]] : [[-10 * z, .7], [2 * z, 1], [14 * z, .5]];
      for (const [x, big] of balls) { const rad = tall / 2 * big; for (let a = -rad - 1; a <= rad + 1; a++) for (let b = -rad - 1; b <= rad + 1; b++) { const d = hypot(a, b); if (d < rad + (mix(round(a) * 31 + round(b) * 57 + shape) - .5) * 1.8) dot(x + a, rad + b, both(floor(a) + 99, floor(b) + 99, clamp(.4 + (a - b) / rad * .35, 0, .9), 'green', 'leaf')); } }
    } else if (kind === 'kelp') for (const { x, high, lean, i } of stems(pickN(1, 1, 3), 15, .5)) {
      const at = stalk(x, high, lean, dark, 2), v = i % 2 ? E(1, 'leaf') : E(2, R(i + 60) < .4 ? 'green' : 'mint');
      for (let y = 7, n = 0; y < high; y += 8 * k, n++) leaf(at(y), y, n % 2 ? .75 : PI - .75, min(15 * k, 5 + (high - y) / 4), 2.7 * k, n % 2 ? .9 : -.9, v);
    } else if (kind === 'val') {
      const n = pickN(1, 6, 11);
      for (let b = 0; b < n; b++) { const u = b / (n - 1) - .5, high = tall * (.55 + .45 * R(b + 50)), x0 = u * 20 * z, lean = u * .16, v = E(b % 3 ? 1 : 2, b % 3 === 0 ? 'mint' : b % 2 ? 'green' : 'leaf'); for (let y = 0; y < high; y += .6) { const x = x0 + lean * y + sway(y) * 1.5 + max(0, y / high - .75) ** 2 * (u < 0 ? -90 : 90) * z; for (let q = 0; q < 2 + (z > 1.2 ? 1 : 0); q++) dot(x + q, y, v); } }
    } else if (kind === 'leaf' || kind === 'red') {
      const big = kind === 'leaf', list = stems(pickN(1, 1, 3), 20, .55), slim = list.length > 1 ? .7 : 1;
      for (const { x, high, lean, i } of list) {
        const at = stalk(x, high, lean, big ? dark : E(1, 'rose-'));
        for (let y = high - 2, n = 0; y > 3; y -= (big ? 9 : 7) * k, n++) for (const d of [1, -1]) leaf(at(y), y, d > 0 ? .55 : PI - .55, min((big ? 26 : 23) * slim * k, 6 + n * 4), (big ? 2.6 : 1.8) * k, d * (big ? .9 : .5), big ? E(2, n < 2 ? 'mint' : 'green') : E(1, n < 3 ? 'pink' : 'rose'));
        if (grow === 1 && i === 0) flower(at(high), high + 5, big ? 'pink' : 'cream');
      }
    } else if (kind === 'cabomba') for (const { x, high, lean, i } of stems(pickN(1, 2, 4), 14, .5)) {
      const at = stalk(x, high, lean, dark), v = E(1, i % 2 ? 'leaf' : 'green');
      for (let y = 5; y < high + 3; y += 6 * k) for (const d of [-1, 1]) for (let q = 0; q < 5; q++) { const a = PI / 2 - d * (.35 + q * .27), len = min(11 * k, 3 + (high + 4 - y) / 3); line(g, cx + at(y), ground - y, cx + at(y) + cos(a) * len, ground - y - sin(a) * len, q % 2 ? v : E(1, 'mint')); }
    } else if (kind === 'crypt') {
      const n = pickN(1, 6, 10), brown = shape % 2;
      for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, len = tall * (.75 + R(i + 50) * .4); leaf(u * 5, 0, PI / 2 - u * 1.05, len, (2.6 + grow) * k, u * .9, i % 3 ? E(2, brown ? 'bark+' : 'green') : E(1, brown ? 'brown' : 'leaf'), true, .28); }
    } else if (kind === 'fern') {
      const n = pickN(1, 5, 9);
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, len = tall * (.7 + R(i + 50) * .4), a = PI / 2 - u * .8, v = E(i % 2 ? 1 : 2, i % 2 ? 'leaf' : 'green');
        leaf(u * 9 * z, 0, a, len, 2.6 * k, u * .7, v);
        if (shape > 2) for (const d of [-1, 1]) leaf(u * 9 * z + cos(a) * len * .5, sin(a) * len * .5, a + d * .7, len * .34, 1.6 * k, 0, v, false); // some have side lobes
      }
    } else if (kind === 'anubias') {
      const n = pickN(1, 5, 8);
      for (let x = -wide * z * .3; x <= wide * z * .3; x += .6) for (let q = 0; q < 3; q++) dot(x, q + sin(x / 9) * 1.2, E(1, 'bark'));
      for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * wide * z * .55, high = tall * (.35 + R(i + 50) * .5), d = R(i + 60) < .5 ? -1 : 1, at = stalk(u, high, d * .15, dark); leaf(at(high), high, d > 0 ? .35 : PI - .35, 15 * k * (.5 + grow * .5), 5.4 * k * (.5 + grow * .5), d * .5, E(2, i % 3 ? 'green' : 'leaf+')); }
    } else if (kind === 'sword') {
      const n = 3 + floor(grow * pickN(1, 4, 8));
      for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, out = (n - i) / n, len = tall * (1.02 - out * .18) * (.85 + R(i + 50) * .3); leaf(d * out * 2, 0, PI / 2 - d * out * (.4 + R(i + 60) * .25) + sway(40) * .012, len, (1.8 + grow * 3) * k, d * out * 1.15, E(2, i % 3 ? 'green' : 'mint')); }
    } else if (kind === 'tiger') {
      const n = pickN(1, 3, 6);
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, high = tall * (.45 + R(i + 50) * .55), at = stalk(u * 3, high, u * .32, E(1, 'red-')), rx = (6 + grow * 6) * k, ry = rx * .55, x = at(high);
        for (let a = -rx; a <= rx; a++) for (let b = -ry; b <= ry; b++) if ((a / rx) ** 2 + (b / ry) ** 2 <= 1 && !(b < 0 && abs(a) < -b * .5)) dot(x + a, high + b, mix(round(a / 2) * 71 + round(b / 2) * 131 + i) < .22 ? E(1, 'violet') : E(2, i % 2 ? 'rose' : 'red'));
      }
    } else if (kind === 'lily') {
      for (let y = 0; y < tall; y += .7) { dot(sway(y), y, dark); dot(sway(y) + 1, y, stem); }
      const s = sway(tall), rx = 29 * k;
      if (grow < 1) leaf(s - 6, tall, .12, 13 * k, 2.6, .3, E(2, 'mint'));
      else {
        for (const side of shape % 3 ? [0, (shape % 2 ? 1 : -1) * rx * .8] : [0]) for (let x = -rx; x <= rx; x++) { const q = 1 - (x / (rx + .5)) ** 2; for (let y = 0; y < 4 * q ** .5; y++) dot(s + x * (side ? .5 : 1) + side, tall + y - (side ? 1 : 0), y < 1 ? E(1, 'leaf') : E(2, 'green')); }
        const tint_ = ['rose', 'violet', 'yellow'][floor(shape / 2)], pale = ['pink', 'lilac', 'cream'][floor(shape / 2)];
        for (const [a, len, name] of [[2.55, 13, tint_], [.6, 13, tint_], [2.15, 14, pale], [1, 14, pale], [1.57, 14, `${pale}+`]]) leaf(s, tall + 3, a, len * k, 2.6 * k, 0, E(2, name), false);
        for (let a = -1; a <= 1; a++) for (let b = 0; b < 3; b++) dot(s + a, tall + 4 + b, E(2, 'yellow'));
      }
    } else {
      // Floating plants spread along the surface as they grow, and their roots sway below.
      const span = wide * z * (.35 + .65 * grow), each_ = { duck: 7, salvinia: 13, frogbit: 23, redroot: 16, lettuce: 34 }[kind] * (kind === 'duck' ? 1 : k), n = max(1, round(span / each_));
      for (let i = 0; i < n; i++) {
        const x = (n > 1 ? i / (n - 1) - .5 : 0) * (span - each_ * .6) + (R(i + 50) - .5) * each_ * .4, long = tall * (.6 + R(i + 60) * .4), up = R(i + 70) < .3 ? 1 : 0;
        if (kind === 'duck') { root(x, long, E(5, 'green')); pad(x, up, 2.6, 1.3, E(2, R(i + 80) < .4 ? 'mint' : 'green')); pad(x + 3, up, 1.8, 1, E(2, 'mint')); }
        else if (kind === 'salvinia') { for (const q of [-2, 0, 2]) root(x + q, long, E(5, 'brown')); for (const d of [-1, 1]) leaf(x, 1, d > 0 ? .5 : PI - .5, 8 * k, 2.4 * k, d * .5, E(2, i % 2 ? 'mint' : 'green'), false); }
        else if (kind === 'frogbit') { for (let q = -2; q <= 2; q++) root(x + q * 2, long * (1 - abs(q) * .15), E(5, 'leaf')); for (const d of [-1, 1]) pad(x + d * 6 * k, 1, 7 * k, 2.4 * k, E(2, d > 0 ? 'green' : 'mint')); if (grow === 1 && i === 0) flower(x, 7, 'cream'); }
        else if (kind === 'redroot') { for (let q = -1; q <= 1; q++) root(x + q * 2, long, E(5, 'red')); for (const [d, name] of [[-1, 'rose'], [1, 'red'], [0, 'peach']]) pad(x + d * 5 * k, 1 + (d ? 0 : 1), 4 * k, 2.2 * k, E(d ? 1 : 2, name)); }
        else { for (let q = -4; q <= 4; q++) root(x + q * 1.6, long * (1 - abs(q) * .1), E(5, 'shade')); for (const [a, len] of [[2.7, 14], [.44, 14], [2.2, 13], [.94, 13], [1.57, 11]]) leaf(x, 0, a, len * k * (.5 + grow * .5), 3.4 * k, 0, E(2, a > 1 && a < 2 ? 'mint+' : a > 2.4 || a < .6 ? 'green' : 'mint')); }
      }
    }
    return Object.assign(finish(g, color, false), { line: ground + 2 });
  });
}

/* ---------- wood and rocks ---------- */
// Pieces are described in their own units, then drawn at any size. Dots follow the screen pixel, so they stay even.
let PX = 0, PY = 0;
const dots = (d, light, dark, mixed = d) => both(PX, PY, d, light, dark, mixed);
const lump = (x, y, cx, cy, rx, ry, rough = .05) => { const u = (x - cx) / rx, v = (y - cy) / ry; return y <= cy && u * u + v * v <= 1 + sin(x * .45 + cx) * rough * .8 + sin(x * .21 + ry) * rough + sin(y * .5) * rough * .6 ? clamp(.3 + u * .5 + (v + .6) * .3, 0, .9) : -1; }; // light comes from the top left
const cells = (x, y, size, seed) => { let a = 9; const cx = floor(x / size), cy = floor(y / size); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const n = (cx + i) * 57 + (cy + j) * 131 + seed; a = min(a, hypot(x / size - cx - i - mix(n), y / size - cy - j - mix(n + 9))); } return a; };
// Limbs are [points, thickness at the start, thickness at the end]. The piece is as large as its limbs.
function wood(limbs, light, dark, grain) {
  const segs = limbs.flatMap(([pts, r0, r1]) => { const c = curve(pts, 6); return c.slice(1).map((p, i) => [...c[i], ...p, lerp(r0, r1, i / c.length)]); });
  const x0 = min(...segs.map(s => min(s[0], s[2]) - s[4])) - 1, x1 = max(...segs.map(s => max(s[0], s[2]) + s[4])) + 1, y0 = min(...segs.map(s => min(s[1], s[3]) - s[4])) - 1;
  return [x1 - x0, -y0, (px, py) => {
    const x = px + x0, y = py + y0;
    let best = -1, along = 0;
    for (const [ax, ay, bx, by, r] of segs) { const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / len, 0, 1), qx = x - ax - dx * t, qy = y - ay - dy * t, d = hypot(qx, qy); if (d <= r) { const q = .42 + (qx * .3 + qy * .5) / r * .8; if (q > best) { best = clamp(q, 0, .95); along = atan2(dy, dx); } } }
    if (best < 0) return 0;
    return grain && sin((x * -sin(along) + y * cos(along)) * 1.7 + sin((x * cos(along) + y * sin(along)) * .16) * 1.4) > .86 ? E(1, `${dark}-`) : dots(best, light, dark, best * 1.15 - .1);
  }];
}
// A limb that starts at (x, y), y counted up from the sand as negative numbers, and bends on its way.
const limb = (R, n, x, y, angle, len, r, bend = .8) => { const pts = [[x, y]]; let a = angle; for (let i = 0; i < 3; i++) { a += (R(n + i) - .5) * bend; x += cos(a) * len / 3; y -= sin(a) * len / 3; pts.push([x, min(-1, y)]); } return [pts, r, max(.9, r * .3)]; };
const between = (R, n, a, b) => a + R(n) * (b - a);
const PIECE = {
  pebble: R => { const n = 3 + floor(R(1) * 4), tones = [['stone', 'shade'], ['peach', 'brown'], ['cream', 'tan'], ['grey', 'slate']], list = Array.from({ length: n }, (_, i) => [8 + i * 40 / n + R(i + 5) * 8, between(R, i + 10, 5, 12), between(R, i + 20, 5, 15), ...tones[floor(R(i + 30) * 4)]]).sort((a, b) => a[2] - b[2]); return [62, 18, (x, y) => { for (const [a, rx, ry, l, d_] of list) { const d = lump(x, y, a, 17, rx, ry, .02); if (d >= 0) return dots(d, l, d_, d * 1.1 - .2); } return 0; }]; },
  stone: R => { const n = 1 + floor(R(1) * 3), list = Array.from({ length: n }, (_, i) => [between(R, i + 5, 26, 60), between(R, i + 10, 16, 28) * (i ? .7 : 1), between(R, i + 15, 18, 46) * (i ? .65 : 1)]), crack = list[0][0] - 6; return [92, 50, (x, y) => { const d = max(...list.map(([a, rx, ry]) => lump(x, y, a, 49, rx, ry))); return d < 0 ? 0 : abs(x - crack - sin(y / 5) * 2) < .7 && y > 49 - list[0][2] * .6 && y < 49 - list[0][2] * .22 ? E(1, 'edge') : dots(d, 'stone', 'shade', d * 1.2 - .2); }]; },
  // Dark, light-weight and porous.
  lava: R => { const list = Array.from({ length: 2 + floor(R(1) * 2) }, (_, i) => [between(R, i + 5, 18, 58), between(R, i + 10, 13, 22), between(R, i + 15, 16, 44)]); return [78, 48, (x, y) => { const d = max(...list.map(([a, rx, ry]) => lump(x, y, a, 47, rx, ry, .1))); if (d < 0) return 0; return cells(x, y, 4.6, 3) < .27 ? E(1, 'coal') : dots(.4 + d * .5, 'red-', 'bark', d + .1); }]; },
  // Clay-colored stone full of hollows.
  dragon: R => { const list = Array.from({ length: 2 + floor(R(1) * 2) }, (_, i) => [between(R, i + 5, 22, 66), between(R, i + 10, 15, 26), between(R, i + 15, 20, 56)]), seed = floor(R(2) * 99); return [92, 60, (x, y) => { const d = max(...list.map(([a, rx, ry]) => lump(x, y, a, 59, rx, ry, .11))); if (d < 0) return 0; const a = cells(x, y, 11, seed); return a < .24 ? E(1, 'bark') : a < .33 ? E(1, 'brown') : dots(d * .9, 'tan', 'brown', d - .1); }]; },
  // Sharp grey-blue stone with white veins.
  seiryu: R => { const n = 3 + floor(R(1) * 3), peaks = Array.from({ length: n }, (_, i) => [10 + i * 74 / (n - 1), between(R, i + 5, 18, i === floor(R(2) * n) ? 72 : 48), between(R, i + 10, .9, 3), between(R, i + 15, .8, 3)]), top = x => max(...peaks.map(([p, h, l, r]) => x < p ? h - (p - x) * l : h - (x - p) * r)); return [94, 74, (x, y) => { const up = 74 - y, t = top(x) + sin(x * 1.3) * 1.2; if (up > t) return 0; const vein = abs(sin(x * .16 + y * .1 + sin(y * .22) * 1.1)), side = peaks.some(([p, h, , r]) => x > p + 1 && x < p + h / r * .45); return vein < .055 ? E(2, 'white') : dots(clamp(.18 + (side ? .4 : 0) + (up < t * .3 ? .2 : 0) + sin((x - y) * .35) * .12, 0, .9), 'grey', 'slate'); }]; },
  // Flat slabs in a stack, or standing up.
  slate: R => {
    if (R(1) > .55) { const list = Array.from({ length: 3 + floor(R(2) * 3) }, (_, i) => [6 + i * 13 + R(i + 5) * 5, between(R, i + 10, 9, 15), between(R, i + 15, 24, 66), between(R, i + 20, -.22, .22)]); return [90, 68, (x, y) => { const up = 68 - y; for (const [a, w, h, lean] of list) { const u = x - a - up * lean; if (u >= 0 && u < w && up <= h - u * .5) return u > w - 2 ? E(1, 'slate') : u < 1.4 ? E(2, 'stone') : dots(.18 + u / w * .4 + (sin(up * .4 + a) > .9 ? .25 : 0), 'grey', 'slate'); } return 0; }]; }
    const n = 3 + floor(R(3) * 4), list = Array.from({ length: n }, (_, i) => { const w = between(R, i + 5, 34, 74) * (.6 + i / n * .5); return [44 - w / 2 + (R(i + 10) - .5) * 16, w]; });
    return [92, n * 9, (x, y) => { const i = floor(y / 9), [a, w] = list[min(n - 1, i)], slant = (y % 9) * .5 + sin(y * 1.7); if (x < a + slant || x > a + w - 3 + slant * .6) return 0; const q = y - i * 9; return q > 7.8 ? E(1, 'coal') : q < 1 ? E(2, 'stone') : dots(.2 + q / 14 + (sin(x * .3 + i * 2) > .9 ? .3 : 0), i % 2 ? 'shade' : 'grey', 'slate'); }];
  },
  arch: R => { const w = between(R, 1, 26, 38), h = between(R, 2, 44, 62), hx = 44 + (R(3) - .5) * 18, hw = between(R, 4, 11, 18), hh = between(R, 5, 18, 34), side = R(6) < .5 ? -1 : 1, two = R(7) > .55; return [104, 64, (x, y) => { const d = max(lump(x, y, 46, 63, w, h, .06), lump(x, y, 46 + side * 24, 63, 24, h * between(R, 8, .45, .75), .07)), hole = q => min(hypot((x - hx) / (hw + q), (63 - y) / (hh + q)), two ? hypot((x - hx - side * 27) / (7 + q), (63 - y) / (14 + q)) : 9) < 1 + sin(y * .4) * .03; return d < 0 || hole(0) ? 0 : dots(d + (hole(6) ? .25 : 0), 'stone', 'slate', d + (hole(6) ? .35 : 0) - .15); }]; },
  wood: R => { const lay = between(R, 1, 34, 52), limbs = [[[[-lay, -6], [-lay * .4, -9 - R(2) * 6], [lay * .4, -8], [lay, -5]], between(R, 3, 8, 11), 5]]; const n = 1 + floor(R(4) * 4); for (let i = 0; i < n; i++) limbs.push(limb(R, 10 + i * 5, lerp(-lay * .7, lay * .7, (i + .5) / n), -10, between(R, 50 + i, .8, 2.4), between(R, 60 + i, 24, 54), between(R, 70 + i, 3.5, 6))); return wood(limbs, 'tan', 'bark', true); },
  spider: R => { const n = 6 + floor(R(1) * 5), limbs = []; for (let i = 0; i < n; i++) { const a = .12 + i / (n - 1) * 2.9, len = between(R, 60 + i, 40, 72) * (.7 + sin(a) * .35); const l = limb(R, 10 + i * 4, (i - n / 2) * -1.6, -3, a, len, between(R, 80 + i, 3.4, 5.2), 1.1); limbs.push(l); if (R(90 + i) > .4) limbs.push(limb(R, 120 + i * 4, ...l[0][2], a + (R(100 + i) - .5) * 2, len * .42, 2.2, 1)); } return wood(limbs, 'cream', 'brown', false); },
  manzanita: R => { const limbs = []; const go = (x, y, a, len, r, depth, n) => { const l = limb(R, n, x, y, a, len, r, .6); l[2] = max(.9, r * .55); limbs.push(l); if (!depth) return; const [ex, ey] = l[0][3], kids = depth > 1 && R(n + 7) > .6 ? 3 : 2; for (let i = 0; i < kids; i++) go(ex, ey, a + (i - (kids - 1) / 2) * between(R, n + 8, .7, 1.1) + (R(n + 9 + i) - .5) * .4, len * between(R, n + 12, .6, .85), r * .6, depth - 1, n * 3 + i * 17 + 5); }; go(0, 0, between(R, 1, 1.2, 1.95), between(R, 2, 26, 38), between(R, 3, 4.4, 5.8), 2, 11); if (R(4) > .5) go(4, 0, between(R, 5, .5, 1), 30, 3.6, 1, 71); return wood(limbs, 'peach', 'brown', false); },
  // Cactus wood is full of oval holes.
  log: R => { const w = between(R, 1, 66, 124), rad = between(R, 2, 12, 20), gap = between(R, 3, 14, 20), h = rad * 2 + 5, oy = rad + 3, ox = w - 11; return [w, h, (x, y) => { const end = hypot((x - ox) / (rad * .5), (y - oy) / rad); if (end < 1) return end < .72 ? E(1, 'coal') : dots(.2, 'cream', 'tan'); if (x > ox || x < 4 + abs(y - oy) * .18 || abs(y - oy) > rad + sin(x * .13) * 1.2) return 0; const hole = hypot((x % gap - gap / 2) / (gap * .3), ((y + (floor(x / gap) & 1) * rad * .55) % (rad * 1.1) - rad * .55) / 2.8); return hole < 1 ? E(1, 'bark-') : hole < 1.4 ? E(1, 'bark') : dots(.2 + (y - 4) / h, 'tan', 'brown'); }]; },
};
export function rockShape(kind, { shape = 0, size = 2, moss = 0, color = false } = {}) {
  const step = round(moss * 12);
  return once(`${kind}/${shape}/${size}/${step}/${color}`, () => {
    const z = SCALES[size], [w0, h0, f] = PIECE[kind](n => mix(shape * 7919 + n * 101 + kind.length * 13)), w = ceil(w0 * z), h = ceil(h0 * z), full = grid(w, h + 6);
    each(full, (x, y) => { PX = x; PY = y; return y < 6 ? 0 : f(x / z, (y - 6) / z); });
    // Cut the empty rows and columns away, so a piece can be picked up by what is really there.
    let left = w, right = 0, top = h; for (let y = 6; y < h + 6; y++) for (let x = 0; x < w; x++) if (full.d[y * w + x]) { left = min(left, x); right = max(right, x); top = min(top, y); }
    const g = grid(right - left + 1, h + 12 - top); each(g, (x, y) => y < 6 ? 0 : full.d[(y + top - 6) * w + x + left]);
    // Moss: little tufts on top that later hang down the sides.
    if (step) for (let x = 0; x < g.w; x++) for (let y = 2; y < g.h - 1; y++) if (g.d[y * g.w + x] && !g.d[(y - 1) * g.w + x] && mix(x * 71 + y) < step / 14) {
      const hang = 1 + floor(mix(x * 13 + 5) * step / 1.6);
      for (let k = 0; k < hang && y + k < g.h && g.d[(y + k) * g.w + x]; k++) put(g, x, y + k, k === hang - 1 ? E(1, 'leaf-') : (x + k) % 3 ? E(2, 'green') : E(1, 'leaf'));
      if (mix(x * 5) < .6) put(g, x, y - 1, E(5, 'leaf'));
      if (step > 6 && mix(x * 9) < .3) put(g, x, y - 2, E(5, 'green'));
    }
    return finish(g, color);
  });
}
