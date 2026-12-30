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
const BASE = { edge: '#7a708f', coal: '#5d5872', white: '#fffdf8', cream: '#fbeecb', silver: '#dfe6ee', pink: '#f9c3d0', rose: '#f08fa6', red: '#ec7f86', peach: '#fbbd98', orange: '#f7a072', yellow: '#fbe08f', mint: '#bfe8c8', green: '#8fcfa5', leaf: '#6fb58c', aqua: '#a5e0e2', blue: '#8fb9f0', deep: '#7593dc', lilac: '#d3c2f2', violet: '#ab97e0', tan: '#e6cba6', brown: '#c09d7d', bark: '#94755f', grey: '#b9bccb', stone: '#d3d4e0', shade: '#a6a7bd', slate: '#8c93ab', sand: '#f8e8cc', dune: '#ecd3ae', w1: '#e6f6f9', w2: '#d5eff4', w3: '#c3e6ef', w4: '#b0dbea', w5: '#9dcfe4', haze: '#a9d6d2', mist: '#8fc4c4', dusk: '#78aeb6', gold: '#f0b950', olive: '#a9b07a', plum: '#8a5f86', wine: '#c25b74', t1: '#f1dcb0', t2: '#e5c691', t3: '#d5ab74', t4: '#c0905c', t5: '#a87749' };
export const names = Object.keys(BASE), N = names.length, FREE = 4096;
const toward = (hex, to, k) => `#${[1, 3, 5].map((i, n) => round(lerp(parseInt(hex.slice(i, i + 2), 16), to[n], k)).toString(16).padStart(2, '0')).join('')}`;
// Every color comes with a darker and a lighter step, for shading and soft outlines.
export const PASTELS = { ...BASE, ...Object.fromEntries(names.map(n => [`${n}-`, toward(BASE[n], [78, 66, 118], .3)])), ...Object.fromEntries(names.map(n => [`${n}+`, toward(BASE[n], [255, 255, 250], .5)])) };
export const COLOR = Object.fromEntries(Object.keys(PASTELS).map((name, i) => [name, i + 1]));
export const E = (v, color) => v | COLOR[color] << 3;
export const hue = cell => (cell & 4095) >> 3, base = i => (i - 1) % N + 1;
export const recolor = (cell, i) => cell & 7 | cell & FREE | i << 3;
export const darker = cell => recolor(cell, hue(cell) > 2 * N ? base(hue(cell)) : base(hue(cell)) + N), lighter = cell => recolor(cell, hue(cell) > N && hue(cell) <= 2 * N ? base(hue(cell)) : base(hue(cell)) + 2 * N);
// Dotted from color a to color b, with its own black and white value.
export const both = (x, y, dark, a, b, mixed = dark) => E(tone(x, y, dark), tone(x, y, mixed) === 1 ? b : a);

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

// Picks one version and adds an outline in a darker step of the color beside it. The result holds 0 empty, 1 ink, 2 paper, 3 halo, or 8 and up for colors.
// The halo is a paper ring that keeps black and white shapes readable on dotted water.
export function finish(g, color, solid = true) {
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

// Swimming: fish swing their tail to the left and right, so from the side it does not go up and down but gets shorter and longer.
// Every column behind the pivot is taken from further back, more toward the tail. swing: how much shorter it gets. waves: how the bend travels, as in an eel.
export function swimSide(g, pivot, long, phase, swing, waves = 1.6) {
  const from = new Int16Array(g.w).fill(-1);
  let src = pivot;
  for (let x = floor(pivot); x >= 0; x--) { const d = min(1, (pivot - x) / long), k = 1 - swing * (.5 + .5 * sin(phase - d * waves)) * min(1, d * 2.6); from[x] = src >= 0 ? round(src) : -1; src -= 1 / k; }
  const d = g.d.slice();
  for (let y = 0; y < g.h; y++) for (let x = 0; x <= pivot; x++) g.d[y * g.w + x] = from[x] < 0 ? 0 : d[y * g.w + from[x]];
}

// Remembers finished pictures, because most frames repeat.
const kept = new Map();
export const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 3500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
