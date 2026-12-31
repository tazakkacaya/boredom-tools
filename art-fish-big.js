// The larger fish: goldfish, loaches, plecos and cichlids. art-fish.js lists them with the others.
// They have their own drawing engine, because their fins are too different: every fin is a sheet of rays from a root line to an edge line.
import { STRAINS } from './fish-facts.js';
import { COLOR, base, plainOver, recolor, swimSide, tube, E, FREE, N, PI, abs, ceil, clamp, cos, crisp, curve, darker, finish, floor, grid, hue, hypot, lerp, lighter, line, max, min, mix, put, round, sin, tone, profile, each } from './art-core.js';
import { longer } from './art-young.js';

const ink = name => E(1, name), pale = name => E(2, name);
// Soft random blotches from 0 to 1, one lump per unit.
const cloud = (x, y, seed = 0) => {
  const a = floor(x), b = floor(y), s = t => t * t * (3 - 2 * t), at = (i, j) => mix((a + i) * 7919 + (b + j) * 104729 + seed * 131 + 9e5), tx = s(x - a), ty = s(y - b);
  return lerp(lerp(at(0, 0), at(1, 0), tx), lerp(at(0, 1), at(1, 1), tx), ty);
};
// Round dots in staggered rows, gap pixels apart.
const dots = (x, y, gap, r) => { const row = floor(y / gap), a = (x + (row & 1) * gap / 2) % gap - gap / 2 + .5, b = y - row * gap - gap / 2 + .5; return hypot(a, b) <= r; };
// Leopard cells: 0 on the lines between them, more toward their middles.
const cells = (x, y) => { const a = floor(x), b = floor(y); let d1 = 9, d2 = 9; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const n = i * 7919 + j * 104729 + 9e5, d = hypot(i + .15 + mix(n) * .7 - x, j + .15 + mix(n + 5) * .7 - y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; };
const dither = (p, dark, a, b) => tone(p.x, p.y, dark === .5 ? .5 : crisp(dark)) === 1 ? b : a;

// The outline of a body from [place, height] points, place 0 at the tail to 1 at the nose, as a quick table.
const outline = pts => {
  const c = curve(pts, 14), out = new Float32Array(202); let i = 0;
  for (let k = 0; k <= 200; k++) { const u = k / 200; while (i < c.length - 2 && c[i + 1][0] < u) i++; const [x0, y0] = c[i], [x1, y1] = c[i + 1]; out[k] = max(0, lerp(y0, y1, clamp((u - x0) / max(1e-6, x1 - x0), 0, 1))); }
  out[200] = out[201] = pts.at(-1)[1];
  return u => { const k = clamp(u, 0, 1) * 200, j = floor(k); return lerp(out[j], out[j + 1], k - j); };
};

// How a form is described. Heights and lengths are shares of the whole length; places on the body run from 0 at the tail to 1 at the nose.
// body: the share of the length that is body. up, down: outlines. bend: how far it swings, speed: how many waves fit in it.
// top, low: fins as { a, b, edge }: roots from a (front) to b (back), edge points [place, height above the body] from front to back.
// tail: edge points [length behind the body, height], top to bottom. far: a second tail behind it.
// side: the flapping fin { u, v, len, wide, turn }. mark(p): body color, where p.v is -1 at the back and 1 at the belly. paint(p): fin color, p.q is 0 at the root and 1 at the edge.
// state 1: a mouthful of eggs under the chin. state 4: a betta that spreads its fins and gill covers. state 5: fins spread, gill covers closed.
const spread = f => ({ ...f, edge: f.edge.map(([u, h]) => [f.a > .8 ? u + .09 : u, h * (f.a > .8 ? 1.05 : 1.2)]) });
// Young: a black fish is still grey, every fin is shorter, the body slimmer, the eye bigger, and the hood of an oranda is only starting.
const younger = (s, y) => { const f = y.fins, slim = o => o.map(([u, h]) => [u, h * y.slim]), soot = s.beard && y.age < .5 ? f => f && (p => { const c = f(p); return base(hue(c)) === COLOR.coal ? recolor(c, COLOR.slate) : c; }) : f => f, short = q => ({ ...q, edge: q.edge.map(([u, h]) => [u < q.b ? q.b + (u - q.b) * f : u, h * f]) });
  return { ...s, mark: soot(s.mark), paint: soot(s.paint), up: slim(s.up), down: slim(s.down), tail: s.tail.map(([x, h]) => [x * f, h * lerp(f, 1, .15)]), far: s.far?.map(([x, h]) => [x * f, h * lerp(f, 1, .15)]), top: s.top?.map(short), back: s.back?.map(short), low: s.low?.map(short), eye: { ...s.eye, r: s.eye.r * y.eye }, cap: s.cap && y.age ? s.cap.map(([u, h, r, n]) => [u, h * lerp(.82, 1, y.age), r * lerp(.45, 1, y.age), n]) : undefined }; };
function draw(s, L, frame, color, state, y) {
  if (y) { L *= longer(y, s.body); s = younger(s, y); }
  if (state > 3) s = { ...s, flow: s.flow * .5, tail: s.tail.map(([x, h]) => [x * .97, h * 1.17]), top: s.top.map(spread), low: s.low.map(spread) };
  const body = L * s.body, up0 = outline(s.up), flat0 = outline(s.down), down0 = state === 1 ? u => flat0(u) + .05 * Math.exp(-(((u - .86) / .07) ** 2)) : flat0, up = u => up0(u) * L, down = u => down0(u) * L, phase = frame * PI / 4;
  const swing = s.bend ?? .05, waves = s.speed ?? 3, stiff = s.stiff ?? 1.8, reach = x => { const k = max(0, (body - x) / L); return L * swing * (s.eel ? (.35 + .65 * k) * .35 : k ** stiff * .16); }, bend = x => sin(phase + max(0, (body - x) / L) * waves) * reach(x);
  const sheets = [], fin = (f, dir) => {
    const edgeOf = dir < 0 ? up : down, n = 10;
    sheets.push({ ...f, dir, root: Array.from({ length: n + 1 }, (_, i) => { const u = lerp(f.a, f.b, i / n); return [u * body, dir * edgeOf(u) * .8]; }), rim: curve(f.edge.map(([u, h]) => [u * body, dir * (edgeOf(u) + h * L)]), 8) });
  };
  const tail = (t, more) => { const u = .07; sheets.push({ ...more, dir: 0, tail: true, root: Array.from({ length: 11 }, (_, i) => [u * body, lerp(-up(u), down(u), i / 10) * .85]), rim: curve(t.map(([x, h]) => [-x * L, h * L]), 8) }); };
  if (s.far) tail(s.far, { back: true });
  for (const f of s.back ?? []) fin({ ...f, back: true }, 1);
  tail(s.tail, {});
  for (const f of s.top ?? []) fin(f, -1);
  for (const f of s.low ?? []) fin(f, 1);
  // The picture is as big as the fish in any frame, so it never jumps.
  let x0 = 0, y0 = 0, y1 = 0; for (let i = 0; i <= 20; i++) { const u = i / 20, m = reach(u * body); y0 = min(y0, -up(u) - m); y1 = max(y1, down(u) + m); }
  for (const f of sheets) for (const [x, y] of f.rim) { const m = reach(x) + (f.tail ? (f.flow ?? s.flow ?? .03) * L : 0); x0 = min(x0, x); y0 = min(y0, y - m); y1 = max(y1, y + m); }
  for (const [u, h, r] of s.cap ?? []) y0 = min(y0, -(h + r) * L);
  for (const [u, , h] of s.threads ?? []) y1 = max(y1, down(u) + h * L * (y?.fins ?? 1) + 2);
  const nose = max(1, ...(s.cap ?? []).map(([u, , r]) => u + r / s.body)), feel = s.whiskers ? L * .05 : 0;
  const cx = ceil(-x0 + L * .02) + 1, cy = ceil(-y0) + 1, g = grid(cx + body * nose + feel + 2, cy + y1 + 2 + feel * .6), p = { L, s }, sway = new Float32Array(g.w + 9); for (let i = 0; i < sway.length; i++) sway[i] = bend(i - cx);

  const sheet = f => {
    const last = f.rim.length - 1, along = (pts, t) => { const k = t * (pts.length - 1), j = min(pts.length - 2, floor(k)), r = k - j; return [lerp(pts[j][0], pts[j + 1][0], r), lerp(pts[j][1], pts[j + 1][1], r)]; };
    let long = 0, tall = 0; for (let i = 1; i <= last; i++) { long += hypot(f.rim[i][0] - f.rim[i - 1][0], f.rim[i][1] - f.rim[i - 1][1]); const a = along(f.root, i / last); tall = max(tall, hypot(f.rim[i][0] - a[0], f.rim[i][1] - a[1])); }
    const flow = (f.flow ?? (f.tail ? s.flow : 0) ?? .03) * L;
    const spot = [0, 0], place = (i, q, a, b) => {
      const ripple = sin(phase - q * 2.6 - i * 1.4) * q * q, x = cx + lerp(a[0], b[0], q) + (f.tail ? 0 : ripple * L * .018);
      spot[0] = round(x); spot[1] = round(cy + lerp(a[1], b[1], q) + (f.tail ? ripple * flow : 0) + sway[max(0, round(x))]);
    };
    const paint = f.paint ?? s.paint, plain = pale(f.back ? s.farFin ?? s.fin : f.fin ?? s.fin); p.f = f;
    const cell = (i, q, x, y) => { if (!paint) return plain; p.i = i; p.q = q; p.x = x; p.y = y + 200; return paint(p); };
    const ni = ceil(long * 1.45) + 2, nq = ceil(tall * 1.4) + 2, spiky = f.jag ?? s.jag ?? 0, rays = max(3, round(long / (L > 60 ? 3.6 : 3)));
    for (let k = 0; k <= ni; k++) {
      const i = k / ni, a = along(f.root, i), b = along(f.rim, i), m = 1 - spiky * abs(sin(i * rays * PI / (s.comb ?? 1))) ** (s.comb ? .7 : 1), n = ceil(hypot(b[0] - a[0], b[1] - a[1]) * 1.3) + 1; let was = -1;
      for (let j = 0; j <= n; j++) { const q = j / n * m; place(i, q, a, b); const [x, y] = spot, key = y * g.w + x; if (key !== was && x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[key] = cell(i, q, x, y); was = key; }
    }
    // A dark line along the sides of a fin keeps it apart from the one behind it.
    if (s.seam) for (const i of f.tail ? [0, 1] : [1]) { const a = along(f.root, i), b = along(f.rim, i); for (let j = 0; j <= nq; j++) { const q = j / nq; place(i, q, a, b); const [x, y] = spot, c = cell(i, q, x, y); put(g, x, y, recolor(E(1, 'coal'), base(hue(c)) + 3 * N)); } }
    // Rays start where there is room for them, so roots never clog.
    for (let k = 1; k < rays; k++) {
      const i = k / rays, a = along(f.root, i), b = along(f.rim, i), a2 = along(f.root, i + 1 / rays), b2 = along(f.rim, i + 1 / rays), len = max(1, hypot(b[0] - a[0], b[1] - a[1])), dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
      const room = q => abs((lerp(a2[0], b2[0], q) - lerp(a[0], b[0], q)) * dy - (lerp(a2[1], b2[1], q) - lerp(a[1], b[1], q)) * dx) * (k & 1 ? 1 : k & 2 ? 2 : 4);
      for (let j = 0; j <= nq; j++) { const q = j / nq; if (q > .97 || room(q) < 2.3) continue; place(i, q, a, b); const [x, y] = spot, c = cell(i, q, x, y), d = darker(c); put(g, x, y, (c & 7) === 1 ? s.inkRays === false ? d : d + 1 : d - 1); }
    }
  };
  for (const f of sheets) sheet(f);
  // Threads under the chest of an angelfish: two fine lines, each with a soft shade beside it.
  (s.threads ?? []).forEach(([u, far, h], n) => {
    const k_ = y?.fins ?? 1, x = cx + u * body, y_ = cy + down(u) * .8, w = far * L * k_, d = (h * L + down(u) * .2) * k_, stir = sin(phase - 1.4 + n) * L * .012, c = curve([[x, y_], [x - w * .16, y_ + d * .36], [x - w * .52 + stir * .5, y_ + d * .76], [x - w + stir, y_ + d]], 8);
    for (const [o, name] of [[1, n ? 'silver-' : 'shade'], [0, n ? 'white' : 'silver']]) for (let i = 1; i < c.length; i++) if (!o || i < c.length * .7) line(g, c[i - 1][0] + o, c[i - 1][1], c[i][0] + o, c[i][1], E(2, name) | FREE);
  });

  // The body, with rows of scales. tube() lays light on the back and shade below. A dark row marks where fins leave it.
  g.f = new Int8Array(g.w * g.h); const fins = g.d.slice(), skin = new Uint8Array(g.w * g.h);
  const scale = s.scales && L > 44 ? max(3, round(L * s.scales)) : 0;
  for (let gx = 0; gx < g.w; gx++) {
    const x = gx - cx, u = (x + .5) / body; if (u < 0 || u > 1) continue;
    const mid = bend(x), slope = s.eel ? hypot(1, bend(x + 1) - mid) : 1, hu = max(.6, up(u) * slope), hd = max(.6, down(u) * slope);
    for (let y = ceil(cy + mid - hu - .5); y <= cy + mid + hd; y++) {
      const dy = y - cy - mid, v = clamp(dy / (dy < 0 ? hu : hd), -1, 1); if (u < .055 * v * v && !s.eel) continue; const yy = round(dy + 200);
      p.u = u; p.v = v; p.x = x; p.y = yy; p.X = x / L; p.Y = dy / L;
      let c = s.mark(p);
      if (scale && v > -.7 && v < .5 && u < .7) { const row = floor(yy / scale * 1.4), t = ((x + (row & 1) * scale / 2) % scale + scale) % scale; if (floor(t) === 0 && round(row * scale / 1.4) !== yy) c = scaleMark(c); }
      put(g, gx, y, c); if (y >= 0 && y < g.h) { skin[y * g.w + gx] = 1; g.f[y * g.w + gx] = tube(v, gx, y); }
    }
  }
  if (color && L > 40) for (let k = g.w; k < skin.length - g.w; k++) if (fins[k] && !skin[k] && (skin[k + g.w] || skin[k - g.w] || skin[k + 1])) g.d[k] = darker(g.d[k]);
  const bare = g.d.slice(), at = (u, v) => [cx + u * body, cy + bend(u * body) + (v < 0 ? up(u) * v : down(u) * v)];
  // Lumps on the head.
  for (const [u, h, r, name] of s.cap ?? []) {
    const X = cx + u * body, Y = cy - h * L + bend(u * body), R = r * L;
    for (let x = floor(X - R); x <= X + R; x++) for (let y = floor(Y - R); y <= Y + R; y++) { const d = hypot(x - X, y - Y); if (d <= R) { const c = E(2, name ?? s.wen); put(g, x, y, d > R - 1.1 && y > Y + R * .2 && L > 30 ? darker(c) - 1 : d < R * .5 && y < Y ? lighter(c) : c); } }
  }
  // The gill cover, a soft curved line behind the eye.
  if (s.gill && L > 40) for (let v = -.5; v <= .62; v += .03) { const [x, y] = at(s.gill - .04 * cos(v * 1.9), v), k = round(y) * g.w + round(x), c = g.d[k]; if (c) g.d[k] = darker(c); }
  if (s.lips) { const [x, y] = at(.97, s.lips); for (let i = 0; i <= L * .06; i++) for (let k = 0; k <= L * .028; k++) if (hypot(i / (L * .06) - .5, k / (L * .028) - .4) < .62) put(g, x - i, y + k, k > L * .028 - 1 ? darker(pale('cream')) - 1 : pale('cream')); }
  plainOver(g, bare, 0);
  s.eel ? swimSide(g, cx + body * .86, L * .5, phase, .34, 9) : swimSide(g, cx + body * .6, L * .85, phase, s.swing ?? (s.lips ? .22 : s.wen ? .24 : .34));
  const was = g.d.slice();
  // A flare seen from the side: the head keeps its shape. The cheek plate lifts from eye level down and shows the red gill behind it, and dark skin bulges out below the throat.
  if (state === 4) {
    const skin = ink(s.beard ?? 'wine'), rim = darker(skin), G = (s.gill ?? .8) - .015, from = G - .015, to = G + .105;
    for (let x = from * body; x <= to * body; x += .5) {
      const q = (x / body - from) / (to - from), [X, Y] = at(x / body, 1), h = L * .085 * (s.fluff ?? 1) * sin(PI * q ** .8) ** .6 - (round(X) % 3 ? 0 : 1);
      for (let y = -1; y <= h; y++) put(g, X - y * .25, Y + y, y > h - 1.3 || round(X) % 3 === 0 ? rim : skin);
    }
    for (let v = -.12; v <= .98; v += .02) {
      const k = (v + .12) / 1.1, [X, Y] = at(G - .035 * cos(v * 1.7), v), wide = L * .042 * sin(PI * min(1, k * .8 + .06));
      for (let x = 0; x <= wide; x++) put(g, X - x, Y, x > wide - 1 ? rim : skin);
      const x = round(X + 1), y = round(Y), c = g.d[y * g.w + x]; if (c) put(g, x, y, lighter(c));
    }
  }
  // Side fin: a small rayed fan that flaps.
  if (s.side && L > 22) {
    const { u, v, len, wide, turn = .5, fin: name = s.fin, paint } = s.side, [X, Y] = at(u, v), T = turn + sin(phase * 2) * (s.side.flap ?? .2), R = len * L;
    const cellAt = (q, x, y) => { const c = paint ? (paint === true ? s.paint : paint)({ q, x, y: y + 200, L, s, f: {} }) : pale(name); return paint ? c : lighter(c); };
    for (let a = -1; a <= 1; a += .7 / R) for (let r = 0; r <= R * (1 - .3 * abs(a) ** 2.5); r += .6) { const w = T + a * wide, x = round(X - cos(w) * r), y = round(Y + sin(w) * r), c = cellAt(r / R, x, y); put(g, x, y, c); }
    const n = max(2, round(R * wide / 2.2)); if (R > 7) for (let k = 0; k <= n; k++) { const a = k / n * 2 - 1, end = R * (1 - .3 * abs(a) ** 2.5); for (let r = k && k < n ? R * .4 : 0; r <= end; r += .6) { const w = T + a * wide, x = round(X - cos(w) * r), y = round(Y + sin(w) * r), c = cellAt(r / R, x, y); put(g, x, y, (c & 7) === 1 ? darker(c) + 1 : darker(c) - 1); } }
  }
  for (const [u, v, dx, dy, fork] of L > 20 ? s.whiskers ?? [] : []) { const [x, y] = at(u, v), c = E(5, s.feeler ?? 'edge') | FREE, stir = sin(phase + dx * 40) * L * .006; line(g, x, y, x + dx * L, y + dy * L + stir, c); if (fork && L > 44) line(g, x + dx * L * .55, y + dy * L * .55, x + dx * L * .55 + dy * L * fork, y + dy * L * .9, c); }
  if (s.eggs && L > 30) { const [x, y] = at(.7, 1); put(g, x, y, E(2, 'white')); put(g, x, y + 1, E(2, 'white')); put(g, x - 1, y + 1, E(2, 'white')); } // the egg spot of a female betta
  // Mouth, then the eye: a pupil in a light ring, with a glint.
  if (s.mouth && L > 26) { const [x, y] = at(.995, s.mouth.v ?? .1), n = L * (s.mouth.len ?? .035); line(g, x, y, x - n, y + n * (s.mouth.drop ?? .4), E(1, s.mouth.color ?? 'edge')); }
  const speck = L * s.eye.r < .42, r = speck ? .5 : max(.75, L * s.eye.r), snap = v => speck ? round(v) : r < 2.2 ? floor(v) + .5 : round(v), [ax, ay] = at(s.eye.u, s.eye.v), ex = snap(ax), ey = snap(ay), ring = r + (r > 2.8 ? 1.3 : .9);
  for (let x = floor(ex) - 7; x <= ex + 7; x++) for (let y = floor(ey) - 7; y <= ey + 7; y++) { const d = hypot(x - ex, y - ey); if (d <= r) put(g, x, y, E(1, s.eye.pupil ?? 'coal')); else if (d <= ring && !speck && (!color || L > 26 || s.eye.clear)) put(g, x, y, E(2, color && y > ey + r * .6 && (s.eye.ring ?? 'white') === 'white' ? 'silver' : s.eye.ring ?? 'white')); else if (r > 1.4 && d <= ring + .9 && s.eye.rim) put(g, x, y, E(1, s.eye.rim)); }
  if (L > 22 && !speck) { const gx = ex + (r < 2.2 ? .5 : r * .45), gy = ey - (r < 2.2 ? .5 : r * .45); put(g, gx, gy, pale('white')); if (r > 2.6) { put(g, gx - 1, gy, pale('white')); put(g, gx, gy + 1, pale('white')); } }
  plainOver(g, was);
  return finish(g, color, !s.comb, true); // gaps between the spikes of a crowntail stay open
}
// One soft step down for the marks between scales. They stay paper in black and white.
const scaleMark = c => hue(c) > N && hue(c) <= 2 * N ? c : darker(c);

/* ---------- goldfish ---------- */
const gold = { long: 128, body: .76, scales: .045, gill: .78, fin: 'peach', bend: .04, flow: .06, jag: .04,
  up: [[0, .056], [.12, .064], [.35, .115], [.58, .15], [.76, .135], [.9, .092], [.97, .054], [1, 0]], down: [[0, .056], [.12, .064], [.35, .12], [.56, .148], [.76, .128], [.9, .088], [.97, .054], [1, 0]],
  tail: [[.25, -.17], [.28, -.14], [.23, -.07], [.15, 0], [.23, .07], [.28, .14], [.25, .17]],
  top: [{ a: .68, b: .2, edge: [[.61, .1], [.52, .115], [.38, .08], [.24, .065], [.12, .065], [.12, .035]] }],
  low: [{ a: .58, b: .48, edge: [[.46, .12], [.4, .125], [.38, .085], [.42, .03]] }, { a: .27, b: .15, edge: [[.17, .11], [.1, .12], [.07, .075], [.1, .02]] }],
  side: { u: .7, v: .5, len: .11, wide: .42, turn: .55 }, eye: { u: .88, v: -.2, r: .017, rim: 'gold' }, mouth: { v: .15 },
  mark: p => p.v > .5 ? pale('cream') : p.v > .3 ? dither(p, .5, pale('peach'), pale('cream')) : p.v < -.2 ? ink2(p, 'orange', .35) : dither(p, .5, pale('orange'), pale('peach')) };
// A paper color that gets a few ink dots in black and white.
const ink2 = (p, name, dark) => E(tone(p.x, p.y, dark), name);
const egg = { ...gold, farFin: 'orange', long: 114, body: .6, gill: .76, bend: .045, jag: .07, flow: .08, scales: .055,
  up: [[0, .055], [.12, .075], [.35, .165], [.56, .2], [.74, .168], [.88, .112], [.97, .058], [1, 0]], down: [[0, .055], [.12, .085], [.34, .2], [.54, .232], [.74, .182], [.88, .114], [.97, .06], [1, 0]],
  far: [[.28, -.3], [.36, -.27], [.36, -.17], [.27, -.06], [.33, .04], [.35, .12], [.27, .16]],
  tail: [[.33, -.16], [.41, -.1], [.4, 0], [.29, .08], [.38, .19], [.37, .29], [.27, .32]],
  top: [{ a: .74, b: .28, edge: [[.62, .165], [.5, .195], [.36, .14], [.2, .1], [.1, .09], [.16, .04]] }],
  back: [{ a: .3, b: .16, edge: [[.14, .1], [.04, .13], [0, .08], [.06, .03]] }],
  low: [{ a: .58, b: .46, edge: [[.46, .13], [.38, .15], [.32, .1], [.38, .02]] }, { a: .3, b: .14, edge: [[.18, .13], [.08, .17], [.02, .1], [.08, .02]] }],
  side: { u: .7, v: .42, len: .15, wide: .42, turn: .55 }, eye: { u: .875, v: -.16, r: .02, rim: 'gold' } };
const oranda = { ...egg, long: 132, body: .56, fin: 'peach', flow: .1, wen: 'orange',
  up: [[0, .05], [.12, .068], [.35, .15], [.58, .18], [.78, .152], [.92, .1], [.985, .045], [1, 0]], down: [[0, .05], [.12, .076], [.35, .176], [.56, .2], [.78, .154], [.92, .094], [.985, .045], [1, 0]],
  far: [[.28, -.26], [.37, -.23], [.4, -.12], [.3, -.03], [.39, .08], [.4, .16], [.32, .2]],
  tail: [[.3, -.15], [.4, -.09], [.42, .02], [.3, .09], [.39, .2], [.37, .3], [.25, .34]],
  top: [{ a: .7, b: .26, edge: [[.58, .19], [.45, .225], [.29, .165], [.13, .115], [.02, .105], [.12, .045]] }],
  back: [{ a: .3, b: .16, edge: [[.12, .13], [0, .19], [-.05, .11], [.05, .03]] }],
  low: [{ a: .58, b: .46, edge: [[.44, .16], [.34, .2], [.27, .13], [.37, .02]] }, { a: .3, b: .14, edge: [[.18, .17], [.04, .24], [-.04, .15], [.07, .02]] }],
  cap: [[.75, .158, .034], [.81, .16, .038], [.875, .143, .039], [.935, .106, .039], [.98, .06, .034], [.82, .11, .042], [.9, .088, .042], [.99, .018, .026], [.82, -.08, .034], [.885, -.068, .034], [.94, -.034, .027]],
  eye: { u: .87, v: -.2, r: .02, rim: 'gold' }, mouth: { v: .4, len: .03 } };
const calico = (red, black) => p => { const k = p.L * .1, a = cloud(p.x / k + 3, p.y / k, 4), b = cloud(p.x / (k * .32), p.y / (k * .32), 7); return b > .77 && p.v < .6 ? ink('coal') : a > red && p.v < .7 ? E(tone(p.x, p.y, .35), 'orange') : p.v < black ? dither(p, .5, pale('blue+'), pale('silver')) : pale('white'); };
const koi = (more, name) => p => { const k = p.L * .12; return cloud(p.x / k + 4, p.y / k * .6, 21) - p.v * .22 > more && p.v < .6 ? E(tone(p.x, p.y, .45), name) : pale('white'); };
const calicoFin = p => { const k = p.L * .045; return cloud(p.x / k, p.y / k, 11) > .74 ? ink('edge') : pale(p.q < .3 ? 'silver' : 'white'); };

/* ---------- loaches ---------- */
const kuhli = { long: 82, body: .9, eel: true, bend: .075, speed: 7.5, flow: .02, fin: 'peach', feeler: 'brown',
  up: [[0, .036], [.2, .04], [.6, .045], [.85, .045], [.95, .036], [1, 0]], down: [[0, .036], [.2, .04], [.6, .045], [.85, .043], [.95, .032], [1, 0]],
  tail: [[.05, -.045], [.085, -.036], [.1, 0], [.085, .036], [.05, .045]],
  top: [{ a: .36, b: .28, edge: [[.31, .045], [.26, .045], [.25, .01]] }], low: [{ a: .24, b: .17, edge: [[.18, .04], [.14, .04], [.14, .01]] }, { a: .5, b: .46, edge: [[.45, .035], [.42, .03], [.44, .005]] }],
  side: { u: .83, v: .6, len: .07, wide: .35, turn: .6 }, eye: { u: .925, v: -.25, r: .014 }, whiskers: [[.99, .1, .035, .012], [.985, .5, .025, .035], [.96, .8, .008, .04]],
  mark: p => { const w = p.u * 9.4 + .2, k = abs(w % 1 - .5), wide = p.v < .1 ? .3 : .3 - (p.v - .1) * .34; return p.u > .9 ? abs(p.u - .925) < .022 ? ink('bark') : pale('gold+') : k < wide ? ink('bark') : pale(p.v > .35 ? 'cream' : 'gold'); } };
const wedge = (p, at, top, low, lean = 0) => { const c = at + lean * p.v, w = lerp(top, low, (p.v + 1) / 2) / 2; return abs(p.u - c) < w; };
const clown = { long: 122, body: .76, bend: .055, flow: .05, fin: 'red', gill: 0, feeler: 'orange-', jag: .03,
  up: [[0, .055], [.12, .065], [.35, .125], [.58, .165], [.78, .135], [.92, .075], [.98, .03], [1, 0]], down: [[0, .05], [.12, .058], [.35, .1], [.6, .115], [.8, .1], [.92, .07], [.98, .035], [1, 0]],
  tail: [[.27, -.19], [.3, -.155], [.22, -.07], [.13, 0], [.22, .07], [.3, .155], [.27, .19]],
  top: [{ a: .56, b: .36, edge: [[.44, .13], [.36, .135], [.31, .08], [.31, .02]], paint: p => p.q < .42 ? ink('coal') : pale('red') }],
  low: [{ a: .5, b: .41, edge: [[.41, .11], [.35, .115], [.34, .07], [.38, .01]] }, { a: .25, b: .15, edge: [[.16, .1], [.1, .105], [.08, .06], [.11, .01]], paint: p => p.q < .4 ? ink('coal') : pale('red') }],
  side: { u: .74, v: .65, len: .12, wide: .3, turn: .45, fin: 'red' }, eye: { u: .855, v: -.12, r: .02, clear: true }, mouth: { v: .5, len: .03, drop: .1 },
  whiskers: [[.99, .4, .035, .03], [.975, .7, .02, .05], [.95, .85, 0, .05]],
  mark: p => wedge(p, .845, .15, .07, -.01) || wedge(p, .53, .24, .05, .03) || wedge(p, .17, .24, .13, -.02) ? ink('coal') : p.v > .55 ? pale('yellow') : p.v < -.1 ? pale('orange') : dither(p, .5, pale('orange'), pale('gold')) };
const yoyo = { ...clown, long: 84, body: .78, fin: 'silver', bend: .055, feeler: 'edge',
  up: [[0, .055], [.12, .062], [.4, .1], [.62, .12], [.8, .105], [.92, .065], [.98, .028], [1, 0]], down: [[0, .05], [.12, .056], [.4, .085], [.62, .092], [.8, .085], [.92, .06], [.98, .03], [1, 0]],
  tail: [[.24, -.15], [.27, -.12], [.2, -.055], [.13, 0], [.2, .055], [.27, .12], [.24, .15]],
  top: [{ a: .56, b: .38, edge: [[.46, .12], [.38, .125], [.34, .075], [.34, .02]] }], low: [{ a: .5, b: .42, edge: [[.42, .09], [.36, .095], [.35, .055], [.39, .01]] }, { a: .25, b: .16, edge: [[.17, .085], [.11, .09], [.09, .05], [.12, .01]] }],
  side: { u: .76, v: .65, len: .11, wide: .3, turn: .45 }, eye: { u: .865, v: -.2, r: .021 }, mouth: { v: .5, len: .03, drop: .1 },
  paint: p => abs(p.q - .42) < .09 || abs(p.q - .78) < .08 ? ink('edge') : pale('silver'),
  // Rings between forked bars, which spell y o y o.
  mark: p => { const w = p.u * 6.2 - .1 + (cloud(p.X * 13, p.Y * 16, 3) - .5) * .42, n = floor(w), t = w - n - .5, bar = n & 1 ? abs(hypot(t * 1.05, (p.v + .12) * .72) - .37) < .12 : p.v < -.15 ? abs(abs(t) - (-.15 - p.v) * .5) < .13 : p.v < .6 && abs(t) < .13; return p.u > .82 ? abs((p.u - .865) * 1.3 - p.v * .1 - .02) < .028 ? ink('edge') : pale(p.v > .3 ? 'white' : 'silver') : bar || p.v < -.55 && cloud(p.X * 16, 2, 5) > .42 ? ink('edge') : pale(p.v > .45 ? 'white' : 'silver'); } };

/* ---------- plecos ---------- */
const sucker = { bend: .04, flow: .035, lips: .55, glow: false, jag: .05 };
const bristle = { ...sucker, long: 92, body: .78, fin: 'brown', skin: ['brown', 'bark'], spot: 'cream', mouth: null,
  up: [[0, .045], [.12, .05], [.35, .09], [.6, .15], [.78, .155], [.92, .1], [.985, .035], [1, 0]], down: [[0, .035], [.12, .04], [.35, .055], [.6, .075], [.85, .075], [.95, .06], [1, 0]],
  tail: [[.22, -.14], [.26, -.11], [.23, -.03], [.22, .04], [.25, .12], [.21, .14]],
  top: [{ a: .66, b: .4, edge: [[.56, .19], [.45, .215], [.33, .17], [.26, .1], [.32, .03]] }, { a: .17, b: .12, edge: [[.11, .055], [.07, .05], [.09, .01]] }],
  low: [{ a: .52, b: .42, edge: [[.42, .075], [.34, .08], [.33, .04], [.38, .005]] }, { a: .24, b: .18, edge: [[.18, .05], [.13, .05], [.14, .01]] }],
  side: { u: .72, v: .7, len: .2, wide: .3, turn: .3, flap: .08 }, eye: { u: .8, v: -.55, r: .019, ring: 'cream', clear: true },
  whiskers: [[.93, -.75, .02, -.075, .5], [.965, -.6, .04, -.065, .5], [.99, -.3, .055, -.04, .5], [.995, .1, .055, -.005], [.89, -.88, 0, -.06], [.985, .5, .035, .03]], feeler: 'bark',
  mark: p => { const g = max(5, p.L * .085); return p.v > .72 ? pale(p.s.belly ?? 'tan') : dots(p.x + 60, p.y, g, g * .23) ? pale(p.s.spot) : E(tone(p.x, p.y, p.s.dark ?? .75), dither(p, .55 - p.v * .8, p.s.skin[0], p.s.skin[1])); },
  paint: p => { const g = max(4, p.L * .07); return dots(p.x + 60, p.y, g, g * .2) ? pale(p.s.spot) : E(p.s.dark === 0 ? 2 : 1, p.s.fin); } };
const pleco = { ...sucker, long: 196, body: .77, fin: 'tan', skin: ['tan', 'bark', 'brown-'],
  up: [[0, .038], [.12, .042], [.35, .07], [.6, .115], [.78, .12], [.91, .082], [.98, .03], [1, 0]], down: [[0, .03], [.12, .034], [.35, .045], [.6, .058], [.85, .06], [.95, .048], [1, 0]],
  tail: [[.2, -.145], [.25, -.125], [.2, -.03], [.19, .04], [.26, .13], [.22, .155]],
  top: [{ a: .68, b: .36, edge: [[.61, .2], [.52, .26], [.4, .25], [.29, .19], [.22, .1], [.28, .03]] }, { a: .15, b: .11, edge: [[.1, .045], [.06, .04], [.08, .008]] }],
  low: [{ a: .5, b: .42, edge: [[.42, .075], [.35, .08], [.33, .04], [.38, .005]] }, { a: .22, b: .16, edge: [[.16, .05], [.11, .05], [.12, .01]] }],
  side: { u: .73, v: .7, len: .19, wide: .26, turn: .28, flap: .07, paint: true }, eye: { u: .82, v: -.6, r: .0155, ring: 'cream' }, whiskers: [[.975, .7, .015, .04]], feeler: 'bark',
  mark: p => { const k = max(4, p.L * .062); return p.v > .72 ? pale('cream') : cells((p.x + 60) / k, p.y / k) > .2 ? ink(dither(p, .5 - p.v, 0, 1) ? p.s.skin[1] : p.s.skin[2]) : pale(p.s.skin[0]); }, paint: p => spots(p, .032) };
const spots = (p, k) => { const g = max(4, p.L * k * 1.25); return dots(p.x + 99, p.y, g, g * .3) ? ink(p.s.skin[1]) : pale(p.s.skin[0]); };
const l46 = { ...sucker, long: 66, body: .77, fin: 'white', lips: .5, inkRays: false,
  up: [[0, .045], [.12, .05], [.35, .085], [.6, .135], [.78, .14], [.92, .09], [.985, .03], [1, 0]], down: [[0, .035], [.12, .04], [.35, .055], [.6, .07], [.85, .07], [.95, .055], [1, 0]],
  tail: [[.23, -.16], [.27, -.13], [.21, -.03], [.2, .04], [.26, .13], [.22, .16]],
  top: [{ a: .66, b: .42, edge: [[.57, .19], [.46, .21], [.36, .14], [.3, .08], [.35, .02]] }, { a: .17, b: .12, edge: [[.11, .05], [.07, .045], [.09, .01]] }],
  low: [{ a: .52, b: .42, edge: [[.42, .085], [.34, .09], [.33, .045], [.38, .005]] }],
  side: { u: .72, v: .7, len: .2, wide: .28, turn: .3, flap: .08, paint: p => abs(p.q % .36 - .24) < .075 ? ink('coal') : pale('white') }, eye: { u: .81, v: -.5, r: .024, ring: 'aqua' }, mouth: null,
  // Stripes run along the body, lean up toward the back, and turn upright on the snout.
  mark: p => p.v > .75 ? pale('white') : p.u > .9 ? abs((p.u - .945) * 1 + p.v * .02) < .017 ? ink('coal') : pale('white') : sin((p.Y + p.X * .16 + .01) * PI * 2 / .074) > .1 ? ink('coal') : pale('white'),
  paint: p => (p.q * (p.f.tail ? 2.7 : 2.3) + .15) % 1 > .56 ? ink('coal') : pale('white') };

// A pleco on the back wall or on the face of a stone, seen from above, nose to the right. Drawn after commons.wikimedia.org: Hypancistrus zebra4305.jpg and Ancistrus temminckii (Mitaraka Mountains):
// a broad wedge that is widest just behind the eyes, side fins spread flat on the wall, belly fins behind them, the back fin folded along the middle, and a narrow tail, because that fin stands upright.
const ABOVE = profile([[0, .026], [.14, .036], [.34, .066], [.54, .1], [.68, .126], [.79, .134], [.89, .112], [.96, .072], [1, 0]]);
function fromAbove(s, kind, L, frame, color) {
  const body = L * s.body, tail = L - body, wide = kind === 'pleco' ? .86 : 1, pad_ = ceil(L * .3), g = grid(L + 14 + L * .06, pad_ * 2 + 5), cy = pad_ + 2, x0 = tail + 4, ph = frame * PI / 4;
  const sway = u => sin(ph - (1 - u) * 2.6) * L * .03 * max(0, 1 - u * 1.15) ** 1.3, P = (x, y, u, v, q = 0) => ({ x, y, X: x / L, Y: y / L, u, v, q, L, s, f: {} });
  const zebra = (u, v) => { const a = abs(v); if (u > .87) return a < .16 || a > .44 && a < .74; if (u > .775) return a > .3 && u < .835 || u > .835; if (u > .735) return false; const w = a * (1 - (.735 - u) * .28); return !(w > .3 && w < .46 || w > .74 && w < .9); };
  const skin = (x, y, u, v) => kind === 'l46' ? zebra(u, v) ? ink('coal') : pale('white') : s.mark(P(x, y, min(u, .9), -.12 - abs(v) * .3));
  const fin = (u, v, turn, len, spread, side) => { // a flat fan with a strong first ray
    const X = x0 + u * body, Y = cy + sway(u) + side * ABOVE(u) * L * wide * v, R = L * len;
    for (let a = -1; a <= 1; a += .7 / R) { const w = turn + a * spread, out = R * (a > .75 ? 1 : .94 - .34 * (1 - a) * .5 - .05 * (round((a + 1) * 7) & 1)); for (let d = 0; d <= out; d += .55) { const px = X - cos(w) * d, py = Y + side * sin(w) * d, c = s.paint(P(round(px), round(py), u, .2, d / R)); put(g, px, py, a > .84 ? kind === 'l46' ? pale('white') : darker(c) : abs(sin((a + 1) * 9)) > .93 && kind !== 'l46' ? darker(c) : c); } }
  };
  const flap = sin(ph * 2) * .05; for (const d of [-1, 1]) { fin(.5, .75, .42 + flap, .17, .3, d); fin(.77, .8, .66 - flap, .27, .38, d); }
  // The tail fin on its edge, a little to one side.
  for (let i = 0; i <= tail + 2; i += .5) { const q = i / tail, w = L * (.016 + .03 * q), lean = sway(0) + sin(ph - 2.9) * L * .035 * q; for (let k = -w; k <= w; k += .5) if (i < tail * (.72 + .28 * abs(k / w))) put(g, x0 - i + 2, cy + lean + k, s.paint({ ...P(round(x0 - i), round(cy + k), 0, k / w, q), f: { tail: true } })); }
  g.f = new Int8Array(g.w * g.h);
  each(g, (x, y) => { const u = (x - x0) / body; if (u < 0 || u > 1) return 0; const h = ABOVE(u) * L * wide, v = (y - cy - sway(u)) / max(1, h); if (abs(v) > 1) return 0; const a = abs(v) + (x + y & 1) * .08; g.f[y * g.w + x] = a > .84 ? 8 : a > .56 ? 9 : 10; // no light on the ridge: it sits in the back of the tank
     return skin(x, y, u, v); });
  const was = g.d.slice(), at = (u, v) => [x0 + u * body, cy + sway(u) + v * ABOVE(u) * L * wide];
  // Bony plates: short dark bows across the back.
  if (L > 60 && kind !== 'l46') for (let u = .1; u < .66; u += .075) for (let v = -.85; v <= .85; v += .06) { const [x, y] = at(u - v * v * .03, v), k = round(y) * g.w + round(x); if ((round(y) & 1) && g.d[k]) g.d[k] = darker(g.d[k]); }
  // The back fin lies folded along the middle, its front ray thick.
  for (let u = .3; u <= .66; u += .4 / body) { const w = L * .017 * sin(PI * ((u - .3) / .36) ** .7) + .5; for (let k = -w; k <= w; k += .5) { const [x, y] = at(u, 0), c = s.paint({ ...P(round(x), round(y + k), u, 0, (.66 - u) / .36) }); put(g, x, y + k + L * .006, k > w - 1 || k < -w + .6 ? darker(c) : c); } }
  if (s.feeler && s.whiskers?.length > 3) for (const d of [-1, 1]) for (const [u, v, dx, dy] of [[.99, .2, .05, .015], [.97, .6, .05, .04], [.95, .85, .035, .06], [.92, .95, .01, .055]]) { const [x, y] = at(u, v * d); line(g, x, y, x + dx * L, y + d * dy * L, E(5, s.feeler) | FREE); }
  const r = max(.8, L * s.eye.r * .95); for (const d of [-1, 1]) { const [ex, ey] = at(.835, .56 * d), cx_ = floor(ex) + .5, cy_ = floor(ey) + .5; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const q = hypot(a - .5, b - .5); if (q <= r) put(g, cx_ + a - .5, cy_ + b - .5, E(1, s.eye.pupil ?? 'coal')); else if (q <= r + .95) put(g, cx_ + a - .5, cy_ + b - .5, E(2, s.eye.ring ?? 'cream')); } }
  plainOver(g, was); return finish(g, color, true, false);
}

/* ---------- cichlids ---------- */
const sail = (h, end, lobe = -.1) => ({ a: .76, b: .12, edge: [[.74, h * .45], [.64, h * .85], [.45, h], [.25, h * 1.12], [.08, end], [lobe, end * .92], [.02, end * .35], [.1, .01]] });
const ram = { long: 56, body: .74, bend: .045, flow: .04, gill: 0, fin: 'yellow', sparkle: 'blue', head: 'yellow', flank: 'lilac', dark: 'coal', belly: 'pink',
  up: [[0, .065], [.12, .085], [.35, .175], [.62, .215], [.82, .17], [.93, .11], [.98, .06], [1, 0]], down: [[0, .065], [.12, .085], [.35, .175], [.62, .2], [.82, .155], [.93, .1], [.98, .06], [1, 0]],
  tail: [[.22, -.17], [.27, -.13], [.255, 0], [.27, .13], [.22, .17]],
  top: [{ a: .78, b: .12, edge: [[.76, .16], [.7, .25], [.64, .2], [.56, .125], [.35, .125], [.12, .16], [-.12, .17], [0, .05], [.1, .01]], paint: p => p.i < .26 ? ink(p.s.dark) : p.q > .84 ? pale(p.s.trim ?? 'orange') : p.q < .7 && dots(p.x + 60, p.y, 5, .8) ? pale(p.s.sparkle) : pale(p.s.fin) }],
  low: [{ a: .62, b: .52, edge: [[.54, .13], [.46, .17], [.42, .09], [.48, .01]], paint: p => p.i < .35 ? ink(p.s.dark) : pale(p.s.trim ?? 'orange') }, { a: .38, b: .12, edge: [[.32, .09], [.15, .13], [-.08, .15], [.02, .05], [.1, .01]] }],
  paint: p => p.q > .88 ? pale(p.s.trim ?? 'orange') : p.q > .3 && dots(p.x + 60, p.y, 5, .8) ? pale(p.s.sparkle) : pale(p.s.fin),
  side: { u: .68, v: .25, len: .13, wide: .38, turn: .4, fin: 'cream' }, eye: { u: .845, v: -.2, r: .033, ring: 'white' }, mouth: { v: .2, len: .04 },
  mark: p => p.s.bars !== false && abs(p.u - .845 + p.v * p.v * .03) < .038 ? ink('coal') : p.s.bars !== false && hypot((p.u - .5) * p.s.body, p.Y + .055) < .055 ? ink('coal') : p.u > .7 + p.v * .06 ? pale(p.s.head) : hypot((p.u - .53) * 3.2, (p.v - .7) * .9) < .42 ? pale(p.s.belly) : dots(p.x + 60, p.y, max(3, p.L * .075), p.L * .021) ? E(1, p.s.sparkle) : dither(p, (p.u - .18) * 3, pale(p.s.rear ?? 'aqua'), pale(p.s.flank)) };
const cich = { bend: .045, flow: .035, jag: .03, side: { u: .69, v: .3, len: .14, wide: .36, turn: .35, fin: 'cream' } };
const krib = { ...cich, long: 76, body: .77, fin: 'yellow', dark: 'edge', skin: 'tan', gill: 0,
  up: [[0, .06], [.12, .072], [.35, .115], [.62, .14], [.82, .12], [.93, .082], [.98, .048], [1, 0]], down: [[0, .06], [.12, .068], [.35, .105], [.6, .125], [.82, .104], [.93, .076], [.98, .048], [1, 0]],
  tail: [[.2, -.12], [.25, -.08], [.27, 0], [.25, .08], [.2, .12]],
  top: [{ ...sail(.085, .12), paint: p => p.q > .8 ? pale('gold') : p.q > .5 ? E(p.s.light ? 2 : 1, p.s.dark) : pale(p.s.fin) }], low: [{ a: .6, b: .52, edge: [[.52, .1], [.44, .13], [.42, .06], [.47, .01]], fin: 'wine+' }, { a: .34, b: .12, edge: [[.28, .07], [.14, .1], [-.08, .12], [.02, .045], [.1, .01]], fin: 'lilac' }],
  paint: p => p.f.tail && p.i < .55 && p.q > .5 && dots(p.x + 60, p.y, 6, 1.3) ? E(p.s.light ? 2 : 1, p.s.dark) : pale(p.q > .86 ? 'gold' : p.s.fin), eye: { u: .86, v: -.2, r: .025, ring: 'white', clear: true }, mouth: { v: .2 },
  mark: p => p.v < -.62 ? pale(p.s.skin) : abs(p.v + .12) < .2 && p.u < .97 ? E(p.s.light ? 2 : 1, p.s.dark) : p.v > .05 && hypot((p.u - .52) * 1.35, (p.v - .7) * .42) < .28 ? pale(p.v > .3 && hypot((p.u - .52) * 1.6, (p.v - .75) * .5) < .25 ? p.s.rosy ?? 'rose' : 'pink') : pale(p.v < 0 ? 'cream' : p.u > .75 ? 'yellow' : 'cream') };
const yellowlab = { ...cich, long: 82, body: .77, fin: 'yellow', gill: .78, scales: .06,
  up: [[0, .062], [.12, .074], [.35, .13], [.62, .165], [.82, .142], [.93, .095], [.98, .052], [1, 0]], down: [[0, .06], [.12, .07], [.35, .12], [.6, .14], [.82, .12], [.93, .085], [.98, .052], [1, 0]],
  tail: [[.22, -.135], [.26, -.1], [.235, 0], [.26, .1], [.22, .135]],
  top: [{ ...sail(.1, .135), paint: p => p.q > .84 ? pale('white') : p.q > .42 ? ink('coal') : pale('yellow') }], low: [{ a: .6, b: .52, edge: [[.52, .11], [.44, .14], [.42, .07], [.47, .01]], paint: p => p.i < .6 ? ink('coal') : pale('yellow') }, { a: .34, b: .12, edge: [[.28, .08], [.14, .11], [-.06, .13], [.02, .045], [.1, .01]], paint: p => p.q > .62 ? ink('coal') : pale('yellow') }],
  side: { ...cich.side, fin: 'yellow' }, eye: { u: .86, v: -.2, r: .025 }, mouth: { v: .25, len: .045 },
  mark: p => p.v < -.3 && p.v > -.5 ? dither(p, .5, pale('yellow'), pale('gold+')) : p.v < -.5 ? pale('gold+') : pale('yellow') };
const convict = { ...cich, long: 92, body: .76, fin: 'aqua', gill: 0, skin: ['silver', 'blue+'], dark: 'coal', belly: 'silver+',
  up: [[0, .07], [.12, .09], [.35, .175], [.62, .21], [.82, .17], [.93, .112], [.98, .06], [1, 0]], down: [[0, .07], [.12, .088], [.35, .165], [.6, .18], [.82, .145], [.93, .1], [.98, .06], [1, 0]],
  tail: [[.22, -.155], [.265, -.115], [.255, 0], [.265, .115], [.22, .155]],
  top: [sail(.095, .15, -.16)], low: [{ a: .62, b: .53, edge: [[.53, .13], [.45, .165], [.42, .08], [.48, .01]] }, { a: .38, b: .12, edge: [[.32, .085], [.15, .125], [-.12, .16], [.02, .05], [.1, .01]] }],
  eye: { u: .855, v: -.2, r: .024 }, mouth: { v: .2 },
  mark: p => { const w = p.u * 8.4 + .25 - .5 * p.v * p.v * (p.u - .5), k = abs(w % 1 - .5); return p.s.bars !== false && p.u < .8 && k < .25 - p.v * .05 ? ink(p.s.dark) : p.s.bars !== false && abs(p.u - .87 - p.v * .05) < .02 && p.v < .1 ? ink(p.s.dark) : tone(p.x, p.y, 1.5 - hypot((p.u - .5) * 3.4, (p.v - .8) * 1.5) * 1.5) === 1 ? pale(p.s.belly) : dither(p, .5 - p.v * 1.3, pale(p.s.skin[0]), pale(p.s.skin[1])); } };
const oscar = { ...cich, long: 170, body: .78, fin: 'edge', gill: .77, skin: ['slate-', 'coal'], fire: ['orange', 'red'], bend: .04, inkFin: true,
  up: [[0, .085], [.1, .095], [.3, .17], [.58, .205], [.8, .175], [.92, .115], [.98, .055], [1, 0]], down: [[0, .085], [.1, .095], [.3, .165], [.58, .195], [.8, .165], [.92, .11], [.98, .06], [1, 0]],
  tail: [[.16, -.15], [.22, -.13], [.25, 0], [.22, .13], [.16, .15]],
  top: [{ a: .74, b: .06, edge: [[.72, .03], [.6, .06], [.4, .07], [.22, .115], [.04, .165], [-.1, .13], [-.06, .05], [.03, .01]] }], low: [{ a: .62, b: .54, edge: [[.52, .1], [.44, .125], [.42, .07], [.48, .01]] }, { a: .36, b: .06, edge: [[.3, .07], [.17, .115], [.02, .16], [-.1, .12], [-.06, .05], [.03, .01]] }],
  side: { u: .7, v: .35, len: .15, wide: .42, turn: .35, fin: 'slate' }, eye: { u: .85, v: -.28, r: .02, ring: 'white', rim: 'red' }, mouth: { v: .15, len: .06, drop: .55, color: 'coal-' },
  paint: p => p.s.plain ? pale(p.s.fin) : cloud(p.x / (p.L * .045), p.y / (p.L * .045), 5) > .78 && p.q < .6 ? pale(p.s.fire[0]) : ink(p.s.fin),
  mark: p => {
    const r = hypot((p.u - .07) * p.s.body, p.Y + .015); if (r < .028) return ink('coal'); if (r < .047) return pale(p.s.fire[0]);
    const k = p.L * .058, warp = cloud(p.x / k + 9, p.y / k, 2) * 1.5, m = abs(cloud(p.x / k + warp, p.y / (k * 1.15) + warp * .8, 6) - .5), low = clamp((p.v + .75) / .9, 0, 1) * clamp((.92 - p.u) / .16, 0, 1), much = p.s.much ?? 1;
    if (m < .13 * low * much) return pale(m < .075 * low * much ? p.s.fire[0] : p.s.fire[1]);
    return E(p.s.plain ? tone(p.x, p.y, p.v < 0 ? .12 : 0) : 1, dither(p, .5 - p.v * 1.1, p.s.skin[0], p.s.skin[1]));
  } };

/* ---------- bettas ---------- */
// comb: spikes as wide as this many rays, for the crowntail.
// Fins follow the show standard for a halfmoon (bettas4all, chapter 3G): the tail is a half circle (a little less while the fish is at rest, so water shows between the fins), back fin, belly fin and tail are equally long, the belly fin runs along more
// than half the body, the back fin sits over the rear half, and the whole fish fits an oval. Colors and the other types after photos on aquariumcoop.com, thevetdesk.com and a-z-animals.com.
const halfmoon = r => [-67, -55, -41, -27, -14, 0, 14, 27, 41, 55, 67].map(a => [.03 + r * cos(a * PI / 180), r * sin(a * PI / 180)]);
const sickle = (n = 1) => ({ a: .86, b: .81, jag: 0, edge: [[.87, .1 * n], [.85, .2 * n], [.78, .3 * n], [.7, .36 * n], [.77, .22 * n], [.8, .08]] });
const anal = { a: .64, b: .05, edge: [[.62, .1], [.56, .22], [.43, .285], [.26, .325], [.1, .345], [-.02, .335], [-.06, .29]] };
const betta = { seam: true, long: 62, body: .58, fin: 'violet', bend: .035, flow: .085, swing: .16, jag: .07, scales: .075, gill: .76,
  up: [[0, .078], [.15, .086], [.4, .108], [.62, .108], [.78, .094], [.9, .064], [.97, .03], [1, .01]], down: [[0, .078], [.15, .088], [.4, .114], [.6, .12], [.76, .106], [.9, .076], [.97, .04], [1, .012]],
  tail: halfmoon(.385), top: [{ a: .47, b: .06, edge: [[.5, .1], [.45, .22], [.32, .3], [.16, .335], [.01, .335], [-.05, .29]] }], low: [anal, sickle()],
  side: { u: .73, v: .3, len: .13, wide: .45, turn: .3, fin: 'lilac' }, eye: { u: .855, v: -.18, r: .03 }, mouth: { v: -.2, len: .035, drop: .5 },
  mark: p => p.u > .8 ? E(1, p.v < .2 ? 'plum' : 'violet') : p.v < -.35 ? dither(p, .5, ink('violet'), ink('deep')) : ink('violet'),
  paint: p => p.f.a > .8 ? ink('plum') : edged(p, .86) ? pale('pink') : p.q > .45 ? pale('lilac') : dither(p, .75 - p.q, pale('lilac'), ink('violet')) };
// Short fins like the wild fish: a round tail, a small back fin, and a belly fin that ends in a point.
const plakat = { body: .68, flow: .04, swing: .24, jag: .05, tail: halfmoon(.2), up: betta.up.map(([u, h]) => [u, h * 1.12]), down: betta.down.map(([u, h]) => [u, h * 1.12]),
  top: [{ a: .43, b: .14, edge: [[.46, .08], [.4, .15], [.27, .195], [.12, .2], [.02, .155]] }], low: [{ a: .64, b: .07, edge: [[.62, .05], [.5, .09], [.25, .125], [.06, .17], [-.06, .2]] }, sickle(.85)] };
const edged = (p, q) => p.q > q;
const patches = (p, k, seed) => cloud(p.x / (p.L * k) + seed, p.y / (p.L * k) * .9, seed);
const streaks = (p, n, wide) => abs(p.i * n % 1 - .5) < wide * (1.15 - p.q); // colored rays that run out toward the edge

/* ---------- angelfish ---------- */
// After photographs (commons.wikimedia.org, category Pterophyllum scalare): a body like a diamond with a sharp nose. The back and belly fins are broad sails that sit on the whole rear slope,
// low in front, swept back to a long point beyond the root of the tail, with a hollow rear edge. The belly sail hangs lower. Two thin white threads trail from the chest.
const angelfish = { long: 98, body: .7, bend: .03, flow: .04, swing: .13, jag: .02, gill: .8, fin: 'cream',
  up: [[0, .062], [.09, .072], [.28, .165], [.46, .25], [.6, .275], [.74, .232], [.88, .135], [.96, .062], [1, 0]], down: [[0, .062], [.09, .072], [.28, .165], [.46, .25], [.61, .278], [.75, .236], [.88, .142], [.96, .068], [1, 0]],
  tail: [[.27, -.2], [.27, -.13], [.25, 0], [.27, .13], [.27, .2]],
  top: [{ a: .66, b: .05, edge: [[.64, .02], [.54, .06], [.4, .14], [.22, .27], [.02, .39], [-.2, .47], [-.09, .31], [0, .19], [.04, .1], [.06, .01]] }],
  low: [{ a: .58, b: .05, edge: [[.56, .02], [.47, .07], [.35, .16], [.2, .3], [.02, .44], [-.17, .55], [-.08, .37], [0, .22], [.04, .11], [.06, .01]] }],
  threads: [[.74, .15, .38], [.8, .36, .36]], // where it starts on the belly, how far back it ends and how far down
  side: { u: .71, v: .22, len: .14, wide: .34, turn: .3, fin: 'silver' }, eye: { u: .855, v: -.16, r: .026, ring: 'peach' }, mouth: { v: .05, len: .035 },
  bars: true, paint: p => p.s.bars && !p.f.tail && abs(p.i - .25 - p.q * .1) < .055 && p.q < .75 ? ink('coal') : p.f.tail && p.s.bars && abs(p.q - .3) < .05 ? ink('edge') : pale(p.q > .72 ? 'silver' : p.s.fin),
  mark: p => abs(p.u - .855 + p.v * p.v * .025) < .034 || abs(p.u - .5 + p.v * p.v * .02) < .058 || abs(p.u - .1) < .045 ? ink('coal') : p.v < -.3 && p.u > .5 ? pale(p.v < -.6 ? 'tan' : 'yellow') : p.v > .45 ? pale('white') : dither(p, .4 - p.v * .5, pale('silver'), pale('silver-')) };

const FISH = { angel: angelfish, betta, goldfish: gold, fantail: egg, oranda, kuhli, clown, yoyo, bristle, pleco, l46, ram, krib, yellowlab, convict, oscar };
// Females that look different. Each entry takes the usual form and gives hers; its long is the length of a grown female.
// Sources, December 2026: bettas have fins a third as long, a shorter and rounder body, a small beard, paler colors and a white egg spot behind the belly fins (aquariadise.com, buildyouraquarium.com, tankarium.com);
// kribs are the other way around, she is the bright one: a cherry red belly, with a rounded tail and rounded fins (practicalfishkeeping.co.uk, seriouslyfish.com); convicts smaller, with rounded fins and orange on the belly (a-z-animals.com);
// rams a pink belly and no long rays in front of the back fin (Practical Fishkeeping, June 2021); bristlenoses hardly any bristles, common knowledge among keepers.
const wider = (pts, k) => pts.map(([u, h]) => [u, h * k]), round_ = (h, end) => ({ a: .76, b: .12, edge: [[.74, h * .45], [.64, h * .85], [.45, h], [.25, h * 1.08], [.12, end], [.08, end * .4], [.1, .01]] });
const lady = { ...((n = 1.36) => ({ body: .75, up: wider(betta.up, n), down: wider(betta.down, n * 1.08) }))(), scales: .1, flow: .04, swing: .24, fluff: .5, spot: 'white', eggs: true,
  tail: [[.12, -.16], [.2, -.155], [.255, -.085], [.27, 0], [.255, .085], [.2, .155], [.12, .16]],
  top: [{ a: .42, b: .18, edge: [[.4, .08], [.32, .145], [.2, .155], [.09, .11], [.13, .02]] }], low: [{ a: .64, b: .08, edge: [[.6, .06], [.5, .115], [.32, .15], [.14, .17], [.01, .145], [.05, .03]] }, { a: .86, b: .81, jag: 0, edge: [[.85, .07], [.81, .14], [.75, .19], [.78, .1], [.8, .03]] }] };
const LADY = { bettadouble: { tail: [[.12, -.19], [.2, -.185], [.265, -.12], [.25, -.045], [.14, -.01], [.07, 0], [.14, .01], [.25, .045], [.265, .12], [.2, .185], [.12, .19]] }, bettacrown: { jag: .42, comb: 1.8 } };
const heart = (p, u, k) => hypot((p.u - u) * k, (p.v - .75) * .8) < .42;
export const BIG_HER = {
  ...Object.fromEntries(['betta', ...STRAINS].map(kind => [kind, { long: 46, of: s => ({ ...s, comb: undefined, ...lady, jag: .08, ...LADY[kind], side: { ...s.side, len: .17 }, eye: { ...s.eye, r: .041 }, mouth: { ...s.mouth, len: .045 } }) }])),
  krib: { long: 65, of: s => ({ ...s, up: wider(s.up, 1.14), down: wider(s.down, 1.24), tail: [[.14, -.12], [.21, -.095], [.245, 0], [.21, .095], [.14, .12]], top: [{ ...s.top[0], ...round_(.09, .07) }], low: [s.low[0], { ...s.low[1], edge: [[.29, .07], [.17, .1], [.05, .09], [.07, .04], [.1, .01]] }],
    mark: p => p.v > .02 && heart(p, .53, 1.45) ? E(p.s.light ? 2 : 1, p.v > .22 && heart(p, .53, 1.75) ? p.s.light ? 'rose' : 'red' : 'rose') : s.mark(p) }) },
  convict: { long: 76, of: s => ({ ...s, up: wider(s.up, 1.03), down: wider(s.down, 1.1), tail: [[.18, -.15], [.235, -.11], [.25, 0], [.235, .11], [.18, .15]], top: [round_(.1, .08)], low: [s.low[0], { a: .38, b: .12, edge: [[.32, .08], [.18, .11], [.05, .1], [.06, .04], [.1, .01]] }],
    mark: p => { const c = s.mark(p); return p.v > -.05 && heart(p, .46, 2) && base(hue(c)) !== COLOR.coal ? pale(dither(p, .45, 0, 1) ? 'orange' : 'gold') : c; } }) },
  ram: { long: 51, of: s => ({ ...s, down: wider(s.down, 1.06), top: [{ ...s.top[0], edge: [[.75, .1], [.68, .15], [.58, .13], [.35, .125], [.16, .15], [.02, .12], [.05, .04], [.1, .01]] }], mark: p => p.v > .1 && heart(p, .5, 2.5) ? pale('rose') : s.mark(p) }) },
  bristle: { long: 80, of: s => ({ ...s, whiskers: [[.99, -.3, .02, -.02], [.985, .5, .035, .03]] }) },
};
export const BIG_BODIES = {};
export const BIG_FORMS = Object.fromEntries(Object.entries(FISH).map(([kind, s]) => [kind, { long: s.long, draw: (L, frame, color, variety, state, y, her) => { const form = variety ? { ...s, ...variety } : s; if (state === 10) return fromAbove(her && BIG_HER[kind] ? BIG_HER[kind].of(form) : form, kind, L, frame, color); return draw(her ? BIG_HER[kind].of(form) : form, L, frame, color, state, y); } }]));
// The varieties of the betta, each a kind of its own, in the order of STRAINS in fish-facts.js.
const BETTAS = [
    // Red or orange and black patches on a pinkish white fish, on the fins too.
    { name: 'Koi betta', fin: 'white', mark: p => p.u > .82 && p.v > -.1 ? pale('peach+') : patches(p, .1, 3) > .64 ? ink('coal') : patches(p, .13, 8) > .52 ? ink('orange') : pale('white'), paint: p => p.f.a > .8 ? pale('peach') : patches(p, .1, 14) > .7 ? ink('coal') : patches(p, .15, 21) > .56 ? ink(p.q > .8 ? 'peach' : 'orange') : pale(p.q > .75 ? 'white' : 'peach+'), side: { ...betta.side, fin: 'white' } },
    // All black with steel blue between the rays, and skin that stops well before the ray tips.
    { name: 'Black orchid crowntail betta', beard: 'deep', fin: 'coal', jag: .5, comb: 2.3, inkRays: false, mark: p => p.u < .78 && p.v < .1 && dots(p.x + 60, p.y, 4, .8) ? ink('deep') : ink('coal'), paint: p => p.f.a < .8 && p.q < .72 && streaks(p, p.f.tail ? 9 : 7, .26) ? E(1, p.q < .4 ? 'blue' : 'deep') : ink('coal'), side: { ...betta.side, fin: 'slate' } },
    { name: 'Turquoise plakat betta', ...plakat, fin: 'aqua', mark: p => p.u > .82 ? ink('slate') : p.v < -.3 ? ink('mist') : dither(p, .5, pale('aqua'), ink('mist')), paint: p => p.f.a > .8 ? ink('mist') : edged(p, .86) ? ink('dusk') : p.q < .45 ? ink('mist') : pale('aqua'), side: { ...betta.side, fin: 'aqua' } },
    // Two tails on a wide stalk, a shorter thicker body, and a back fin as long as the belly fin.
    { name: 'Double tail betta', fin: 'rose', body: .54, up: betta.up.map(([u, h]) => [u, h * 1.12]), down: betta.down.map(([u, h]) => [u, h * 1.12]), top: [{ ...anal, a: .62, edge: anal.edge.map(([u, h]) => [u - .03, h * .97]) }],
      tail: [[.19, -.34], [.25, -.32], [.32, -.26], [.365, -.17], [.34, -.06], [.2, -.02], [.07, 0], [.2, .02], [.34, .06], [.365, .17], [.32, .26], [.25, .32], [.19, .34]],
      mark: p => p.u > .82 ? pale('peach') : p.v < -.2 ? dither(p, .5, pale('cream'), pale('pink')) : pale('cream'), paint: p => p.f.a > .8 ? pale('rose') : pale(edged(p, .84) ? 'white' : p.q > .4 ? 'pink' : 'rose'), side: { ...betta.side, fin: 'cream' } },
    // The tail hangs like a veil and ends in a point, the back fin is a curved blade, the belly fin is short in front and long behind.
    { name: 'Veiltail betta', fin: 'red', jag: .03, flow: .1, tail: [[.08, -.1], [.17, -.115], [.29, -.07], [.41, .03], [.52, .16], [.58, .29], [.42, .255], [.27, .195], [.15, .14], [.08, .1]],
      top: [{ a: .47, b: .16, edge: [[.47, .09], [.38, .17], [.2, .22], [-.05, .235], [-.3, .22]] }], low: [{ a: .66, b: .08, edge: [[.64, .1], [.52, .17], [.32, .25], [.08, .33], [-.2, .42]] }, sickle(.95)],
      mark: p => p.u > .8 ? ink(p.v < 0 ? 'wine' : 'red') : p.v < -.3 ? dither(p, .5, ink('red'), ink('wine')) : ink('red'), paint: p => p.f.a > .8 ? ink('wine') : p.q < .3 ? dither(p, .5, ink('red'), ink('wine')) : ink('red'), side: { ...betta.side, fin: 'rose' } },
    // A koi betta with blue and white flecks like stars, and a pale face.
    { name: 'Galaxy halfmoon betta', fin: 'orange', scales: 0, mark: p => p.u > .8 ? pale(p.v < -.2 ? 'silver' : 'peach+') : dots(p.x + 60, p.y, 5, .8) ? pale('white') : dots(p.x + 63, p.y + 2, 7, 1.1) ? ink('blue') : patches(p, .12, 5) > .52 ? ink('wine') : ink('orange'), paint: p => p.f.a > .8 ? ink('orange') : p.q < .62 && streaks(p, 6, .2) ? ink('blue') : edged(p, .9) ? ink('blue') : patches(p, .13, 17) > .56 ? ink('wine') : pale('orange'), side: { ...betta.side, fin: 'peach' } },
    // Steel blue body, yellow fins with a dark blue edge.
    { name: 'Mustard gas betta', fin: 'yellow', mark: p => p.u > .82 ? ink('slate-') : p.v < -.2 ? ink('deep') : dither(p, .5, ink('deep'), ink('blue')), paint: p => p.f.a > .8 ? pale('gold') : edged(p, .88) ? ink('deep') : p.q < .34 && streaks(p, 8, .3) ? ink('deep') : pale(p.q > .62 ? 'gold' : 'yellow'), side: { ...betta.side, fin: 'yellow' } },
    // Thick white metal scales over the body and the fin roots, on red fins.
    { name: 'Dragon scale betta', fin: 'red', tail: halfmoon(.33), scales: .065, mark: p => p.u > .84 ? ink('red') : p.v < -.35 ? pale('white') : pale('silver'), paint: p => p.f.a > .8 ? ink('red') : p.q < .42 && streaks(p, 8, .3) ? pale('silver') : ink('red'), side: { ...betta.side, fin: 'rose' } },
];
STRAINS.forEach((kind, n) => { const s = { ...betta, ...BETTAS[n] }; BIG_FORMS[kind] = { long: s.long, draw: (L, frame, color, _, state, y, her) => draw(her ? BIG_HER[kind].of(s) : s, L, frame, color, state, y) }; });
// Real varieties. Each one replaces some parts of the usual form.
export const BIG_VARIETY = {
  goldfish: [
    { name: 'Shubunkin', fin: 'silver', mark: calico(.62, -.05), paint: calicoFin },
    { name: 'Sarasa comet', fin: 'white', tail: [[.46, -.27], [.53, -.25], [.38, -.1], [.18, 0], [.36, .1], [.5, .24], [.44, .27]], mark: koi(.56, 'red'), paint: p => pale(p.q < .55 ? 'red' : 'white') },
  ],
  fantail: [{ name: 'Calico fantail', farFin: 'silver', mark: calico(.6, .05), paint: calicoFin }],
  oranda: [
    { name: 'Red cap oranda', fin: 'white', farFin: 'silver', wen: 'red', mark: p => p.v < -.3 ? pale('silver') : pale('white') },
    { name: 'Black oranda', fin: 'edge', paint: p => ink(p.f.back ? 'coal' : 'edge'), wen: 'edge', mark: p => p.v > .5 ? E(tone(p.x, p.y, .5), 'shade') : dither(p, .5 - p.v, ink('edge'), ink('coal')), side: { ...oranda.side, fin: 'shade' } },
  ],
  kuhli: [{ name: 'Black kuhli', fin: 'brown', feeler: 'bark', mark: p => p.v > .5 ? E(tone(p.x, p.y, .4), 'brown') : ink('bark') }],
  bristle: [
    { name: 'Albino bristlenose', fin: 'cream', skin: ['cream', 'yellow'], spot: 'white', belly: 'white', dark: 0, feeler: 'peach-', eye: { ...bristle.eye, pupil: 'red', ring: 'white' } },
    { name: 'Super red bristlenose', fin: 'orange', skin: ['orange', 'red'], spot: 'orange+', belly: 'peach', dark: .3, feeler: 'red-' },
  ],
  pleco: [{ name: 'Golden pleco', fin: 'cream', skin: ['cream', 'gold', 'yellow'], feeler: 'gold', eye: { ...pleco.eye, pupil: 'red', ring: 'white' } }],
  ram: [
    { name: 'Electric blue ram', fin: 'blue', sparkle: 'aqua', head: 'gold', flank: 'blue', rear: 'blue', belly: 'blue', trim: 'aqua', plain: true, bars: false },
    { name: 'Gold ram', fin: 'yellow', sparkle: 'white', head: 'gold', flank: 'yellow', rear: 'cream', belly: 'peach', dark: 'red', bars: false, eye: { ...ram.eye, pupil: 'red' } },
  ],
  krib: [{ name: 'Albino kribensis', light: true, fin: 'cream', dark: 'peach', skin: 'cream', rosy: 'rose', eye: { ...krib.eye, pupil: 'red' } }],
  convict: [{ name: 'Pink convict', fin: 'pink', skin: ['white', 'pink'], belly: 'peach', bars: false, eye: { ...convict.eye, pupil: 'red' } }],
  // White with an orange head and black patches (common koi angelfish).
  angel: [{ name: 'Koi angelfish', bars: false, fin: 'white', mark: p => { const k = p.L * .13; return cloud(p.x / k + 5, p.y / k, 12) > .6 && p.u < .86 ? ink('coal') : p.u > .66 - p.v * .1 && p.v < .25 ? pale('orange') : pale('white'); }, paint: p => { const k = p.L * .12; return cloud(p.x / k + 2, p.y / k, 31) > .7 && p.q < .8 ? ink('edge') : pale(p.q > .7 ? 'silver' : 'white'); } }],
  oscar: [
    { name: 'Red oscar', much: 2.6 },
    { name: 'Albino oscar', plain: true, fin: 'cream', skin: ['white', 'cream'], side: { ...oscar.side, fin: 'cream' }, eye: { ...oscar.eye, pupil: 'red', rim: 'pink' } },
    { name: 'Lemon oscar', plain: true, much: .5, fin: 'yellow', skin: ['cream', 'yellow'], fire: ['gold', 'gold+'], side: { ...oscar.side, fin: 'yellow' } },
  ],
};
