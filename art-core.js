// The drawing tools behind every picture in the aquarium: colors, dots, curves and outlines, in black and white or pastel.
// Everything is computed, not stored, so a fish can be any size, grow a pixel at a time and wave its fins.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const tone = (x, y, dark) => dark > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 2;
export const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };
export const { PI, sin, cos, abs, round, ceil, max, min, floor, hypot, atan2 } = Math;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));

/* ---------- colors ---------- */
// Pictures hold two versions at once: ink or paper for black and white, and a pastel for color.
// A cell is the black and white value (1 ink, 2 paper, 5 a thin ink line) plus eight times the color number. FREE cells get no outline.
const BASE = { edge: '#7a708f', coal: '#5d5872', white: '#fffdf8', cream: '#fbeecb', silver: '#dfe6ee', pink: '#f9c3d0', rose: '#f08fa6', red: '#ec7f86', peach: '#fbbd98', orange: '#f7a072', yellow: '#fbe08f', mint: '#bfe8c8', green: '#8fcfa5', leaf: '#6fb58c', aqua: '#a5e0e2', blue: '#8fb9f0', deep: '#7593dc', lilac: '#d3c2f2', violet: '#ab97e0', tan: '#e6cba6', brown: '#c09d7d', bark: '#94755f', grey: '#b9bccb', stone: '#d3d4e0', shade: '#a6a7bd', slate: '#8c93ab', sand: '#f8e8cc', dune: '#ecd3ae', w1: '#e8f8fa', w2: '#d0eef3', w3: '#b5e0ea', w4: '#97cfdf', w5: '#79bbd0', haze: '#a6d6d6', mist: '#83bfc6', dusk: '#62a3b1', gold: '#f0b950', olive: '#a9b07a', plum: '#8a5f86', wine: '#c25b74', t1: '#f1dcb0', t2: '#e5c691', t3: '#d5ab74', t4: '#c0905c', t5: '#a87749',
  // Halfway steps for water and backdrops, so that one color runs into the next without a rough pattern of dots.
  w1w2: '#dcf3f7', w2w3: '#c3e7ef', w3w4: '#a6d8e5', w4w5: '#88c5d8', t1t2: '#ebd1a1', t2t3: '#ddb983', t3t4: '#cb9e68', t4t5: '#b48453', hazemist: '#95cbce', mistdusk: '#73b1bc' };
export const names = Object.keys(BASE), N = names.length, FREE = 4096;
const toward = (hex, to, k) => `#${[1, 3, 5].map((i, n) => round(lerp(parseInt(hex.slice(i, i + 2), 16), to[n], k)).toString(16).padStart(2, '0')).join('')}`;
// Shade is cool: it loses red first and blue last, as under water. k: how deep, from 0 to 1. keep: how much of its own color stays strong.
export const cool = ([r, g, b], k, keep = 1) => { const v = [r * (1 - k), g * (1 - k * .88), b * (1 - k * .6)], m = v[0] * .3 + v[1] * .59 + v[2] * .11; return v.map(q => clamp(m + (q - m) * keep, 0, 255)); };
const hex6 = v => `#${v.map(q => round(q).toString(16).padStart(2, '0')).join('')}`, parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// Outlines are a deep version of the color they surround: crimson on red, burnt orange on orange, dark teal on green, blue gray on silver.
const rimOf = hex => { const v = parts(hex), m = max(...v), n = min(...v), pale = (m - n) / m < .2; return hex6(pale ? cool(v, .47, 1.15) : cool(v.map(q => q * .72), .16, 1.35)); };
// Every color comes with a darker and a lighter step for shading, and a deep one for outlines (_).
export const PASTELS = { ...BASE, ...Object.fromEntries(names.map(n => [`${n}-`, hex6(cool(parts(BASE[n]), .3, 1.15))])), ...Object.fromEntries(names.map(n => [`${n}+`, toward(BASE[n], [255, 249, 226], .5)])), ...Object.fromEntries(names.map(n => [`${n}_`, rimOf(BASE[n])])) };
export const COLOR = Object.fromEntries(Object.keys(PASTELS).map((name, i) => [name, i + 1]));
export const E = (v, color) => v | COLOR[color] << 3;
export const hue = cell => (cell & 4095) >> 3, base = i => (i - 1) % N + 1;
export const recolor = (cell, i) => cell & 7 | cell & FREE | i << 3;
export const darker = cell => recolor(cell, hue(cell) > 2 * N ? base(hue(cell)) : base(hue(cell)) + N), lighter = cell => recolor(cell, hue(cell) > N && hue(cell) <= 2 * N ? base(hue(cell)) : base(hue(cell)) + 2 * N);
// Dotted from color a to color b, with its own black and white value.
export const both = (x, y, dark, a, b, mixed = dark) => E(tone(x, y, dark), tone(x, y, mixed) === 1 ? b : a);

// Dots only where two steps meet. The rest of each step stays plain, which keeps large areas calm.
export const crisp = f => clamp((f - .24) / .52, 0, 1);

export const grid = (w, h) => ({ w: max(1, round(w)), h: max(1, round(h)), d: new Uint16Array(max(1, round(w)) * max(1, round(h))) });
export const put = (g, x, y, v) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = v; };
export const each = (g, f) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = f(x, y); if (v) g.d[y * g.w + x] = v; } };
export const line = (g, x0, y0, x1, y1, v) => { const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); };
// A smooth curve through the points.
export function curve(pts, steps = 8) {
  const out = [], at = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, pts.at(-1)];
}
export const path = (g, pts, v) => { for (let i = 1; i < pts.length; i++) line(g, ...pts[i - 1], ...pts[i], v); };
// Reads a height from [position, height] pairs with soft steps between them.
export const profile = pts => u => { if (u <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const t = (u - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return i === pts.length - 1 ? pts[i][1] + (pts[i - 1][1] - pts[i][1]) * (1 - t * t) ** .5 : lerp(pts[i - 1][1], pts[i][1], t * t * (3 - 2 * t)); } return 0; };

const PLAIN = new Set([COLOR.coal, COLOR.edge, COLOR.white]);
// Picks one version and adds an outline in a darker step of the color beside it. The result holds 0 empty, 1 ink, 2 paper, 3 halo, or 8 and up for colors.
// The halo is a paper ring that keeps black and white shapes readable on dotted water.
// fish: dark fish also get a lighter outline and one row of light on top, so they never sink into dark water.
export function finish(g, color, solid = true, fish = false) {
  const w = g.w + 4, h = g.h + 4, d = new Uint8Array(w * h), at = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h ? g.d[y * g.w + x] : 0;
  const ringed = v => color ? v && !(v & FREE) && (solid ? (v & 7) !== 5 : (v & 7) === 2) : (v & 7) === 2;
  // One row of light along upper edges and one of shade along the underside, where a shape is thick enough to have both. Eyes and markings keep their color.
  const lit = (v, x, y) => {
    if (v & FREE || (v & 7) === 5 || PLAIN.has(base(hue(v))) && !(fish && base(hue(v)) !== COLOR.white)) return v; const up = at(x, y - 1), low = at(x, y + 1);
    if (!up && low && at(x, y + 2) && at(x, y + 3) && hue(v) <= N) return lighter(v);
    return !low && up && at(x, y - 2) && at(x, y - 3) && at(x, y - 5) && hue(v) <= N ? darker(v) : v;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = x - 2, b = y - 2, v = at(a, b);
    if (v) d[y * w + x] = color ? 7 + (hue(lit(v, a, b)) || COLOR.coal) : (v & 7) === 5 ? 1 : v & 7;
    // Light comes from above, so the outline on top is lighter than the one at the sides and below.
    else { const n = [at(a, b + 1), at(a, b - 1), at(a - 1, b), at(a + 1, b)].find(ringed); if (n) d[y * w + x] = color ? 7 + base(hue(n)) + (n === at(a, b + 1) ? fish && DUSKY.has(base(hue(n))) ? 0 : 1 : 3) * N : 1; }
  }
  if (!color) {
    const was = d.slice(), o = (x, y) => x >= 0 && y >= 0 && x < w && y < h && was[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!was[y * w + x] && (o(x - 1, y) || o(x + 1, y) || o(x, y - 1) || o(x, y + 1))) d[y * w + x] = 3;
  }
  const f = g.f ? new Int8Array(w * h) : null; if (f) for (let y = 0; y < g.h; y++) f.set(g.f.subarray(y * g.w, (y + 1) * g.w), (y + 2) * w + 2);
  return { w, h, d, f };
}

// Where light and shade fall on a finished picture in color: 1 light, 0 plain, -1 and -2 shade. It compares how much there is on the side of the light with how much there is on the other side.
// Dark lines and gaps count as less, so leaves, branches and cracks get an edge of their own. still: things that never turn around are lit from the upper left, fish from straight above.
const reliefs = new WeakMap(), DUSKY = new Set(['coal', 'edge'].map(n => COLOR[n])), DEEP = new Set(['deep', 'wine', 'plum', 'bark', 'slate', 'olive', 'brown'].map(n => COLOR[n]));
export function relief(s, still) {
  if (reliefs.has(s)) return reliefs.get(s);
  const { w, h, d, f: own } = s, r = still ? clamp(round(min(w, h) * .03), 1, 3) : clamp(round(h * .09), 1, 6), sum = new Float32Array((w + 1) * (h + 1)), out = new Int8Array(w * h);
  const much = v => v < 8 ? 0 : [1, .5, 1.05, .15][floor((v - 8) / N)];
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += much(d[y * w + x]); sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
  const mean = (x, y) => { const a = clamp(x - r, 0, w), b = clamp(x + r + 1, 0, w), t = clamp(y - r, 0, h), u = clamp(y + r + 1, 0, h); return (sum[u * (w + 1) + b] - sum[t * (w + 1) + b] - sum[u * (w + 1) + a] + sum[t * (w + 1) + a]) / (2 * r + 1) ** 2; };
  const dx = still ? r * .8 : 0, dy = r * 1.15, skip = v => v < 8 || v >= 8 + 3 * N || PLAIN.has(base(v - 7)) && base(v - 7) !== COLOR.white;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (own?.[y * w + x]) { out[y * w + x] = own[y * w + x] - 10; continue; } // fish bodies know their own shape
    if (skip(d[y * w + x])) continue;
    const n = (mean(round(x + dx), round(y + dy)) - mean(round(x - dx), round(y - dy))) * (still ? 1.25 : 1.05), dots = (x + y & 1) * .1; // the edge of each step is a row of single dots
    const dim = floor((d[y * w + x] - 8) / N) === 1 || !still && DEEP.has(base(d[y * w + x] - 7)); // dark markings stay dark
    out[y * w + x] = n > (still ? .3 : .24) + dots ? dim ? 0 : 1 : n < -.5 - dots ? -2 : n < (still ? -.24 : -.19) - dots ? -1 : 0;
  }
  reliefs.set(s, out); return out;
}

// The body of a fish is a tube lit from above. v runs from -1 at the back to 1 at the belly. Returns 10 plus the step for relief(): light on the ridge, two steps of cool shade below.
export const tube = (v, x, y) => { const e = (x + y & 1) * .1; return v < -.58 - e ? 11 : v > .82 + e ? 8 : v > .46 + e ? 9 : 10; };
// Whatever was drawn over the body since `was` loses that shading.
export const plainOver = (g, was, to = 10) => { for (let k = 0; k < was.length; k++) if (g.f[k] && g.d[k] !== was[k]) g.f[k] = to; };

// Swimming: fish swing their tail to the left and right, so from the side it does not go up and down but gets shorter and longer.
// Every column behind the pivot is taken from further back, more toward the tail. swing: how much shorter it gets. waves: how the bend travels, as in an eel.
export function swimSide(g, pivot, long, phase, swing, waves = 1.6) {
  const from = new Int16Array(g.w).fill(-1);
  let src = pivot;
  for (let x = floor(pivot); x >= 0; x--) { const d = min(1, (pivot - x) / long), k = 1 - swing * (.5 + .5 * sin(phase - d * waves)) * min(1, d * 2.6); from[x] = src >= 0 ? round(src) : -1; src -= 1 / k; }
  for (const all of [g.d, g.f]) if (all) { const d = all.slice(); for (let y = 0; y < g.h; y++) for (let x = 0; x <= pivot; x++) all[y * g.w + x] = from[x] < 0 ? 0 : d[y * g.w + from[x]]; }
}

// Remembers finished pictures, because most frames repeat.
const kept = new Map();
export const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 3500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
