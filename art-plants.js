// Plants, wood and stones for the aquarium.
import { E, PI, abs, atan2, both, ceil, clamp, cos, curve, darker, each, finish, floor, grid, hypot, lerp, line, max, min, mix, once, put, round, sin } from './art-core.js';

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
