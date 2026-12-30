// Drawings for the aquarium, in black and white or in pastel colors.
// Everything is computed, not stored, so a fish can be any size, grow a pixel at a time and be drawn in three styles.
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
// fat: body height. fin: fin size. trail: how far fins sweep back. wave: how far the tail swings. eye: eye size as a share of the length.
export const STYLES = {
  natural: { name: 'Natural', fat: 1, fin: 1, tail: 1, trail: 1, wave: 1, eye: .034 },
  round: { name: 'Storybook', fat: 1.32, fin: .92, tail: .9, trail: .35, wave: 1.15, eye: .062 },
  silk: { name: 'Silk', fat: .92, fin: 1.4, tail: 1.32, trail: 1.9, wave: 1.7, eye: .036 },
};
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
const FIN = {
  natural: t => sin(PI * t ** .55) ** .8, round: t => sin(PI * t ** .85) ** .6, silk: t => sin(PI * t ** .75) ** .85,
};
// How far the tail reaches at p, from 0 in the middle to 1 at the outer edge.
const REACH = {
  fork: p => (.42 + .58 * sin(PI / 2 * min(1, p / .7)) ** 1.6) * (p > .7 ? 1 - ((p - .7) / .3) ** 2 * .5 : 1),
  fan: p => 1 - .32 * p ** 5, moon: p => 1 - .1 * p ** 6, paddle: p => .9 + .1 * p - .4 * p ** 7,
};
function fish(s, L, frame, color, look, variety) {
  const st = STYLES[look], B = BODIES[s.body], fat = st.fat * (s.thin ?? 1), grow = st.fin * (variety?.long ?? 1), up0 = profile(B.up), down0 = profile(B.down);
  // Deep fish are round already, so Storybook does not blow them up as much.
  const deep = s.body === 'discus' || s.body === 'angel', wide = deep ? 1 + (fat - 1) * .25 : fat, up = u => up0(u) * L * wide, down = u => down0(u) * L * wide;
  const tail = L * s.tail * st.tail * (variety?.long ? 1.35 : 1), body = L * (1 - s.tail), fan = L * s.fan * (grow + 1) / 2 * (look === 'silk' ? 1.12 : 1), reach = f => f ? f[2] * L * grow : 0;
  const cy = ceil(max(max(...B.up.map(p => p[1])) * L * wide + reach(s.top) * .95, max(...B.down.map(p => p[1])) * L * wide + max(reach(s.low), reach(s.side) * .8), fan) + 5), trail = deep ? 1 + (st.trail - 1) * .22 : st.trail, over = max(0, ...[s.top, s.low].filter(Boolean).map(f => f[3] * L * trail - f[1] * body - tail)), g = grid(tail + body + over + 8, cy * 2 + 1), root = tail + over + 3, nose = root + body;
  const phase = frame * PI / 4, bend = x => { const k = max(0, (nose - x) / L); return sin(phase + k * 3.4) * L * .062 * st.wave * k ** 1.8; };
  const mark = variety?.mark ?? s.mark, swap = variety?.swap;
  const tint = cell => { if (!cell) return cell; const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && (cell & 7) === 1 ? cell + 1 : cell; };
  // Shading: Natural is dark on the back and light below, Storybook has one soft highlight, Silk stays flat.
  const shaded = (cell, u, v, x, y) => look === 'natural' ? v < (deep ? -.9 : -.75) || v < (deep ? -.7 : -.5) && tone(x, y, .45) === 1 ? darker(cell) : v > .78 && !deep ? lighter(cell) : cell : look === 'round' ? !deep && v > -.76 && v < -.56 && u > .34 && u < .7 ? lighter(cell) : v > .82 ? darker(cell) : cell : cell;
  // A fin: its outline follows the body and rises by FIN, leaning back. Points run from front to back.
  const fin = (f, dir) => {
    if (!f) return null;
    const [a, b, tall, sweep] = f, edge = dir < 0 ? up : down, pts = [], h = tall * L * grow, lean = sweep * L * trail;
    for (let i = 0; i <= 20; i++) { const t = i / 20, u = lerp(a, b, t), r = FIN[look](t); pts.push([root + u * body - lean * r, dir * (edge(u) * .9 + h * r)]); }
    for (let i = 10; i >= 0; i--) { const u = lerp(a, b, i / 10); pts.push([root + u * body, dir * edge(u) * .55]); }
    return { pts, h, lean, dir, x0: min(...pts.map(p => p[0])) - 1, x1: max(...pts.map(p => p[0])) + 1 };
  };
  const inside = (f, x, y) => { if (!f || x < f.x0 || x > f.x1) return false; let hit = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
  const fins = [fin(s.top, -1), fin(s.fat, -1), fin(s.low, 1), fin(s.side, 1)], gap = look === 'round' ? 4 : 3;
  const finPaint = (f, x, y, pale) => {
    let u = (x - root) / body, q = 0;
    for (let i = 0; i < 4; i++) { q = clamp((abs(y) - (f.dir < 0 ? up : down)(clamp(u, 0, 1)) * .9) / max(1, f.h), 0, 1); u = (x + f.lean * q - root) / body; } // where this ray starts on the body
    const k = floor(u * body * (L > 60 ? .8 : 1) + 99) % gap, name = pale ?? s.fin;
    if (look === 'natural' && L > 60 && q > .72 && k === 1) return 0; // open between the rays, like real fin tips
    const cell = E(s.ink && !pale ? 1 : k === 0 ? 1 : 2, name);
    return (look === 'silk' ? k === 0 ? lighter(cell) : cell : k === 0 ? darker(cell) : cell) | (look === 'natural' ? FREE : 0);
  };
  // The tail opens from a point inside the body, so it starts as wide as the body ends.
  const half = clamp(atan2(fan, tail * .9), .3, 1.45) + (s.web === 'moon' ? .28 : 0), start = up(0) * .9, far = tail + start;
  const tailAt = (x, y) => {
    const dx = root + start - x, r = hypot(dx, y), flow = look === 'silk' ? sin(phase + r / far * 4) * .1 * r / far : 0, a = atan2(y, dx) + flow, p = a / half;
    if (dx <= 0 || abs(p) > 1) return 0;
    const ray = abs(sin(a * (s.web === 'fan' || s.web === 'moon' ? 15 : 11) * (L > 60 ? 1.5 : 1))), out = far * REACH[s.web](abs(p)) * (look === 'silk' ? 1 + (s.web === 'fork' ? .15 * abs(p) : .06 * cos(a * 16)) : look === 'round' ? 1 : 1 - (L > 60 ? .07 : .03) * ray), q = r / out;
    if (q > 1 || look === 'natural' && L > 60 && q > .9 && ray > .8) return 0;
    const cell = s.paint ? s.paint(q, p, round(x), round(y) + 200) : E(ray < .3 ? 1 : 2, s.fin);
    return (ray < .28 && q > .2 ? look === 'silk' ? lighter(cell) : darker(cell) : cell) | (look === 'natural' ? FREE : 0);
  };
  each(g, (x, y) => {
    const v = y - cy - bend(x), u = (x - root) / body;
    if (u >= 0 && u <= 1) { const h = v < 0 ? up(u) : down(u); if (abs(v) <= h) return tint(shaded(mark(u, v / max(1, h), x, y), u, v / max(1, h), x, y)); }
    for (const f of fins) if (inside(f, x, v)) { const cell = tint(finPaint(f, x, v, f.dir > 0 ? s.pale : undefined)); if (cell) return cell; }
    return x < root + start ? tint(tailAt(x, v)) : 0;
  });
  const at = u => root + u * body, mid = u => cy + bend(at(u)), draw = (x, y, name, ink = 1) => put(g, x, y, E(ink, name));
  if (s.whiskers) for (const [dx, dy] of [[.045, .06], [-.01, .1]]) line(g, nose - 1, mid(1) + down(.92) * .7, nose - 1 + L * dx, mid(1) + down(.92) * .7 + L * dy, E(5, 'edge') | FREE);
  // Side fin: a small leaf that flaps.
  if (L > 24) {
    const n = L * (look === 'silk' ? .15 : .11), flap = .55 + sin(phase * 2) * .22, x0 = at(.64), y0 = mid(.64) + down(.64) * .3, base_ = tint(E(2, s.pale ?? (s.ink ? 'silver' : s.fin)));
    for (let i = 0; i <= n; i++) { const w = sin(PI * min(1, (i + 1) / (n + 1)) ** .7) * n * .3; for (let k = -w; k <= w; k++) put(g, x0 - i, y0 + i * flap + k, k > w - 1 || i > n - 1 ? darker(base_) - 1 : lighter(base_)); }
  }
  // Eye: a pupil in a light ring, with a glint.
  const r = max(.7, L * st.eye * (deep ? .7 : 1)), snap = v => r < 2.2 ? floor(v) + .5 : round(v), ex = snap(at(.845)), ey = snap(mid(.845) - up(.845) * (look === 'round' ? .18 : .22)), ring = r + (look === 'round' ? 1.1 : .9);
  for (let x = floor(ex) - 6; x <= ex + 6; x++) for (let y = floor(ey) - 6; y <= ey + 6; y++) { const d = hypot(x - ex, y - ey); if (d <= r) draw(x, y, variety?.eye ?? 'coal', 1); else if (d <= ring && (!color || L > 30)) draw(x, y, 'white', 2); }
  if (L > 24) { const gx = ex + (r < 2.2 ? .5 : r * .45), gy = ey - (r < 2.2 ? .5 : r * .45); draw(gx, gy, 'white', 2); if (r > 2.6) { draw(gx - 1, gy, 'white', 2); draw(gx, gy + 1, 'white', 2); } }
  if (look === 'round' && L > 24) {
    // A cheek and a smile.
    const cx = at(.8), cyy = mid(.8) + down(.8) * .5, w = L * .035; for (let a = -w; a <= w; a++) if (color) { put(g, cx + a, cyy, E(2, 'rose')); if (L > 40) put(g, cx + a * .6, cyy + 1, E(2, 'rose')); }
    for (let i = 0; i <= L * .06; i++) put(g, nose - 2 - i, mid(.98) + down(.97) * .3 + sin(i / (L * .06) * PI / 2) * L * .025, E(1, 'edge'));
  } else if (L > 34) line(g, nose - 1, mid(.98) + 1, nose - 1 - L * .035, mid(.98) + 1 + L * .015, E(1, 'edge'));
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
function shrimp(s, L, frame, color, look, variety) {
  const cute = look === 'round', silk = look === 'silk', phase = frame * PI / 4, fat = cute ? 1.3 : silk ? .88 : 1, skin = variety?.skin ?? s.skin, swap = variety?.swap;
  const g = grid(L * (silk ? 1.62 : 1.42) + 3, L * .86 + 2), oy = L * .1, tint = cell => { const to = swap?.[names[base(hue(cell)) - 1]]; if (to) cell = recolor(cell, COLOR[to] + floor((hue(cell) - 1) / N) * N); return variety?.pale && (cell & 7) === 1 ? cell + 1 : cell; };
  const spine = curve([[.1, .5], [.2, .37], [.36, .27], [.55, .26], [.72, .32], [.88, .4]].map(([x, y]) => [x * L + 1, y * L + oy]), 10), thick = t => L * fat * (t < .5 ? .05 + t * .13 : t < .78 ? .115 : .115 * (1 - ((t - .78) / .22) ** 2) ** .5 + .012);
  const limb = tint(E(5, s.legs === 'white' ? 'edge' : s.legs)) | FREE, leg = color ? darker(limb) : limb, at = t => spine[round(t * (spine.length - 1))];
  // Feelers first, then legs, so the shell covers where they start.
  const head = at(1), long = L * (silk ? .66 : .44);
  for (const [k, rise] of [[1, .5], [.8, .8]]) path(g, curve([[head[0] - 1, head[1] - 1], [head[0] + long * .4 * k, head[1] - long * rise * .55 + sin(phase) * .6], [head[0] + long * k, head[1] - long * rise * (silk ? .35 : .62) + sin(phase + 1) * 1.4]], 6), limb);
  const legs = L < 30 ? 3 : 5, floor_ = L * .72 + oy;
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
    return joint ? darker(cell) - (variety?.pale || (cell & 7) === 1 ? 0 : 1) : !silk && v < -.35 && v > -.75 && t > .15 && t < .9 ? lighter(cell) : cell;
  });
  if (!cute) line(g, head[0] - 2, head[1] - thick(.9) * .7, head[0] + L * .08, head[1] - thick(.9) - L * .02, tint(E(1, 'edge')));
  const [ax, ay] = at(.89), r = cute ? max(1.2, L * .055) : .8, snap = v => r < 1.8 ? floor(v) + .5 : round(v), hx = snap(ax), ey = snap(ay - thick(.89) * .3), hy = ay;
  for (let x = floor(hx) - 4; x <= hx + 4; x++) for (let y = floor(ey) - 4; y <= ey + 4; y++) { const d = hypot(x - hx, y - ey); if (d <= r) put(g, x, y, E(1, 'coal')); else if (cute && d <= r + .9) put(g, x, y, E(2, 'white')); }
  if (!cute) put(g, hx + .5, ey - .5, E(2, 'white'));
  if (cute) { put(g, hx + .5, ey - .5, E(2, 'white')); if (color) for (const a of [-1, 0]) put(g, hx + a - 1, hy + thick(.9) * .5, E(2, 'rose')); }
  return finish(g, color);
}

const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 3500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
export const fishLong = kind => (FORMS[kind] ?? SHRIMP[kind]).long;
// frame runs from 0 to 7. special draws the color variety of this kind.
export function fishShape(kind, long, frame = 0, color = false, look = 'natural', special = false) {
  const L = max(12, round(long)), variety = special ? VARIETY[kind] : undefined;
  return once(`${kind}/${L}/${frame}/${color}/${look}/${!!variety}`, () => FORMS[kind] ? fish(FORMS[kind], L, frame, color, look, variety) : shrimp(SHRIMP[kind], L, frame, color, look, variety));
}

/* ---------- plants ---------- */
export const PLANT_SIZE = { grass: [54, 46], kelp: [48, 165], leaf: [58, 88], red: [52, 78], sword: [112, 86], lily: [66, 0] };
// room is the way up to the surface, for the lily. phase runs from 0 to 11 and sways the plant.
export function plantShape(kind, id, grow, phase, room, color = false) {
  const [wide, full] = PLANT_SIZE[kind], tall = max(6, round((full || room) * (.1 + .9 * grow)));
  return once(`${kind}/${id}/${tall}/${phase}/${grow === 1}/${color}`, () => {
    const g = grid(wide + 18, tall + 20), cx = g.w / 2, ground = g.h - 1, dark = E(1, 'leaf'), stem = E(1, 'green');
    const sway = dy => sin(phase * PI / 6 + dy / 26 + id * 1.7) * min(6, dy / 14), dot = (dx, dy, v) => put(g, cx + dx, ground - dy, v);
    // A leaf along a curve from (x, y), turned by angle, bending by droop, with a darker vein.
    const leaf = (x, y, angle, len, fat, droop, v, vein = true) => { let px = x, py = y; for (let i = 0; i <= len; i += .5) { const t = i / len, a = angle - droop * t, w = fat * sin(PI * t ** .75) ** .8; px += cos(a) * .5; py += sin(a) * .5; for (let k = -w; k <= w; k += .5) dot(px - sin(a) * k, py + cos(a) * k, v); if (vein && t > .05 && t < .85 && w > 1.2) dot(px, py, darker(v) - (v & 1 ? 0 : 1)); } };
    const flower = (x, y, petal) => { for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const r = hypot(a, b), k = abs(sin(atan2(b, a) * 2.5)); if (r < 3 + 3.2 * k) dot(x + a, y + b, r < 1.8 ? E(1, 'orange') : r > 5 ? E(2, petal) : E(2, `${petal}+`)); } };
    if (kind === 'grass') for (let b = 0; b < 21; b++) {
      const high = tall * (.45 + .55 * mix(id * 31 + b)), lean = (b - 10) / 12 + (mix(b * 7 + id) - .5) * .5;
      for (let y = 0; y < high; y += .7) { const x = (b - 10) * 1.9 + lean * y * y / 42 + sway(y * 1.6); dot(x, y, b % 3 ? stem : dark); if (b % 2 && y < high * .55) dot(x + 1, y, b % 4 === 1 ? E(1, 'mint') : dark); }
    } else if (kind === 'kelp') for (const [dx, k, v] of [[-9, .7, E(1, 'leaf')], [7, 1, E(2, 'mint')]]) {
      const high = tall * k;
      for (let y = 0; y < high; y += .7) { dot(dx + sway(y), y, dark); if (y < high * .6) dot(dx + sway(y) + 1, y, dark); }
      for (let y = 7, n = 0; y < high; y += 8, n++) leaf(dx + sway(y), y, n % 2 ? .75 : PI - .75, min(15, 5 + (high - y) / 4), 2.7, n % 2 ? .9 : -.9, v);
    } else if (kind === 'leaf' || kind === 'red') {
      const big = kind === 'leaf';
      for (let y = 0; y < tall; y += .7) dot(sway(y), y, big ? dark : E(1, 'rose-'));
      for (let y = tall - 2, n = 0; y > 3; y -= big ? 9 : 7, n++) for (const d of [1, -1]) leaf(sway(y), y, d > 0 ? .55 : PI - .55, min(big ? 26 : 23, 6 + n * 4), big ? 2.6 : 1.8, d * (big ? .9 : .5), big ? E(2, n < 2 ? 'mint' : 'green') : E(1, n < 3 ? 'pink' : 'rose'));
      if (grow === 1) flower(sway(tall), tall + 5, big ? 'pink' : 'cream');
    } else if (kind === 'sword') {
      const n = 3 + floor(grow * 6);
      for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, out = (n - i) / n, len = tall * (1.02 - out * .18); leaf(d * out * 2, 0, PI / 2 - d * out * .5 + sway(40) * .012, len, 1.8 + grow * 3, d * out * 1.15, E(2, i % 3 ? 'green' : 'mint')); }
    } else {
      for (let y = 0; y < tall; y += .7) { dot(sway(y), y, dark); dot(sway(y) + 1, y, stem); }
      const s = sway(tall);
      if (grow < 1) leaf(s - 6, tall, .12, 13, 2.6, .3, E(2, 'mint'));
      else {
        for (let x = -29; x <= 29; x++) { const k = 1 - (x / 29.5) ** 2; for (let y = 0; y < 4 * k ** .5; y++) dot(s + x, tall + y, y < 1 ? E(1, 'leaf') : E(2, 'green')); }
        for (const [a, len, name] of [[2.55, 13, 'rose'], [.6, 13, 'rose'], [2.15, 14, 'pink'], [1, 14, 'pink'], [1.57, 14, 'pink+']]) leaf(s, tall + 3, a, len, 2.6, 0, E(2, name), false);
        for (let a = -1; a <= 1; a++) for (let b = 0; b < 3; b++) dot(s + a, tall + 4 + b, E(2, 'yellow'));
      }
    }
    return finish(g, color, false);
  });
}

/* ---------- wood and rocks ---------- */
// Light comes from the top left; darker sides get more dots.
const lump = (x, y, cx, cy, rx, ry, rough = .05) => { const u = (x - cx) / rx, v = (y - cy) / ry; return y <= cy && u * u + v * v <= 1 + sin(x * .45) * rough * .8 + sin(x * .21 + 2) * rough + sin(y * .5) * rough * .6 ? clamp(.3 + u * .5 + (v + .6) * .3, 0, .9) : -1; };
// Limbs are [points, thickness at the start, thickness at the end].
const wood = (limbs, light, dark, grain) => {
  const segs = limbs.flatMap(([pts, r0, r1]) => { const c = curve(pts, 7); return c.slice(1).map((p, i) => [...c[i], ...p, lerp(r0, r1, i / c.length)]); });
  return (x, y) => {
    let best = -1, along = 0;
    for (const [x0, y0, x1, y1, r] of segs) { const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy || 1, t = clamp(((x - x0) * dx + (y - y0) * dy) / len, 0, 1), ax = x - x0 - dx * t, ay = y - y0 - dy * t, d = hypot(ax, ay); if (d <= r) { const k = .42 + (ax * .3 + ay * .5) / r * .8; if (k > best) { best = clamp(k, 0, .95); along = atan2(dy, dx); } } }
    if (best < 0) return 0;
    return grain && sin((x * -sin(along) + y * cos(along)) * 1.7 + sin((x * cos(along) + y * sin(along)) * .16) * 1.4) > .86 ? E(1, `${dark}-`) : both(x, y, best, light, dark, best * 1.15 - .1);
  };
};
const cells = (x, y, size, seed) => { let a = 9, b = 9; const cx = floor(x / size), cy = floor(y / size); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const n = (cx + i) * 57 + (cy + j) * 131 + seed, d = hypot(x / size - cx - i - mix(n), y / size - cy - j - mix(n + 9)); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; };
const crag = (peaks, base_) => x => max(0, ...peaks.map(([p, h, l, r]) => x < p ? h - (p - x) * l : h - (x - p) * r)) - (base_ ?? 0);
const PEAKS = crag([[28, 54, 1.8, 1.05], [51, 42, .9, 2.6], [11, 30, 3.2, .8], [67, 24, 1, 3.6]]);
const ROCK = {
  pebble: [48, 18, (x, y) => { for (const [a, rx, ry, light, dark] of [[14, 12, 10, 'stone', 'shade'], [32, 11, 15, 'peach', 'brown'], [42, 5.5, 6, 'stone', 'shade'], [22, 5, 5, 'cream', 'tan']]) { const d = lump(x, y, a, 17, rx, ry, .02); if (d >= 0) return both(x, y, d, light, dark, d * 1.1 - .2); } return 0; }],
  stone: [70, 44, (x, y) => { const d = max(lump(x, y, 30, 43, 29, 41), lump(x, y, 52, 43, 17, 25)); return d < 0 ? 0 : abs(x - 25 - sin(y / 5) * 2) < .8 && y > 18 && y < 34 ? E(1, 'edge') : both(x, y, d, 'stone', 'shade', d * 1.2 - .2); }],
  // Sharp grey-blue stone with white veins.
  seiryu: [74, 58, (x, y) => { const top = PEAKS(x), up = 58 - y; if (up > top + sin(x * 1.3) * 1.2) return 0; const vein = abs(sin(x * .16 + y * .1 + sin(y * .22) * 1.1)); return vein < .055 ? E(2, 'white') : both(x, y, clamp(.2 + (x > 24 && x < 40 || x > 49 ? .4 : 0) + (up < top * .3 ? .2 : 0) + sin((x - y) * .35) * .12, 0, .9), 'grey', 'slate'); }],
  // Clay-colored stone full of hollows.
  dragon: [78, 50, (x, y) => { const d = max(lump(x, y, 28, 49, 27, 47, .1), lump(x, y, 56, 49, 21, 33, .1)); if (d < 0) return 0; const [a] = cells(x, y, 11, 5); return a < .24 ? E(1, 'bark') : a < .33 ? E(1, 'brown') : both(x, y, d * .9, 'tan', 'brown', d - .1); }],
  // Dark, light-weight and porous.
  lava: [62, 42, (x, y) => { const d = max(lump(x, y, 24, 41, 23, 38, .09), lump(x, y, 44, 41, 17, 27, .1)); if (d < 0) return 0; const [a] = cells(x, y, 4.6, 3); return a < .27 ? E(1, 'coal') : both(x, y, .4 + d * .5, 'red-', 'bark', d + .1); }],
  slate: [80, 36, (x, y) => { for (const [x0, x1, y0, y1, n] of [[18, 56, 0, 9, 0], [8, 70, 9, 18, 1], [16, 78, 18, 27, 2], [2, 66, 27, 36, 3]]) if (y >= y0 && y < y1) { const slant = (y - y0) * .5 + sin(y * 1.7 + n) * 1; if (x < x0 + slant || x > x1 - 3 + slant * .6) return 0; return y === y1 - 1 ? E(1, 'coal') : y === y0 ? E(2, 'stone') : both(x, y, .2 + (y - y0) / 14 + (sin(x * .3 + n * 2) > .9 ? .3 : 0), n % 2 ? 'shade' : 'grey', 'slate'); } return 0; }],
  arch: [90, 62, (x, y) => { const d = max(lump(x, y, 38, 61, 37, 60, .06), lump(x, y, 66, 61, 23, 40, .07)), hole = k => hypot((x - 40) / (18 + k), (61 - y) / (32 + k)) < 1 + sin(y * .4) * .03; return d < 0 ? 0 : hole(0) ? 0 : both(x, y, d + (hole(6) ? .25 : 0), 'stone', 'slate', d + (hole(6) ? .35 : 0) - .15); }],
  wood: [102, 56, wood([[[[4, 50], [24, 44], [54, 46], [98, 50]], 10, 6], [[[34, 42], [22, 26], [8, 10]], 6, 2.4], [[[60, 42], [70, 26], [88, 8]], 6, 2.2], [[[74, 24], [66, 14], [62, 4]], 3, 1.4]], 'tan', 'bark', true)],
  spider: [112, 74, wood([[[[46, 72], [40, 50], [20, 34], [4, 32]], 4.6, 1], [[[50, 72], [48, 44], [38, 22], [42, 4]], 5, 1], [[[54, 72], [62, 46], [82, 34], [90, 12]], 5, 1], [[[56, 72], [74, 58], [94, 58], [110, 44]], 4.4, 1], [[[42, 54], [28, 54], [12, 66]], 2.8, .9], [[[66, 42], [66, 26], [58, 12]], 2.6, .9], [[[82, 34], [96, 32], [106, 22]], 2.2, .8], [[[44, 32], [28, 20], [22, 8]], 2.4, .9], [[[76, 58], [88, 68], [104, 71]], 2.6, .9]], 'cream', 'brown', false)],
  manzanita: [84, 92, wood([[[[38, 91], [36, 70], [44, 50], [40, 28], [28, 6]], 5.4, 1.2], [[[42, 52], [58, 38], [64, 18], [78, 6]], 3.8, 1], [[[38, 66], [22, 54], [16, 36], [4, 26]], 3.4, 1], [[[63, 20], [56, 10], [54, 1]], 2, .9], [[[17, 38], [22, 26], [18, 14]], 2, .9]], 'peach', 'brown', false)],
  log: [96, 40, (x, y) => {
    const ox = 84, oy = 21, end = hypot((x - ox) / 9, (y - oy) / 17);
    if (end < 1) return end < .72 ? E(1, 'coal') : both(x, y, .2, 'cream', 'tan');
    if (x > ox || x < 5 + abs(y - oy) * .18 || abs(y - oy) > 17 + sin(x * .13) * 1.2) return 0;
    const hole = hypot((x % 17 - 8) / 5, ((y + (floor(x / 17) & 1) * 9) % 18 - 9) / 2.8); // cactus wood is full of oval holes
    return hole < 1 ? E(1, 'bark-') : hole < 1.4 ? E(1, 'bark') : both(x, y, .2 + (y - 4) / 40, 'tan', 'brown');
  }],
};
export function rockShape(kind, moss = 0, color = false) {
  const step = round(moss * 12);
  return once(`${kind}/${step}/${color}`, () => {
    const [w, h, f] = ROCK[kind], g = grid(w, h + 6);
    each(g, (x, y) => y < 6 ? 0 : f(x, y - 6));
    // Moss: little tufts on top that later hang down the sides.
    if (step) for (let x = 0; x < w; x++) for (let y = 2; y < g.h - 1; y++) if (g.d[y * w + x] && !g.d[(y - 1) * w + x] && mix(x * 71 + y) < step / 14) {
      const hang = 1 + floor(mix(x * 13 + 5) * step / 1.6);
      for (let k = 0; k < hang && y + k < g.h && g.d[(y + k) * w + x]; k++) put(g, x, y + k, k === hang - 1 ? E(1, 'leaf-') : (x + k) % 3 ? E(2, 'green') : E(1, 'leaf'));
      if (mix(x * 5) < .6) put(g, x, y - 1, E(5, 'leaf'));
      if (step > 6 && mix(x * 9) < .3) put(g, x, y - 2, E(5, 'green'));
    }
    return finish(g, color);
  });
}
