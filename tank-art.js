// Black and white drawings for the aquarium. Every picture is a grid of 0 empty, 1 ink, 2 paper, 3 halo.
// Fish are computed, not stored, so they can be drawn at any size and grow a pixel at a time.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const tone = (x, y, dark) => dark > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 2;
export const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 2 ** 32; };
const { PI, sin, cos, abs, round, max, min, floor, hypot } = Math;

const grid = (w, h) => ({ w: max(1, round(w)), h: max(1, round(h)), d: new Uint8Array(max(1, round(w)) * max(1, round(h))) });
const put = (g, x, y, v) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = v; };
const each = (g, f) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = f(x, y); if (v) g.d[y * g.w + x] = v; } };
const line = (g, x0, y0, x1, y1, v) => { const n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); };

// Adds an ink edge around paper, then a paper halo around everything, so shapes read on any water.
function finish(g) {
  const out = grid(g.w + 4, g.h + 4), at = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h ? g.d[y * g.w + x] : 0;
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const a = x - 2, b = y - 2;
    out.d[y * out.w + x] = at(a, b) || (at(a - 1, b) === 2 || at(a + 1, b) === 2 || at(a, b - 1) === 2 || at(a, b + 1) === 2 ? 1 : 0);
  }
  const d = out.d.slice(), o = (x, y) => x >= 0 && y >= 0 && x < out.w && y < out.h && d[y * out.w + x];
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) if (!d[y * out.w + x] && (o(x - 1, y) || o(x + 1, y) || o(x, y - 1) || o(x, y + 1))) out.d[y * out.w + x] = 3;
  return out;
}

/* ---------- fish ---------- */
const spots = (u, v, n, size) => { const a = floor(u * n), b = floor((v + 1) * n / 3); return hypot(u * n - a - .3 - mix(a * 31 + b * 7) * .4, (v + 1) * n / 3 - b - .5) < size; };
// long: adult length. tail, fan, fork: tail length, height and notch. deep: body height. top, low: fins as [from, to, height].
const FORMS = {
  guppy: { long: 27, tail: .4, fan: .27, fork: 0, deep: .3, skew: 1.2, top: [.3, .6, .12], mark: (u, v, x, y) => v > .3 ? 2 : tone(x, y, .5 - u * .55), web: (q, v, x, y) => tone(x, y, .15 + q * .55) },
  tetra: { long: 23, tail: .26, fan: .17, fork: .75, deep: .3, skew: 1.15, top: [.35, .6, .13], low: [.2, .55, .08], mark: (u, v, x, y) => abs(v + .1) < .3 && u < .88 ? 1 : v > .3 && u < .55 ? tone(x, y, .5) : 2 },
  gold: { long: 37, tail: .36, fan: .3, fork: .55, deep: .46, skew: 1.15, top: [.25, .75, .13], low: [.25, .5, .1], mark: (u, v, x, y) => v > .45 || u > .74 ? 2 : (x + (y >> 1) * 2) % 4 === 0 && y % 2 === 0 ? 1 : 2 },
  clown: { long: 33, tail: .2, fan: .16, fork: 0, deep: .42, skew: 1.1, top: [.15, .8, .1], low: [.2, .5, .1], mark: u => abs(u - .68) < .07 || abs(u - .36) < .08 || u < .07 ? 2 : 1 },
  angel: { long: 33, tail: .22, fan: .17, fork: .3, deep: .66, skew: 1, top: [.05, .55, .42, 2.2], low: [.05, .55, .42, 2.2], mark: u => abs(u - .8) < .055 || abs(u - .5) < .08 || abs(u - .16) < .06 ? 1 : 2 },
  puffer: { long: 33, tail: .18, fan: .11, fork: 0, deep: .66, skew: 1, round: .7, spikes: true, mark: (u, v) => v < .05 && spots(u, v, 7, .3) ? 1 : 2 },
  koi: { long: 47, tail: .24, fan: .17, fork: .5, deep: .26, skew: 1.2, top: [.35, .7, .08], low: [.5, .65, .08], mark: (u, v) => sin(u * 13 + 1) + sin(v * 3 + u * 7) > .75 && u < .82 ? 1 : 2 },
  cat: { long: 49, tail: .22, fan: .12, fork: .35, deep: .25, skew: 1.45, top: [.5, .68, .13], low: [.1, .5, .05], whiskers: true, mark: (u, v, x, y) => tone(x, y, .7 - (v + .6) * .75) },
  angler: { long: 41, tail: .24, fan: .15, fork: 0, deep: .62, skew: 1.35, round: .75, top: [.15, .45, .1], low: [.2, .4, .08], lamp: true, mark: (u, v, x, y) => tone(x, y, .8 - max(0, v) * .5) },
  whale: { long: 106, tail: .17, fan: .13, fork: .5, deep: .23, skew: 1.35, round: .75, top: [.36, .5, .09], low: [.5, .66, .08], mark: (u, v, x, y) => v > .35 ? 2 : u < .86 && spots(u, v, 22, .24) ? 2 : u > .7 && u < .76 && x % 3 === 0 && abs(v) < .3 ? 2 : 1 },
};
function fish(form, L, frame) {
  const s = form, half = L * s.deep / 2, up = s.top ? L * s.top[2] : 0, down = s.low ? L * s.low[2] : 0, tall = max(half + max(up, down), L * s.fan) + 4;
  const g = grid(L + 8, tall * 2 + 2), cy = tall, root = L * s.tail, body = L - root;
  const fin = (f, u) => u > f[0] && u < f[1] ? L * f[2] * sin(PI * ((f[1] - u) / (f[1] - f[0])) ** (1 / (f[3] ?? 1.5))) : 0;
  const bend = x => sin(frame * PI / 2 + (1 - x / L) * 2) * L * .05 * (1 - x / L) ** 1.6;
  const high = u => half * sin(PI * min(1, (u * .93 + .07)) ** s.skew) ** (s.round ?? .85);
  each(g, (x, y) => {
    if (x > L) return 0;
    const u = (x - root) / body, v = y - cy - bend(x);
    if (u >= 0 && u <= 1) {
      const h = high(u);
      if (abs(v) <= h) return s.mark(u, v / h, x, y);
      if (s.top && v < 0 && -v <= h + fin(s.top, u)) return x % 3 ? 2 : 1;
      if (s.low && v > 0 && v <= h + fin(s.low, u)) return x % 3 ? 2 : 1;
    }
    if (x < root + 2) {
      const q = max(0, 1 - x / root), h = L * s.fan * (.18 + .82 * q ** .8);
      if (abs(v) <= h && !(q > .3 && abs(v) < h * s.fork * (q - .3) / .7)) return s.web ? s.web(q, v, x, y) : abs(round(v)) % 3 === 2 && q > .15 ? 1 : 2;
    }
    return 0;
  });
  if (s.spikes) for (let u = .12; u < .85; u += .12) { const x = root + body * u, h = high(u); line(g, x, cy + bend(x) - h, x - L * .03, cy + bend(x) - h - L * .07, 1); line(g, x, cy + bend(x) + h, x - L * .03, cy + bend(x) + h + L * .07, 1); }
  if (s.whiskers) for (const [dx, dy] of [[.02, .11], [-.05, .13], [.07, .04]]) line(g, L - 2, cy + 1, L - 2 + L * dx, cy + L * dy, 1);
  if (s.lamp) {
    const x = root + body * .7, y = cy - high(.7);
    line(g, x, y, x + L * .06, y - L * .14, 1); line(g, x + L * .06, y - L * .14, x + L * .24, y - L * .1, 1);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put(g, x + L * .24 + a, y - L * .1 + b, 2);
    for (let i = 0; i < L * .24; i++) { put(g, L - 2 - i, cy + L * .09 + (i % 4 < 2 ? 0 : 1), 2); put(g, L - 2 - i, cy + L * .09 + 2, 1); }
  }
  // Eye: a paper ring keeps it readable on dark fish.
  const ex = root + body * .84, ey = cy + bend(ex) - high(.84) * .25, big = L >= 26;
  for (let a = -1; a <= (big ? 2 : 1); a++) for (let b = -1; b <= (big ? 2 : 1); b++) put(g, ex + a, ey + b, 2);
  for (let a = 0; a <= (big ? 1 : 0); a++) for (let b = 0; b <= (big ? 1 : 0); b++) put(g, ex + a, ey + b, 1);
  if (L >= 24 && !s.lamp) { const px = root + body * .58, py = cy + half * .25; for (let i = 0; i < L * .13; i++) { put(g, px - i, py + i * .6, 2); put(g, px - i, py + i * .6 + 1, 1); put(g, px - i, py + i * .6 - 1, 1); } }
  return finish(g);
}
const HORSE = ['.....aa.a.......', '....aaaaaa......', '...aaaaaaaa.....', '...aaakkaaaaaaa.', '..aaaakkaaaaaaa.', '..aaaaaaaa......', '...aaaaaaa......', '....aaaaa.......', '...akaaaaa......', '..bakaaaaaa.....', '.bbaakaaaaaa....', 'bbbaakaaaaaa....', '.bbaakaaaaaa....', '..baakaaaaaa....', '...aakaaaaa.....', '...aaakaaaa.....', '....aakaaa......', '....aaakaa......', '.....aakaa......', '.....aaaka......', '......aaaa......', '......aaka..aa..', '.......aaa.a..a.', '.......aaka...a.', '........aaa..aa.', '.........aaaaa..', '..........aaa...'];
const ODD = {
  horse: { long: 26, draw(L, frame) {
    const k = L / 16, g = grid(16 * k, 27 * k);
    each(g, (x, y) => { const c = HORSE[min(26, floor(y / k))]?.[min(15, floor(x / k))]; return c === 'a' ? 2 : c === 'k' ? 1 : c === 'b' ? (y + frame) % 3 ? 2 : 1 : 0; });
    return finish(g);
  } },
  jelly: { long: 27, draw(L, frame) {
    const wide = L / 2 * [1, .93, .86, .93][frame], g = grid(L + 6, L * 1.7), cx = L / 2 + 2, h = L * .55;
    for (let i = -2; i <= 2; i++) for (let y = h - 1; y < L * (1.55 - abs(i) * .16); y++) put(g, cx + i * wide * .36 + sin(y / 4 + frame * PI / 2 + i) * 1.6, y, 2);
    each(g, (x, y) => { const u = (x - cx) / wide, v = (h - y) / h; return y <= h && u * u + v * v <= 1 ? y > h - 2 ? (x % 4 < 2 ? 1 : 2) : abs(hypot(u, v) - .62) < .07 && v > .15 ? 1 : v > .55 ? 2 : tone(x, y, .22) : 0; });
    return finish(g);
  } },
  turtle: { long: 45, draw(L, frame) {
    const g = grid(L + 4, L * .8), cx = L * .46, cy = L * .36, flap = [0, .12, .2, .1][frame] * L;
    for (let i = 0; i <= L * .3; i++) for (let w = 0; w < L * .1 * (1 - i / L * 2.4); w++) { put(g, cx + L * .22 - i * .75 + w, cy + L * .04 + i * .5 + flap * i / (L * .3) - L * .04, tone(round(i), round(w), .25)); if (i < L * .16) put(g, cx - L * .28 - i * .8 + w, cy + L * .05 + i * .45 - flap * .3, tone(round(i), round(w), .25)); }
    each(g, (x, y) => {
      if (hypot((x - L * .86) / (L * .115), (y - cy + L * .02) / (L * .09)) <= 1 || (x > cx && x < L * .8 && abs(y - cy) < L * .05)) return 2;
      const u = (x - cx) / (L * .34), v = (y - cy) / (L * .2);
      if (u * u + v * v > 1 || v > .55) return 0;
      if (v > .38) return 2;
      return (abs((u * 3 + 9.5) % 1 - .5) > .4 || abs(v + .15) < .09) ? 2 : tone(x, y, .85);
    });
    put(g, L * .89, cy - L * .04, 1); put(g, L * .89 + 1, cy - L * .04, 1);
    return finish(g);
  } },
  manta: { long: 72, draw(L, frame) {
    const g = grid(L + 4, L * .78), cy = L * .39, flap = [.3, .1, -.18, .1][frame] * L;
    line(g, 0, cy + 2, L * .4, cy, 1); line(g, 0, cy + 3, L * .4, cy + 1, 1);
    each(g, (x, y) => {
      const u = x / L, v = y - cy;
      const wing = (side, tip) => { const s = v * side / (tip || 1); return s >= 0 && s <= 1 && u > .36 + s * .1 && u < .84 - s ** 1.3 * .36; };
      if (hypot((u - .66) / .3, v / (L * .085)) <= 1) return v > L * .03 ? 2 : u > .84 ? 2 : 1;
      if (wing(1, L * .1 + abs(flap))) return tone(x, y, .3);
      if (wing(-1, L * .08 + abs(flap) * .8)) return 1;
      return u >= .92 && u < 1 && (abs(v - L * .035) < 1.5 || abs(v + L * .045) < 1.5) ? 2 : 0;
    });
    for (let a = -1; a < 3; a++) for (let b = -1; b < 3; b++) put(g, L * .84 + a, cy - 2 + b, a >= 0 && a < 2 && b >= 0 && b < 2 ? 1 : 2);
    return finish(g);
  } },
  oar: { long: 124, draw(L, frame) {
    const g = grid(L + 4, L * .32), mid = x => L * .16 + sin(x / L * PI * 2.6 + frame * PI / 2) * L * .055 * (1.15 - x / L);
    each(g, (x, y) => {
      if (x > L) return 0;
      const h = L * .034 * min(1, .25 + x / L * 1.8) * (x > L * .95 ? (L - x) / (L * .05) * .7 + .3 : 1), v = y - mid(x);
      if (abs(v) <= h) return x > L * .93 ? 2 : (x % 7 < 2 && abs(v) < h * .6) ? 1 : 2;
      const crest = L * (.018 + (x > L * .87 && x < L * .95 ? .07 : 0));
      return v < 0 && -v < h + crest ? x % 3 ? 2 : 1 : 0;
    });
    put(g, L * .965, mid(L * .965) - 1, 1); put(g, L * .965 + 1, mid(L * .965) - 1, 1);
    return finish(g);
  } },
};
const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) { if (kept.size > 1500) kept.clear(); kept.set(key, make()); } return kept.get(key); };
export const fishLong = kind => (FORMS[kind] ?? ODD[kind]).long;
export function fishShape(kind, long, frame = 0) {
  const L = max(9, round(long));
  return once(`${kind}/${L}/${frame}`, () => FORMS[kind] ? fish(FORMS[kind], L, frame) : ODD[kind].draw(L, frame));
}

/* ---------- plants ---------- */
export const PLANT_SIZE = { grass: [34, 34], kelp: [30, 116], leaf: [40, 58], red: [36, 50], coral: [50, 46], lily: [40, 0] };
// room is the way up to the surface, for the lily. phase runs from 0 to 11 and sways the plant.
export function plantShape(kind, id, grow, phase, room) {
  const [wide, full] = PLANT_SIZE[kind], tall = max(4, round((full || room) * (.1 + .9 * grow)));
  return once(`${kind}/${id}/${tall}/${phase}/${grow === 1}`, () => {
    const g = grid(wide + 14, tall + 14), cx = g.w / 2, base = g.h - 1;
    const sway = dy => sin(phase * PI / 6 + dy / 17 + id * 1.7) * min(4, dy / 14);
    const dot = (dx, dy, v) => put(g, cx + dx, base - dy, v);
    // A leaf: paper with an ink edge, or ink.
    const leaf = (x, y, dir, len, fat, rise, v) => { for (let i = 0; i <= len; i++) { const h = fat * sin(PI * min(1, (i + 1) / (len + 1)) ** .8), my = y + sin(i / len * PI * .7) * rise; for (let k = -h; k <= h; k++) dot(x + dir * i, my + k, v); } };
    if (kind === 'grass') for (let b = 0; b < 15; b++) {
      const high = tall * (.5 + .5 * mix(id * 31 + b)), lean = (b - 7) / 11;
      for (let y = 0; y < high; y++) { const x = (b - 7) * 1.7 + lean * y * y / 40 + sway(y * 2); dot(x, y, 1); if (b % 3 === 0 && y < high * .7) dot(x + 1, y, 1); }
    } else if (kind === 'kelp') for (const [dx, k, v] of [[-6, .7, 1], [5, 1, 2]]) {
      const high = tall * k;
      for (let y = 5, n = 0; y < high; y += 7, n++) leaf(dx + sway(y), y, n % 2 ? 1 : -1, min(10, 3 + (high - y) / 4), 1.7, 5, v);
      for (let y = 0; y < high; y++) { dot(dx + sway(y), y, 1); if (y < high * .6) dot(dx + sway(y) + 1, y, 1); }
    } else if (kind === 'leaf' || kind === 'red') {
      for (let y = tall - 2, n = 0; y > 2; y -= kind === 'leaf' ? 7 : 5, n++) for (const d of [-1, 1]) leaf(sway(y), y, d, min(kind === 'leaf' ? 17 : 14, 3 + n * 3), kind === 'leaf' ? 2.6 : 1.3, kind === 'leaf' ? 5 : 8, kind === 'leaf' ? 2 : 1);
      for (let y = 0; y < tall; y++) dot(sway(y), y, 1);
      if (grow === 1) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const r = hypot(a, b); if (r < 4.3 && (r < 1.5 || abs(sin(Math.atan2(b, a) * 2.5)) > .3)) dot(sway(tall) + a, tall + 3 + b, r < 1.5 ? 1 : 2); }
    } else if (kind === 'coral') {
      const branch = (x, y, a, len, n) => {
        for (let s = 0; s < len; s++) for (let w = 0; w <= n; w++) dot(x + sin(a) * s + w - n / 2, y + cos(a) * s, 2);
        if (n) for (const d of [-.42, .38]) branch(x + sin(a) * len, y + cos(a) * len, a + d, len * .74, n - 1);
      };
      const n = grow < .25 ? 1 : grow < .6 ? 2 : 3, len = tall / [0, 1.7, 2.15, 2.45][n];
      for (const a of [-.75, 0, .75]) branch(a * 2, 0, a, len * (a ? .8 : 1), n);
    } else {
      for (let y = 0; y < tall; y++) { dot(sway(y), y, 1); dot(sway(y) + 1, y, y % 8 < 4 ? 1 : 2); }
      const s = sway(tall);
      if (grow < 1) leaf(s - 4, tall, 1, 9, 2, 1, 2);
      else {
        for (let x = -18; x <= 18; x++) for (let y = 0; y < 3; y++) if (abs(x) < 18 - y * 2) dot(s + x, tall + y, x % 6 === 0 ? 1 : 2);
        for (const [x, h] of [[-7, 4], [-4, 7], [0, 9], [4, 7], [7, 4]]) for (let y = 3; y < 3 + h; y++) for (let w = -1; w <= 1; w++) if (abs(w) < 1 || y < 1 + h) dot(s + x + w, tall + y, 2);
      }
    }
    return finish(g);
  });
}

/* ---------- rocks ---------- */
// Light comes from the top left; darker sides get more dots.
const lump = (x, y, cx, cy, rx, ry) => { const u = (x - cx) / rx, v = (y - cy) / ry; return y <= cy && u * u + v * v <= 1 + sin(x * .7) * .04 + sin(x * .31 + 2) * .05 ? max(0, min(.9, .3 + u * .5 + (v + .6) * .3)) : -1; };
const ROCK = {
  pebble: [30, 12, (x, y) => { for (const [a, rx, ry] of [[9, 8, 7], [21, 8, 10], [27, 4, 4]]) { const d = lump(x, y, a, 11, rx, ry); if (d >= 0) return tone(x, y, d); } return 0; }],
  stone: [46, 30, (x, y) => { const d = max(lump(x, y, 20, 29, 19, 28), lump(x, y, 34, 29, 11, 17)); return d < 0 ? 0 : (abs(x - 16 - sin(y / 3) * 1.5) < .8 && y > 12 && y < 23) ? 1 : tone(x, y, d); }],
  shell: [28, 22, (x, y) => { const u = x - 13.5, v = 20 - y, r = hypot(u, v), a = Math.atan2(u, v); if (v < 2) return abs(u) < 5 && v >= 0 ? 2 : 0; return r < 17.5 + abs(sin(a * 4.5 + PI / 2)) * 2 && abs(a) < 1.2 ? abs(sin(a * 4.5)) < .22 || abs(r - 11) < .5 ? 1 : 2 : 0; }],
  arch: [60, 42, (x, y) => { const d = lump(x, y, 30, 41, 29, 40); if (d < 0 || hypot((x - 31) / 12, (41 - y) / 25) < 1) return 0; return tone(x, y, d + (hypot((x - 31) / 15, (41 - y) / 29) < 1 ? .25 : 0)); }],
  castle: [50, 54, (x, y) => {
    const tower = x < 13 || x > 36, top = tower ? (y < 5 ? (x % 5 < 3 ? 0 : 9) : 0) : (y < 23 ? (x % 6 < 3 ? 18 : 99) : 18);
    if (y < top || (!tower && y < 18)) return 0;
    if (tower && y >= 5 && y < 50 && (x === 0 || x === 49)) return 0;
    const t = x > 36 ? x - 37 : x;
    if (tower && abs(t - 6) < 2 && y > 12 && y < 20) return 1;
    if (!tower && hypot((x - 24.5) / 6, max(0, 42 - y) / 9) < 1 && y > 30) return 1;
    if (y % 6 === 0 && y > 6) return tone(x, y, .5);
    if ((x + floor(y / 6) * 4) % 9 === 0 && y > 6) return 1;
    return tone(x, y, tower ? max(0, t / 13 - .45) : .06);
  }],
};
export function rockShape(kind, moss = 0) {
  const step = round(moss * 12);
  return once(`${kind}/${step}`, () => {
    const [w, h, f] = ROCK[kind], g = grid(w, h + 4);
    each(g, (x, y) => y < 4 ? 0 : f(x, y - 4));
    // Moss: little tufts on top that later hang down the sides.
    if (step) for (let x = 0; x < w; x++) for (let y = 1; y < g.h - 1; y++) if (g.d[y * w + x] && !g.d[(y - 1) * w + x] && mix(x * 71 + y) < step / 12) {
      const hang = 1 + floor(mix(x * 13 + 5) * step / 1.3);
      for (let k = 0; k < hang && g.d[(y + k) * w + x]; k++) put(g, x, y + k, (x + k) % 2 ? 1 : 2);
      if (mix(x * 5) < .6) put(g, x, y - 1, 1);
      if (step > 6 && mix(x * 9) < .3) put(g, x, y - 2, 1);
    }
    return finish(g);
  });
}
