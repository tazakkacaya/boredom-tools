// Plants, wood and stones for the aquarium.
import { COLOR, crisp, E, FREE, PI, abs, atan2, both, ceil, clamp, cos, curve, darker, each, finish, floor, grid, hypot, lerp, line, max, min, mix, once, profile, put, round, sin, tone } from './art-core.js';

/* ---------- plants ---------- */
// Every plant and piece of decor comes in SHAPES arrangements and in the sizes of SCALES.
export const SHAPES = 6, SCALES = [.6, .8, 1, 1.3, 1.65];
// [width, height] at full growth. The floating ones hang from the surface: their height is the length of the roots.
export const PLANT_SIZE = { grass: [54, 40], moss: [30, 24], kelp: [52, 150], crypt: [62, 36], val: [44, 170], leaf: [62, 84], cabomba: [60, 112], fern: [66, 58], red: [60, 74], anubias: [62, 40], sword: [112, 80], tiger: [80, 76], lily: [66, 0], duck: [112, 9], salvinia: [116, 20], frogbit: [132, 190], redroot: [112, 34], lettuce: [150, 56],
  // Tall and wide ones for the back of the tank.
  ludwigia: [122, 124], rotala: [136, 112], hygro: [138, 154], ambulia: [128, 142], giantval: [140, 192], bacopa: [114, 116], jungle: [166, 134], bolbitis: [136, 104], bamboo: [112, 178], crinum: [150, 172], hornwort: [140, 184], mosswall: [140, 116],
  // Version 14: the lace plant, pennywort, banana lily, moneywort and more anubias. Heights keep the real order: petite 5 cm, nana 13, coffeefolia 15, barteri 30 (buildyouraquarium.com, portlandaquarium.net, buceplant.com).
  lace: [132, 98], penny: [84, 100], banana: [78, 74], moneywort: [80, 96], anupetite: [44, 18], anugold: [56, 32], anucoffee: [78, 50], anupinto: [60, 38], anubarteri: [104, 80],
  // Low and very wide ones for the front.
  carpet: [140, 14], sag: [136, 28] };
// The silhouette of a bush in each of the six shapes: how high it is at u, from -1 on the left to 1 on the right.
const CROWN = [u => (1 - u * u * .8) ** .7, u => .32 + .68 * sin(clamp((u + 1.1) / 1.75, 0, 1.1) * PI / 2) ** 1.6, u => max(1 - ((u + .5) / .62) ** 2 * .6, .72 - ((u - .55) / .6) ** 2 * .5, .3), u => max(.28, 1 - abs(u + .1) ** 1.1 * 1.05), u => .3 + .7 * sin(clamp((1.05 - u) / 1.6, 0, 1.15) * PI / 2) ** 2, u => max(.35, .8 + .2 * sin(u * 5 + 1) - max(0, abs(u) - .7) * 1.4)];
// Every anubias counts as anubias for animals that like one.
export const plantOf = kind => kind.startsWith('anu') ? 'anubias' : kind;
const SPILL = { lace: 26, anubarteri: 20, crinum: 44, bolbitis: 26 }; // extra room for leaves that reach far to the side
export const FLOATS = new Set(['duck', 'salvinia', 'frogbit', 'redroot', 'lettuce']);
// room is the way up to the surface, for the lily. The scene makes it sway.
// The result of a floating plant has line, the row that sits on the water.
export function plantShape(kind, { shape = 0, size = 2, grow = 1, room = 180, color = false } = {}) {
  const z = SCALES[size], [wide, full] = PLANT_SIZE[kind], tall = max(5, round((kind === 'frogbit' ? min(full * z ** .7, (room ?? 260) * .8) : full * z || room) * (.12 + .88 * grow))), floats = FLOATS.has(kind);
  return once(`${kind}/${shape}/${size}/${tall}/${grow === 1}/${color}`, () => {
    const g = grid((wide + (SPILL[kind] ?? 0)) * z + 30, tall + (floats ? 40 : 24)), cx = g.w / 2, ground = floats ? kind === 'lettuce' ? 27 : 13 : g.h - 1, dark = E(1, 'leaf'), stem = E(1, 'green'), k = z ** .6;
    const R = n => mix(shape * 977 + n * 61 + 17), pickN = (n, a, b) => a + floor(R(n) * (b - a + 1));
    const sway = dy => sin(dy / 26 + shape * 1.7) * min(6, abs(dy) / 14), dot = (dx, dy, v) => put(g, cx + dx, ground - dy, v);
    // A leaf along a curve from (x, y), turned by angle, bending by droop, with a darker vein.
    const leaf = (x, y, angle, len, fat, droop, v, vein = true, wavy = 0) => { let px = x, py = y; for (let i = 0; i <= len; i += .5) { const t = i / len, a = angle - droop * t, w = fat * sin(PI * t ** .75) ** .8 * (1 + wavy * sin(i * 1.3)); px += cos(a) * .5; py += sin(a) * .5; for (let q = -w; q <= w; q += .5) dot(px - sin(a) * q, py + cos(a) * q, v); if (vein && t > .05 && t < .85 && w > 1.2) dot(px, py, darker(v) - (v & 1 ? 0 : 1)); } return [px, py]; };
    const stalk = (x, high, lean, v, thick = 1) => { const at = y => x + lean * y + sway(y); for (let y = 0; y < high; y += .6) for (let q = 0; q < thick; q++) dot(at(y) + q, y, v); return at; };
    const flower = (x, y, petal) => { for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const r = hypot(a, b), q = abs(sin(atan2(b, a) * 2.5)); if (r < 3 + 3.2 * q) dot(x + a, y + b, r < 1.8 ? E(1, 'orange') : r > 5 ? E(2, petal) : E(2, `${petal}+`)); } };
    const pad = (x, y, rx, ry, v) => { for (let a = -rx; a <= rx; a++) for (let b = -ry; b <= ry; b++) if ((a / rx) ** 2 + (b / ry) ** 2 <= 1) dot(x + a, y + b, b < -ry * .3 ? darker(v) : v); };
    const root = (x, len, v) => { for (let y = 0; y < len; y += .8) dot(x + sin(y / 6 + x) * min(2.5, y / 7), -y, v); };
    // A root of frogbit: a long string with fine hairs, thickest in the middle, whitish and never green (owner), that wanders a little on its way down.
    const brush = (x, len, side, n) => { const w = 1.2 + R(n + 91) * 1.6, drift = side * (2 + R(n + 93) * 7), a = R(n + 95) * 6; for (let y = 0; y < len; y += .8) { const q = y / len, X = x + drift * q ** .7 + sin(y / 17 + a) * min(3, y / 12); dot(X, -y, E(5, q < .12 ? 'tan' : q < .6 ? 'cream' : 'white')); if (len > 26 && q > .06 && floor(y / .8) % 3 === 0) { const h = w * sin(PI * min(1, q * .9 + .1)) ** .5, d = floor(y / 2.4) % 2 ? 1 : -1; for (let e = 1; e <= h; e++) dot(X + d * e, -y - e * .5, E(5, 'stone')); } } };
    const cloudy = (x, y, i) => mix(floor(x / 2.6) * 71 + floor(y / 2.6) * 131 + i * 17);
    // A few stems of different heights, spread around the middle.
    const stems = (n, gap, low) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * gap * k + (R(i + 20) - .5) * gap * .5, high: tall * (i === floor(R(9) * n) ? 1 : lerp(low, .92, R(i + 30))), lean: (i - (n - 1) / 2) * .05 + (R(i + 40) - .5) * .12, i }));
    // Tools for the bushes. A blade is a leaf with a dark lower edge, so leaves stay apart when they overlap.
    const crown = CROWN[shape % SHAPES], spread = .45 + .55 * grow, wave = sin(shape);
    const blade = (x, y, angle, len, fat, droop, v, rim, wavy = 0) => { let px = x, py = y; for (let i = 0; i <= len; i += .6) { const t = i / len, a = angle - droop * t, w = fat * sin(PI * min(1, t * .94 + .06) ** .75) ** .8 * (1 + wavy * sin(i * .8)), ca = cos(a), sa = sin(a), low = ca < 0 ? 1 : -1; px += ca * .6; py += sa * .6; for (let q = -w; q <= w; q += .7) dot(px - sa * q, py + ca * q, v); if (w > .9) { dot(px - sa * low * w, py + ca * low * w, rim); if (w > 3) dot(px, py, rim); } } return [px, py]; };
    // Stems in three rows, the back row first and highest. They fan out from a narrower foot.
    const bush = (n, reach, foot = .6) => { const half = max(4, (wide * z / 2 - reach) * spread); return Array.from({ length: n }, (_, i) => { const row = i < n * .44 ? 0 : i < n * .76 ? 1 : 2, u = n < 2 ? 0 : (i * .618 + R(3)) % 1 * 2 - 1, high = max(4, tall * crown(u) * [.97, .8, .58][row] * (.88 + .12 * R(i + 200))), x = u * half; return { i, u, row, high, foot_: (2 + R(i + 280) * (row > 1 ? 7 : 14)) * k, at: y => x * (foot + (1 - foot) * (y / high) ** 1.4) + sway(y) + (R(i + 240) - .5) * 5 * (y / high) }; }); };
    if (kind === 'ludwigia') for (const { i, row, high, at, foot_ } of bush(pickN(1, 15, 20), 11 * k, .6)) {
      for (let y = 0; y < high; y += .7) dot(at(y), y, E(1, 'wine'));
      for (let y = foot_, n = i; y < high; y += (6.2 + i % 3 * .7) * k, n++) { const t = y / high, top = (high - y) / (9 * k), v = t > .9 ? E(2, 'peach') : t > .74 ? E(2, 'rose') : E(row > 1 || row && i % 2 ? 2 : 1, row === 0 ? t > .5 ? 'red-' : 'wine' : i % 2 ? 'red' : t > .4 ? 'rose' : 'red'); for (const d of n % 2 ? [-1, 1] : [1, -1]) blade(at(y), y, d > 0 ? .75 : PI - .75, k * min(11 - i % 3, 4 + top * 5), k * min(2.7, 1.3 + top), d * .7, v, E(1, t > .74 ? 'red' : row ? 'wine' : 'wine-')); }
    } else if (kind === 'rotala') for (const { i, row, high, at, foot_ } of bush(round(pickN(1, 34, 46) * z ** .7), 7 * k, .72)) {
      const dir = i % 2 ? 1 : -1, x = y => at(y) + dir * max(0, y / high - .75) ** 2 * 60 * k; // the tips bend outwards
      for (let y = 0; y < high; y += .7) dot(x(y), y, E(1, row ? 'olive' : 'leaf'));
      for (let y = foot_ * .7, n = 0; y < high; y += 3.3 * k, n++) { const t = y / high + (mix(i * 19 + n) - .5) * .22, name = t > .84 ? i % 4 ? 'pink' : 'peach+' : t > .62 ? i % 3 ? 'rose' : 'peach' : t > .44 ? i % 3 ? 'peach' : 'olive' : row ? i % 2 ? 'green' : 'olive' : 'leaf'; for (const d of [-1, 1]) blade(x(y), y, d > 0 ? .5 : PI - .5, k * (t > .9 ? 3.4 : 5), .9 * k, d * .3, E(row === 2 || (i + n) % 3 === 0 ? 2 : 1, name) | FREE, E(1, name)); }
    } else if (kind === 'hygro') for (const { i, row, high, at, foot_ } of bush(pickN(1, 9, 13), 23 * k, .66)) {
      for (let y = 0; y < high; y += .6) { dot(at(y), y, E(1, 'olive')); dot(at(y) + 1, y, E(1, 'leaf')); }
      for (let y = foot_ * 1.6 + 3, n = i; y < high; y += (10.5 + i % 3) * k, n++) { const t = y / high, v = t > .84 ? E(2, row ? 'mint+' : 'mint') : E(row ? 2 : 1, row === 0 ? 'leaf' : row === 1 ? 'green' : 'mint'); for (const d of n % 2 ? [-1, 1] : [1, -1]) blade(at(y), y, d > 0 ? .62 + t * .4 : PI - .62 - t * .4, k * min(23 - i % 3 * 2, 8 + (high - y) / 2.4), 3.8 * k * min(1, .5 + (high - y) / 30), d * (.9 - t * .3), v, E(1, row ? 'leaf' : 'leaf-')); }
    } else if (kind === 'ambulia') for (const { i, row, high, at, foot_ } of bush(pickN(1, 12, 17), 11 * k, .7)) {
      for (let y = 0; y < high; y += .7) dot(at(y), y, E(1, 'leaf'));
      // Feathery whorls, seen from the side as flat stars.
      for (let y = foot_; y <= high; y += 5.6 * k) { const t = y / high, len = k * min(11, 3.5 + (high - y) / 2.6), y0 = at(y); for (let q = 0; q < 9; q++) { const a = q / 8 * PI, x1 = y0 + cos(a) * len, y1 = y + (sin(a) * .5 - .1) * len + 1; line(g, cx + y0, ground - y, cx + x1, ground - y1, E(row ? 2 : 1, t > .84 ? 'mint' : row === 0 ? q % 2 ? 'leaf' : 'mist' : q % 3 === 1 ? 'leaf' : row > 1 && q % 2 ? 'mint' : 'green') | FREE); dot(x1, y1, E(2, t > .84 ? 'mint+' : row ? 'mint' : 'green')); } }
    } else if (kind === 'giantval') {
      const n = round(pickN(1, 20, 28) * z ** .5), half = (wide * z / 2 - 16) * spread, stream = shape % 2 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const u = (i * .618 + R(3)) % 1 * 2 - 1, row = floor(i * 3 / n), high = tall * (.35 + .65 * crown(u)) * [1, .84, .62][row] * (.86 + .14 * R(i + 50)), fat = (1.6 + R(i + 60) * 1.1) * k, own = shape > 3 ? u < 0 ? -1 : 1 : stream;
        const v = [E(1, 'leaf'), E(i % 3 ? 2 : 1, 'green'), E(2, i % 2 ? 'mint' : 'green')][row], rim = E(1, row ? 'leaf' : 'leaf-');
        for (let y = 0; y < high; y += .6) { const t = y / high, x = clamp(u * half * (.7 + .3 * t) + sway(y) * 1.4 + sin(y / 31 + i) * 2.5 * t + own * max(0, t - .72) ** 2 * 260 * k * R(i + 70), -wide * z / 2 - 6, wide * z / 2 + 6), w = fat * (t > .9 ? (1 - t) * 10 : 1); for (let q = -w; q <= w; q += .7) dot(x + q, y, v); dot(x + w, y, rim); }
      }
    } else if (kind === 'bacopa') for (const { i, row, high, at, foot_ } of bush(pickN(1, 12, 16), 10 * k, .72)) {
      for (let y = 0; y < high; y += .6) { dot(at(y), y, E(1, 'brown')); dot(at(y) + 1, y, E(1, 'olive')); }
      for (let y = foot_, n = i; y < high; y += (6.2 + i % 2) * k, n++) { const t = y / high, side = n % 2, v = E(row ? 2 : 1, t > .9 ? 'yellow' : t > .76 ? 'gold+' : row === 0 ? 'olive' : (i + (t > .45)) % 3 ? 'green' : 'mint'); for (const d of [-1, 1]) blade(at(y), y, d > 0 ? .55 : PI - .55, k * (side ? 9.5 : 6), k * (side ? 3.1 : 3.4) * min(1, .6 + (high - y) / 20), d * .25, v, E(1, t > .76 ? 'gold-' : row ? 'leaf' : 'olive-')); }
      if (grow === 1 && row === 1 && i % 3 === 0) { const y = high + 2, x = at(high); for (const [a, b] of [[0, 2], [2, 0], [-2, 0], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0]]) dot(x + a, y + b, E(2, 'blue+')); dot(x, y, E(1, 'gold')); }
    } else if (kind === 'jungle') {
      // Several big sword plants grown together: leaves on long stalks, the outer ones bend over.
      const hearts = shape === 3 ? [[0, 1]] : shape % 2 ? [[-.42, .84], [.4, 1]] : shape === 0 ? [[-.5, .76], [.5, .72], [0, 1]] : shape === 2 ? [[-.4, 1], [.45, .66]] : [[.5, .9], [-.55, .62], [0, .74]];
      for (const [h, [where, big]] of hearts.entries()) {
        const n = 5 + floor(grow * (hearts.length > 1 ? 8 : 15)), x0 = where * wide * z * .27 * spread;
        for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, out = (n - 1 - i) / n, len = tall * big * (1.06 - out * .42) * (.84 + R(i + h * 40 + 50) * .2), a = PI / 2 - d * (out * .74 + .05) + wave * .035, part = len * .2, x1 = x0 + d * out * 3 + cos(a) * part, y1 = sin(a) * part, v = i < n * .4 ? E(1, h % 2 ? 'leaf' : 'green') : E(2, (i + h) % 3 ? 'green' : 'mint'); line(g, cx + x0 + d * out * 3, ground, cx + x1, ground - y1, E(1, 'leaf')); blade(x1, y1, a, len * .82, (2 + grow * 4.6) * k * (.75 + big * .25), d * out * 1.35, v, E(1, i < n * .4 ? 'leaf-' : 'leaf')); }
      }
    } else if (kind === 'bolbitis') {
      // A dark fern that holds on to a piece of wood.
      const half = wide * z * .27, top = x => (5 + 3 * sin(x / 17 + shape) + 2.5 * (1 - (x / half) ** 2)) * k;
      const n = 5 + floor(grow * pickN(1, 7, 12));
      for (let i = 0; i < n; i++) {
        const u = (i * .618 + R(3)) % 1 * 2 - 1, row = i < n / 2 ? 0 : 1, len = (tall - 8 * k) * (.45 + .62 * crown(u)) * (row ? .82 : 1) * (1 - abs(u) * .24) * (i > n * .8 ? .6 : 1), a0 = PI / 2 - u * .75 + wave * .03, bend = u * .8, v = E(row && i % 2 ? 2 : 1, row ? i % 2 ? 'green' : 'leaf' : 'dusk');
        let x = u * half * .8, y = top(u * half * .8) - 2 - (i > n * .8 ? 3 * k : 0), next = len * .1;
        for (let s = 0; s < len; s += .6) { const t = s / len, a = a0 - bend * t; x += cos(a) * .6; y += sin(a) * .6; dot(x, y, E(1, 'leaf-')); if (s > next) { next += 4.6 * k; for (const d of [-1, 1]) blade(x, y, a + d * 1.05, len * .3 * sin(PI * (t * .82 + .14)), 1.7 * k, d * .35, v, E(1, row ? 'leaf-' : 'leaf')); } }
      }
      for (let x = -half; x <= half; x++) for (let y = 0; y <= top(x) * (1 - abs(x / half) ** 6); y++) dot(x, y, both(floor(cx + x), floor(ground - y), clamp(.75 - y / top(x) * .7 + (sin(y * 1.6 + x * .08) > .8 ? .25 : 0), 0, .95), 'tan', 'bark'));
    } else if (kind === 'bamboo') for (const { i, u, row, high, at } of bush(pickN(1, 9, 13), 17 * k, .85)) {
      const fat = (1.8 + R(i + 90) * .7) * k, gap = (13 + R(i + 95) * 5) * k, light = row === 1 ? 'mint' : 'green', tip = [];
      for (let y = 0; y < high * .9; y += .6) { const node = (y + i * 5) % gap; for (let q = -fat; q <= fat; q += .7) dot(at(y) + q, y, node < 1 ? E(1, 'leaf-') : node < 2 ? E(2, 'mint+') : q > fat - 1 ? E(1, 'leaf') : q < -fat + 1.1 ? E(2, `${light}+`) : E(2, row ? light : 'green')); if (node < .6 && y > high * .3 && mix(i * 91 + floor(y)) < .5) tip.push(y); }
      for (const y of [...tip, high * .9]) { const end = y === high * .9; for (const [a, l] of end ? [[1.1, 17], [2.05, 17], [1.35, 22], [1.8, 21], [1.57, 24]] : [[mix(i + floor(y)) < .5 ? .95 : 2.2, 17]]) blade(at(y), y - 1, a + wave * .05, l * k, 2 * k, (a < 1.57 ? 1 : -1) * (end ? abs(a - 1.57) * 2.2 : .8), E(row ? 2 : 1, abs(a - 1.57) < .3 ? 'mint' : 'green'), E(1, 'leaf')); }
    } else if (kind === 'crinum') {
      // Long ribbons with crinkled edges that lean over in the current.
      const n = 5 + floor(grow * pickN(1, 8, 13)), lean = [0, .5, 0, -.25, -.5, .2][shape];
      for (let i = 0; i < n; i++) { const u = (i * .618 + R(3)) % 1 * 2 - 1, back_ = i < n / 2, len = tall * (back_ ? 1.16 : .86) * (.7 + .4 * crown(u)), turn = u * 1.75 + lean + (R(i + 60) - .5) * .3; blade(u * 7 * z, 0, PI / 2 - u * .32 + wave * .025, min(len, tall * 1.12) * (1 - abs(u + lean * .4) * .3), 2.6 * k, turn, E(back_ ? 1 : 2, back_ ? 'leaf' : i % 3 ? 'green' : 'mint'), E(1, back_ ? 'leaf-' : 'leaf'), .42); }
    } else if (kind === 'hornwort') for (const { i, u, row, high, at, foot_ } of bush(pickN(1, 11, 16), 14 * k, .85)) {
      // The stems reach for the light and trail along with the current at the top.
      const way = shape % 3 === 0 ? u < 0 ? -1 : 1 : shape % 2 ? 1 : -1, x = y => at(y) + way * max(0, y / high - .7) ** 2 * 150 * k * R(i + 70) + sin(y / 19 + i) * 2;
      for (let y = 0; y < high; y += .7) dot(x(y), y, E(1, 'leaf-'));
      for (let y = foot_, n = 0; y <= high; y += 3.7 * k, n++) { const len = k * min(9.5, 2.5 + (high - y) / 4), X = x(y), t = y / high; for (const d of [-1, 1]) for (const a of [.1, .62, 1.1]) line(g, cx + X, ground - y, cx + X + d * cos(a) * len, ground - y - sin(a) * len, E(row && a > .5 ? 2 : 1, t > .88 ? 'mint' : row === 0 ? a < .5 ? 'dusk' : 'mist' : a < .5 ? 'leaf' : row > 1 && n % 2 ? 'mint' : 'green') | FREE); }
    } else if (kind === 'mosswall') {
      // Soft tufts that hang over each other like shingles.
      const half = (wide * z / 2 - 8) * spread, step = 6.5 * k, top = x => tall * .94 * (.12 + .8 * crown(x / half) + .08 * abs(sin(x / (11 * k) + shape))) * (1 - abs(x / half) ** 8), puff = (x, y) => abs(sin(x / (15 * k) + sin(y / (21 * k) + shape) * 1.1)) * .6 + abs(sin(y / (13 * k) + sin(x / (24 * k)) * 1.6)) * .4;
      for (let y = 0, r = 0; y < tall; y += step * .8, r++) for (let x = -half + (r % 2) * step * .5; x <= half; x += step) {
        const m = mix(round(x) * 71 + r * 131 + shape), h = top(x + m * 3); if (y > h - 2) continue;
        const lit = clamp((y - h) / (26 * k) + 1, 0, 1) * .3 + puff(x, y) * .62 + m * .16, len = (7 + m * 6) * k;
        for (let q = -3; q <= 3; q++) { const a = -PI / 2 + q * .42, l = len * (1 - abs(q) * .13); line(g, cx + x, ground - y - 4, cx + x + cos(a) * l + wave * .5, ground - max(0, y + 4 + sin(a) * l), E(lit > .55 && q % 2 ? 2 : 1, q === -3 || q === 2 ? lit > .55 ? 'leaf' : 'leaf-' : lit > .75 ? 'mint' : lit > .42 ? 'green' : 'leaf') | FREE); }
        for (let q = -2; q <= 2; q++) dot(x + q * k, y + 4 + (abs(q) < 2 ? 1 : 0), E(lit > .42 ? 2 : 1, lit > .75 ? 'mint+' : lit > .42 ? 'mint' : 'green') | FREE);
      }
    } else if (kind === 'carpet') {
      // Round leaves in low cushions.
      const half = wide * z / 2 * spread, n = round(half * 1.5), hump = x => (.35 + .65 * abs(sin(x / (17 + shape * 2) / z + shape * 1.3)) * (.6 + .4 * crown(x / half))) * (1 - abs(x / half) ** 5) * tall;
      for (let x = -half; x <= half; x++) for (let y = 0; y < hump(x) * .75; y++) dot(x, y, both(floor(x + 999), floor(y + 99), .35 + (1 - y / tall) * .4, 'green', 'leaf'));
      for (let i = 0; i < n * 2; i++) { const x = (R(i + 300) * 2 - 1) * half * .97, y = hump(x) * (.15 + .85 * (i / n / 2)), v = E(2, i % 3 ? i % 3 > 1 ? 'mint' : 'green' : 'mint+'); dot(x, y, v); dot(x + 1, y, v); dot(x, y + 1, v); dot(x + 1, y + 1, v); if (z > 1.2) { dot(x + 2, y, v); dot(x + 2, y + 1, v); } dot(x, y - 1, E(1, 'leaf')); dot(x + 1, y - 1, E(1, 'leaf')); }
    } else if (kind === 'sag') {
      const half = (wide * z / 2 - 8) * spread, n = round(half * .85 / k * (.8 + R(1) * .4));
      for (let i = 0; i < n; i++) { const u = (i * .618 + R(3)) % 1 * 2 - 1, tuft = round(u * 5) / 5, front = i > n / 2, high = tall * (.45 + .55 * crown(u)) * (front ? .7 : 1) * (.75 + R(i + 50) * .25), way = (u - tuft) * 5 + (R(i + 90) - .5) * .5; blade(u * half, 0, PI / 2 - way * .5 + wave * .05, high * 1.05, 1.1 * k, way * .9, E(front ? 2 : 1, front ? i % 3 ? 'green' : 'mint' : 'leaf'), E(1, front ? 'leaf' : 'leaf-')); }
    } else if (kind === 'grass') {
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
    } else if (kind === 'lace') { // only the veins of the leaf are there, with open windows between them, so the water shows through
      const n = 4 + floor(grow * pickN(1, 5, 8));
      for (let i = 0; i < n; i++) {
        const d = i % 2 ? 1 : -1, out = (n - i) / n, len = tall * (1.12 - out * .1) * (.84 + R(i + 50) * .26), fat = (3 + grow * 5) * k * (.8 + R(i + 80) * .35), v = i % 4 === 3 ? 'olive' : i % 3 ? 'leaf' : 'green', bare_ = .3, cells = max(5, round(len * .7 / (4.4 * k)));
        let px = d * out * 3, py = 0; const a0 = PI / 2 - d * out * (.34 + R(i + 60) * .3), droop = d * out * 1.1;
        for (let s = 0; s <= len; s += .4) {
          const t = s / len, a = a0 - droop * t, ca = cos(a), sa = sin(a); px += ca * .4; py += sa * .4; dot(px, py, E(1, v)); if (t < bare_) { continue; }
          const u = (t - bare_) / (1 - bare_), w = fat * sin(PI * min(1, u * .96 + .04) ** .7) ** .75, rung = u * cells % 1 < .3; if (w < .8) continue;
          for (let q = -w; q <= w; q += .5) if (rung || w - abs(q) < .8 || abs(abs(q) - w * .5) < .42) dot(px - sa * q, py + ca * q, E(w - abs(q) < .8 ? 1 : 2, v));
        }
      }
      if (grow === 1 && shape % 2) { const at = stalk(0, tall * 1.04, .12, E(1, 'olive')); for (const d of [-1, 1]) for (let y = 0; y < 9; y++) dot(at(tall * 1.04) + d * (1 + y * .5), tall * 1.04 + y, E(2, y % 2 ? 'white' : 'lilac')); }
    } else if (kind === 'penny') for (const { x, high, lean, i } of stems(pickN(1, 5, 8), 11, .45)) { // round leaves with a notch, one at a time, on a stem that wanders
      const at = y => x + lean * y * 1.4 + sway(y) + sin(y / 13 + i * 2) * 3; for (let y = 0; y < high; y += .6) dot(at(y), y, E(1, 'olive'));
      for (let y = 5 + i % 3 * 3, n = i; y < high + 3; y += 9.5 * k, n++) { const d = n % 2 ? 1 : -1, t = y / high, r = k * min(6.6, 3.4 + (high - y) / 9), X = at(y) + d * (r + 2.5), Y = y + 3.5; line(g, cx + at(y), ground - y, cx + X, ground - Y, E(1, 'olive')); const v = E(i % 3 ? 2 : 1, t > .8 ? 'mint' : i % 2 ? 'green' : 'leaf+');
        for (let a = -r; a <= r; a++) for (let b = -r * .8; b <= r * .8; b++) { const q = hypot(a / r, b / (r * .8)), an = atan2(b, a * -d); if (q <= 1 - .1 * max(0, cos(an * 7)) && !(abs(an) < .32 && q > .3)) dot(X + a, Y + b, q > .82 && b < 0 ? darker(v) : q > .25 && abs(sin(an * 3.5)) < .16 ? darker(v) - (v & 1 ? 0 : 1) : v); } }
    } else if (kind === 'banana') { // a bunch of thick roots like bananas, and small lily leaves
      const n = pickN(1, 5, 8);
      for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, high = tall * (.4 + R(i + 50) * .6), at = stalk(u * 3, high, u * .3, E(1, 'olive')), r = (4.5 + grow * 5.5) * k * (.8 + R(i + 60) * .35), X = at(high), v = E(2, R(i + 70) < .35 ? 'peach' : i % 2 ? 'green' : 'mint');
        for (let a = -r; a <= r; a++) for (let b = -r * .62; b <= r * .62; b++) { const q = hypot(a / r, b / (r * .62)); if (q <= 1 && !(b < 0 && abs(a) < -b * .45)) dot(X + a, high + b, q > .8 && b < 0 ? darker(v) : abs(a) < .6 || abs(abs(a) - b * .9 - 1) < .5 ? darker(v) - 1 : v); } }
      for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1, len = (13 + (1 - abs(u)) * 4) * k; for (let s = 0; s <= len; s += .5) { const t = s / len, a = -.5 * PI + u * 1.25 + u * t * .9, w = 2.3 * k * sin(PI * min(1, t * .8 + .2)) ** .7; const X = u * 4 * k + cos(a) * s * .8, Y = 13 * k + sin(a) * s * .75; for (let q = -w; q <= w; q += .7) dot(X + q, max(0, Y), E(q < -w * .3 ? 2 : 1, i % 2 ? 'olive' : 'green')); } }
    } else if (kind === 'moneywort') for (const { x, high, lean, i } of stems(pickN(1, 6, 9), 9, .55)) { // straight stems with small thick leaves in pairs
      const at = stalk(x, high, lean * .6, E(1, 'olive')); for (let y = 4 + i % 2 * 2, n = i; y < high + 2; y += 5.4 * k, n++) { const t = y / high, v = E(i % 3 ? 2 : 1, t > .84 ? 'mint+' : i % 2 ? 'mint' : 'green'); for (const d of [-1, 1]) blade(at(y), y, d > 0 ? .62 : PI - .62, k * (n % 2 ? 7 : 4.6) * min(1, .55 + (high - y) / 22), 2 * k, d * .1, v, darker(v)); }
      if (grow === 1 && i === 1) { const y = high + 3, X = at(high); for (const [a, b] of [[0, 2], [2, 0], [-2, 0], [0, -1], [1, 1], [-1, 1], [1, 0], [-1, 0]]) dot(X + a, y + b, E(2, 'white')); dot(X, y, E(1, 'lilac')); }
    } else if (kind === 'anubias' || kind.startsWith('anu')) {
      const A = { anubias: null, anupetite: { n: [9, 14], len: 8.5, fat: 3.4, v: ['green', 'leaf+'] }, anugold: { n: [6, 9], len: 14, fat: 5, v: ['yellow', 'mint'], rim: 'gold' }, anucoffee: { n: [6, 9], len: 19, fat: 7.4, v: ['leaf', 'leaf', 'brown'], ribs: true, stem: 'wine' }, anupinto: { n: [5, 8], len: 15, fat: 5.6, v: ['green', 'mint'], white: true }, anubarteri: { n: [6, 9], len: 32, fat: 11, v: ['green', 'leaf'], arrow: true } }[kind];
      const n = pickN(1, 5, 8);
      for (let x = -wide * z * .3; x <= wide * z * .3; x += .6) for (let q = 0; q < 3; q++) dot(x, q + sin(x / 9) * 1.2, E(1, 'bark'));
      for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * wide * z * .55, high = tall * (.35 + R(i + 50) * .5), d = R(i + 60) < .5 ? -1 : 1, at = stalk(u, high, d * .15, dark); if (A) continue; leaf(at(high), high, d > 0 ? .35 : PI - .35, 15 * k * (.5 + grow * .5), 5.4 * k * (.5 + grow * .5), d * .5, E(2, i % 3 ? 'green' : 'leaf+')); }
      if (A) { const m = pickN(1, ...A.n), size_ = k * (.5 + grow * .5);
        for (let i = 0; i < m; i++) { const u = (i / (m - 1) - .5) * wide * z * .6, high = tall * (.3 + .62 * ((i * .618 + R(4)) % 1)), d = i % 2 ? -1 : 1, name = A.v[i % A.v.length], v = E(2, name), rim = E(1, A.rim ?? `${name}-`.replace('+-', '')), at = stalk(u, high, d * .12, E(1, A.stem ?? 'leaf')), X = at(high), len = A.len * size_, fat = A.fat * size_, a0 = d > 0 ? .5 : PI - .5;
          let px = X, py = high; for (let s = 0; s <= len; s += .45) { const t = s / len, a = a0 - d * .75 * t, ca = cos(a), sa = sin(a), w = fat * (A.arrow ? min(1, .45 + t * 3.2) * (1 - t ** 2.4) ** .85 : sin(PI * min(1, t * .95 + .05) ** .72) ** .75); px += ca * .45; py += sa * .45;
            for (let q = -w; q <= w; q += .5) { const e = w - abs(q) < .7, vein = abs(q) < .45, rib = A.ribs && (t * 7 + abs(q) / fat * .8) % 1 < .24, c_ = e || vein || rib ? rim : A.white && cloudy(px, py + q, i) > .56 ? E(2, 'white') : q * d > w * .25 ? E(2, `${name}+`.replace('++', '+')) : v; dot(px - sa * q, py + ca * q, c_); } } } }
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
      // Sizes are real ones at the 10 dots per cm of the fish (theaquariumadviser.com, portlandaquarium.net, gensou.sg, aqua-fish.net): duckweed under half a cm, a pair of salvinia leaves 2 to 3,
      // red root floater 3, a rosette of frogbit 4 to 5 with leaves of 2 to 3, and water lettuce 8 cm here (5 to 20 in tanks).
      const span = wide * z * (.35 + .65 * grow), each_ = { duck: 5, salvinia: 19, frogbit: 40, redroot: 25, lettuce: 74 }[kind] * (kind === 'duck' ? 1 : k), n = max(1, round(span / each_));
      for (let i = 0; i < n; i++) {
        const x = (n > 1 ? i / (n - 1) - .5 : 0) * (span - each_ * .6) + (R(i + 50) - .5) * each_ * .3, long = tall * (.6 + R(i + 60) * .4), up = R(i + 70) < .3 ? 1 : 0;
        if (kind === 'duck') { if (i % 2) root(x, long, E(5, 'green')); pad(x, up, 2.8, 1.4, E(2, R(i + 80) < .4 ? 'mint' : 'green')); pad(x + 3, 0, 2, 1, E(2, i % 3 ? 'green' : 'mint')); }
        else if (kind === 'salvinia') { for (const q of [-4, -2, 0, 2, 4]) root(x + q, long * (1 - abs(q) * .08), E(5, 'brown')); for (const d of [-1, 1]) leaf(x, 1, d > 0 ? .42 : PI - .42, 12 * k, 3.1 * k, d * .42, E(2, (i + (d > 0)) % 3 ? 'green' : 'mint'), false); }
        else if (kind === 'frogbit') { // One main root of up to 30 cm and finer ones of about 10 (weeds.dpi.nsw.gov.au): they hang through the tank like a curtain (owner). Every rosette has its own length.
          const deep = tall * (i % 3 === 1 ? .32 + R(i + 61) * .25 : .62 + R(i + 60) * .38); for (const [q, part_] of [[-3, .3], [3, .36], [-2, .5], [2, .44], [-1, .68], [1, .8], [0, 1]]) brush(x + q * 2.4, deep * part_ * (.8 + R(i * 9 + q + 80) * .2), q / 3, i * 9 + q + 100);
          for (const d of [-1, 1]) { pad(x + d * 13 * k, 1, 11 * k, 2.8 * k, E(2, d > 0 ? 'green' : 'mint')); pad(x + d * 5 * k, 4 * k, 8 * k, 2.4 * k, E(2, d > 0 ? 'mint' : 'green')); } if (grow === 1 && i === 0) flower(x, 9, 'cream'); }
        else if (kind === 'redroot') { for (let q = -2; q <= 2; q++) root(x + q * 1.8, long * (1 - abs(q) * .1), E(5, 'red')); for (const [d, y, name] of [[-1, 1, 'rose'], [1, 1, 'red'], [-.35, 3, 'peach'], [.4, 4, 'rose']]) pad(x + d * 8 * k, y, 6.5 * k, 2.5 * k, E(abs(d) === 1 ? 1 : 2, name)); }
        else { // a head of thick, ribbed leaves: the outer ones lie on the water, the inner ones stand up
          const m = k * (.45 + grow * .55); for (let q = -7; q <= 7; q++) root(x + q * 2.1, long * (1 - abs(q) * .07), E(5, 'shade'));
          for (const [a, len, fat, name] of [[2.98, 35, 5.4, 'green'], [.16, 35, 5.4, 'green'], [2.62, 32, 6, 'green+'], [.52, 32, 6, 'green+'], [2.2, 26, 6, 'mint'], [.94, 26, 6, 'mint'], [1.78, 21, 5.4, 'mint+'], [1.32, 21, 5.4, 'mint+']]) leaf(x, 0, a, len * m, fat * m, (a > 1.57 ? -.22 : .22) * -1, E(2, name), true, .06);
        }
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
  // Each square of the piece only looks at the limbs that pass through it.
  const near = new Map(), B = 5; for (const s of segs) for (let i = floor((min(s[0], s[2]) - s[4]) / B); i <= floor((max(s[0], s[2]) + s[4]) / B); i++) for (let j = floor((min(s[1], s[3]) - s[4]) / B); j <= floor((max(s[1], s[3]) + s[4]) / B); j++) { const key = i * 4096 + j; if (near.has(key)) near.get(key).push(s); else near.set(key, [s]); }
  return [x1 - x0, -y0, (px, py) => {
    const x = px + x0, y = py + y0, close = near.get(floor(x / B) * 4096 + floor(y / B));
    if (!close) return 0;
    let best = -1, along = 0;
    for (const [ax, ay, bx, by, r] of close) { const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / len, 0, 1), qx = x - ax - dx * t, qy = y - ay - dy * t, d = qx * qx + qy * qy; if (d <= r * r) { const q = .42 + (qx * .3 + qy * .5) / r * .8; if (q > best) { best = clamp(q, 0, .95); along = atan2(dy, dx); } } }
    if (best < 0) return 0;
    return grain && sin((x * -sin(along) + y * cos(along)) * 1.7 + sin((x * cos(along) + y * sin(along)) * .16) * 1.4) > .86 ? E(1, `${dark}-`) : dots(best, light, dark, best * 1.15 - .1);
  }, x0, y0];
}
// A limb that starts at (x, y), y counted up from the sand as negative numbers, and bends on its way.
const limb = (R, n, x, y, angle, len, r, bend = .8) => { const pts = [[x, y]]; let a = angle; for (let i = 0; i < 3; i++) { a += (R(n + i) - .5) * bend; x += cos(a) * len / 3; y -= sin(a) * len / 3; pts.push([x, min(-1, y)]); } return [pts, r, max(.9, r * .3)]; };
const between = (R, n, a, b) => a + R(n) * (b - a);
// A standing stone with a bright side, a dark side and a chipped top. List the small ones first: they stand in front.
const shard = (cx, half, high, lean, seed) => ({ cx, half, high, lean, seed, ridge: (mix(seed) - .5) * .7, cut: .55 + mix(seed + 1) * .25, tip: (mix(seed + 2) - .5) * .7, body: profile([[0, 1], [.35, .9 + mix(seed + 3) * .1], [.7, .66 + mix(seed + 4) * .16], [.92, .3], [1, .1]]) });
const shards = (list, light, mid, dark) => { const x0 = min(...list.map(s => min(s.cx - s.half, s.cx - s.half * .7 + s.lean * s.high))) - 3, x1 = max(...list.map(s => max(s.cx + s.half, s.cx + s.half * .7 + s.lean * s.high))) + 3, h = max(...list.map(s => s.high)) + 2; return [x1 - x0, h, (px, py) => {
  const x = px + x0, up = h - py;
  for (const s of list) {
    const t = up / s.high; if (t > 1) continue;
    const u = (x - s.cx - s.lean * up) / s.half - s.tip * t * .4, w = s.body(t) + (sin(up * .5 + s.seed) + sin(up * .19 + s.seed * 2) * 1.6) * .022; if (abs(u) > w) continue;
    const fold = s.ridge * (1 - t * .5) + sin(up * .11 + s.seed) * .09, face = u / w - fold, chip = t > s.cut + face * .3, crack = sin(up * .42 + x * (face > 0 ? .3 : -.16) + sin(x * .13 + s.seed) * 1.4 + s.seed);
    if (abs(face) < .035 && t < s.cut) return E(2, `${light}+`);
    if (crack > .985 && mix(floor(up / 15) * 7 + floor(x / 13) + s.seed) < .6) return E(1, `${dark}-`);
    const d = clamp((face > 0 ? .5 + face * .25 : .1 + (face + 1) * .16) - (chip ? .22 : 0) + (1 - t) ** 3 * .28, 0, .95);
    return d > .5 ? dots((d - .5) * 1.9, mid, dark, d) : dots(d * 1.9, light, mid, d - .08);
  }
  return 0;
}]; };
// Puts cushions of moss on a piece of wood. A cushion is [x, y, radius to the side, radius up]; earlier ones lie in front, and a pad is a group of them.
const cushions = ([w, h, f, x0, y0], pads) => { const list = pads.flat(), X = min(x0, ...list.map(c => c[0] - c[2])) - 2, Y = min(y0, ...list.map(c => c[1] - c[3])) - 2, boxes = pads.map(p => [min(...p.map(c => c[0] - c[2] * 1.15)), max(...p.map(c => c[0] + c[2] * 1.15)), min(...p.map(c => c[1] - c[3] * 1.15)), max(...p.map(c => c[1] + c[3] * 1.15)), p]); return [max(x0 + w, ...list.map(c => c[0] + c[2])) + 2 - X, -Y, (px, py) => {
  const x = px + X, y = py + Y;
  for (const [l, r_, t, b_, pad] of boxes) if (x >= l && x <= r_ && y >= t && y <= b_) for (const [a, b, rx, ry] of pad) { const u = (x - a) / rx, v = (y - b) / ry, r = u * u + v * v; if (r < 1.2 && r <= 1 + sin(x * .9 + a) * .07 + sin(y * 1.1 + x * .5) * .07) { const d = .42 + u * .22 + v * .5; return r > .8 && v > .25 ? E(1, 'leaf-') : d < .18 ? E(2, 'mint') : dots(clamp((d - .1) * 1.15, 0, .95), 'green', 'leaf', d); } }
  return f(x - x0, y - y0);
}]; };
const foliage = (R, n, x, y, wide, high) => Array.from({ length: 6 }, (_, i) => { const u = i < 2 ? i - .5 : (i - 3.5) / 1.5, big = 1 - abs(u) * .4; return [x + u * wide * .62 + (R(n + i) - .5) * 4, y - (i < 2 ? high * .35 : 0) + (R(n + i + 9) - .5) * 4, wide * .42 * big, high * .62 * big]; }).reverse();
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
  arch: R => { const w = between(R, 1, 26, 38), h = between(R, 2, 44, 62), hx = 44 + (R(3) - .5) * 18, hw = between(R, 4, 11, 18), hh = between(R, 5, 18, 34), side = R(6) < .5 ? -1 : 1, two = R(7) > .55; return [104, 64, (x, y) => { const d = max(lump(x, y, 46, 63, w, h, .06), lump(x, y, 46 + side * 24, 63, 24, h * between(R, 8, .45, .75), .07)), hole = q => min(hypot((x - hx) / (hw + q), (63 - y) / (hh + q)), two ? hypot((x - hx - side * 27) / (7 + q), (63 - y) / (14 + q)) : 9) < 1 + sin(y * .4) * .03; return d < 0 || hole(0) ? 0 : dots(d + (hole(6) ? .25 : 0), 'stone', 'slate', d + (hole(6) ? .35 : 0) - .15); }]; },
  wood: R => { const lay = between(R, 1, 34, 52), limbs = [[[[-lay, -6], [-lay * .4, -9 - R(2) * 6], [lay * .4, -8], [lay, -5]], between(R, 3, 8, 11), 5]]; const n = 1 + floor(R(4) * 4); for (let i = 0; i < n; i++) limbs.push(limb(R, 10 + i * 5, lerp(-lay * .7, lay * .7, (i + .5) / n), -10, between(R, 50 + i, .8, 2.4), between(R, 60 + i, 24, 54), between(R, 70 + i, 3.5, 6))); return wood(limbs, 'tan', 'bark', true); },
  spider: R => { const n = 6 + floor(R(1) * 5), limbs = []; for (let i = 0; i < n; i++) { const a = .12 + i / (n - 1) * 2.9, len = between(R, 60 + i, 40, 72) * (.7 + sin(a) * .35); const l = limb(R, 10 + i * 4, (i - n / 2) * -1.6, -3, a, len, between(R, 80 + i, 3.4, 5.2), 1.1); limbs.push(l); if (R(90 + i) > .4) limbs.push(limb(R, 120 + i * 4, ...l[0][2], a + (R(100 + i) - .5) * 2, len * .42, 2.2, 1)); } return wood(limbs, 'cream', 'brown', false); },
  manzanita: R => { const limbs = []; const go = (x, y, a, len, r, depth, n) => { const l = limb(R, n, x, y, a, len, r, .6); l[2] = max(.9, r * .55); limbs.push(l); if (!depth) return; const [ex, ey] = l[0][3], kids = depth > 1 && R(n + 7) > .6 ? 3 : 2; for (let i = 0; i < kids; i++) go(ex, ey, a + (i - (kids - 1) / 2) * between(R, n + 8, .7, 1.1) + (R(n + 9 + i) - .5) * .4, len * between(R, n + 12, .6, .85), r * .6, depth - 1, n * 3 + i * 17 + 5); }; go(0, 0, between(R, 1, 1.2, 1.95), between(R, 2, 26, 38), between(R, 3, 4.4, 5.8), 2, 11); if (R(4) > .5) go(4, 0, between(R, 5, .5, 1), 30, 3.6, 1, 71); return wood(limbs, 'peach', 'brown', false); },
  // Cactus wood is full of oval holes.
  log: R => { const w = between(R, 1, 66, 124), rad = between(R, 2, 12, 20), gap = between(R, 3, 14, 20), h = rad * 2 + 5, oy = rad + 3, ox = w - 11; return [w, h, (x, y) => { const end = hypot((x - ox) / (rad * .5), (y - oy) / rad); if (end < 1) return end < .72 ? E(1, 'coal') : dots(.2, 'cream', 'tan'); if (x > ox || x < 4 + abs(y - oy) * .18 || abs(y - oy) > rad + sin(x * .13) * 1.2) return 0; const hole = hypot((x % gap - gap / 2) / (gap * .3), ((y + (floor(x / gap) & 1) * rad * .55) % (rad * 1.1) - rad * .55) / 2.8); return hole < 1 ? E(1, 'bark-') : hole < 1.4 ? E(1, 'bark') : dots(.2 + (y - 4) / h, 'tan', 'brown'); }]; },
  // Mangrove roots: a few old feet up high, each on many legs that arch down to the sand.
  roots: R => {
    const n = 2 + floor(R(1) * 2), wide = between(R, 2, 34, 52), main = floor(R(3) * n), limbs = [];
    for (let i = 0; i < n; i++) {
      const X = (i - (n - 1) / 2) * wide * 1.15 + (R(i + 5) - .5) * 14, high = i === main ? between(R, 4, 104, 128) : between(R, i + 8, 58, 98), lean = (R(i + 12) - .5) * 34, legs = 6 + floor(R(i + 16) * 3), thick = high / 15;
      limbs.push([[[X, -high * .62], [X + lean * .3, -high * .95], [X + lean, -high * 1.22]], thick, thick * .5]); for (const d of [-1, 1]) limbs.push(limb(R, 500 + i * 9 + d, X + lean, -high * 1.2, PI / 2 + d * between(R, 520 + i * 3 + d, .25, .8), high * between(R, 540 + i * 3 + d, .22, .5), thick * .5, .9));
      for (let k = 0; k < legs; k++) { const u = k / (legs - 1) * 2 - 1, id = 30 + i * 20 + k, far = u * wide * between(R, id, .75, 1.25), y = -high * between(R, id + 60, .56, .92), r = between(R, id + 120, 2, 4.4) * (high / 110) ** .5, pts = [[X + lean * .12, y], [X + far * .42, y * between(R, id + 180, .84, 1.02)], [X + far * .82 + (R(id + 240) - .5) * 5, y * .46], [X + far + (R(id + 300) - .5) * 8, -1]]; limbs.push([pts, r, max(1.1, r * .5)]); if (R(id + 360) > .55) limbs.push([[pts[2], [pts[2][0] + u * 7, y * .24], [pts[3][0] + (u < 0 ? -1 : 1) * between(R, id + 420, 8, 18), -1]], r * .55, .9]); }
    }
    return wood(limbs, 'tan', 'bark', true);
  },
  // A driftwood tree with a crown of moss.
  bonsai: R => {
    const s = R(1) < .5 ? -1 : 1, h = between(R, 2, 78, 112), bend = between(R, 3, 8, 24), mid = [-s * bend * .7, -h * .62], tip = [s * bend * .5, -h], limbs = [[[[0, 0], [s * bend, -h * .3], mid, tip], between(R, 4, 9, 13), 4]], pads = [foliage(R, 200, tip[0], tip[1] - 6, between(R, 5, 26, 38), 17)];
    for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1; limbs.push([[[d * 3, -10], [d * between(R, i + 10, 12, 20), -between(R, i + 20, 4, 9)], [d * between(R, i + 30, 24, 46), -1]], 5, 1.4]); }
    const n = 2 + floor(R(6) * 3); for (let i = 0; i < n; i++) { const d = (i % 2 ? 1 : -1) * s, y = -h * lerp(.5, .82, i / n), x0 = i % 2 ? mid[0] * .7 : mid[0], end = [x0 + d * between(R, i + 40, 30, 52), y - between(R, i + 50, 4, 20)]; limbs.push([[[x0, y], [x0 + d * 16, y - 9], end], 4.4, 1.8]); pads.push(foliage(R, 220 + i * 20, end[0], end[1] - 4, between(R, i + 60, 18, 28), 12)); }
    return cushions(wood(limbs, 'tan', 'bark', true), pads.reverse());
  },
  // The broken foot of an old tree, with roots all around.
  stump: R => {
    const h = between(R, 1, 52, 92), r = between(R, 2, 13, 19), lean = (R(3) - .5) * 26, limbs = [[[[0, 0], [lean * .4, -h * .5], [lean, -h * .82]], r, r * .72]], n = 3 + floor(R(4) * 3);
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; limbs.push([[[lean * .8 + u * r * .5, -h * .7], [lean + u * r * .7, -h * between(R, i + 10, .92, 1.25)]], r * .38, 1]); }
    for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, far = between(R, i + 20, 34, 78), y = between(R, i + 30, 6, 26); limbs.push([[[d * r * .5, -y], [d * (r + far * .25), -y * between(R, i + 60, .5, 1.05)], [d * (r + far * .6), -between(R, i + 40, 2, 9)], [d * (r + far), -1]], between(R, i + 50, 4.5, 8), 1.3]); }
    const [w, H, f, x0, y0] = wood(limbs, 'brown+', 'bark', true), hole = R(5) > .4, hx = (R(6) - .5) * 10, hy = -h * .34;
    return [w, H, (x, y) => { const q = hypot((x + x0 - hx - lean * .3) / (r * .42), (y + y0 - hy) / (r * .72)); return hole && q < 1.35 && f(x, y) ? q < 1 ? E(1, 'coal') : E(1, 'bark-') : f(x, y); }];
  },
  span: R => {
    const s = R(1) < .5 ? -1 : 1, w = between(R, 2, 76, 104), h = between(R, 3, 62, 104), top = (R(4) - .5) * w * .7, main = [[-w * s, -1], [-w * .78 * s, -h * .55], [top - w * .2 * s, -h * .96], [top + w * .3 * s, -h * .86], [w * .84 * s, -h * .42], [w * s, -1]], limbs = [[main, between(R, 5, 8, 11), 5]], n = 3 + floor(R(6) * 4), c = curve(main, 8);
    for (let i = 0; i < n; i++) { const [x, y] = c[floor(lerp(6, 34, (i + .5) / n))]; limbs.push(limb(R, 20 + i * 5, x, y, between(R, 60 + i, .5, 2.6), between(R, 70 + i, 24, 58), between(R, 80 + i, 3, 5), .9)); }
    limbs.push([[[-w * .8 * s, -h * .4], [-w * .62 * s, -h * .2], [-w * .5 * s, -1]], 5, 3]);
    return wood(limbs, 'tan', 'brown-', true);
  },
  // One tall main stone with smaller ones at its foot.
  cliff: R => { const s = R(1) < .5 ? -1 : 1, h = between(R, 2, 118, 168), half = between(R, 3, 30, 44), lean = s * between(R, 4, .04, .2), list = [shard(0, half, h, lean, 11 + floor(R(5) * 90))], n = 2 + floor(R(6) * 3); for (let i = 0; i < n; i++) list.push(shard((i % 2 ? -1 : 1) * s * between(R, i + 10, .6, 1.25) * half, between(R, i + 20, 14, 26), h * between(R, i + 30, .16, i ? .4 : .66), lean * between(R, i + 40, .6, 2.2), 7 + i * 13 + floor(R(i + 50) * 90))); return shards(list.sort((a, b) => a.high - b.high), 'stone', 'shade', 'slate'); },
  // Many stones that all lean the same way, as if a river had shaped them.
  ridge: R => { const s = R(1) < .5 ? -1 : 1, n = 7 + floor(R(2) * 4), peak = between(R, 3, -.5, .5), lean = s * between(R, 4, .15, .5), tall = between(R, 5, 44, 70), list = Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1; return shard(u * 92 + (R(i + 10) - .5) * 14, between(R, i + 20, 15, 28), max(12, tall * (1 - abs(u - peak) * .72) * between(R, i + 30, .7, 1.05)), lean * between(R, i + 40, .7, 1.2), 3 + i * 17); }); return shards(list.sort((a, b) => a.high - b.high), 'grey+', 'grey', 'slate'); },
  poles: R => {
    const n = 4 + floor(R(1) * 5), w = n * 13 + 26, list = Array.from({ length: n }, (_, i) => ({ x: 13 + i * 13 + (R(i + 5) - .5) * 8, r: between(R, i + 15, 3.4, 5.6), h: between(R, i + 25, .38, 1) * (i === floor(R(2) * n) ? 1 : .9) * 168, lean: (R(i + 35) - .5) * .13, gap: between(R, i + 45, 24, 34), old: R(i + 55) < .45 })).sort((a, b) => a.h - b.h), h = max(...list.map(p => p.h)) + 1;
    return [w, h, (x, y) => { const up = h - y; for (const p of list) { const q = (x - p.x - p.lean * up) / p.r; if (abs(q) > 1 || up > p.h - q * 1.5) continue; const node = (up + p.x) % p.gap, [a, b] = p.old ? ['cream', 'tan'] : ['olive+', 'olive']; if (up > p.h - 3.5 - q * 1.5) return abs(q) < .55 ? E(1, 'coal') : E(2, 'cream'); return node < 1.3 ? E(1, `${b}-`) : node < 2.6 ? E(2, `${a}+`) : q > .72 ? E(1, `${b}-`) : dots(clamp(.35 + q * .5 + (node > p.gap - 4 ? .15 : 0), 0, .9), a, b, .2 + q * .5); } return 0; }];
  },
  // Wood that turned to stone, with bands of old color.
  petrified: R => {
    const n = 3 + floor(R(1) * 3), big = floor(R(2) * n), list = Array.from({ length: n }, (_, i) => ({ x: 30 + i * 21 + (R(i + 5) - .5) * 8, r: between(R, i + 10, 11, 17), h: i === big ? between(R, 3, 92, 124) : between(R, i + 15, 26, 82), lean: (R(i + 20) - .5) * .3, cut: (R(i + 25) - .5) * 1.1, seed: i * 37 })).sort((a, b) => a.h - b.h), w = n * 21 + 58, h = 128;
    return [w, h, (x, y) => { const up = h - y; for (const p of list) { const q = (x - p.x - p.lean * up) / (p.r * (1.08 - up / p.h * .16)); if (abs(q) > 1 + sin(up * .33 + p.seed) * .06) continue; const top = p.h + q * p.cut * 9 + sin(x * .9 + p.seed) * 1.5; if (up > top) continue; const band = sin(q * 5.2 + p.seed + sin(up * .06 + p.seed) * 1.3 + sin(up * .17) * .3), grain = sin(x * 1.5 - p.lean * up * 1.5 + sin(up * .08) * 1.5); if (up > top - 3) return E(2, 'cream'); if (grain > .93 && mix(floor(up / 9) + p.seed) < .7) return E(1, 'bark'); const d = clamp(.38 + q * .5, 0, .92); return band > .75 ? dots(d, 'peach', 'orange-', d) : band > .2 ? dots(d, 'cream', 'tan', d - .1) : dots(d, 'tan', 'bark', d + .05); } return 0; }];
  },
  // Rounded by the river: one or two smooth stones with soft bands and freckles.
  boulder: R => { const two = R(1) > .4, side = R(2) < .5 ? 24 : 78, list = [[between(R, 3, 46, 56), between(R, 4, 32, 42), between(R, 5, 38, 58)], ...two ? [[side, between(R, 6, 15, 24), between(R, 7, 14, 26)]] : []], seed = R(8) * 20, warm = R(9) > .5; return [104, 60, (x, y) => { const d = max(...list.map(([a, rx, ry]) => lump(x, y, a, 59, rx, ry, .015))); if (d < 0) return 0; const band = sin(x * .07 + y * .16 + seed + sin(x * .05) * 1.4); if (mix(floor(x / 1.6) * 57 + floor(y / 1.6) * 131) < .035) return E(1, 'slate'); return band > .82 ? dots(d * .8, 'white', 'stone', d - .1) : dots(d, warm ? 'cream' : 'stone', warm ? 'tan' : 'shade', d * 1.15 - .15); }]; },
  // Flat river stones piled on each other, wide ones below.
  flat: R => { const n = 4 + floor(R(1) * 3), hs = Array.from({ length: n }, (_, i) => between(R, i + 40, 10, 15)), h = hs.reduce((a, b) => a + b * .82, 5); let y0 = h; const tones = [['stone', 'shade'], ['grey', 'slate'], ['cream', 'tan'], ['silver', 'shade']], list = hs.map((t, i) => { y0 -= t * .82; return [50 + (R(i + 10) - .5) * (10 + i * 5), y0 + t * .42, between(R, i + 20, 40, 48) * (1 - i / n * .62), t * .56, ...tones[floor(R(i + 30) * 4)]]; }).reverse(); return [100, h, (x, y) => { for (const [cx, cy, rx, ry, l, d_] of list) { const u = (x - cx) / rx, v = (y - cy) / ry, e = abs(u) ** 2.6 + abs(v) ** 2.4; if (e > 1) continue; return e > .82 && v > 0 ? E(1, `${d_}-`) : v < -.55 ? E(2, `${l}+`) : dots(clamp(.32 + v * .42 + u * .16, 0, .92), l, d_, v * .5 + .15); } return 0; }]; },
  // Indian almond leaves, curled and brown.
  almond: R => { const n = 6 + floor(R(1) * 5), names_ = [['orange-', 'bark'], ['brown', 'bark'], ['tan', 'brown'], ['red-', 'bark'], ['gold-', 'brown']], list = Array.from({ length: n }, (_, i) => ({ x: between(R, i + 10, 20, 76), y: 27 - i / n * 14 - R(i + 20) * 3, a: (R(i + 30) - .5) * 1.5, l: between(R, i + 40, 15, 23), w: between(R, i + 50, 4.2, 6.6), c: names_[floor(R(i + 60) * 5)] })).reverse(); return [98, 32, (x, y) => { for (const { x: X, y: Y, a, l, w, c } of list) { const dx = x - X, dy = y - Y, u = (dx * cos(a) + dy * sin(a)) / l, v = (dy * cos(a) - dx * sin(a) + u * u * 4) / w, edge = (1 - abs(u) ** 2.2) * (u > 0 ? 1 : .8 + u * .2); if (abs(u) > 1) { if (u < -1 && u > -1.3 && abs(v) < .16) return E(1, c[1]); continue; } if (abs(v) > edge) continue; return abs(v) < .13 || abs(sin((u + abs(v) * .35) * 13)) > .97 ? E(1, `${c[1]}-`) : dots(clamp(.35 + v * .5, 0, .9), c[0], c[1], .2 + v * .4); } return 0; }]; },
  // Round seed pods with ribs, some with a hole.
  pods: R => { const n = 3 + floor(R(1) * 4), list = Array.from({ length: n }, (_, i) => ({ x: 12 + i * 66 / n + R(i + 5) * 8, r: between(R, i + 10, 7, 12), hole: R(i + 20) > .5, c: R(i + 30) > .5 ? ['brown', 'bark'] : ['tan-', 'bark'], turn: R(i + 40) * 3 })).sort((a, b) => a.r - b.r); return [92, 28, (x, y) => { for (const { x: X, r, hole, c, turn } of list) { const u = (x - X) / r, v = (y - 27 + r * .92) / (r * .95), d = hypot(u, v); if (y < 27 - r * 1.8 && abs(x - X - (27 - r * 1.8 - y) * .4) < 1 && y > 27 - r * 1.8 - 5) return E(1, 'bark-'); if (d > 1) continue; const h = hypot((u - .25) / .42, (v + .1) / .5); if (hole && h < 1) return h > .82 ? E(2, 'tan') : E(1, 'coal'); return abs(sin(atan2(v + 1.2, u) * 9 + turn)) < .2 ? E(1, `${c[1]}-`) : dots(clamp(.42 + u * .3 + v * .35, 0, .92), c[0], c[1], .3 + v * .3); } return 0; }]; },
  // A log worn smooth by the current, with moss on top.
  mosslog: R => { const s = R(1) < .5 ? -1 : 1, w = between(R, 2, 46, 62), tilt = between(R, 3, 2, 14), limbs = [[[[-w * s, -10], [0, -12 - tilt * .5], [w * s, -10 - tilt]], between(R, 4, 11, 14), 8]], pads = [], n = 2 + floor(R(5) * 3); limbs.push(limb(R, 20, w * .3 * s, -16, s > 0 ? 1.1 : 2, between(R, 6, 18, 34), 4.5)); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, x = u * w * .82; pads.push(foliage(R, 100 + i * 20, x, -20 - tilt * (.5 + u * s * .5), between(R, 40 + i, 13, 24), 7)); } return cushions(wood(limbs, 'brown', 'bark', true), pads); },
  // Thin branches grown through each other.
  tangle: R => { const limbs = [], n = 7 + floor(R(1) * 5), s = R(2) < .5 ? -1 : 1; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, x = u * 58 + (R(i + 10) - .5) * 14, l = limb(R, 30 + i * 5, x, -1, PI / 2 - (u * .5 - s * .35) * between(R, i + 20, -1.2, 1.4), between(R, 90 + i, 62, 118), between(R, 110 + i, 3.2, 5.4), .9); limbs.push(l); for (let k = 0; k < 2; k++) if (R(130 + i * 3 + k) > .25) limbs.push(limb(R, 170 + i * 9 + k * 4, ...l[0][2 + k * .5 | 0], between(R, 230 + i * 2 + k, .3, 2.8), between(R, 260 + i * 2 + k, 22, 48), 2.2, 1.2)); } return wood(limbs, 'brown', 'bark-', false); },
  // Water, or really fine white sand, that runs down between stones. The scene adds the falling grains.
  fall: R => { const h = between(R, 1, 104, 132), s = R(2) < .5 ? -1 : 1, list = [shard(-30 * s, 24, h, s * .05, 21 + floor(R(3) * 60)), shard(27 * s, 22, h * .84, -s * .04, 5 + floor(R(4) * 60)), shard(-52 * s, 16, h * .4, 0, 9), shard(50 * s, 17, h * .34, 0, 31)].sort((a, b) => a.high - b.high), back = shard(0, 30, h * .9, 0, 3), [w, H, f] = shards(list, 'stone', 'shade', 'slate'), x0 = w / 2, mid = min(...list.map(q => q.cx - q.half)); return [w, H, (x, y) => { const up = H - y, X = x + mid - 3 + 3, wide = 6.5 + (1 - up / h) ** 2 * 11 + sin(up * .12) * 1.2, top = h * .8; const stone = f(x, y); if (up < top && abs(X) < wide) return abs(X) > wide - 1.4 ? E(1, 'w5') : sin(X * 1.9 + sin(up * .05) * 2) > .55 ? E(2, 'w3') : E(2, 'white'); if (stone) return stone; return up < h * .86 && abs(X) < back.half * back.body(up / (h * .9)) ? dots(.55, 'shade', 'slate', .6) : 0; }]; },
  // A fallen giant, open from end to end. Fish can hide in front of the dark inside.
  hollow: R => { const s = R(1) < .5 ? -1 : 1, w = between(R, 2, 82, 100), r = between(R, 3, 30, 38), rise = between(R, 4, 6, 26), ex = w * s * .92, ey = -r - 2, limbs = [[[[ex, ey], [0, -r - rise * .45], [-w * s, -r * .8 - rise]], r, r * .78]], n = 3 + floor(R(5) * 3); for (let i = 0; i < n; i++) limbs.push(limb(R, 20 + i * 5, -w * s * between(R, 40 + i, -.5, .85), -r * 1.7 - rise * .5, between(R, 50 + i, .6, 2.5), between(R, 60 + i, 26, 58), between(R, 70 + i, 5, 9), .8)); for (let i = 0; i < 5; i++) limbs.push([[[-w * s * .9, -r - rise * .7], [-s * (w + 14 + i * 3), -r * (.4 + i * .3) - rise * .5], [-s * (w + between(R, 80 + i, 18, 34)), -r * i * .42 - 3]], 6, 1.2]); const [W, H, f, x0, y0] = wood(limbs, 'tan', 'bark', true); return [W, H, (x, y) => { const X = x + x0 - ex, Y = y + y0 - ey, q = hypot(X / (r * .62), Y / r) + sin(atan2(Y, X) * 7) * .03; if (q < 1.02) return q < .74 ? E(1, q < .5 && s * X < 0 ? 'coal-' : 'coal') : q < .82 ? E(1, 'bark-') : dots(.3 + Y / r * .3, 'cream', 'tan', .2); const gap = hypot((x + x0 + w * s * .25) / (r * .7), (y + y0 + r + rise * .4) / (r * .34)); return f(x, y) && gap < 1 ? gap > .86 ? E(1, 'bark-') : E(1, 'coal') : f(x, y); }]; },
  // Lying on its side, or standing with a piece broken out.
  pot: R => {
    const seed = floor(R(1) * 99), flip = R(2) < .5, r = between(R, 3, 19, 26);
    if (R(4) < .5) { const len = between(R, 5, 40, 58), w = len + r; return [w + 4, r * 2 + 3, (x_, y) => { const x = flip ? w + 3 - x_ : x_, up = y - r - 2, end = hypot((x - r * .42) / (r * .4), up / r); if (end < 1) return end < .76 ? E(1, up > r * .35 ? 'bark' : 'coal') : dots(.15, 'peach+', 'orange', 0); const t = (x - r * .42) / len, wide = t < .17 ? r : r * (.94 - t * .32); if (t < 0 || t > 1 || abs(up) > wide) return 0; return abs(t - .17) < .014 ? E(1, 'orange-') : dots(clamp(.35 + up / r * .5 + t * .12, 0, .92), 'peach', 'orange-', .3 + up / r * .5); }]; }
    const h = between(R, 6, 36, 50), side = between(R, 7, -.3, .3), gap = between(R, 8, .3, .5);
    return [r * 2 + 6, h + 2, (x, y) => { const up = h + 2 - y, t = up / h, q = (x - r - 3) / r, wide = t > .8 ? 1 : .68 + t * .3; if (t > 1 || abs(q) > wide) return 0; const door = hypot((q - side) / gap, up / (h * .52)) + sin(x * .8 + seed) * .06; if (door < 1) return door > .86 ? E(2, 'peach+') : E(1, up < 5 ? 'bark' : 'coal'); if (abs(t - .8) < .02) return E(1, 'orange-'); if (t > .96) return E(2, 'peach+'); return dots(clamp(.36 + q * .45, 0, .92), 'peach', 'orange-', .3 + q * .5); }];
  },
  coco: R => {
    const rx = between(R, 1, 25, 34), ry = between(R, 2, 26, 38), at = between(R, 3, -.4, .4) * rx, dw = between(R, 4, 8, 12), dh = between(R, 5, 12, 18), second = R(6) > .55, s = at > 0 ? -1 : 1;
    return [rx * 2 + 10, ry + 4, (x, y) => { const base = ry + 3, u = x - rx - 5, d = lump(x, y, rx + 5, base, rx, ry, .03); if (d < 0) return 0; const door = hypot((u - at) / dw, (base - y) / dh), eye = second ? hypot((u - at - s * rx * .62) / 4.2, (base - y - ry * .42) / 4.2) : 9, m = min(door, eye); if (m < 1) return E(1, 'coal'); if (m < 1.18) return E(2, 'cream'); const hair = sin(atan2(u, base - y + 9) * 31 + sin(y * .5) * .8 + sin(x * .7)); return hair > .86 ? E(1, 'bark-') : hair < -.95 ? E(2, 'tan') : dots(clamp(d + .12, 0, .92), 'brown', 'bark', d + .1); }];
  },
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

/* ---------- the far background ---------- */
// Soft shapes behind everything else: high at the sides, open in the middle, and almost the color of the water.
export const BACKDROPS = { none: 'Open water', haze: 'Distant plants', cliff: 'Stone wall', roots: 'Root forest', bamboo: 'Bamboo grove', valley: 'Mountain valley', film: 'Dark film', street: 'Neon street', shop: 'Fish shop' };
const RAMP = { plants: ['haze', 'mist', 'dusk'], valley: ['w5', 'mist', 'w5-'], cliff: ['w4w5', 'w5', 'w5-'], film: ['w4w5', 'w5', 'w5-'] };
// The result covers w x h pixels. 0 leaves the water visible; the other values match finish().
export function backdropShape(kind, w, h, color = false) {
  w = max(1, round(w)); h = max(1, round(h));
  return once(`backdrop/${kind}/${w}/${h}/${color}`, () => {
    const d = new Uint8Array(w * h); if (kind === 'none' || kind === 'street' || kind === 'shop' || !(kind in BACKDROPS)) return { w, h, d };
    // Everything is first drawn as depth, from 0 for water to 1 for the nearest layer, and turned into dots at the end.
    const f = new Float32Array(w * h), R = n => mix(n * 101 + kind.length * 977 + 5), set = (x, y, v) => { x = round(x); y = round(y); if (x >= 0 && x < w && y >= 0 && y < h) f[y * w + x] = v; };
    // How high a layer may reach at x: the valley is off center and the two sides differ.
    const mid = w * .56, rise = (x, low, high) => { const u = x < mid ? (mid - x) / mid : (x - mid) / (w - mid) * .9, t = clamp((u - .12) / .8, 0, 1); return h * lerp(low, high, t * t * (3 - 2 * t)); };
    const wob = (x, n) => sin(x / 83 + n) * .5 + sin(x / 37 + n * 2.3) * .3 + sin(x / 17 + n * 4.1) * .2;
    // Fades towards the sand, like mist between the layers.
    const fog = (v, up, high) => v * (.62 + .38 * clamp(up / (high * .7), 0, 1));
    const stroke = (pts, r0, r1, v, high) => { const c = curve(pts, 10); for (let i = 1; i < c.length; i++) { const [ax, ay] = c[i - 1], [bx, by] = c[i], n = max(1, ceil(max(abs(bx - ax), abs(by - ay)))), flat = abs(bx - ax) > abs(by - ay); for (let s = 0; s < n; s++) { const t = s / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), r = lerp(r0, r1, (i + t) / c.length), shade = fog(v, h - y, high); if (flat) for (let q = -r; q <= r; q++) set(x, y + q, shade * (q < -r * .3 ? .86 : 1)); else for (let q = -r; q <= r; q++) set(x + q, y, shade * (q < -r * .3 ? .86 : 1)); } } };
    const fan = (x, y, a, len, r, v, high) => { for (let s = 0; s < len; s += .7) { const t = s / len, q = r * sin(PI * t ** .7), b = a - (a < PI / 2 ? 1 : -1) * t * .6; x += cos(b) * .7; y -= sin(b) * .7; for (let k = -q; k <= q; k++) set(x, y + k, fog(v, h - y, high)); } };
    if (kind === 'film') { const side = Array.from({ length: w }, (_, x) => (abs(x / w - .54) * 2) ** 2.4 * .62 - .06); for (let y = 0; y < h; y++) { const down = (y / h) ** 2.2 * .5; for (let x = 0; x < w; x++) f[y * w + x] = clamp(side[x] + down, 0, .9); } }
    else for (let layer = 0; layer < 3; layer++) {
      const v = [.3, .52, .8][layer], low = [.3, .17, .06][layer], high = [.9, .76, .56][layer], n0 = layer * 7 + 1;
      if (kind === 'haze') {
        // Round bushes, with stems and ribbons that stand out above them.
        for (let x = 0; x < w; x++) { const top = rise(x, low, high * .78) * (.9 + wob(x, n0) * .22) + abs(sin(x / 11 + n0)) * 7 + mix(x * 31 + layer) * 3; for (let up = 0; up < top; up++) f[(h - 1 - up) * w + x] = fog(v, up, top) * (mix((x >> 1) * 57 + (up >> 1) * 131 + layer) < .16 ? .8 : 1); }
        for (let i = 0; i < w / 15; i++) {
          const x = (i + R(i + layer * 200)) * 15, group = sin(x / 60 + layer * 2 + 1), top = rise(x, low, high) * (.94 + .2 * R(i + layer * 300)), bend = (R(i + 400) - .5) * 40;
          if (group > .25) stroke([[x, h], [x + bend * .1, h - top * .5], [x + bend * .5, h - top * .85], [x + bend * 1.3, h - top]], 1.8, .6, v, top);
          else if (group < -.2) { for (let up = 0; up < top; up += 5) for (const s of [-1, 1]) fan(x + bend * (up / top) ** 2, h - up, s > 0 ? .7 : PI - .7, min(10, 3 + (top - up) / 4), 1.4, v, top); }
        }
      } else if (kind === 'cliff') {
        // Buttresses of stone with a bright and a dark side, and ledges.
        const step = [58, 76, 98][layer], n = ceil(w / step) + 2, peaks = Array.from({ length: n }, (_, i) => { const x = (i - .5 + R(i + layer * 60) * .6) * step; return [x, rise(clamp(x, 0, w), low * 1.3, high) * between(R, i + 70 + layer * 60, .74, 1.05), between(R, i + 140, .3, .9), between(R, i + 210, 2.6, 6)]; });
        for (let x = 0; x < w; x++) { let top = 0, who = 0; for (let i = 0; i < n; i++) { const [p, H, a, b] = peaks[i], e = abs(x - p), t = H - (e < step * .34 ? e * a * .5 : step * .17 * a + (e - step * .34) * (x < p ? b : b * .8)); if (t > top) { top = t; who = i; } } top += sin(x * .9) * 1.2; const side = x > peaks[who][0] + sin(who) * 6, tilt = x * (side ? .1 : -.05) + sin(x * .07 + who) * 1.3 + who; for (let up = 0; up < top; up++) { const ledge = (up * .21 + tilt + 99 * PI) % (2 * PI); f[(h - 1 - up) * w + x] = fog(v, up, top) * (side ? 1 : .8) + (ledge < .6 ? .09 : 0) - (up > top - 3 ? .1 : 0); } }
      } else if (kind === 'valley') {
        for (let x = 0; x < w; x++) {
          const jag = abs((x / (61 + layer * 22) + n0 * .37) % 2 - 1) * .3 + abs((x / (23 + layer * 5) + n0 * .7) % 2 - 1) * .1, ridge = rise(x, low * 1.1, high * [1, .86, .7][layer]) * (.7 + jag), slope = (x / (61 + layer * 22) + n0 * .37) % 2 > 1;
          // Trees along the nearer hills.
          const tree = layer ? max(0, 1 - abs((x % 11) / 5.5 - 1) * 1.05) * (7 + 9 * mix(floor(x / 11) * 7 + layer)) * (sin(x / 71 + layer * 3) > -.35 ? 1 : 0) : 0, top = ridge + tree;
          for (let up = 0; up < top; up++) f[(h - 1 - up) * w + x] = v * (.4 + .6 * clamp(1 - (ridge - up) / (ridge * .95 + 20), 0, 1)) * (slope ? 1 + .04 * clamp(1 - (ridge - up) / 60, 0, 1) : 1 - .12 * clamp(1 - (ridge - up) / 60, 0, 1));
        }
      } else if (kind === 'roots') {
        // Old trunks at the sides that open into roots, thinner towards the middle.
        const step = [47, 66, 104][layer];
        for (let i = 0; i <= w / step; i++) {
          const x = (i + R(i + layer * 50) * .8) * step, top = rise(x, low * 1.2, high * 1.12), big = clamp(top / h, .12, 1), r = [5, 8, 13][layer] * big * between(R, i + 90, .7, 1.2) * h / 300, foot = top * between(R, i + 95, .22, .4), lean = (R(i + 99) - .5) * 40 * big + (x < mid ? 1 : -1) * 18 * big;
          stroke([[x + lean, h - top], [x + lean * .45, h - top * .7], [x, h - foot]], r * .55, r, v, top);
          for (const s of [-1, 1]) stroke([[x + lean * .7, h - top * .84], [x + lean * .7 + s * 13 * big, h - top * .97], [x + lean * .7 + s * 30 * big, h - top * between(R, i * 3 + s + 140, .9, 1.06)]], r * .42, .6, v, top);
          const n = 4 + floor(R(i + 120) * 3); for (let k = 0; k < n; k++) { const u = (k / (n - 1) - .5) * 2, far = u * r * between(R, i * 9 + k, 2.6, 4.6); stroke([[x + u * r * .5, h - foot * 1.15], [x + far * .45, h - foot * .6], [x + far * .85, h - foot * .22], [x + far, h]], r * .42, max(.8, r * .16), v, top); }
        }
      } else {
        const step = [15, 23, 38][layer];
        for (let i = 0; i <= w / step; i++) {
          const x = (i + R(i + layer * 50) * .9) * step, top = rise(x, low * .8, high * 1.1) * between(R, i + 60 + layer * 50, .74, 1.08), r = [1.5, 2.4, 4][layer], lean = (R(i + 99) - .5) * 14, gap = [17, 24, 34][layer] * between(R, i + 30, .8, 1.2);
          if (R(i + layer * 90 + 7) < .16) continue;
          for (let up = 0; up < top; up++) { const X = x + lean * (up / top) ** 2, node = (up + i * 9) % gap < 1.5; for (let q = -r; q <= r; q++) set(X + q + (node ? sin(q) * .4 : 0), h - 1 - up, node ? max(0, fog(v, up, top) - .2) : fog(v, up, top) * (q < -r * .2 ? .85 : 1)); }
          for (let up = top; up > top * .45; up -= gap) if (R(floor(up) + i * 3) < .8) for (const a of [.35, 2.75, .95, 2.2].slice(0, 2 + (up > top - 2 ? 2 : 0))) fan(x + lean * (up / top) ** 2, h - up, a, 9 + layer * 6, .8 + layer * .6, v, top);
        }
      }
    }
    const keys = RAMP[kind] ?? RAMP.plants, ramp = keys.flatMap((n, i) => i < 2 && COLOR[n + keys[i + 1]] ? [7 + COLOR[n], 7 + COLOR[n + keys[i + 1]]] : [7 + COLOR[n]]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f[y * w + x]; if (v <= 0) continue; if (!color) d[y * w + x] = tone(x, y, min(.3, v * .33)) === 1 ? 1 : 0; else { const s = min(ramp.length - .01, v * ramp.length), i = floor(s), up = tone(x, y, crisp(s - i)) === 1; d[y * w + x] = up ? ramp[i] : i ? ramp[i - 1] : 0; } }
    return { w, h, d };
  });
}
