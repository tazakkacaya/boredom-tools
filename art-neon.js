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

// A fish shop as on Goldfish Street in Hong Kong, seen from the aisle: a metal rack of crowded tanks, each with its own tube and water, and beside it a wall of plastic bags with a fish in each (photos on gohk.gov.hk, discoverhongkong.com and slate.com, January 2027).
function shop(w, h, night) {
  const g = canvas(w, h), R = n => mix(n * 173 + 41), P = round(h * .262), TOP_ = round(h * .035), end = round(w * .61), box = (x, y, a, b, c, k = 1) => { for (let v = round(y); v < round(y + b); v++) for (let u = round(x); u < round(x + a); u++) g.set(u, v, c, k); };
  const swim = (x, y, c, dir, big) => { x = round(x); y = round(y); box(x, y, big ? 4 : 3, big ? 2 : 1, c); if (big) { g.set(x + (dir > 0 ? 3 : 0), y, c.map(q => q * 1.35)); } const t = dir > 0 ? x - 1 : x + (big ? 4 : 3); g.set(t, y, c, .8); if (big) { g.set(t - dir, y - 1, c, .6); g.set(t - dir, y + 1, c, .6); } };
  const SKIN = [[1.25, .36, .07], [1.25, .36, .07], [1.1, .2, .1], [1, .92, .74], [1.05, .72, .16], [.07, .08, .1]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.set(x, y, [.01, .02, .022]);
  // The rack.
  for (let row = 0; row < 4; row++) {
    let x = -round(w * .03 + R(row + 5) * w * .07); const y = TOP_ + row * P, tall = P - 4;
    for (let n = 0; x < end; n++) {
      const k = row * 61 + n * 7 + 3, wide = min(round(w * (.105 + R(k) * .075)), end - x), r = R(k + 1), c = r < .56 ? [.03, .5, .5] : r < .78 ? [.03, .3, .58] : r < .92 ? [.06, .48, .3] : [.34, .14, .62], on = R(k + 2) < (night ? .25 : .88) ? .55 + .5 * R(k + 3) : .09; if (wide < 9) break;
      for (let v = 0; v < tall; v++) for (let u = 1; u < wide - 1; u++) { const d = v / tall, side = abs(u / wide - .5) * 2; g.set(x + u, y + v, v < 2 ? [.02, .03, .032] : v === 2 ? c.map(q => (q * .6 + .35) * on) : c.map(q => q * (.2 + 1.05 * exp(-d * 1.9)) * (1 - side ** 3 * .4) * (.86 + .3 * cloud(u / 5 + n * 9, v / 4, 21)) * on)); }
      if (on > .1) box(x + 2, y, wide - 4, 1, [1.15, 1.75, 1.65].map(q => q * (.45 + on * .6)));
      const pipe = x + (R(k + 4) < .5 ? 3 : wide - 5); box(pipe, y + 2, 1, tall * .62, [.4, .5, .48], on * .7); // the filter
      box(x + 1, y + tall - 2, wide - 2, 2, [.16, .13, .08].map(q => q * (on + .1)));
      const kind = floor(R(k + 6) * 6), many = floor(7 + R(k + 7) * 11), big = R(k + 8) < .6; for (let q = 0; q < many; q++) swim(x + 3 + R(k * 3 + q) * (wide - 11), y + 5 + (1 - R(k * 5 + q) ** 1.5) * (tall - 10), SKIN[R(k * 9 + q) < .8 ? kind : floor(R(k * 11 + q) * 6)].map(p => p * (on * .85 + .03)), R(k * 7 + q) < .5 ? 1 : -1, big);
      if (R(k + 10) < .36) box(x + wide - 7, y + tall - 5, 4, 3, [1, .82, .22].map(q => q * (.25 + on * .5))); // a price on the glass
      x += wide;
    }
    box(0, y + tall, end, 1, [.13, .19, .19]); box(0, y + tall + 1, end, 3, [.03, .032, .034]);
  }
  for (const x of [end, end + round(w * .035)]) box(x, 0, 2, h, [.1, .14, .14]);
  // The bags: tied at the top, half full, in rows on a wire grid.
  const from = end + round(w * .045), step = 10, high = 15;
  for (let y = 0; y < h; y++) for (let x = from; x < w; x++) { const d = exp(-(((x - w * .86) / (w * .16)) ** 2) - ((y - h * .2) / (h * .5)) ** 2) * (night ? .25 : 1); g.set(x, y, [.01 + d * .015, .025 + d * .05, .028 + d * .055]); if (x % step === 0 || y % high === 0) g.add(x, y, [.02, .035, .035], 1); }
  for (let row = -1; row * high < h; row++) for (let n = 0; from + n * step < w + 4; n++) {
    const k = row * 83 + n * 19 + 900; if (R(k) < .07) continue; const x = from + n * step + 1 + round(R(k + 1) * 1.4), y = TOP_ + row * high + round(R(k + 2) * 2), lit = (night ? .3 : .62 + .45 * R(k + 3)) * (.55 + .6 * exp(-(((x - w * .86) / (w * .2)) ** 2))) * (1.05 - y / h * .45), W_ = [1, 3, 5, 5, 7, 7, 7, 7, 7, 7, 5];
    g.set(x + 3, y - 1, [.5, .6, .56], lit); g.set(x + 2, y - 1, [.3, .4, .38], lit * .7); W_.forEach((a, v) => { for (let u = 0; u < a; u++) { const q = x + 3 - (a >> 1) + u, full = v > 4, rim = u === 0 || u === a - 1; g.set(q, y + v, (v === 5 ? [.34, .68, .66] : full ? rim ? [.14, .46, .46] : [.1, .62 - v * .03, .62 - v * .028] : rim ? [.3, .46, .45] : [.13, .22, .22]).map(p => p * lit), full ? .95 : .7); } });
    g.set(x + 1, y + 2, [.7, .85, .8], lit * .8); 
    const c = SKIN[floor(R(k + 5) ** 1.5 * 6)].map(p => p * (lit + .25)), a = x + 2 + (R(k + 6) < .5 ? 1 : 0), b = y + 7 + floor(R(k + 7) * 2); box(a, b, 3, 1, c); g.set(a + 1, b + 1, c, .8); g.set(R(k + 8) < .5 ? a - 1 : a + 3, b + (R(k + 9) < .5 ? 0 : 1), c, .7);
  }
  const wide = blur(g.f.slice(), w, h, h * .06); for (let i = 0; i < g.f.length; i++) g.f[i] = g.f[i] * .84 + wide[i] * .42;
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
