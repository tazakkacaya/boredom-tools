// Drawings for the aquarium, in black and white or in pastel colors.
// Fish are computed, not stored, so they can be drawn at any size and grow a pixel at a time.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const tone = (x, y, dark) => dark > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 2;
export const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };
const { PI, sin, cos, abs, round, ceil, max, min, floor, hypot } = Math;

/* ---------- colors ---------- */
// Pictures hold two versions at once: ink or paper for black and white, and a pastel for color.
// A cell is the black and white value (1 ink, 2 paper, 5 a thin ink line) plus eight times the color number.
export const PASTELS = { edge: '#7a708f', coal: '#5d5872', white: '#fffdf8', cream: '#fbeecb', silver: '#dfe6ee', pink: '#f9c3d0', rose: '#f08fa6', red: '#ec7f86', peach: '#fbbd98', orange: '#f7a072', yellow: '#fbe08f', mint: '#bfe8c8', green: '#8fcfa5', leaf: '#6fb58c', aqua: '#a5e0e2', blue: '#8fb9f0', deep: '#7593dc', lilac: '#d3c2f2', violet: '#ab97e0', tan: '#e6cba6', brown: '#c09d7d', grey: '#b9bccb', stone: '#d3d4e0', shade: '#a6a7bd', sand: '#f8e8cc', dune: '#ecd3ae', w1: '#e6f6f9', w2: '#d5eff4', w3: '#c3e6ef', w4: '#b0dbea', w5: '#9dcfe4' };
export const COLOR = Object.fromEntries(Object.keys(PASTELS).map((name, i) => [name, i + 1]));
const E = (v, color) => v | COLOR[color] << 3;
// Dotted from color a to color b, with its own black and white value.
const both = (x, y, dark, a, b, mixed = dark) => E(tone(x, y, dark), tone(x, y, mixed) === 1 ? b : a);

const grid = (w, h) => ({ w: max(1, round(w)), h: max(1, round(h)), d: new Uint16Array(max(1, round(w)) * max(1, round(h))) });
const put = (g, x, y, v) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = v; };
const each = (g, f) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = f(x, y); if (v) g.d[y * g.w + x] = v; } };
const line = (g, x0, y0, x1, y1, v) => { const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); };

// Picks one version and adds an edge. The result holds 0 empty, 1 ink, 2 paper, 3 halo, or 8 and up for colors.
// The halo is a paper ring that keeps black and white shapes readable on dotted water.
function finish(g, color, edge = 'edge', solid = true) {
  const w = g.w + 4, h = g.h + 4, d = new Uint8Array(w * h), at = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h ? g.d[y * g.w + x] & 7 : 0;
  const ringed = v => v === 2 || color && solid && v === 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = x - 2, b = y - 2, v = at(a, b);
    if (v) d[y * w + x] = color ? 7 + (g.d[b * g.w + a] >> 3 || COLOR.coal) : v === 5 ? 1 : v;
    else if (ringed(at(a - 1, b)) || ringed(at(a + 1, b)) || ringed(at(a, b - 1)) || ringed(at(a, b + 1))) d[y * w + x] = color ? 7 + COLOR[edge] : 1;
  }
  if (!color) {
    const was = d.slice(), o = (x, y) => x >= 0 && y >= 0 && x < w && y < h && was[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!was[y * w + x] && (o(x - 1, y) || o(x + 1, y) || o(x, y - 1) || o(x, y + 1))) d[y * w + x] = 3;
  }
  return { w, h, d };
}

/* ---------- fish ---------- */
const wave = (u, v, k) => sin(u * k + sin(v * 4 + u * 5) * 1.6);
const speck = (x, y, n) => mix(floor(x / 2) * 71 + floor(y / 2) * 131) < n;
const guppy = (more) => ({ long: 29, tail: .42, fan: .27, deep: .27, skew: 1.2, top: [.3, .62, .12], ...more });
const tetra = (more) => ({ long: 25, tail: .24, fan: .16, fork: .75, deep: .3, skew: 1.15, top: [.35, .6, .14], low: [.12, .5, .09], ...more });
// Corydoras have a flat belly, a high back and whiskers.
const cory = (more) => ({ long: 33, tail: .22, fan: .15, fork: .55, deep: .42, belly: .55, skew: 1.35, round: .75, top: [.42, .72, .16, 2.4], low: [.12, .3, .07], whiskers: true, ...more });
// long: adult length. tail, fan, fork: tail length, height and notch. deep: body height. top, low: fins as [from, to, height, lean].
// mark: the body, from u 0 at the tail to 1 at the nose, and v -1 at the back to 1 at the belly. web: the tail. fin: fin color.
const FORMS = {
  guppy: guppy({ fin: 'rose', mark: (u, v, x, y) => v > .35 ? E(2, 'white') : both(x, y, .45 - u * .5, 'aqua', 'blue', .7 - u), web: (q, v, x, y) => both(x, y, .12 + q * .5, 'pink', 'rose', q) }),
  cobra: guppy({ fin: 'yellow', mark: (u, v) => wave(u, v, 26) > .25 ? E(1, 'coal') : E(2, 'yellow'), web: (q, v, x, y) => sin(x * 1.1 + sin(y * .9) * 2) > .3 ? E(1, 'coal') : E(2, 'yellow') }),
  tuxedo: guppy({ fin: 'peach', mark: u => u < .56 ? E(1, 'coal') : E(2, 'silver'), web: (q, v) => abs(round(v)) % 3 === 2 && q > .2 ? E(1, 'orange') : E(2, 'peach') }),
  endler: guppy({ long: 23, tail: .3, fan: .16, deep: .3, fin: 'yellow', mark: (u, v) => hypot((u - .4) * 2.4, v) < .32 ? E(1, 'coal') : u > .55 && u < .78 && v < .3 ? E(1, 'green') : u < .22 ? E(1, 'orange') : E(2, 'peach'), web: (q, v) => abs(v) > 2 ? E(1, 'orange') : E(2, 'yellow') }),
  neon: tetra({ fin: 'silver', mark: (u, v) => abs(v + .15) < .32 && u < .92 && u > .1 ? E(1, 'blue') : v > .15 && u < .52 ? E(2, 'red') : E(2, 'silver') }),
  cardinal: tetra({ long: 26, fin: 'pink', mark: (u, v, x, y) => abs(v + .2) < .3 && u < .92 ? E(1, 'blue') : v > .1 ? both(x, y, .45, 'red', 'red') : E(2, 'silver') }),
  ember: tetra({ long: 21, fin: 'orange', mark: (u, v, x, y) => both(x, y, v < -.2 ? .4 : .12, 'peach', 'orange', .7 - v * .4), web: (q, v, x, y) => both(x, y, .3, 'peach', 'orange', .6) }),
  rummy: tetra({ long: 30, deep: .24, fin: 'silver', mark: (u, v, x, y) => u > .68 ? both(x, y, .75, 'red', 'red') : E(2, abs(v) < .2 ? 'silver' : 'white'), web: (q, v) => q > .15 && (abs(v) < .8 || abs(abs(v) - 3) < .9) ? E(1, 'coal') : E(2, 'white') }),
  skirt: tetra({ long: 33, tail: .22, fan: .15, deep: .56, skew: 1.05, round: .8, top: [.36, .62, .17], low: [.02, .55, .24, 1], fin: 'coal', finInk: true, mark: (u, v, x, y) => abs(u - .72) < .045 || abs(u - .54) < .045 ? E(1, 'coal') : u < .42 ? both(x, y, .85 - u, 'grey', 'coal') : E(2, 'silver'), web: () => E(2, 'silver') }),
  bronze: cory({ long: 34, fin: 'peach', mark: (u, v, x, y) => v > .45 ? E(2, 'cream') : both(x, y, .62 - abs(v + .1) * .3, u > .5 && v < 0 ? 'green' : 'tan', u > .5 && v < 0 ? 'leaf' : 'brown', .45) }),
  panda: cory({ long: 30, fin: 'coal', finInk: true, lowFin: 'cream', mark: (u, v) => abs(u - .84) < .085 && v < .55 || u < .1 ? E(1, 'coal') : E(2, 'cream'), web: () => E(2, 'cream') }),
  pygmy: cory({ long: 21, deep: .32, belly: .7, fin: 'silver', mark: (u, v, x, y) => abs(v) < .24 ? E(1, 'coal') : v < 0 ? both(x, y, .25, 'silver', 'grey') : E(2, 'white') }),
  sterbai: cory({ long: 33, fin: 'orange', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : u > .62 ? speck(x, y, .3) ? E(2, 'cream') : E(1, 'coal') : (x + y) % 4 < 2 && y % 3 ? E(1, 'coal') : E(2, 'cream') }),
  peppered: cory({ long: 35, fin: 'silver', mark: (u, v, x, y) => v > .5 ? E(2, 'cream') : wave(u, v, 17) > .35 ? E(1, 'edge') : both(x, y, .3, 'mint', 'grey', .5) }),
  betta: { long: 50, tail: .48, fan: .32, deep: .2, skew: 1.15, top: [.02, .6, .2, .8], low: [0, .72, .27, .7], fin: 'violet', web: (q, v, x, y) => abs(round(v + sin(q * 6))) % 4 === 0 ? E(1, 'violet') : both(x, y, q * .35, 'lilac', 'pink', q * 1.1 - .2), mark: (u, v, x, y) => both(x, y, .72, 'deep', 'violet', .8 - u) },
  angel: { long: 46, tail: .2, fan: .16, fork: .3, deep: .7, skew: 1, top: [.02, .55, .42, 2.4], low: [.02, .55, .44, 2.4], fin: 'cream', mark: (u, v) => abs(u - .83) < .035 || abs(u - .54) < .055 || abs(u - .14) < .05 ? E(1, 'coal') : E(2, v < -.3 && u > .5 ? 'yellow' : 'silver') },
  discus: { long: 47, tail: .15, fan: .15, deep: .88, skew: 1, round: .55, top: [.06, .8, .07], low: [.06, .7, .07], fin: 'aqua', mark: (u, v) => abs(u - .85) < .03 ? E(1, 'coal') : sin(v * 13 + sin(u * 11) * 1.3) > .35 ? E(1, 'aqua') : E(2, 'peach') },
};
function fish(s, L, frame, color) {
  const half = L * s.deep / 2, lower = s.belly ?? 1, up = s.top ? L * s.top[2] : 0, down = s.low ? L * s.low[2] : 0, tall = max(half + max(up, down), L * s.fan) + 4;
  const g = grid(L + 8, tall * 2 + 2), cy = tall, root = L * s.tail, body = L - root;
  const fin = (f, u) => f && u > f[0] && u < f[1] ? L * f[2] * sin(PI * ((f[1] - u) / (f[1] - f[0])) ** (1 / (f[3] ?? 1.5))) : 0;
  const bend = x => sin(frame * PI / 2 + (1 - x / L) * 2) * L * .05 * (1 - x / L) ** 1.6;
  const high = u => half * sin(PI * min(1, (u * .93 + .07)) ** s.skew) ** (s.round ?? .85);
  const ray = (x, name) => E(s.finInk && name === s.fin ? 1 : x % 3 ? 2 : 1, name);
  each(g, (x, y) => {
    if (x > L) return 0;
    const u = (x - root) / body, v = y - cy - bend(x);
    if (u >= 0 && u <= 1) {
      const h = high(u) * (v > 0 ? lower : 1);
      if (abs(v) <= h) return s.mark(u, v / h, x, y);
      if (v < 0 ? -v <= h + fin(s.top, u) : v <= h + fin(s.low, u)) return ray(x, v > 0 && s.lowFin || s.fin);
    }
    if (x < root + 2) {
      const q = max(0, 1 - x / root), h = L * s.fan * (.18 + .82 * q ** .8);
      if (abs(v) <= h && !(s.fork && q > .3 && abs(v) < h * s.fork * (q - .3) / .7)) return s.web ? s.web(q, v, x, y) : E(abs(round(v)) % 3 === 2 && q > .15 ? 1 : 2, s.fin);
    }
    return 0;
  });
  if (s.whiskers) for (const [dx, dy] of [[.03, .11], [-.04, .13]]) line(g, L - 2, cy + half * lower * .4, L - 2 + L * dx, cy + half * lower * .4 + L * dy, E(5, 'edge'));
  // Eye: in black and white a light ring keeps it readable on dark fish, in color a glint is enough.
  const ex = root + body * .84, ey = cy + bend(ex) - high(.84) * .25, big = L >= 26;
  for (let a = -1; a <= (big ? 2 : 1); a++) for (let b = -1; b <= (big ? 2 : 1); b++) if (!color && ((a >= 0 && a <= (big ? 1 : 0)) || (b >= 0 && b <= (big ? 1 : 0)))) put(g, ex + a, ey + b, E(2, 'white'));
  for (let a = 0; a <= (big ? 1 : 0); a++) for (let b = 0; b <= (big ? 1 : 0); b++) put(g, ex + a, ey + b, E(1, 'coal'));
  if (color) put(g, ex + (big ? 1 : -1), ey, E(2, 'white'));
  if (L >= 26) { const px = root + body * .6, py = cy + half * lower * .35; for (let i = 0; i < L * .13; i++) { put(g, px - i, py + i * .6, E(2, s.lowFin ?? (s.finInk ? 'silver' : s.fin))); put(g, px - i, py + i * .6 + 1, E(1, 'edge')); put(g, px - i, py + i * .6 - 1, E(1, 'edge')); } }
  return finish(g, color);
}

/* ---------- shrimp ---------- */
// Sizes follow real ones, with the 4 cm neon tetra (25 pixels) as the ruler: Amano 4 to 5 cm, cherry 3 to 4, crystal 3, Sulawesi 2.5 at most.
// skin: the shell, from s 0 at the tail to 1 at the head.
const SHRIMP = {
  cherry: { long: 22, legs: 'rose', skin: (s, v, x, y) => both(x, y, .5 - v * .25, 'red', 'rose', .4) },
  blue: { long: 22, legs: 'blue', skin: (s, v, x, y) => both(x, y, .72 - v * .2, 'blue', 'deep', .55) },
  amano: { long: 30, legs: 'grey', skin: (s, v, x, y) => abs(v - .25) < .2 && x % 3 === 0 ? E(1, 'brown') : E(2, v < -.5 ? 'tan' : 'silver') },
  crystal: { long: 19, legs: 'pink', skin: s => s < .14 || s > .3 && s < .5 || s > .72 && s < .9 ? E(1, 'red') : E(2, 'white') },
  matano: { long: 16, legs: 'white', skin: (s, v, x, y) => (x + 1) % 4 === 0 && (y + (x >> 2 & 1) * 2) % 4 === 0 ? E(2, 'white') : E(1, 'rose') },
};
function shrimp(s, L, frame, color) {
  const g = grid(L * 1.32 + 2, L * .72), base = L * .52, from = L * .1, len = L * .72;
  const mid = t => base - L * .17 * sin(PI * min(1, t * .95 + .05)) ** .9 - L * .02, thick = t => L * (t < .55 ? .065 + t * .11 : .125 - (t - .55) * .09);
  const step = i => [0, 1, 0, -1][(frame + i) % 4] * L * .03;
  // Feelers and legs first, so the shell covers where they start.
  for (const [k, h] of [[1, -.2], [.8, -.32]]) for (let i = 0; i <= L * .42 * k; i++) put(g, from + len + i, mid(1) - L * .02 + h * L * sin(i / (L * .42) * PI * .6) + sin(frame * PI / 2) * i / L * 2, E(5, s.legs === 'white' ? 'edge' : s.legs));
  const legs = L < 34 ? 3 : 5; // small ones have room for three legs with gaps between them
  for (let i = 0; i < legs; i++) { const x = from + len * (.56 + i * .34 / (legs - 1)), y = mid(.6); line(g, x, y, x + L * .03 + step(i), y + L * .15, E(5, s.legs === 'white' ? 'edge' : s.legs)); line(g, x + L * .03 + step(i), y + L * .15, x + L * .01 + step(i), L * .69, E(5, s.legs === 'white' ? 'edge' : s.legs)); }
  for (let i = 0; i < 4; i++) { const x = from + len * (.18 + i * .1); line(g, x, mid(.25 + i * .1), x - 1 + step(i) * .6, mid(.25 + i * .1) + L * .13, E(5, s.legs === 'white' ? 'edge' : s.legs)); }
  each(g, (x, y) => {
    const t = (x - from) / len;
    if (t >= 0 && t <= 1) { const v = (y - mid(t)) / thick(t); if (abs(v) <= 1) return t < .58 && t > .06 && round(t * len) % max(3, round(L * .12)) === 0 ? E(1, 'edge') : s.skin(t, v, x, y); }
    const q = 1 - x / from; // the tail fan
    return q > 0 && q <= 1 && abs(y - mid(0) - q * L * .06) <= L * (.03 + q * .055) ? s.skin(.02, 0, x, y) : 0;
  });
  const hx = from + len, hy = mid(1);
  line(g, hx - 1, hy - thick(1) * .6, hx + L * .1, hy - thick(1) - L * .03, E(1, 'edge'));
  put(g, hx - L * .06, hy - L * .03, E(1, 'coal')); if (L > 19) { put(g, hx - L * .06 + 1, hy - L * .03, E(1, 'coal')); put(g, hx - L * .06, hy - L * .03 - 1, E(2, 'white')); put(g, hx - L * .06 - 1, hy - L * .03, E(2, 'white')); }
  return finish(g, color);
}

const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 2500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
export const fishLong = kind => (FORMS[kind] ?? SHRIMP[kind]).long;
export function fishShape(kind, long, frame = 0, color = false) {
  const L = max(9, round(long));
  return once(`${kind}/${L}/${frame}/${color}`, () => FORMS[kind] ? fish(FORMS[kind], L, frame, color) : shrimp(SHRIMP[kind], L, frame, color));
}

/* ---------- plants ---------- */
export const PLANT_SIZE = { grass: [34, 32], kelp: [30, 116], leaf: [40, 60], red: [36, 52], sword: [58, 62], lily: [40, 0] };
// room is the way up to the surface, for the lily. phase runs from 0 to 11 and sways the plant.
export function plantShape(kind, id, grow, phase, room, color = false) {
  const [wide, full] = PLANT_SIZE[kind], tall = max(4, round((full || room) * (.1 + .9 * grow)));
  return once(`${kind}/${id}/${tall}/${phase}/${grow === 1}/${color}`, () => {
    const g = grid(wide + 14, tall + 14), cx = g.w / 2, base = g.h - 1, dark = E(1, 'leaf'), stem = E(1, 'green');
    const sway = dy => sin(phase * PI / 6 + dy / 17 + id * 1.7) * min(4, dy / 14);
    const dot = (dx, dy, v) => put(g, cx + dx, base - dy, v);
    const leaf = (x, y, dir, len, fat, rise, v) => { for (let i = 0; i <= len; i++) { const h = fat * sin(PI * min(1, (i + 1) / (len + 1)) ** .8), my = y + sin(i / len * PI * .7) * rise; for (let k = -h; k <= h; k++) dot(x + dir * i, my + k, v); } };
    const flower = (x, y, petal) => { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const r = hypot(a, b); if (r < 4.3 && (r < 1.5 || abs(sin(Math.atan2(b, a) * 2.5)) > .3)) dot(x + a, y + b, r < 1.5 ? E(1, 'orange') : E(2, petal)); } };
    if (kind === 'grass') for (let b = 0; b < 15; b++) {
      const high = tall * (.5 + .5 * mix(id * 31 + b)), lean = (b - 7) / 11, v = b % 2 ? dark : stem;
      for (let y = 0; y < high; y++) { const x = (b - 7) * 1.7 + lean * y * y / 40 + sway(y * 2); dot(x, y, v); if (b % 3 === 0 && y < high * .7) dot(x + 1, y, v); }
    } else if (kind === 'kelp') for (const [dx, k, v] of [[-6, .7, dark], [5, 1, E(2, 'mint')]]) {
      const high = tall * k;
      for (let y = 5, n = 0; y < high; y += 7, n++) leaf(dx + sway(y), y, n % 2 ? 1 : -1, min(10, 3 + (high - y) / 4), 1.7, 5, v);
      for (let y = 0; y < high; y++) { dot(dx + sway(y), y, dark); if (y < high * .6) dot(dx + sway(y) + 1, y, dark); }
    } else if (kind === 'leaf' || kind === 'red') {
      const big = kind === 'leaf';
      for (let y = tall - 2, n = 0; y > 2; y -= big ? 7 : 5, n++) for (const d of [-1, 1]) leaf(sway(y), y, d, min(big ? 17 : 14, 3 + n * 3), big ? 2.6 : 1.3, big ? 5 : 8, big ? E(2, n < 2 ? 'mint' : 'green') : E(1, n < 3 ? 'pink' : 'rose'));
      for (let y = 0; y < tall; y++) dot(sway(y), y, big ? dark : E(1, 'rose'));
      if (grow === 1) flower(sway(tall), tall + 3, big ? 'pink' : 'cream');
    } else if (kind === 'sword') {
      // Long leaves that rise from one point and arch over, the outer ones lower.
      const n = 3 + floor(grow * 6);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, out = (n - i) / n, high = tall * (1 - out * .55) * .97, lean = side * out * wide * .47;
        for (let t = 0; t <= 1; t += .5 / high) {
          const x = lean * t ** 1.6 + sway(high * t * 1.4) * t, y = high * sin(t * PI * (.5 + out * .12)), fat = t < .3 ? 0 : (1.2 + grow * 2.4) * sin(PI * (t - .3) / .7) ** .7;
          for (let k = -fat; k <= fat; k += .5) dot(x + k, y, E(2, i % 3 ? 'green' : 'mint'));
          if (t < .92) dot(x, y, dark);
        }
      }
    } else {
      for (let y = 0; y < tall; y++) { dot(sway(y), y, dark); dot(sway(y) + 1, y, y % 8 < 4 ? stem : E(2, 'mint')); }
      const s = sway(tall);
      if (grow < 1) leaf(s - 4, tall, 1, 9, 2, 1, E(2, 'mint'));
      else {
        for (let x = -18; x <= 18; x++) for (let y = 0; y < 3; y++) if (abs(x) < 18 - y * 2) dot(s + x, tall + y, x % 6 === 0 ? dark : E(2, 'green'));
        for (const [x, h] of [[-7, 4], [-4, 7], [0, 9], [4, 7], [7, 4]]) for (let y = 3; y < 3 + h; y++) for (let w = -1; w <= 1; w++) dot(s + x + w, tall + y, E(2, x ? 'pink' : 'yellow'));
      }
    }
    return finish(g, color, kind === 'red' ? 'rose' : 'leaf', false);
  });
}

/* ---------- rocks and wood ---------- */
// Light comes from the top left; darker sides get more dots.
const lump = (x, y, cx, cy, rx, ry) => { const u = (x - cx) / rx, v = (y - cy) / ry; return y <= cy && u * u + v * v <= 1 + sin(x * .7) * .04 + sin(x * .31 + 2) * .05 ? max(0, min(.9, .3 + u * .5 + (v + .6) * .3)) : -1; };
const LIMBS = [[2, 33, 30, 27, 6], [30, 27, 62, 31, 5], [24, 27, 12, 9, 3], [12, 9, 4, 4, 1.8], [40, 27, 50, 8, 3], [50, 8, 60, 2, 1.8], [46, 16, 38, 6, 1.6]];
const ROCK = {
  pebble: [30, 12, (x, y) => { for (const [a, rx, ry, light, dark] of [[9, 8, 7, 'stone', 'shade'], [21, 8, 10, 'peach', 'brown'], [27, 4, 4, 'stone', 'shade']]) { const d = lump(x, y, a, 11, rx, ry); if (d >= 0) return both(x, y, d, light, dark, d * 1.1 - .2); } return 0; }],
  stone: [46, 30, (x, y) => { const d = max(lump(x, y, 20, 29, 19, 28), lump(x, y, 34, 29, 11, 17)); return d < 0 ? 0 : abs(x - 16 - sin(y / 3) * 1.5) < .8 && y > 12 && y < 23 ? E(1, 'edge') : both(x, y, d, 'stone', 'shade', d * 1.2 - .2); }],
  wood: [66, 38, (x, y) => {
    let best = -1;
    for (const [x0, y0, x1, y1, r] of LIMBS) { const dx = x1 - x0, dy = y1 - y0, t = max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))), away = ((x - x0) * dy - (y - y0) * dx) / hypot(dx, dy) * (dx < 0 ? -1 : 1), d = hypot(x - x0 - dx * t, y - y0 - dy * t); if (d <= r * (1.1 - t * .25)) best = max(best, .4 - away / r * .35); }
    if (best < 0) return 0;
    return sin(y * 1.9 + x * .22 + sin(x * .3) * 2) > .88 ? E(1, 'edge') : both(x, y, best, 'tan', 'brown', best * 1.2 - .05);
  }],
  arch: [60, 42, (x, y) => { const d = lump(x, y, 30, 41, 29, 40), in_ = k => hypot((x - 31) / (12 + k), (41 - y) / (25 + k)) < 1; return d < 0 || in_(0) ? 0 : both(x, y, d + (in_(3.5) ? .25 : 0), 'lilac', 'violet', d + (in_(3.5) ? .3 : 0) - .15); }],
  castle: [50, 54, (x, y) => {
    const tower = x < 13 || x > 36, top = tower ? (y < 5 ? (x % 5 < 3 ? 0 : 9) : 0) : (y < 23 ? (x % 6 < 3 ? 18 : 99) : 18);
    if (y < top || (!tower && y < 18)) return 0;
    if (tower && y >= 5 && y < 50 && (x === 0 || x === 49)) return 0;
    const t = x > 36 ? x - 37 : x, face = tower ? 'pink' : 'cream';
    if (tower && abs(t - 6) < 2 && y > 12 && y < 20) return E(1, 'coal');
    if (!tower && hypot((x - 24.5) / 6, max(0, 42 - y) / 9) < 1 && y > 30) return E(1, 'coal');
    if (y % 6 === 0 && y > 6) return both(x, y, .5, face, 'peach', 1);
    if ((x + floor(y / 6) * 4) % 9 === 0 && y > 6) return E(1, 'peach');
    return both(x, y, tower ? max(0, t / 13 - .45) : .06, face, 'rose', tower ? max(0, t / 13 - .5) : 0);
  }],
};
export function rockShape(kind, moss = 0, color = false) {
  const step = round(moss * 12);
  return once(`${kind}/${step}/${color}`, () => {
    const [w, h, f] = ROCK[kind], g = grid(w, h + 4);
    each(g, (x, y) => y < 4 ? 0 : f(x, y - 4));
    // Moss: little tufts on top that later hang down the sides.
    if (step) for (let x = 0; x < w; x++) for (let y = 1; y < g.h - 1; y++) if (g.d[y * w + x] && !g.d[(y - 1) * w + x] && mix(x * 71 + y) < step / 12) {
      const hang = 1 + floor(mix(x * 13 + 5) * step / 1.3);
      for (let k = 0; k < hang && g.d[(y + k) * w + x]; k++) put(g, x, y + k, (x + k) % 2 ? E(1, 'leaf') : E(2, 'green'));
      if (mix(x * 5) < .6) put(g, x, y - 1, E(5, 'leaf'));
      if (step > 6 && mix(x * 9) < .3) put(g, x, y - 2, E(5, 'green'));
    }
    return finish(g, color);
  });
}
