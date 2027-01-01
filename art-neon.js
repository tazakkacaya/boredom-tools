// Neon Night: a tank under one cold tube, in a dark room, with a street at night or a fish shop behind it.
// As in photos of such tanks, the water glows near the tube and falls off to almost black, and everything behind the glass is out of focus.
// It is the one theme in deep colors instead of pastels. Each picture is computed once per tank size and kept.
import { clamp, lerp, max, min, mix } from './art-core.js';
const { exp, sin, cos, floor, round, abs, sqrt, ceil } = Math, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const TUBE = { from: .2, to: .56, y: 13 }; // where the tube hangs, as a share of the width
const ROWS = 36 * 256; export const STEPS = 32;

// Soft noise, for water that is never the same everywhere.
const cloud = (x, y, n) => { const a = floor(x), b = floor(y), u = x - a, v = y - b, s = q => q * q * (3 - 2 * q), at = (i, j) => mix((a + i) * 73 + (b + j) * 1931 + n); return lerp(lerp(at(0, 0), at(1, 0), s(u)), lerp(at(0, 1), at(1, 1), s(u)), s(v)); };
// Three quick passes of an average look like a real lens blur. f holds red, green and blue after each other.
function blur(f, w, h, r) {
  r = max(1, round(r)); let a = f, b = new Float32Array(f.length); const n = 2 * r + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let q = 0; q < 3; q++) { let sum = 0; const at = x => a[(y * w + clamp(x, 0, w - 1)) * 3 + q]; for (let x = -r; x <= r; x++) sum += at(x); for (let x = 0; x < w; x++) { b[(y * w + x) * 3 + q] = sum / n; sum += at(x + r + 1) - at(x - r); } }
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) { let sum = 0; const at = y => a[(clamp(y, 0, h - 1) * w + x) * 3 + q]; for (let y = -r; y <= r; y++) sum += at(y); for (let y = 0; y < h; y++) { b[(y * w + x) * 3 + q] = sum / n; sum += at(y + r + 1) - at(y - r); } }
    [a, b] = [b, a];
  }
  return a;
}
const canvas = (w, h) => {
  const f = new Float32Array(w * h * 3), add = (x, y, c, k) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 3; f[i] += c[0] * k; f[i + 1] += c[1] * k; f[i + 2] += c[2] * k; }, set = (x, y, c, k = 1) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 3; for (let q = 0; q < 3; q++) f[i + q] = lerp(f[i + q], c[q], k); };
  const oval = (x, y, rx, ry, c, k, rim = 0) => { for (let v = floor(y - ry); v <= y + ry; v++) for (let u = floor(x - rx); u <= x + rx; u++) { const d = sqrt(((u - x) / rx) ** 2 + ((v - y) / ry) ** 2); if (d <= 1) add(u, v, c, k * (d > .8 ? 1 + rim : 1) * min(1, (1 - d) * rx + .3)); } };
  return { f, add, set, oval };
};
const RED = [1.5, .1, .08], AMBER = [1.35, .62, .14], TEAL = [.08, .95, .82], ROSE = [1.35, .16, .3], MILK = [.85, 1, .88], GOLD = [1.2, .8, .3];

// A narrow street after rain. Buildings run away to one point, signs hang over the road, and the wet ground mirrors them.
function street(w, h, night) {
  const z = h / 205, g = canvas(w, h), vx = w * .46, vy = h * .62, R = n => mix(n * 131 + 77);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const side = x < vx ? -1 : 1, s = abs(x - vx) / (w * .5) + .02, up = (vy - y) / h, high = .1 + s * (side < 0 ? 1.25 : 1.05) * (.86 + .3 * R(floor(1.6 / s) * 2 + side)), fog = exp(-(((x - vx) / (w * .16)) ** 2) - ((y - vy) / (h * .3)) ** 2);
    let c = [.012 + fog * .07, .035 + fog * .15, .045 + fog * .15];
    if (up > 0 && up < high) {
      const a = 1.5 / s * 3.4, b = up / s * 9, i = floor(a), j = floor(b), k = i * 37 + j * 911 + side * 5, lit = R(k) < .17 && a % 1 > .22 && a % 1 < .8 && b % 1 > .25 && b % 1 < .75 && s > .06;
      c = [.012, .024, .028]; if (lit) { const warm = R(k + 3); c = (warm < .55 ? [.62, .36, .12] : warm < .85 ? [.12, .4, .34] : [.5, .5, .42]).map(v => v * (.25 + .9 * R(k + 9))); }
    }
    g.set(x, y, c);
  }
  // Signs: each hangs on one wall at its own depth. Far ones are small and run together.
  const spots = []; const signs = [[-.93, .5, .11, .46, RED, 1], [-.66, .66, .2, .1, AMBER, .8], [-.47, .4, .055, .3, TEAL, .85], [-.33, .3, .1, .07, ROSE, 1], [-.24, .22, .03, .16, AMBER, .9], [-.16, .13, .05, .04, TEAL, .9], [-.1, .1, .02, .08, RED, .9], [.1, .1, .03, .05, AMBER, 1], [.15, .16, .025, .13, ROSE, 1], [.23, .15, .08, .055, MILK, .55], [.33, .36, .05, .25, RED, 1], [.5, .34, .15, .09, TEAL, .7], [.62, .62, .07, .36, AMBER, .75], [.9, .52, .1, .42, RED, .8], [.8, .25, .16, .07, ROSE, .6]];
  signs.forEach(([a, b, sw, sh, c, k], n) => {
    const x = vx + a * w * .5, y = vy - b * h * 1.05, rw = sw * w * .25, rh = sh * h * .5, tall = rh > rw; if (night) k *= .9;
    for (let v = floor(y - rh); v <= y + rh; v++) for (let u = floor(x - rw); u <= x + rw; u++) {
      const p = tall ? (v - y + rh) / (rw * 2.1) : (u - x + rw) / (rh * 2.1), q = tall ? (u - x) / rw : (v - y) / rh, mark = p % 1 > .14 && p % 1 < .86 && abs(q) < .72 && mix(floor(p) * 71 + floor((p % 1) * 4) * 13 + floor(q * 3 + 9) * 5 + n * 333) > .36, edge = abs(q) > .86;
      g.set(u, v, c, .18); g.add(u, v, c, k * (edge ? .9 : mark ? 1.35 : .16)); if (mark) g.add(u, v, [.35, .3, .25], k);
    }
    if (n === 10) spots.push([x, y, rw, rh]);
  });
  // Lamps along the road, and a car far away.
  for (let n = 0; n < 9; n++) { const d = .05 + n * .03 + R(n + 400) * .02; for (const s of [-1, 1]) if (R(n * 2 + s + 500) < .7) g.oval(vx + s * d * w * .5, vy - h * (.02 + d * .32), 1 + d * 3, 1 + d * 3, R(n + 90) < .6 ? GOLD : MILK, 1.3); }
  g.oval(vx - w * .012, vy + 1, 1.5, 1.3, [1.5, 1.35, 1], 1.5); g.oval(vx + w * .012, vy + 1, 1.5, 1.3, [1.5, 1.35, 1], 1.5); g.oval(vx + w * .06, vy + 1, 1.1, 1.1, RED, 1.2); g.oval(vx + w * .078, vy + 1, 1.1, 1.1, RED, 1.2);
  // The wet road: what is above, upside down, long and broken.
  for (let y = ceil(vy) + 1; y < h; y++) for (let x = 0; x < w; x++) { const d = y - vy, from = round(vy - d * 1.25 - cloud(x / 9 / z, y / 2.2 / z, 5) * 7 * z), u = clamp(round(x + (cloud(x / 14 / z, y / 2.5 / z, 9) - .5) * (3 * z + d * .3)), 0, w - 1), i = (max(0, from) * w + u) * 3, k = .5 * (.45 + .75 * cloud(x / 30 / z, y / 4 / z, 11)); g.set(x, y, [g.f[i] * k + .008, g.f[i + 1] * k + .018, g.f[i + 2] * k + .02]); }
  const near = g.f, wide = blur(near.slice(), w, h, h * .075), out = canvas(w, h); for (let i = 0; i < near.length; i++) out.f[i] = near[i] * .74 + wide[i] * .8;
  // Lights that are far out of focus turn into round spots.
  for (let n = 0; n < 15; n++) { const x = R(n + 700) * w, y = vy - h * (.02 + R(n + 720) * .34), r = h * (.012 + R(n + 740) * .022), c = [AMBER, GOLD, TEAL, RED, MILK][floor(R(n + 760) * 5)]; out.oval(x, y, r, r, c, .09 + R(n + 780) * .13, .5); }
  return { f: out.f, spots };
}

// A fish shop as on Goldfish Street in Hong Kong, seen from the aisle (photos on gohk.gov.hk, discoverhongkong.com and slate.com, January 2027): a rack of tanks in one cold light, a warm bulb at the back, a few bags of fish on a rail, and people who look around.
// All tanks have the same teal water (owner): they differ in how bright they are, not in color. Warm colors come from the fish and the bulb only.
function shop(w, h, night) {
  const g = canvas(w, h), R = n => mix(n * 173 + 41), P = round(h * .262), TOP_ = round(h * .035), end = round(w * .6), z = h / 103, box = (x, y, a, b, c, k = 1) => { for (let v = round(y); v < round(y + b); v++) for (let u = round(x); u < round(x + a); u++) g.set(u, v, c, k); };
  const SKIN = [[1.2, .36, .08], [1.2, .36, .08], [1.05, .2, .1], [.95, .86, .66], [1.1, .58, .14]];
  const swim = (x, y, c, dir, big) => { x = round(x); y = round(y); box(x, y, big ? 4 : 2, big ? 2 : 1, c); const t = dir > 0 ? x - 1 : x + (big ? 4 : 2); g.set(t, y, c, .7); if (big) { g.set(t - dir, y - 1, c, .5); g.set(t - dir, y + 1, c, .5); } };
  // The back of the shop: dark shelves, and the glow of one bulb.
  const bx = w * .85, by = h * .15, warm = night ? .45 : 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = exp(-(((x - bx) / (w * .13)) ** 2) - ((y - by) / (h * .42)) ** 2) * warm, shelf = x > end && (y + 7) % round(22 * z) < 2, thing = x > end && !shelf && mix(floor(x / 6) * 31 + floor((y + 7) / round(22 * z)) * 7) > ((y + 7) % round(22 * z)) / round(22 * z) * -.9 + .95; g.set(x, y, [.012 + d * .52, .022 + d * .23, .026 + d * .07].map(q => q * (shelf ? .45 : thing ? .5 : 1))); }
  // The rack.
  for (let row = 0; row < 4; row++) {
    let x = -round(w * .03 + R(row + 5) * w * .07); const y = TOP_ + row * P, tall = P - 4;
    for (let n = 0; x < end; n++) {
      const k = row * 61 + n * 7 + 3, wide = min(round(w * (.11 + R(k) * .085)), end - x), lit = R(k + 2), on = (lit < .14 ? .16 : lit < .4 ? .55 : lit < .8 ? .85 : 1.15) * (night ? .3 : 1), c = [.02 + R(k + 1) * .02, .4 + R(k + 1) * .08, .4 + R(k + 12) * .06]; if (wide < 9) break;
      for (let v = 0; v < tall; v++) for (let u = 1; u < wide - 1; u++) { const d = v / tall, side = abs(u / wide - .5) * 2; g.set(x + u, y + v, v < 2 || u < 2 || u > wide - 3 ? [.008, .016, .018] : c.map(q => q * (.1 + 1.15 * exp(-d * 2.6)) * (1 - side ** 3 * .5) * (.75 + .5 * cloud(u / 6 + n * 9, v / 4, 21)) * on)); }
      if (on > .2) for (let u = 3; u < wide - 3; u++) g.set(x + u, y, [.85, 1.5, 1.4].map(q => q * (.25 + on * .75) * (u < 5 || u > wide - 6 ? .6 : 1)));
      const pipe = x + (R(k + 4) < .5 ? 3 : wide - 5); box(pipe, y + 2, 1, tall * .62, [.14, .34, .34], on * .6); // the filter
      box(x + 1, y + tall - 1, wide - 2, 1, [.03, .07, .065], on);
      // Weed in some, one kind of fish in each.
      if (R(k + 13) < .45) for (let q = 0; q < 5; q++) { const a = x + 3 + R(k * 13 + q) * (wide - 7), b = tall * (.2 + R(k * 17 + q) * .45); for (let v = 0; v < b; v++) g.set(round(a + sin(v / 3 + q)), y + tall - 2 - v, [.01, .14, .08], on * .8); }
      const c2 = SKIN[floor(R(k + 6) ** 1.3 * 5)], many = floor(5 + R(k + 7) * 9), big = R(k + 8) < .5; for (let q = 0; q < many; q++) { const v = 5 + (1 - R(k * 5 + q) ** 1.4) * (tall - 9); swim(x + 3 + R(k * 3 + q) * (wide - 10), y + v, c2.map(p => p * on * (1.05 - v / tall * .55) * (.6 + .5 * R(k * 19 + q))), R(k * 7 + q) < .5 ? 1 : -1, big); }
      x += wide;
    }
    box(0, y + tall, end, 1, [.05, .09, .09]); box(0, y + tall + 1, end, 3, [.012, .014, .015]);
  }
  box(end, 0, 2, h, [.05, .08, .08]);
  // The bulb on its wire, and a rail with a few bags: a knot, a round belly of water, and the light shines through.
  box(bx, 0, 1, by - 2, [.03, .02, .015]); g.oval(bx, by, 3.2 * z, 3.4 * z, [1.9, 1.35, .6], 1.5 * warm); box(end + 3, h * .2, w, 1, [.1, .07, .05]);
  for (let n = 0, x = end + 7 * z; x < w; n++) { const k = n * 19 + 900, drop = round((3 + R(k) * 9) * z), y = round(h * .2), near_ = exp(-(((x - bx) / (w * .09)) ** 2)), lit = (.35 + .8 * near_) * (night ? .5 : 1), c = [.12 + near_ * .6, .34 + near_ * .22, .32 - near_ * .08]; box(x + 3, y, 1, drop, [.2, .2, .17], .6);
    [1, 1, 3, 3, 5, 5, 7, 7, 7, 7, 5].forEach((a, v) => { for (let u = 0; u < a; u++) { const q = round(x) + 3 - (a >> 1) + u, rim = u === 0 || u === a - 1; g.set(q, y + drop + v, c.map(p => p * lit * (v < 4 ? .45 : v === 4 ? 1.15 : rim ? .62 : .95 - v * .03)), .9); } }); g.set(round(x) + 2, y + drop + 6, [1, .95, .8], lit * .8);
    const f = SKIN[floor(R(k + 5) * 3)].map(p => p * (lit * .7 + .2)); box(round(x) + 2 + (n & 1), y + drop + 7, 2, 1, f); g.set(round(x) + 2 + (n & 1 ? 0 : 2), y + drop + 7, f, .7); x += (8 + R(k + 3) * 9) * z; }
  // People, cut out dark against the light. cold: the side that faces the tanks. Each is a pile of round limbs: [x, y, x, y, radius, radius].
  const person = (x0, y0, k, parts, { back = 0 } = {}) => {
    const q = k * z, on = new Uint8Array(w * h); for (const [ax, ay, bx_, by_, r0, r1 = r0] of parts) { const A = x0 + ax * q, B = y0 + ay * q, C = x0 + bx_ * q, D = y0 + by_ * q, n = ceil(max(abs(C - A), abs(D - B), 1)) * 2; for (let e = 0; e <= n; e++) { const t = e / n, r = lerp(r0, r1, t) * q, u0 = lerp(A, C, t), v0 = lerp(B, D, t); for (let v = ceil(v0 - r); v <= v0 + r; v++) for (let u = ceil(u0 - r); u <= u0 + r; u++) if (u >= 0 && v >= 0 && u < w && v < h && (u - u0) ** 2 + (v - v0) ** 2 <= r * r) on[v * w + u] = 1; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on[y * w + x]) continue; const left = x && !on[y * w + x - 1], right = x < w - 1 && !on[y * w + x + 1], top = y && !on[(y - 1) * w + x], cold = left || top && x < x0, hot = right || top && x >= x0, glow = exp(-(((x - bx) / (w * .16)) ** 2)) * warm; if (left && on.subarray(max(y * w, y * w + x - round(7 * q)), y * w + x).some(v => v) || right && on.subarray(y * w + x + 1, min(y * w + w, y * w + x + 1 + round(7 * q))).some(v => v)) { g.set(x, y, [.008, .012, .016]); continue; } g.set(x, y, hot ? [0.02 + glow * .36, .02 + glow * .15, .03 + glow * .06] : cold ? [.014, .12 - back, .12 - back].map(v => v * (night ? .5 : 1)) : [.008, .012, .016]); }
  };
  // A woman with long hair who leans towards the tanks, a child who points at them, a man with a cap and a bag on his shoulder, and someone close by at the edge.
  person(w * .655, h * .36, 1, [[0, 0, 0, 1, 5.6], [-1, -1, 4, 1, 5, 5], [3, 2, 6, 17, 4.6, 3.4], [1, 6, 3, 12, 3], [4, 17, 7, 44, 7.5, 7], [8, 44, 9, 80, 9, 10], [0, 18, -6, 31, 2.9, 2.4], [-6, 31, -13, 29, 2.3, 1.9], [12, 20, 13, 38, 2.8, 2.4]]);
  person(w * .575, h * .6, .78, [[0, 0, 0, 1, 6.2], [0, -3, 1, -2, 6], [0, 7, 0, 10, 2.8], [0, 14, 0, 32, 6, 7], [0, 32, 0, 60, 7.5], [-4, 14, -13, 8, 2.5, 2], [-13, 8, -18, 4, 1.9, 1.4], [5, 15, 7, 28, 2.4]], { back: .04 });
  person(w * .785, h * .27, 1.08, [[0, 0, 0, 1, 5.8], [-7, -2, 3, -3, 1.2, 1.6], [0, -3, 1, -3, 5.6], [1, 6, 1, 11, 3.4], [-4, 16, 6, 16, 5], [0, 18, 1, 46, 9, 8.4], [1, 46, 1, 90, 9], [-9, 18, -11, 34, 3, 2.6], [-11, 34, -5, 43, 2.5, 2], [10, 18, 12, 46, 3, 2.5], [13, 40, 14, 54, 4.5, 5.5]]);
  person(w * .965, h * .24, 1.45, [[0, 0, 0, 1, 6.2], [2, -2, 4, 3, 6.4, 5.6], [1, 7, 2, 12, 3.6], [-6, 18, 10, 18, 5.4], [2, 20, 3, 70, 12], [-10, 20, -13, 42, 3.2, 2.8]]);
  const wide = blur(g.f.slice(), w, h, h * .06); for (let i = 0; i < g.f.length; i++) g.f[i] = g.f[i] * .88 + wide[i] * .34;
  return { f: g.f, spots: [] };
}

const kept = new Map();
// back: the finished colors of everything behind the animals, 0 where the ground is. alt: the same with one tired sign. level: how much light falls on each dot, from 0 to 31. gray: how bright it is, for the look in black and white.
export function neonRoom({ W, H, TOP, rim, scene, night, moon, far }) {
  const key = `${W}/${H}/${scene}/${night}/${moon}/${rim[W >> 2]}/${rim[W >> 1]}/${rim[W - 9]}`; if (kept.has(key)) return kept.get(key);
  // Backdrops are drawn in large pixels with few steps of color, and only then blurred a little, so the pixels can still be seen (owner).
  const big = W > 700 ? 4 : 3, w = ceil(W / big), h = ceil(H / big), room = scene === 'street' ? street(w, h, night) : scene === 'shop' ? shop(w, h, night) : null, back = new Uint32Array(W * H), level = new Uint8Array(W * H), gray = new Uint8Array(W * H), px = new Float32Array(W * H * 3);
  let soft = null; if (room) {
    const few = v => (1 - exp(-v * 1.3)) * 26, full = new Float32Array(W * H * 3), f = room.f; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let n = 0; n < 3; n++) { const k = (y * w + x) * 3 + n; f[k] = -Math.log(1 - min(25.9, max(.1, round(few(max(0, f[k]))))) / 26) / 1.3; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (floor(y / big) * w + floor(x / big)) * 3, i = (y * W + x) * 3; full[i] = f[k]; full[i + 1] = f[k + 1]; full[i + 2] = f[k + 2]; }
    soft = blur(full, W, H, big - 2);
  }
  const mid = (TUBE.from + TUBE.to) / 2 * W, half = (TUBE.to - TUBE.from) / 2 * W, deep = H - TOP, on = night ? moon ? .2 : .05 : 1;
  const light = (x, d) => exp(-((max(0, abs(x - mid) - half * .55) / (half * .62 + d * .55 * deep)) ** 2)) * exp(-d * 1.75), dark = (x, d) => clamp((abs(x / W - .48) * 2) ** 2.6 * .62 + d ** 3 * .25, 0, .9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, d = max(0, (y - TOP) / deep), b = light(x, d), v = dark(x, d), c = [.006, .014, .016];
    if (soft) for (let n = 0; n < 3; n++) c[n] = soft[i + n];
    if (y < TOP) { const near = exp(-((max(0, abs(x - mid) - half) / 26) ** 2) - ((y - TUBE.y - 2) / 9) ** 2) * on; for (let n = 0; n < 3; n++) px[i + n] = c[n] * .34 + [.1, .24, .23][n] * near; }
    else {
      const m = .72 + .56 * cloud(x / 120 + d, y / 62, 3) * (.8 + .4 * cloud(x / 34, y / 27, 8)), beam = b * m * (.9 + .2 * cloud((x - mid) / (11 + d * 16), 1, 31)), shape = far && y - TOP < far.h ? far.d[(y - TOP) * W + x] : 0;
      if (shape) for (let n = 0; n < 3; n++) c[n] *= .35;
      for (let n = 0; n < 3; n++) px[i + n] = (c[n] * [.72, .98, .96][n] * (1 - b * .28 * on) * 1.12 + [.028, .47, .47][n] * beam * on * (shape ? .5 : 1) * .92 + [.003, .03, .034][n] * m + (moon ? [.01, .03, .1][n] : 0)) * (1 - v);
    }
    const s = clamp(.13 + b * .95 * on - v * .08 + (moon ? .12 : 0), .02, 1.2) / 1.2 * (STEPS - 1), a = BAYER[(y & 3) * 4 + (x & 3)] / 16; level[y * W + x] = min(STEPS - 1, floor(s + a));
  }
  // The surface from below is a mirror, and the tube lies in it in broken lines.
  const mirror = px.slice(0, (TOP + 110) * W * 3);
  for (let y = TOP; y < min(H, TOP + 26); y++) for (let x = 0; x < W; x++) {
    const q = (y - TOP) / 26, k = (1 - q) ** 1.5, from = TOP + 4 + round((y - TOP) * 3.4), u = clamp(round(x + sin(y * 1.3 + x / 29) * 4 + (cloud(x / 12, y / 2, 44) - .5) * 9), 0, W - 1), i = (y * W + x) * 3, j = (from * W + u) * 3, wave = cloud(x / 15 + y * .3, y / 1.7, 52), line = exp(-((max(0, abs(x + (wave - .5) * 26 - mid) - half) / 9) ** 2)) * (wave > .47 ? 1 : .12) * k * on;
    for (let n = 0; n < 3; n++) px[i + n] = lerp(px[i + n], mirror[j + n] * 1.05, k * .6) + [.34, .85, .8][n] * line * .75;
  }
  const put = (x, y, c, k) => { const i = (y * W + x) * 3; for (let n = 0; n < 3; n++) px[i + n] = lerp(px[i + n], c[n], k); };
  for (let x = round(mid - half) - 7; x <= mid + half + 7; x++) for (let y = TUBE.y - 1; y < TUBE.y + 6; y++) { const end = abs(x - mid) > half; if (end) put(x, y, [.09, .11, .11], 1); else if (y >= TUBE.y && y < TUBE.y + 5) put(x, y, night ? [.1, .16, .16] : y === TUBE.y || y === TUBE.y + 4 ? [.9, 1.9, 1.8] : [4, 5, 4.6], 1); }
  const one = (v, a, grain) => { const q = (255 * (1 - exp(v * -1.55)) + grain) / 9, n = floor(q); return clamp((q - n > a ? n + 1 : n) * 9, 0, 255); }; // in steps, with dots between them like the rest of the tank
  const finish = (k, x, y, dim) => { const a = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16, grain = (mix(k * 7 + 3) - .5) * 5, r = one(px[k * 3] * dim, a, grain), g = one(px[k * 3 + 1] * dim, a, grain), b = one(px[k * 3 + 2] * dim, a, grain); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (y >= rim[x]) continue; const v = back[k] = finish(k, x, y, 1); gray[k] = round((v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11); }
  let alt = null; if (room?.spots.length) { alt = back.slice(); for (const [cx, cy, rw, rh] of room.spots) for (let y = max(TOP, round(cy * big - rh * big * 1.7)); y < min(H, cy * big + rh * big * 1.7); y++) for (let x = max(0, round(cx * big - rw * big * 3.5)); x < min(W, cx * big + rw * big * 3.5); x++) { const k = y * W + x; if (!back[k]) continue; const g = exp(-((max(0, abs(x - cx * big) - rw * big) / (rw * big * .9)) ** 2) - (max(0, abs(y - cy * big) - rh * big) / (rh * big * .25)) ** 2); alt[k] = finish(k, x, y, 1 - g * .45); } }
  const out = { back, alt, level, gray }; if (kept.size > 7) kept.clear(); kept.set(key, out); return out;
}
// Every color of the tank under this light, for each of the 32 steps. Ground turns to deep teal, plants stay green but dark, and animals keep their own colors, a little stronger, so any kind fits in.
const tables = new Map();
export function neonTable(p, name, bright) { // bright: the colors of air bubbles, which catch the light wherever they are
  if (tables.has(name)) return tables.get(name);
  const out = new Uint32Array(STEPS * ROWS);
  for (let s = 0; s < STEPS; s++) { const L = s / (STEPS - 1) * 1.2; for (let k = 0; k < ROWS; k++) {
    const q = p[k], v = [q & 255, q >> 8 & 255, q >> 16 & 255], m = v[0] * .3 + v[1] * .59 + v[2] * .11, row = k >> 8; let c;
    if (row >= 27) { const a = .27 + .8 * L, warm = [1, .97, .95]; c = v.map((e, n) => clamp(m + (e - m) * 1.32, 0, 255) * warm[n] * a * (.62 + .38 * (m / 255)) + [1, 7, 8][n]); }
    else if (row >= 18 || row < 9) { const a = bright.includes(k & 255) ? max(.62, .16 + 1.05 * L) : .16 + 1.05 * L, e = (m / 255) ** .55; c = v.map((u, n) => (m + (u - m) * 1.15) * [.5, .88, .76][n] * a * e + [1, 5, 6][n]); }
    else { const a = .13 + 1.2 * L, e = (m / 255) ** .5; c = v.map((u, n) => (m + (u - m) * .55) * [.36, .84, .82][n] * a * e + [1, 4, 5][n]); }
    out[s * ROWS + k] = (255 << 24 | clamp(round(c[2]), 0, 255) << 16 | clamp(round(c[1]), 0, 255) << 8 | clamp(round(c[0]), 0, 255)) >>> 0;
  } }
  if (tables.size > 7) tables.clear(); tables.set(name, out); return out;
}
