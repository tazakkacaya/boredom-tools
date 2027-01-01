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

// A fish stall at night, as at Pasar Ikan Hias Jatinegara in Jakarta (photos on kompas.com, beritajakarta.id and antaranews.com, January 2027): a rack of tanks, a blue tarp with a strip of cold light under it, and bags of fish on a rail, closed with rubber bands.
// All tanks have the same teal water (owner): they differ in how bright they are, not in color. All lamps are cold; warm colors come from fish and rubber bands.
function shop(w, h, night) {
  const g = canvas(w, h), R = n => mix(n * 173 + 41), P = round(h * .262), TOP_ = round(h * .035), end = round(w * .6), z = h / 103, box = (x, y, a, b, c, k = 1) => { for (let v = round(y); v < round(y + b); v++) for (let u = round(x); u < round(x + a); u++) g.set(u, v, c, k); };
  const SKIN = [[1.2, .36, .08], [1.2, .36, .08], [1.05, .2, .1], [.95, .86, .66], [1.1, .58, .14]];
  const swim = (x, y, c, dir, big) => { x = round(x); y = round(y); box(x, y, big ? 4 : 2, big ? 2 : 1, c); const t = dir > 0 ? x - 1 : x + (big ? 4 : 2); g.set(t, y, c, .7); if (big) { g.set(t - dir, y - 1, c, .5); g.set(t - dir, y + 1, c, .5); } };
  // Beside the rack: the market at night, with far lamps between the trees, and a tarp over the stall.
  const from = end + 3, bx = w * .8, lamp = night ? .45 : 1, rail = round(h * .215), cold = [.72, 1.15, 1.08];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = x > end ? exp(-((max(0, abs(x - bx) - w * .11) / (w * .075)) ** 2) - (max(0, y - h * .17) / (h * .58)) ** 2) * lamp * .36 : 0, leaf = cloud(x / 7, y / 6, 61) > .52 ? .8 : 1; g.set(x, y, [.01 + d * .34, .022 + d * .98, .03 + d * .98].map(q => q * leaf)); }
  for (let n = 0; n < 13; n++) { const x = from + R(n + 300) * (w - from), y = round(h * (.38 + R(n + 320) * .26)), long = (5 + R(n + 340) * 16) * z, c = n % 4 === 0 ? [.9, .2, .1] : n % 4 === 1 ? [.75, .55, .28] : cold; for (let u = 0; u < long; u++) g.add(round(x + u), y, c, (.1 + R(n + 360) * .22) * lamp * sin(u / long * 3.14)); }
  for (let x = from; x < w; x++) { const sag = h * .125 + sin((x - from) / (w * .4) * 9.4) * h * .016 + (x - from) * .02; for (let y = 0; y < sag; y++) { const fold = .7 + .3 * sin(x / 3.1 + y / 9), hem = y > sag - 2; g.set(x, y, [.02, .1, .2].map(q => q * fold * (hem ? 2 : .55 + y / sag) * lamp)); } }
  // The strip of light.
  for (let x = from + round(w * .03); x < w * .965; x++) { const y = round(h * .165); g.set(x, y, cold.map(q => q * 1.7 * (x % 4 ? 1 : .6)), lamp); g.add(x, y + 1, cold, .25 * lamp); }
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
  // The rail with its bags: a rubber band, a round belly of water, and the light falls in from above.
  box(from, rail, w, 1, [.16, .26, .26]);
  const bag = (x, y, lit, c, band, n) => { [1, 1, 3, 3, 5, 5, 7, 7, 7, 7, 5].forEach((a0, v) => { const a = a0; for (let u = 0; u < a; u++) { const rim = u === 0 || u === a - 1; g.set(x + 3 - (a >> 1) + u, y + v, [.2, .78, .74].map(p => p * lit * (v < 4 ? .5 : v === 4 ? 1.35 : rim ? .6 : 1.05 - v * .035)), .92); } }); g.set(x + 3, y + 1, band, .9); g.set(x + 2, y + 6, [.9, 1.15, 1.05], lit * .85); const f = c.map(p => p * (lit * .75 + .2)); box(x + 2 + (n & 1), y + 7, 2, 1, f); g.set(x + 2 + (n & 1 ? -1 : 2), y + 7, f, .75); };
  for (let n = 0, x = from + 2 * z; x < w; n++) { const k = n * 19 + 900; bag(round(x), rail + 1 + round(R(k) * 2), (.55 + .45 * exp(-(((x - bx) / (w * .13)) ** 2))) * (.8 + .3 * R(k + 2)) * (night ? .45 : 1), SKIN[floor(R(k + 5) * 4)], R(k + 4) < .5 ? [1.1, .75, .1] : [1, .14, .1], n); x += 8.5 + (R(k + 3) < .12 ? 8 : R(k + 3) * 1.2); }
  // A date, the way it looks at this market: two people squat in front of a low tank with their backs to us, and he points at a fish (owner: natural, no faces, nothing that shines by itself). The tank is the only light on them.
  // They keep still while everybody else goes by in a blur, like the slow shutter in Chungking Express: see walkers below.
  // The low tank.
  const tx = round(w * .69), ty = round(h * .47), tw = round(w * .235), th = round(h * .36), on = night ? .5 : 1;
  for (let v = 0; v < th; v++) for (let u = 0; u < tw; u++) { const d = v / th, edge = u < 1 || u > tw - 2; g.set(tx + u, ty + v, edge ? [.05, .12, .12] : v < 1 ? cold.map(q => q * 1.25 * on) : v < 2 ? [.03, .07, .07] : [.05, .66, .62].map(q => q * (.34 + .9 * exp(-d * 1.8)) * (.82 + .36 * cloud(u / 7, v / 5, 71)) * on)); }
  for (let n = 0; n < 15; n++) swim(tx + 3 + R(n * 3 + 51) * (tw - 10), ty + 4 + R(n * 5 + 57) * th * .62, SKIN[n % 5 === 4 ? 3 : n % 3 === 2 ? 2 : 0].map(q => q * (.75 + R(n + 61) * .35) * on), R(n * 7 + 3) < .5 ? 1 : -1, n % 3 < 2);
  // The two of them. Seen from behind a person who squats is a round back, with a knee on each side.
  const SQUAT = [[0, 6, 0, 9, 2.5], [-5, 10.5, 5, 10.5, 3.1], [0, 12, 0, 23, 7.2, 8.6], [-3.4, 25, 3.4, 25, 6.6], [-7, 20, -10.4, 16.5, 3, 2.7], [7, 20, 10.4, 16.5, 3, 2.7], [-6, 12, -8.4, 18, 2.8], [6, 12, 8.4, 18, 2.8], [-4, 30, -4.4, 34, 2.8], [4, 30, 4.4, 34, 2.8]];
  const cut = (x0, y0, k, limbs) => { const on_ = shape(w, h, x0, y0, k * z, limbs); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on_[y * w + x]) continue; const rim = x && !on_[y * w + x - 1] || x < w - 1 && !on_[y * w + x + 1] || y && !on_[(y - 1) * w + x]; g.set(x, y, rim ? [.012, .075, .075] : [.006, .012, .017]); } };
  cut(w * .822, h * .5, 1, [[-.5, -1, -.2, 1.6, 5.1, 4.3], ...SQUAT, [6.4, 11, 11.4, 14.2, 2.6, 2.1], [11.4, 14.2, 13.4, 9.4, 1.9, 1.5], [13.4, 8.6, 13.5, 8, 1.9], [13.6, 7, 14.2, 4.6, .75, .7]]);
  cut(w * .757, h * .54, .92, [[2.6, -.4, 2.8, 1.6, 5, 4.3], [1.4, -4.9, 1.8, -4.7, 2.6], [1.8, 4, .6, 8, 2.3], ...SQUAT.slice(1)]);
  const wide = blur(g.f.slice(), w, h, h * .06); for (let i = 0; i < g.f.length; i++) g.f[i] = g.f[i] * .88 + wide[i] * .34;
  return { f: g.f, spots: [] };
}

// A pile of round limbs: [x, y, x, y, radius, radius], around the middle of the head.
function shape(w, h, x0, y0, q, limbs) { const on = new Float32Array(w * h); for (const [ax, ay, cx, cy, r0, r1 = r0] of limbs) { const A = x0 + ax * q, B = y0 + ay * q, C = x0 + cx * q, D = y0 + cy * q, n = ceil(max(abs(C - A), abs(D - B), 1)) * 2; for (let e = 0; e <= n; e++) { const t = e / n, r = lerp(r0, r1, t) * q, a = lerp(A, C, t), b = lerp(B, D, t); for (let v = max(0, ceil(b - r)); v <= min(h - 1, b + r); v++) for (let u = max(0, ceil(a - r)); u <= min(w - 1, a + r); u++) if ((u - a) ** 2 + (v - b) ** 2 <= r * r) on[v * w + u] = 1; } } return on; }
// Strangers who walk past the fish stall. Each is a dark smear as wide as the way they went while the shutter was open.
const LEGS = [[[0, 36, -8, 76, 5, 3.2], [0, 36, 8, 76, 5, 3.2]], [[0, 36, -2, 78, 5, 3.4], [0, 36, 3, 78, 5, 3.4]]];
const WALKERS = [
  { high: .25, k: 1.14, limbs: [[0, 0, 0, 1, 5.2], [0, 7, 0, 10, 3], [-4, 14, 4, 14, 3.6], [0, 16, 0, 38, 7.2, 6.4], [5, 16, 8, 34, 2.5, 2]] }, // a man
  { high: .33, k: 1, limbs: [[0, 0, 0, 1, 4.9], [-2, 1, -3, 12, 4, 2.6], [0, 7, 0, 10, 2.5], [-3, 13.6, 3, 13.6, 2.8], [0, 15, 0, 26, 5, 4.2], [0, 27, 0, 46, 5.4, 8.4], [5, 15, 8, 32, 2, 1.6], [9, 34, 9, 43, 3.4, 4]] }, // a woman with long hair, a skirt and a bag
  { high: .28, k: 1.08, limbs: [[0, 0, 0, 1, 5.2], [2, -2.6, 7, -2, 1.3, 1], [0, 7, 0, 10, 2.9], [-4, 14, 4, 14, 3.5], [0, 16, 0, 38, 6.8, 6.2], [-8, 17, -8, 30, 4.6, 5]] }, // someone with a cap and a backpack
];
const EVERY = 560, LONG = 330; // one comes along every so many steps of the tank, and needs so many to cross
const smears = new Map();
function smear(who, legs, H, big) {
  const key = `${who}/${legs}/${H}/${big}`; if (smears.has(key)) return smears.get(key);
  const h = ceil(H / big), z = h / 103, s = WALKERS[who], w = ceil(56 * z), on = shape(w, h, w / 2, h * s.high, s.k * z, [...s.limbs, ...LEGS[legs]]), far = round(4.5 * z), soft = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; for (let u = -far; u <= far; u++) for (let v = -1; v <= 1; v++) n += on[clamp(y + v, 0, h - 1) * w + clamp(x + u, 0, w - 1)] * (v ? .25 : .5); soft[y * w + x] = min(1, n / (far * 2 + 1) * 1.1); }
  const W = w * big, out = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = clamp(x / big - .5, 0, w - 1.01), v = clamp(y / big - .5, 0, h - 1.01), a = floor(u), b = floor(v), i = b * w + a; out[y * W + x] = round(lerp(lerp(soft[i], soft[i + 1], u - a), lerp(soft[i + w], soft[i + w + 1], u - a), v - b) * 148); }
  if (smears.size > 13) smears.clear(); const all = { W, out }; smears.set(key, all); return all;
}
// The room with whoever passes at step t. Only the strip that changed is drawn again, and without a walker it is the plain room.
export function walkers(room, W, H, t) {
  const turn = floor(t / EVERY), p = (t - turn * EVERY - mix(turn * 7 + 5) * 90) / LONG; if (!room.walk || p < 0 || p > 1) return room.back;
  const big = W > 700 ? 4 : 3, { W: wide, out } = smear(floor(mix(turn * 13 + 2) * 3), floor(t / 9) % 2, H, big), left = mix(turn * 17 + 1) < .5, x0 = round(lerp(-wide, W, left ? p : 1 - p)), { back } = room;
  room.live ??= back.slice(); if (room.was) { const [a, b] = room.was; for (let y = 0; y < H; y++) room.live.set(back.subarray(y * W + a, y * W + b), y * W + a); }
  const a = max(0, x0), b = min(W, x0 + wide); room.was = [a, b];
  for (let y = 0; y < H; y++) for (let x = a; x < b; x++) { const k = y * W + x, v = back[k], n = out[y * wide + (left ? x - x0 : wide - 1 - x + x0)]; if (!n || !v) continue; const m = 256 - n; room.live[k] = (255 << 24 | ((v >> 16 & 255) * m >> 8) << 16 | ((v >> 8 & 255) * m >> 8) << 8 | (v & 255) * m >> 8) >>> 0; }
  return room.live;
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
  const out = { back, alt, level, gray, walk: scene === 'shop' }; if (kept.size > 7) kept.clear(); kept.set(key, out); return out;
}
// Every color of the tank under this light, for each of the 32 steps. Ground turns to deep teal, plants stay green but dark, and animals take on the light.
const tables = new Map();
export function neonTable(p, name, bright) { // bright: the colors of air bubbles, which catch the light wherever they are
  if (tables.has(name)) return tables.get(name);
  const out = new Uint32Array(STEPS * ROWS);
  for (let s = 0; s < STEPS; s++) { const L = s / (STEPS - 1) * 1.2; for (let k = 0; k < ROWS; k++) {
    const q = p[k], v = [q & 255, q >> 8 & 255, q >> 16 & 255], m = v[0] * .3 + v[1] * .59 + v[2] * .11, row = k >> 8; let c;
    if (row >= 27) { // Under this lamp white turns to mint and blue sinks into the water, while red and orange stay, deeper and hotter, as on film (owner).
      // Bright colors stand out, but a part of the teal stays in them, and yellow and tan get less: or a patch on a striped fish looks glued on (owner).
      const a = .2 + .9 * L, deep = (m / 255) ** .45, full = (max(...v) - min(...v)) / max(1, ...v), yellow = clamp(1 - (v[0] - v[1]) / 70, 0, 1);
      const hot = clamp((v[0] - v[2] - 14) / 80, 0, 1) * clamp((v[0] - v[1] + 22) / 60, 0, 1) * clamp((full - .16) / .34, 0, 1) * (.8 - yellow * .25);
      const cold = v.map((e, n) => (m + (e - m) * .8) * [.56, 1, .93][n]), warm = [v[0] * 1.13 + 6, m + (v[1] - m) * 1.5 - 28 + yellow * 26, m * .42 + (v[2] - m) * .9], own = (.36 + .8 * L) * (m / 255) ** .34;
      c = cold.map((e, n) => lerp(e * a * deep, max(0, warm[n]) * own, hot) + [1, 8, 9][n] * (1 - hot)); }
    else if (row >= 18 || row < 9) { const a = bright.includes(k & 255) ? max(.62, .16 + 1.05 * L) : .16 + 1.05 * L, e = (m / 255) ** .55; c = v.map((u, n) => (m + (u - m) * 1.15) * [.5, .88, .76][n] * a * e + [1, 5, 6][n]); }
    else { const a = .13 + 1.2 * L, e = (m / 255) ** .5; c = v.map((u, n) => (m + (u - m) * .55) * [.36, .84, .82][n] * a * e + [1, 4, 5][n]); }
    out[s * ROWS + k] = (255 << 24 | clamp(round(c[2]), 0, 255) << 16 | clamp(round(c[1]), 0, 255) << 8 | clamp(round(c[0]), 0, 255)) >>> 0;
  } }
  if (tables.size > 7) tables.clear(); tables.set(name, out); return out;
}
