// The living picture: draws one tank and moves everything in it. It reads the tank from tank-rules.js and never changes what is owned.
import { COLOR, cool, crisp, mix, PASTELS, relief, tone } from './art-core.js';
import { BABY } from './art-babies.js';
import { ageOf } from './art-young.js';
import { fishLong, fishShape } from './art-fish.js';
import { backdropShape, plantShape, rockShape } from './art-plants.js';
import { guards, ready, WAY_WORDS, wayOf as breedsBy } from './tank-family.js';
import { favorites, FISH, FLOATS, FOODS, GROUNDS, here, lightNow, loves, named, nightTime, old, pace, part, size, spec, tank, TRAITS, visitor } from './tank-rules.js';

export const TOP = 24;
// The tank is one sheet of numbers: 1 ink and 2 paper, or 8 and up for pastels.
// Black and white only ever uses the first two, so it stays pure.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const INK = [47, 47, 42], PAPER = [253, 250, 243], NIGHTS = { w1: '#7f8cbf', w1w2: '#7783b8', w2: '#6f7bb1', w2w3: '#6774a9', w3: '#606da1', w3w4: '#586599', w4: '#515e91', w4w5: '#4a5788', w5: '#44507f' };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const c = Object.fromEntries(Object.entries(COLOR).map(([name, i]) => [name, i + 7]));
const pack = v => new Uint32Array(new Uint8ClampedArray([...v, 255]).buffer)[0];
// Every lamp has its own color. By moonlight everything stays blue but clear enough to see who is awake.
const gray = v => (v[0] * .3 + v[1] * .59 + v[2] * .11), rich = (v, k) => v.map(q => Math.min(255, Math.max(0, gray(v) + (q - gray(v)) * k)));
const TINTS = { sun: v => blend(v, [255, 246, 226], .08), warm: v => { const w = blend(v, [255, 206, 128], .2); return v[0] > v[2] + 20 ? rich(w, 1.35) : w; }, grow: v => blend(rich(v, 1.45), [255, 176, 226], .09), amber: v => blend(v, [196, 128, 64], .3), moon: v => blend(v, [66, 88, 176], .42) };
function palette(light) {
  const p = new Uint32Array(8 + Object.keys(COLOR).length);
  p[1] = pack(INK); p[2] = pack(PAPER);
  for (const [name, hex] of Object.entries(PASTELS)) {
    let v = rgb(light === 'night' && NIGHTS[name] || hex);
    if (light === 'night' && !NIGHTS[name]) v = blend(v, [58, 56, 110], .4);
    if (light in TINTS) v = TINTS[light](v);
    p[c[name]] = pack(v);
  }
  return p;
}
const PALETTES = Object.fromEntries(['day', 'night', 'sun', 'warm', 'grow', 'amber', 'moon'].map(k => [k, palette(k)]));
export const dayColors = PALETTES.day;
// Shade for the color look: every color again in six darker steps that lean to teal and slate blue, or to brown in tea-colored water, and one step (4) that fades into the water.
// The numbers 5, 6 and 7 are the half steps, so from light to dark the order is 0 5 1 6 2 7 3.
// The sheet holds the color of a dot and the veil its step, so shadows can fall on anything.
const DARK = [0, .15, .29, .42, 0, .075, .22, .355], ORDER = [0, 5, 1, 6, 2, 7, 3], RANK = [0, 2, 4, 6, 0, 1, 3, 5];
const deeper = (n, by) => ORDER[Math.min(6, RANK[n & 7] + by)];
// Everything behind the fish is a little darker than its own color, so fish stand out: first the water and the ground, then plants and decor. By night a little less, or dark fish get lost.
// Blue and green get deeper instead of gray, warm colors just get darker.
const QUIET = [.13, .1];
const quiet = (v, n) => { const k = Math.max(0, Math.min(1, (v[2] - v[0] + 10) / 40)); return [1.5 * k + .8 * (1 - k), .65 * k + .85 * (1 - k), .35 * k + .85 * (1 - k)].map((q, i) => v[i] * (1 - n * q)); };
const unpack = n => [n & 255, n >> 8 & 255, n >> 16 & 255], shaded = new Map();
function shades(light, tea) {
  const key = `${light}/${tea}`; if (shaded.has(key)) return shaded.get(key);
  // Row 8 is the warm step, for places that face the light.
  const p = PALETTES[light], out = new Uint32Array(36 * 256), sun = light === 'night' ? [150, 158, 214] : light === 'moon' ? [170, 190, 240] : [255, 247, 218], far = unpack(p[c[tea ? 't2' : 'w3']]);
  for (let k = 0; k < p.length; k++) { const v = unpack(p[k]); DARK.forEach((n, q) => { out[q * 256 + k] = pack(tea ? blend(v, [54, 30, 22], n) : blend(cool(v, n * .8, 1.05), [44, 68, 116], n * .55)); }); out[4 * 256 + k] = pack(blend(v, far, .2)); out[8 * 256 + k] = pack(blend(v, sun, .19)); }
  QUIET.forEach((n, r) => { if (light === 'night' || light === 'moon') n *= .6; for (let k = 0; k < 9 * 256; k++) { const v = unpack(out[k]); out[(r + 1) * 9 * 256 + k] = pack(quiet(v, n)); } });
  for (let r = 0; r < 9; r++) for (let k = 0; k < p.length; k++) out[(27 + r) * 256 + k] = pack(fishTone(unpack(out[k]), r));
  shaded.set(key, out); return out;
}
// Fish have shade of their own: warm colors turn to dusty rose and gold instead of olive, blues get deeper, and light keeps the color it falls on. Rows 0 to 7 are the steps, 8 is the light.
const fishTone = (v, step) => { if (step === 8) return Math.max(...v) < 130 ? v.map(q => q + (255 - q) * .07) : v.map(q => Math.min(255, q * 1.07 + (255 - q) * .13)); const n = DARK[step] * 1.6, k = Math.max(0, Math.min(1, (v[2] - v[0] + 10) / 40)); return [1.3 * k + .8 * (1 - k), .85 * k + 1.05 * (1 - k), .3 * k + .6 * (1 - k)].map((q, i) => v[i] * (1 - n * q)); };
// The colors of a fish for pictures outside the tank.
export const fishColors = s => { const turn = relief(s); return Uint32Array.from(s.d, (v, k) => v < 8 || !turn[k] ? PALETTES.day[v] : pack(fishTone(unpack(PALETTES.day[v]), turn[k] > 0 ? 8 : ORDER[-turn[k]]))); };
const lower = name => /^(German|Sulawesi|Sterbai|Julii|Amano|Amazon|Endler|Malaysian|Seiryu|Java|Dalmatian|Monte|African|Siamese)/.test(name) ? name : name[0].toLowerCase() + name.slice(1);
export const plain = lower;

/* ---------- how each family lives ---------- */
const WAY = { tetra: 'school', rasbora: 'school', danio: 'school', cory: 'low', loach: 'low', pleco: 'cling', shrimp: 'walk', guppy: 'play', molly: 'play', gourami: 'roam', cichlid: 'roam', goldfish: 'roam' };
const wayOf = i => i.kind === 'pygmy' ? 'school' : WAY[FISH[i.kind].family];
// What each family does with a favorite plant or piece. Based on real behaviour: see the notes on loves in fish-facts.js.
const HABIT = { tetra: 'weave', rasbora: 'weave', danio: 'weave', guppy: 'nibble', molly: 'nibble', cory: 'shade', loach: 'hide', pleco: 'scrape', goldfish: 'tug', gourami: 'nest', cichlid: 'dig' };
const habitOf = i => i.kind === 'betta' ? 'lean' : i.kind === 'kisser' ? 'scrape' : i.kind === 'angel' || i.kind === 'discus' ? 'clean' : HABIT[FISH[i.kind].family];
const LONG = new Set(['betta', 'angel', 'guppy', 'cobra', 'koi']), RIVAL = new Set(['betta', 'guppy', 'cobra', 'koi']);
const nips = i => i.kind === 'ember' && i.special === 1 || i.kind === 'clown'; // serpae tetras and clown loaches nip long fins

const baby = i => i.group === 'fish' && part(i) < BABY;

export function makeScene(view, hooks) {
  const g = view.getContext('2d');
  let W = 470, H = 256, SAND = 212, sheet = new Uint8Array(W * H), veil = new Uint8Array(W * H), img = null, screen = null, waters = new Map();
  let swim = new Map(), t = 0, bubbles = [], flakes = [], bits = [], leaving = [], lure = null, wiped = new Set(), dip = 0, dipping = 0, still = false, flow = 0; // flow: how strong the current is
  const state = { pick: null, held: null, ghost: null, ring: null, air: null, mark: null };
  const c = Object.fromEntries(Object.entries(COLOR).map(([name, i]) => [name, i + 7]));

  // The ground: how high the back of the floor stands in every column, and the part of it that ends in a wall.
  const lands = new Map();
  function land() {
    const kind = tank.looks[tank.at].ground, key = `${kind}/${W}/${SAND}`; if (lands.has(key)) return lands.get(key);
    const g_ = GROUNDS[kind], deep = SAND - TOP, l = { rise: new Float32Array(W), step: new Float32Array(W), rim: new Int16Array(W) };
    for (let x = 0; x < W; x++) { l.rise[x] = g_.rise(x / W) * deep; l.step[x] = (g_.step?.(x / W) ?? 0) * deep; l.rim[x] = Math.round(SAND - l.rise[x] - l.step[x] + Math.sin(x / 57) * 4.5 + Math.sin(x / 20) * 1.8); }
    if (lands.size > 40) lands.clear(); lands.set(key, l); return l;
  }
  // Depth runs from 1 at the back to 13 at the glass. foot: the height on the screen where something at that depth stands. deepAt: the way back.
  const foot = (x, d) => { const l = land(), k = Math.min(W - 1, Math.max(0, Math.round(x))); return SAND + d * 3 - l.rise[k] * (1 - Math.max(0, d / 13) ** 1.4) - l.step[k] * Math.min(1, Math.max(0, 6 - d)); };
  const deepAt = (x, y) => { let d = 1; while (d < 13 && foot(x, d + .25) <= y) d += .25; return d; };
  // form: round the picture with shade at its lower right. far: let it fade into the water.
  // Every picture also marks its dots as a thing (8), so that what stands in front can throw a shadow on it. 64 marks fish and everything that moves with them: those keep their full color.
  function cast(s, x, y, dx, dy, { flip = false, sway = null } = {}) {
    x = Math.round(x) + dx; y = Math.round(y) + dy; const { w, h, d } = s;
    for (let j = 0; j < h; j++) { const push = sway ? Math.round(sway(j)) : 0; for (let i = 0; i < w; i++) {
      const v = d[j * w + i]; if (!v || v === 3) continue; const at = flip ? w - 1 - i : i, col = x + push + at, row = y + j; if (col < 0 || col >= W || row < 0 || row >= H) continue;
      const k = row * W + col, n = veil[k]; if (n & 8) veil[k] = n & 64 | 16 | ((n & 7) === 4 ? 1 : deeper(n, 2));
    } }
  }
  // Things are darker at the lower right, away from the light, and where they stand in the ground.
  // Light and shade of the picture itself go on top of that. 32 marks a dot in the light.
  const round_ = (s, i, j, far, turn) => {
    const n = Math.max(0, j / s.h - .46) * 2.1 + Math.max(0, i / s.w - .55) * 1.9 + Math.max(0, 6 - (s.h - j)) * .16, at = Math.min(3.99, n), low = Math.floor(at), turned = turn[j * s.w + i], step = Math.max(0, low + (tone(i, j, crisp(at - low)) === 1 ? 1 : 0) - turned);
    return 8 | (far ? step < 2 ? turned > 0 && step < 1 ? 0 : 4 : ORDER[Math.min(5, step - 1)] : turned > 0 && step < 2 ? 32 : ORDER[Math.min(6, step)]);
  };
  function stamp(s, x, y, { flip = false, night = false, swap = false, thin = false, lean = 0, sway = null, form = false, far = false } = {}) {
    x = Math.round(x); y = Math.round(y); const turn = tank.color && !thin ? relief(s, form) : null, { w, h, d } = s;
    for (let j = 0; j < h; j++) {
      const row = y + j;
      if (row < 0 || row >= H) continue;
      const push = (lean ? Math.round(lean * ((h - j) / 100) ** 1.5) : 0) + (sway ? Math.round(sway(j)) : 0); // the current bends what stands in it
      for (let i = 0; i < w; i++) {
        let v = d[j * w + i];
        const col = x + push + (flip ? w - 1 - i : i);
        if (!v || col < 0 || col >= W || thin && (col + row) % 2) continue;
        if (v === 3) { if (night) continue; v = 2; } else if (v < 3 && swap && night) v = 3 - v;
        sheet[row * W + col] = v; veil[row * W + col] = form ? round_(s, i, j, far, turn) : turn?.[j * w + i] ? turn[j * w + i] > 0 ? 104 : 72 | ORDER[-turn[j * w + i]] : 72;
      }
    }
  }
  // A soft oval shadow on the ground. n: how dense it is.
  function shadow(x, y, rx, ry, n, step = 1) {
    const { rim } = land(); for (let v = Math.max(0, Math.floor(y - ry)); v <= Math.min(H - 1, y + ry); v++) for (let u = Math.max(0, Math.floor(x - rx)); u <= Math.min(W - 1, x + rx); u++) { if (v < rim[u]) continue; const d = Math.hypot((u - x) / rx, (v - y) / ry); if (d < 1 && tone(u, v, n * Math.min(1, (1 - d) * 2.4)) === 1) { const k = v * W + u; veil[k] = deeper(veil[k], step * 2); } }
  }
  // The dark line right where something touches the ground. It follows the real foot of the picture and lies in small groups of dots, a little to the right.
  function touch(s, x, y) {
    if (!s.feet) { s.feet = new Int16Array(s.w).fill(-1); for (let i = 0; i < s.w; i++) for (let j = s.h - 1; j >= s.h - 9 && j >= 0; j--) if (s.d[j * s.w + i] > 3) { s.feet[i] = j; break; } }
    const { rim } = land(); for (let i = 0; i < s.w; i++) if (s.feet[i] >= 0) for (const [dx, dy, by] of [[0, 1, 2], [1, 1, 1], [1, 2, 2], [3, 3, 1]]) {
      const u = x + i + dx, v = y + s.feet[i] + dy; if (dy === 3 && (u >> 1) % 3 === 0 || u < 0 || u >= W || v < rim[Math.min(W - 1, u)] || v >= H) continue; const k = v * W + u; if (!(veil[k] & 16)) veil[k] = 16 | deeper(veil[k], by);
    }
  }
  // Each theme has its own water, from the surface down, and each floor its own grains.
  const TEA = { [c.w4w5]: c.t3t4, [c.w5]: c.t4, [c['w5-']]: c.t5, [c.haze]: c.t4, [c.mist]: c.t5, [c.dusk]: c.bark, [c['mist-']]: c.bark, [c.hazemist]: c.t4t5, [c.mistdusk]: c['brown-'] };
  const BANDS = { planted: ['w1', 'w1w2', 'w2', 'w2w3', 'w3', 'w3w4', 'w4', 'w4w5', 'w5'], stream: ['w1', 'w1', 'w1', 'w1w2', 'w1w2', 'w2', 'w2w3', 'w3', 'w3w4'], black: ['t1', 't1t2', 't2', 't2t3', 't3', 't3t4', 't4', 't4t5', 't5'] };
  const near2 = (x, y, w, h, n) => { let best = 9, second = 9, id = 0; const a = Math.floor(x / w), b = Math.floor(y / h); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const k = i * 71 + j * 977 + n, d = Math.hypot(x / w - i - .2 - mix(k) * .6, y / h - j - .2 - mix(k + 5) * .6); if (d < best) { second = best; best = d; id = k; } else if (d < second) second = d; } return [best, second, id]; };
  // Ovals thrown on each other, at their own angle. Returns how far from the middle, which one, and where in it.
  const pile = (x, y, w, h, n, rx, ry, turn, skip) => { let best = null, on = -1; const a = Math.floor(x / w), b = Math.floor(y / h); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const k = i * 71 + j * 977 + n, top = mix(k + 3); if (top < on || skip?.(k)) continue; const dx = x - (i + .1 + mix(k) * .8) * w, dy = y - (j + .1 + mix(k + 5) * .8) * h, r = (mix(k + 7) - .5) * 2 * turn, big = .75 + mix(k + 11) * .5, u = (dx * Math.cos(r) + dy * Math.sin(r)) / (w * rx * big), v = (dy * Math.cos(r) - dx * Math.sin(r)) / (w * ry * big), d = rx > ry * 3 ? Math.abs(v) / Math.max(.05, (1 - Math.abs(u) ** 1.8)) * .5 + (Math.abs(u) > 1 ? 9 : .5 * Math.abs(v) / Math.max(.05, (1 - Math.abs(u) ** 1.8))) : Math.hypot(u, v); // long ones are pointed, like leaves
      if (d <= 1) { best = [d, k, u, v]; on = top; } } return best; };
  // Returns a color, and how dark it is in black and white.
  const FLOOR = {
    // Ripples in the sand, with small groups of darker and lighter grains.
    pale: (x, y, low) => { const grain = mix((x >> 1) * 97 + y * 389), wave = Math.sin(y / 4.2 + Math.sin(x / 33) * 1.7 + Math.sin(x / 13) * .5), dry = mix(x * 97 + y * 389) > .93; return [grain > .965 ? 'tan' : grain < .03 ? 'cream' : tone(x, y, crisp(Math.max(0, low + .2 + wave * .24))) === 1 ? 'dune' : 'sand', dry ? 1 : 0]; },
    gravel: (x, y, low) => { const [d, e, k] = near2(x, y, 3.4, 2.6, 3), n = mix(k + 9); if (e - d < .13) return [n > .55 ? 'tan-' : 't3', .7]; const own = ['sand', 'tan', 'stone', 'cream', 'dune'][Math.floor(n * 5)], side = (q, r) => { const [a_, b_] = near2(q, r, 3.4, 2.6, 3); return b_ - a_ < .13; }; return [tone(x, y, low * .7) === 1 ? 'dune' : mix(k + 13) > .45 && side(x - 1, y - 1) ? `${own}+` : own, n * .3]; },
pebbles: (x, y, low) => { const thin = Math.sin(x / 41 + Math.sin(y / 9) * 1.3) + Math.sin(x / 97 + 2) * .8, b = pile(x, y, 9, 6, 40, .5, .42, .5, k => mix(k + 21) < .3 + Math.max(0, thin) * .32); if (!b) return pile(x - 1, y - 1.5, 9, 6, 40, .5, .42, .5, k => mix(k + 21) < .3 + Math.max(0, thin) * .32) ? ['tan', .4] : FLOOR.pale(x, y, low); // sand shows between the stones, with a little shade beside them
      const [d, k, , v] = b, pale = ['stone', 'silver', 'cream', 'grey', 'shade', 'sand', 'tan'][Math.floor(mix(k + 9) * 7)]; return d > .8 && v > 0 ? ['slate', 1] : [d < .35 && v < 0 ? `${pale}+` : tone(x, y, low * .8 + (v > .25 ? .4 : 0)) === 1 ? `${pale}-` : pale, mix(k + 9) * .35]; },
    dark: (x, y, low) => [mix((x >> 1) * 97 + y * 389) > .975 ? 'shade' : tone(x, y, crisp(Math.max(0, low + .33 + Math.sin(y / 4.2 + Math.sin(x / 33) * 1.7 + Math.sin(x / 13) * .5) * .06))) === 1 ? 'edge-' : 'edge', mix(x * 97 + y * 389) > .95 ? 0 : .75],
litter: (x, y, low) => { const b = pile(x, y, 27, 9, 77, .6, .15, .75, k => mix(k + 31) < .34); if (!b) return FLOOR.pale(x, y, low + .3); const [d, k, u, v] = b, leaf = ['brown', 'bark', 'orange-', 'tan', 'gold-', 'brown+'][Math.floor(mix(k + 4) * 6)]; return d > .84 || Math.abs(v) < .13 || Math.abs(Math.sin((u + Math.abs(v) * .3) * 11)) > .985 ? [`${leaf.replace(/[+-]$/, '')}-`, .9] : [tone(x, y, low * .7 + Math.max(0, v) * .4) === 1 ? `${leaf.replace(/[+-]$/, '')}-` : leaf, .25 + mix(k) * .3]; },
    soil: (x, y, low) => { const [d, e, k] = near2(x, y, 3, 2.8, 8); if (e - d < .16) return ['bark-', 1]; const [a_, b_] = near2(x - 1, y - 1, 3, 2.8, 8); return [tone(x, y, low) === 1 ? 'bark-' : mix(k) > .8 ? b_ - a_ < .16 ? 'brown+' : 'brown' : mix(k) > .4 && b_ - a_ < .16 ? 'brown' : 'bark', .65]; },
  };
  // The wall of a terrace: flat stones with dark gaps.
  const brick = (x, y) => { const [d, e, k] = near2(x, y, 19, 10, 21); return e - d < .09 ? ['edge', 1] : [d > .42 ? 'shade-' : mix(k) > .6 ? 'stone' : mix(k) > .3 ? 'shade' : 'grey', .2 + mix(k) * .3]; };
  function water(light, color, scene, look) {
    const { theme, floor, ground: lie } = look, key = `${W}/${H}/${light}/${color}/${scene}/${theme}/${floor}/${lie}`;
    if (waters.has(key)) return waters.get(key);
    const s = new Uint8Array(W * H), veiled = new Uint8Array(W * H), { rise, step, rim: rims } = land(), night = light === 'night' || light === 'moon', lamp = light !== 'day' && !night, bands = BANDS[theme].map(n => c[n]), far = scene === 'none' ? null : backdropShape(scene, W, SAND + 8 - TOP, color), tea = theme === 'black';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const deep = Math.max(0, (y - TOP) / (SAND - TOP)), slant = (x + y * .45) % 177, ray = slant > 45 && slant < 72 || slant > 105 && slant < 117, soft = Math.min(1, Math.max(0, slant < 90 ? 14.5 - Math.abs(slant - 58.5) : 7 - Math.abs(slant - 111)) / 2.5); // the middle of a beam is brighter than its rim
      // The lamp lights a cone; outside it the water stays dim.
      const dim = lamp ? Math.min(1, Math.max(0, (Math.abs(x - W / 2) / W - .2 - deep * .16) * 5)) : 0, star = mix(x * 31 + y * 7) > .992, rim = rims[x], wall = step[x] > 3 && y >= foot(x, 5) && y < foot(x, 6) + 1;
      let v;
      if (y < TOP) v = color ? light === 'day' ? c.white : star ? c.cream : c.coal : light === 'day' ? 2 : star ? 2 : 1;
      else {
        const b = y < rim && far && y - TOP < far.h ? far.d[(y - TOP) * W + x] : 0, ground = y >= rim ? wall ? brick(x, y) : FLOOR[floor](x, y, (y > H - 13 ? .4 : .06) + dim * .5 + (y - rim < 2 && floor !== 'pale' ? .3 : 0)) : null;
        if (color) {
          if (ground) v = c[ground[0]];
          else if (b) v = tea ? TEA[b] ?? b : b;
          else { const at = Math.min(7.99, Math.max(0, deep * (tea ? 9.4 : 8.6) + Math.sin(x / 61 + y / 47) * .22 + dim * 4.8 - (lamp ? 0 : 1.7 * soft * (1 - deep * .55)))), n = Math.floor(at); v = bands[n + (tone(x, y, crisp(at - n)) === 1 ? 1 : 0)]; }
        } else {
          let dark;
          if (y > rim) dark = Math.min(1, ground[1] + (ground[1] > .9 ? 0 : (night ? .3 : 0) + (y > H - 10 ? .16 : 0) + dim * .4));
          else if (y === rim) dark = night ? 0 : 1;
          else dark = night ? .84 + deep * .2 - (ray ? .09 * (1 - deep) : 0) : .01 + deep * .2 + (tea ? .12 : 0) + dim * .6 - (ray && !lamp ? .09 * (1 - deep * .6) : 0);
          v = b ? night ? 3 - b : b : tone(x, y, dark);
        }
      }
      s[y * W + x] = v;
      if (color && y >= TOP) { // the shade that never moves: corners, the foot of the wall, the side of a hill that looks away from the light, and the front edge
        const side = Math.max(0, Math.abs(x / W - .5) * 2 - .4) * 2.1 * (.35 + .75 * Math.min(1, deep)), q = (y - rim) / Math.max(1, H - rim), under = step[x] > 3 ? y - foot(x, 6) : -1;
        const n = y < rim ? side + Math.max(0, deep - .5) * 1.1 : wall ? .5 + side * .5 : side * .8 + Math.max(0, rise[Math.max(0, x - 5)] - rise[Math.min(W - 1, x + 5)]) * .16 * (1 - q) + Math.max(0, q - .45) * 2.5 + (y - rim < 3 ? .5 : 0) + (under >= 0 && under < 12 ? 1.6 - under * .13 : 0);
        // Where a beam reaches the floor there is a little less shade.
        const at = Math.min(5.99, Math.max(0, n * 2 - (y >= rim && !lamp && !night ? soft * .45 : 0))), low = Math.floor(at); veiled[y * W + x] = ORDER[low + (tone(x + 2, y + 1, crisp(at - low)) === 1 ? 1 : 0)];
      }
    }
    if (waters.size > 14) waters.clear();
    waters.set(key, [s, veiled]);
    return [s, veiled];
  }

  /* ----- where things are ----- */
  // The visitor swims along with the others but is not part of the saved tank yet.
  const guest = () => { const v = visitor(); return v && { id: v.rare ? -2 : -1, tank: tank.at, group: 'fish', kind: v.kind, special: v.special, trait: 2, trust: 0, grown: 48, born: Date.now() - 1e10, guest: true }; };
  const swimmers = () => { const v = guest(), all = here().filter(i => i.group === 'fish'); return v ? [...all, v] : all; };
  const shapeOf = (i, frame = 0) => i.group === 'fish' ? fishShape(i.kind, fishLong(i.kind) * (.36 + .64 * part(i)), frame, tank.color, i.special, baby(i) ? 3 : i.carry ? 1 : swim.get(i.id)?.kiss?.touch ? 2 : swim.get(i.id)?.show ?? 0, ageOf(part(i), BABY))
    : i.group === 'plant' ? plantShape(i.kind, { shape: i.shape, size: i.size, grow: part(i), room: Math.round(foot(i.x * W, i.y)) - TOP - 1, color: tank.color }) : rockShape(i.kind, { shape: i.shape, size: i.size, moss: part(i), color: tank.color });
  const fishAt = i => {
    const seed = Math.abs(i.id) * 7 + (i.id < 0 ? 400 : 0), way = wayOf(i);
    if (!swim.has(i.id)) swim.set(i.id, { x: W * (.12 + mix(seed + tank.born % 997) * .76), y: way === 'low' || way === 'walk' || way === 'cling' ? SAND - 6 : TOP + 30 + mix(seed + 3) * (SAND - TOP - 60), vx: 0, vy: 0, dir: mix(seed + 5) > .5 ? 1 : -1, speed: .8 + mix(seed + 9) * .5, gx: 0, gy: 0, wait: 0, beat: mix(seed + 11) * 8, doing: '' });
    // A baby starts beside its mother, or where its eggs were.
    if (i.from) { const { fish, egg } = i.from, m = fish && swim.get(fish), p = egg && nest(egg), f = swim.get(i.id); if (m) { f.x = m.x + Math.random() * 20 - 10; f.y = m.y + 6; } else if (p) { f.x = p.x + Math.random() * 16 - 8; f.y = p.y; } delete i.from; }
    return swim.get(i.id);
  };
  const stand_ = i => 9 + mix(Math.abs(i.id) * 17) * 26; // where on the floor a shrimp walks
  const near = (f, list, reach) => { let best = null, d = reach; for (const o of list) { const e = fishAt(o), k = Math.hypot(e.x - f.x, (e.y - f.y) * 1.3); if (e !== f && k < d) { d = k; best = o; } } return best; };
    const a = i => i.called ? i.called : i.guest ? 'the visitor' : `${/^[AEIOU]/.test(named(i)) ? 'an' : 'a'} ${plain(named(i))}`;
  const box = i => { const s = shapeOf(i); return { x: Math.round(i.x * W - s.w / 2), y: FLOATS.has(i.kind) ? TOP + dip - s.line + 2 + Math.round(Math.sin(t / 9 + i.x * 30)) : Math.round((foot(i.x * W, i.y) + Math.max(foot(i.x * W - s.w * .3, i.y), foot(i.x * W + s.w * .3, i.y))) / 2) - s.h + 3, w: s.w, h: s.h }; };
  // Where eggs lie: on a leaf or stone, in the door of a cave, under floating plants, between fine leaves, or on the glass.
  function nest(e) {
    const i = e.on && here().find(o => o.id === e.on); if (!i) return { x: e.x * W, y: TOP + (SAND - TOP) * .45, way: 'glass' };
    const b = box(i), k = i.kind, mid = b.x + b.w / 2, side = (e.x - .5) * .6 * b.w;
    if (FLOATS.has(k)) return { x: mid + side * .6, y: TOP + dip + 5, way: FISH[e.kind].family === 'gourami' && e.kind !== 'kisser' ? 'foam' : 'loose' };
    if (['arch', 'pot', 'coco', 'log', 'hollow'].includes(k)) { // the darkest place in the picture is its door
      const s = shapeOf(i), coal = tank.color ? c.coal : 1; let n = 0, sx = 0, sy = 0; for (let y = 0; y < s.h; y += 2) for (let x = 0; x < s.w; x += 2) if (s.d[y * s.w + x] === coal) { n++; sx += x; sy = Math.max(sy, y); }
      return { x: n > 3 ? b.x + sx / n : mid, y: n > 3 ? b.y + sy - 5 : foot(mid, i.y) - 6, way: 'patch' };
    }
    if (['sword', 'jungle', 'crypt', 'anubias'].includes(k)) return { x: mid + side * .5, y: b.y + b.h * .5, way: 'patch' };
    if (i.group === 'rock') { const s = shapeOf(i), col = Math.min(s.w - 1, Math.max(0, Math.round(s.w / 2 + side * .5))); let y = 0; while (y < s.h && !(s.d[y * s.w + col] > 3 || s.d[y * s.w + col] && s.d[y * s.w + col] !== 3)) y++; return { x: b.x + col, y: b.y + y + 5, way: 'patch' }; }
    return { x: mid, y: b.y + b.h * .62, way: 'loose', w: b.w * .32, h: b.h * .28 };
  }
  const EGG = { cory: 'gold', cichlid: 'peach', gourami: 'cream', goldfish: 'yellow', pleco: 'orange', loach: 'mint' };
  // Eggs get dark eyes shortly before they hatch, and gently shine until then.
  function eggs(e) {
    const p = nest(e), tint = EGG[FISH[e.kind].family] ?? 'white', late = (Date.now() - e.laid) / (e.until - e.laid) > .6, mark = tank.color ? c.edge : 1, big = FISH[e.kind].room >= 5;
    if (p.way === 'foam') for (let x = -15; x <= 15; x++) for (let y = 0; y < 7 - Math.abs(x) * .3; y++) { const n = mix(x * 31 + y * 77 + e.id); dot(Math.round(p.x + x), Math.round(p.y - 3 + y), n < .22 ? mark : tank.color ? c.white : 2); }
    for (let k = 0; k < Math.min(e.n, (Date.now() - e.laid - 7000) / 600); k++) {
      const a = mix(k * 13 + e.id * 7), b = mix(k * 29 + e.id * 3); let x, y;
      if (p.way === 'glass') { x = p.x + (k % 4) * 5 + (k >> 2 & 1) * 2; y = p.y + (k >> 2) * 5; } else if (p.way === 'patch') { x = p.x + (k % 4 - 1.5) * 6 + (k >> 2 & 1) * 3 - 1; y = p.y + (k >> 2) * 5 - 8; } else if (p.way === 'foam') { x = p.x + (a - .5) * 22; y = p.y + 1 + b * 4; } else { x = p.x + (a - .5) * 2 * (p.w ?? 16); y = p.y + (b - .5) * 2 * (p.h ?? 5) + (p.w ? 0 : 5); }
      x = Math.round(x); y = Math.round(y);
      const r = big ? 1 : 0; for (let j = -r - 1; j <= r + 1; j++) for (let q = -r - 1; q <= r + 1; q++) if (Math.abs(j) + Math.abs(q) <= r + 1) dot(x + q, y + j, Math.abs(j) + Math.abs(q) === r + 1 ? tank.color ? c[`${tint === 'white' ? 'shade' : `${tint}-`}`] : 1 : tank.color ? c[tint] : 2);
      dot(x, y, late ? tank.color ? c.coal : 1 : tank.color ? c.white : 2);
    }
  }
  // Where a walking shrimp stands: on the sand, or on top of the stone or wood it is climbing.
  function ground(x, i) {
    const b = box(i), s = shapeOf(i), col = Math.round(x - b.x);
    if (col < 0 || col >= s.w) return null;
    for (let y = 0; y < s.h; y++) if (s.d[y * s.w + col] && s.d[y * s.w + col] !== 3) return b.y + y + 3;
    return null;
  }
  /* ----- courtship ----- */
  // What pairs do before and while they breed, by the way they breed. Sources, December 2026: acikders.ankara.edu.tr (betta: circling under the nest, then the embrace), fishkeeper.co.uk (goldfish: the spawning chase; angelfish: cleaning the place),
  // practicalfishkeeping.co.uk, aquifarm.com and seriouslyfish.com (corydoras: she lays on glass or leaves). Guppies dance bent and quivering in front of a female.
  const FORM = { live: 'dance', shrimp: 'swarm', lava: 'swarm', mouth: 'passes', scatter: 'chase', under: 'chase', bush: 'chase', glass: 'tee', nest: 'embrace', upright: 'passes', slab: 'passes', cave: 'passes', den: 'door', float: 'wind' };
  let lastCourt = 0;
  function court(her, him, spot) {
    const way = breedsBy(her.kind), f = fishAt(her), m = fishAt(him), on = WAY_WORDS(her.kind).on, all = on ? here().filter(o => on.includes(o.kind)) : [], o = spot ? null : all[Math.floor(Math.random() * all.length)], b = o && box(o);
    const p = spot ?? (b ? { x: b.x + b.w / 2, y: FLOATS.has(o.kind) ? TOP + 8 : o.group === 'plant' ? b.y + b.h * .45 : (ground(b.x + b.w / 2, o) ?? b.y) - 6 } : { x: f.x, y: f.y }), c_ = { form: FORM[way], site: { x: Math.min(W - 70, Math.max(70, p.x)), y: p.y }, t0: t, until: t + 230, side: Math.random() < .5 ? -1 : 1 };
    f.court = { ...c_, o: him, her: true, all: c_ }; m.court = { ...c_, o: her, her: false, all: c_ }; for (const q of [f, m]) { q.act = q.kiss = q.deed = null; q.on = null; } lastCourt = t; cue('court', { pair: [her.id, him.id] }, 'heart', 230); hooks.cue?.('court');
  }
  /* ----- clouds that ask for a look ----- */
  // A little cloud over what is happening. It pops up with a ! and then shows what it is about: a heart, an egg, a baby fish. A visitor and new eggs keep theirs until they are looked at.
  const cues = new Map(); let lastAct = -999;
  function cue(key, who, sign, long, more = {}) { if (still) return; cues.set(key, { who, sign, from: t, until: t + long, box: null, ...more }); const p = seat(cues.get(key)); if (p && sign !== 'angry') burst(p.x, p.y + 6); }
  function burst(x, y, n = 9) { for (let k = 0; k < n; k++) { const a_ = k / n * Math.PI * 2; bits.push({ is: 'spark', x: x + Math.cos(a_) * 8, y: y + Math.sin(a_) * 6, vx: Math.cos(a_) * 2.2, vy: Math.sin(a_) * 1.7, k, until: t + 10 + k % 4 * 2 }); } }
  // The point a cloud floats over, or nothing when its subject is gone.
  function seat({ who }) {
    if (who.egg) { const e = tank.eggs.find(o => o.id === who.egg && o.tank === tank.at); if (!e) return null; const p = nest(e); return { x: p.x, y: p.y - 9 }; }
    if (who.thing) { const i = here().find(o => o.id === who.thing); if (!i) return null; const b = box(i); return { x: b.x + b.w / 2, y: b.y }; }
    const all = who.pair.map(id => swimmers().find(o => o.id === id)).filter(Boolean); if (all.length < who.pair.length) return null;
    const f = all.map(fishAt); return { x: f.reduce((n, q) => n + q.x, 0) / f.length, y: Math.min(...f.map((q, k) => q.y - (q.up ? shapeOf(all[k]).w : shapeOf(all[k]).h) / 2)) };
  }
  // Clouds of eggs and of the visitor come by themselves.
  function look_() {
    for (const [key, q] of cues) if (t > q.until || !seat(q)) cues.delete(key);
    const v = guest(); if (v) { if (!cues.has('guest')) { cue('guest', { pair: [v.id] }, '!', 1e9, { big: true }); hooks.cue?.('visitor'); } } else cues.delete('guest');
    for (const e of tank.eggs) if (e.tank === tank.at && !e.seen && Date.now() - e.laid > 7000) { const key = `egg${e.id}`, q = cues.get(key); if (!q) { cue(key, { egg: e.id }, 'egg', 1e9); hooks.cue?.('eggs'); } else if (t - q.from > 500) { e.seen = true; cues.delete(key); } }
  }
  // Signs on the clouds, drawn as rows of columns.
  const SIGN = { angry: ['##.....##', '.##...##.', '..##.##..', '.##...##.', '.##...##.', '.........', '..#####..', '.#.....#.'], '!': ['.##.', '.##.', '.##.', '.##.', '.##.', '....', '.##.', '.##.'], heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], egg: ['...#...', '..###..', '.#####.', '.#####.', '#######', '#######', '.#####.', '..###..'], baby: ['.....##...', '#..######.', '##########', '###.######', '#..######.', '.....##...'] };
  const PUFFS = [[-9, 1, 6], [-3, -4, 7], [5, -3, 7], [10, 2, 5], [0, 3, 7]];
  function clouds() {
    const night_ = lightNow() === 'night', color = tank.color, rim = color ? c.edge : 1, fill = color ? c.white : 2, l = cam.z > 1 ? cam.x + 18 : lens[0] * W + 18, r_ = cam.z > 1 ? cam.x + W / cam.z - 18 : lens[1] * W - 18, taken = [];
    for (const q of cues.values()) {
      const s = seat(q); if (!s) continue; const age = t - q.from, left = q.until - t, z = (state.calm ? 1 : age < 2 ? .55 : age < 4 ? 1.25 : left < 3 ? .6 : 1) * (q.big ? 1.7 : 1.25), hop = state.calm ? 0 : q.until > 1e8 ? age % 50 < 12 ? -Math.abs(Math.sin(age % 50 / 12 * Math.PI * 2)) * 6 : 0 : Math.sin(age / 5) * 1.2;
      let tries = 0, x = Math.round(Math.max(l, Math.min(r_, s.x))), y = Math.round(Math.max((cam.z > 1 ? cam.y : 0) + 17 * z, s.y - 21 * z - 3 + hop)); while (taken.some(p => Math.hypot(p.x - x, p.y - y) < 18 * (p.z + z)) && ++tries < 30) x += x > W / 2 ? -9 : 9; taken.push({ x, y, z }); q.box = { x: x - 17 * z, y: y - 12 * z, w: 34 * z, h: 24 * z };
      const R_ = Math.ceil(17 * z); for (let j = -Math.ceil(12 * z); j <= Math.ceil(11 * z); j++) for (let k = -R_; k <= R_; k++) { const d = Math.min(...PUFFS.map(([a_, b_, r]) => Math.hypot(k - a_ * z, j - b_ * z) - r * z)); if (d <= 1.3) dot(x + k, y + j, d > -.2 ? rim : fill); }
      const side = Math.sign(s.x - x); for (const [a_, b_, r] of [[side * 5, 13, 2.4], [side * 8, 18, 1.4]]) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const d = Math.hypot(j, k); if (d <= r + 1) dot(Math.round(x + a_ * z + k), Math.round(y + b_ * z + j), d > r - .2 ? rim : fill); }
      const sign = SIGN[!state.calm && age < 22 && q.sign !== 'angry' ? '!' : q.sign], ink_ = color ? c[sign === SIGN['!'] || q.sign === 'heart' || q.sign === 'angry' ? 'red' : q.sign === 'egg' ? 'orange' : 'teal'] ?? c.rose : 1, u = sign === SIGN['!'] ? Math.round(1.6 * z) : q.sign === 'angry' ? (state.calm || age % 12 < 7 ? 1.35 : 1.1) * z : (q.sign === 'egg' ? 1.2 : 1.45) * z;
      const w = sign[0].length, h = sign.length; for (let j = 0; j < Math.round(h * u); j++) for (let k = 0; k < Math.round(w * u); k++) if (sign[Math.floor(j / u)]?.[Math.floor(k / u)] === '#') dot(Math.round(x - w * u / 2 + k), Math.round(y - 1 - h * u / 2 + j), ink_);
    }
  }
  // Pairs that are ready court from time to time, one pair at once.
  function flirt() {
    const ok = here().filter(i => i.group === 'fish' && !fishAt(i).court && ready(i)), kinds = [...new Set(ok.map(i => i.kind))].filter(k => ok.some(i => i.kind === k && i.sex) && ok.some(i => i.kind === k && !i.sex));
    if (!kinds.length) return; const k = kinds[Math.floor(Math.random() * kinds.length)], one = s_ => { const l = ok.filter(i => i.kind === k && !!i.sex === s_); return l[Math.floor(Math.random() * l.length)]; }; court(one(true), one(false));
  }
  const egg = (x, y) => bits.push({ is: 'egg', x, y, vx: (Math.random() - .5) * .8, foot: foot(x, 4), until: t + 60 });
  function courting(i, f, art, toward, low) {
    const c_ = f.court, e = fishAt(c_.o), her = c_.her, { site, side: s_ } = c_, k = t - c_.t0, last = c_.until - t < 75, w = art.w, shiver = () => { f.x += Math.sin(t * 2.1) * 1.2; f.beat += .7; };
    if (c_.form === 'dance') {
      if (her) { f.doing = last ? 'letting a male come close' : 'watching a male dance for her'; toward(site.x + Math.sin(k / 45) * 55, site.y, 1.1); }
      else if (last) { f.doing = 'swimming close beside a female'; toward(e.x - e.dir * w * .3, e.y + 5, 4.5); f.face = e.dir; }
      else { f.doing = 'dancing in front of a female'; toward(e.x + e.dir * (shapeOf(c_.o).w * .5 + w * .5), e.y + Math.sin(k / 3) * 6, 4.5); f.face = -e.dir; shiver(); }
    } else if (c_.form === 'chase') {
      if (her && !last) { if (k % 24 === 0 || !c_.goal) c_.goal = { x: site.x + (Math.random() - .5) * 240, y: site.y + (Math.random() - .5) * 90 }; f.doing = 'leading a male through the plants'; toward(c_.goal.x, c_.goal.y, 4.4); }
      else if (her) { f.doing = 'scattering eggs between the leaves'; toward(site.x, site.y, 3.6); shiver(); if (t % 6 === 0) egg(f.x - f.dir * w * .2, f.y + 4); }
      else if (last) { f.doing = 'quivering beside a female'; toward(site.x + 4, site.y + art.h * .4, 4); f.face = e.dir; shiver(); }
      else { f.doing = FISH[i.kind].family === 'goldfish' ? 'chasing a female and nudging her belly' : 'chasing a female'; toward(e.x - e.dir * w * .5, e.y + art.h * .25, 5); }
    } else if (c_.form === 'tee') { // she drinks at his side, then sticks her eggs on the glass
      if (!her) { f.doing = last ? 'resting after the T position' : 'holding still in the T position'; toward(site.x, low, 1.8); if (Math.abs(site.x - f.x) < 8) { f.face = -s_; if (!last) f.x += Math.sin(t * 2.1) * .5; } }
      else if (!last) { f.doing = 'nudging the side of a male'; toward(e.x + s_ * w * .62, low, 3); f.face = -s_; if (Math.abs(e.x + s_ * w * .62 - f.x) < 8) shiver(); }
      else { f.doing = 'sticking her eggs on the glass'; toward(site.x + s_ * 80, TOP + (SAND - TOP) * .45, 3.4); if (t % 8 === 0 && k > 180) bits.push({ is: 'egg', x: f.x + f.dir * w * .3, y: f.y, vx: 0, still: true, until: t + 90 }); }
    } else if (c_.form === 'embrace') {
      const q = k % 115, y0 = site.y + art.h * .5 + 8;
      if (q < 50) { const a_ = q / 8 + (her ? Math.PI : 0); f.doing = 'circling under the bubble nest'; toward(site.x + Math.cos(a_) * w * .55, y0 + Math.sin(a_) * 9, 3.4); }
      else if (q < 88) { f.doing = her ? 'in the embrace of a male' : 'wrapped around a female'; toward(site.x + (her ? -3 : 3), y0 + (q - 50) * .8, 3); f.face = her ? 1 : -1; f.beat -= .25; if (her && q > 62 && t % 6 === 0) egg(f.x, f.y + 5); }
      else if (her) { f.doing = 'resting for a moment'; toward(site.x - w * .9, y0 + 30, .8); }
      else { f.doing = 'carrying the eggs up to the nest'; toward(site.x + Math.sin(k / 3) * 12, y0 + 26 - (q - 88) * 1.1, 3); if (t % 7 === 0) bits.push({ is: 'foam', x: site.x + Math.random() * 28 - 14, y: TOP + dip + 4 + Math.random() * 4, until: t + 400 }); }
    } else if (c_.form === 'passes') {
      f.doing = k < 90 ? 'cleaning a place for eggs' : her ? 'laying a row of eggs' : 'following her over the eggs'; toward(site.x + Math.cos(k / 17 + (her ? 0 : Math.PI)) * w * .6, site.y - (her ? 0 : art.h * .12), 2.8); if (k < 90) { f.x += Math.sin(t / 1.6) * .9; } else if (k % 34 < 12) shiver();
    } else if (c_.form === 'door') {
      if (her) { f.doing = 'nudging a male to let her in'; toward(e.x + s_ * w * .8 + Math.sin(t / 2.4) * 3, e.y + 2, 1.8); f.face = -s_; } else { f.doing = 'fanning at the door of his cave'; toward(site.x, Math.min(low, site.y + 10), 1.6); f.face = s_; f.beat += .3; }
    } else { const a_ = k / 7 + (her ? Math.PI : 0); f.doing = 'winding around each other'; toward(site.x + Math.cos(a_) * w * .22, Math.max(TOP + 20, Math.min(low, site.y + 24)) + Math.sin(a_) * 12, 3.6); if (last && her && t % 7 === 0) egg(f.x, f.y); }
    if (k % 34 === 17 && !her) heart(f);
  }
  const bite = food => { if (!FOODS[food.food].bites || Math.random() < .12 && --food.bites <= 0) { const at = flakes.indexOf(food); if (at >= 0) flakes.splice(at, 1); } };
  const past = o => FLOATS.has(o.kind) ? 'under' : ['stone', 'pebble', 'lava', 'moss'].includes(o.kind) ? 'around' : 'through';
  const heart = f => bits.push({ is: 'heart', x: f.x, y: f.y - 14, until: t + 26 });

  /* ----- one step of life ----- */
  // Each family moves in its own way, animals notice each other, and a favorite plant or piece brings out something special. Nothing ever gets hurt.
  // How bettas threaten. First they face the other one with spread fins and open gill covers, later they turn their side to it and beat their tail, which costs less strength
  // (Forsatkar et al. 2017, doi.org/10.1007/s10164-016-0489-1; Ramos and Goncalves 2019, doi.org/10.1186/s12983-019-0333-x). They also do it at a mirror and at guppies with long tails.
  // Two males also circle and charge (owner: they fight often). Nobody gets hurt here: the weaker one backs off, the winner chases it a little and goes up for air. Each time they meet they care a little less.
  const BOLD = { bold: 1.5, playful: 1.1, curious: 1, calm: .8, lazy: .6, shy: .5 };
  function threat(i, f, rivals, mood, side) {
    if (t < (f.calm ?? 0) || f.court) return null;
    const keen = (BOLD[mood] ?? 1) * (i.sex ? .4 : 1), male = !i.sex && near(f, rivals.filter(r => r !== i && r.kind === 'betta' && !r.sex && !baby(r) && !fishAt(r).court && !(fishAt(r).flee > 0)), 230);
    if (male) return Math.random() < .1 * keen / (1 + Math.min(4, f.met?.[male.id] ?? 0) * .2) ? { o: male, male: true } : null;
    const o = near(f, rivals.filter(r => r !== i && !baby(r) && !fishAt(r).court), 130);
    if (o && Math.random() < .03 * keen / (1 + (f.met?.[o.id] ?? 0) * .35)) return { o };
    const wall = f.x < side + W * .16 ? -1 : f.x > W - side - W * .16 ? 1 : 0;
    return wall && Math.random() < .004 * keen ? { wall } : null;
  }
  function display(i, f, art, toward, mood) {
    const d = f.flare, k = t - d.from, e = d.o ? fishAt(d.o) : { x: d.wall < 0 ? -10 : W + 10, y: f.y }, who = d.o ? a(d.o) : 'its own reflection', s_ = d.s ??= Math.sign(f.x - e.x) || 1, rival = d.o?.kind === 'betta';
    if (d.hunt) { f.show = k % 14 < 9 ? 5 : 4; f.doing = `chasing ${who} away`; f.beat += .5; toward(e.x, e.y, 3.1); if (t > d.hunt || !(e.flee > 0)) { f.flare = null; f.gulp = 1; } return; }
    if (k < d.gills) { // face to face
      f.show = k > 5 ? 4 : 5; f.doing = d.o ? `flaring its gills at ${who}` : 'flaring at its own reflection'; f.face = -s_; f.beat += .12;
      if (d.wall) toward(d.wall < 0 ? 0 : W, f.y, 2.2);
      if (d.o) toward(e.x + s_ * (art.w * .5 + shapeOf(d.o).w * .5 + 6), e.y, 2.2);
      if (d.o && !rival && k > 16) { e.flee = 16; e.from = f.x; e.why = 'getting away from an angry betta'; }
      if (rival && !e.flare && !e.court && !(e.flee > 0) && !watching(d.o) && !lure) e.flare = { o: i, from: t + 6, gills: d.gills, long: d.long, male: d.male };
    } else if (k < d.long) { // side on
      f.show = 5; f.doing = d.o ? `showing its side and beating its tail at ${who}` : 'showing off its fins to its reflection'; f.beat += .9; const turn = Math.floor((k - d.gills) / 26) % 2 ? 1 : -1; f.face = s_ * turn;
      if (d.o) toward(e.x + s_ * (art.w * .5 + shapeOf(d.o).w * .42), e.y + Math.sin(k / 7) * 10 + 6, 1.8);
    } else if (d.male && e.flare?.o === i && k < d.long + 52) { // a scrap: they circle and dart at each other
      const x = (f.x + e.x) / 2, y = (f.y + e.y) / 2, a_ = Math.atan2(f.y - y, f.x - x) + .55, r = art.w * (k % 17 < 6 ? .34 : .62);
      f.show = k % 17 < 6 ? 4 : 5; f.doing = `fighting with ${who}`; f.face = Math.sign(e.x - f.x) || 1; f.beat += .8; toward(x + Math.cos(a_) * r, y + Math.sin(a_) * r * .55, 4.4);
      if (k % 17 === 5) for (let q = 0; q < 3; q++) bubbles.push({ x: x + Math.random() * 14 - 7, y: y + Math.random() * 10 - 5, r: 1 + q % 2 });
    } else {
      const mine = part(i) * (BOLD[mood] ?? 1) * (i.sex ? .8 : 1) + mix(i.id * 7) * .2, theirs = rival && part(d.o) * (BOLD[TRAITS[d.o.trait ?? 5][0]] ?? 1) * (d.o.sex ? .8 : 1) + mix(d.o.id * 7) * .2;
      if (d.o) { f.met ??= {}; f.met[d.o.id] = (f.met[d.o.id] ?? 0) + 1; }
      f.flare = null; f.calm = t + (d.male ? 320 + Math.random() * 460 : 800 + Math.random() * 1200);
      if (rival && theirs > mine) { f.flee = d.male ? 62 : 34; f.from = e.x; f.why = `backing down from ${who}`; }
      else if (d.male) f.flare = { ...d, hunt: t + 46 };
      else f.gulp = 1;
    }
  }
  const watching = i => tank.eggs.some(e => e.tank === tank.at && guards(e).some(q => q.id === i.id));
  function step() {
    t++;
    if (lure && t > lure.until) lure = null;
    if (t % 4 === 0) look_();
    { const v = guest(), f = v && swim.get(v.id); if (f) { if (t % 7 === 0) bubbles.push({ x: f.x - f.dir * shapeOf(v).w * .5, y: f.y, r: 1 + t % 3 }); if (t % 5 === 0) bits.push({ is: 'spark', x: f.x + (Math.random() - .5) * shapeOf(v).w * 1.3, y: f.y + (Math.random() - .5) * shapeOf(v).h * 1.6, vx: 0, vy: -.3, k: t, until: t + 9 }); } }
    flow = tank.looks[tank.at].theme === 'stream' ? 1 : 0;
    for (const i of here()) if (i.kind === 'fall') { const b = box(i), z = b.w / 122; for (let k = 0; k < 2; k++) bits.push({ is: 'fall', x: b.x + b.w * .5 + (Math.random() * 12 - 6) * z, y: b.y + b.h * (.22 + Math.random() * .5), foot: b.y + b.h - 4, until: t + 30 }); if (t % 3 === 0) bits.push({ is: 'foam', x: b.x + b.w * .5 + (Math.random() * 40 - 20) * z, y: b.y + b.h - 3 - Math.random() * 4, until: t + 9 }); }
    if (state.air && t > state.air.until) state.air = null;
    if (state.air && t % 2) bubbles.push({ x: state.air.x + Math.random() * 12 - 6, y: foot(state.air.x, 3), r: 2 + Math.floor(Math.random() * 3), stone: true });
    if (dipping) { const down = t - dipping; dip = down < 22 ? down / 22 * (SAND - TOP) * .3 : down < 34 ? (SAND - TOP) * .3 : Math.max(0, (1 - (down - 34) / 40) * (SAND - TOP) * .3); if (down > 34 && down < 74) for (let k = 0; k < 4; k++) bits.push({ is: 'rain', x: Math.random() * W, y: Math.random() * 10, until: t + 16 }); if (down > 74) dipping = dip = 0; }
    const all = swimmers(), rocks = here().filter(i => i.group !== 'fish' && !FLOATS.has(i.kind)), roof = here().filter(i => FLOATS.has(i.kind)), now = lightNow(), night = nightTime(), rest = now === 'night' || now === 'moon', shade_ = now === 'amber', slow = pace(), dance = dipping || t < (state.dance ?? 0);
    const large = all.filter(i => FISH[i.kind].room >= 25 && part(i) > .5), hunters = all.filter(i => (i.kind === 'angel' || i.kind === 'oscar') && part(i) > .5), longFins = all.filter(i => LONG.has(i.kind)), rivals = all.filter(i => RIVAL.has(i.kind)), lows = all.filter(i => wayOf(i) === 'low');
    const kin = {}, fam = {}, clutch = tank.eggs.filter(e => e.tank === tank.at), watched = new Map(); for (const e of clutch) for (const i of guards(e)) watched.set(i.id, e);
    for (const i of all) { (kin[i.kind] ??= []).push(i); (fam[FISH[i.kind].family] ??= []).push(i); }
    if (!rest && !dance && t % 45 === 0 && t - lastCourt > 900 && Math.random() < .5) flirt();
    for (const i of all) {
      const f = fishAt(i), s = FISH[i.kind], art = shapeOf(i), [own_, quick] = TRAITS[i.trait ?? 5], mood = own_ === 'shy' && shade_ ? 'calm' : own_, way = wayOf(i), side = Math.min(W / 2, art.w * .4 + 4), owl = s.family === 'loach' || s.family === 'pleco';
      const aged = !i.guest && old(i), top = TOP + dip + art.h / 2 + 2, bottom = foot(f.x, f.deed?.is === 'sift' ? 5 : way === 'low' || way === 'cling' ? 3 : -2) - art.h / 2;
      const go = f.speed * quick * slow * (i.carry ? .7 : 1) * (rest && way !== 'low' && !owl ? .4 : 1) * (s.room >= 25 ? .75 : 1) * (s.family === 'danio' ? 1.5 : 1) * (aged ? .7 : 1);
      const reach = flakes.length && !f.nip ? flakes.filter(x => Math.hypot(x.x - f.x, x.y - f.y) < 260 && (way === 'low' || way === 'walk' || way === 'cling' ? x.y > foot(x.x, 0) - 60 || loves(i.kind, x.food) : !FOODS[x.food].heavy || loves(i.kind, x.food))) : [];
      const food = reach.length ? reach.reduce((p, q) => Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(q.x - f.x, q.y - f.y) ? p : q) : null, eating = food && `eating ${FOODS[food.food].name.toLowerCase()}`;
      const mates = kin[i.kind].filter(o => o !== i), lead = kin[i.kind][0];
      let tx = 0, ty = 0; const x0 = f.x, y0 = f.y; // the speed it wants right now, and where it was
      f.side ??= f.dir; f.side += Math.max(-.4, Math.min(.4, f.dir - f.side)); f.face = 0; f.show = 0; if (f.flare && (food || lure || rest || f.court || f.flee > 0 || watched.has(i.id) || f.flare.o && (!all.includes(f.flare.o) || Math.hypot(fishAt(f.flare.o).x - f.x, fishAt(f.flare.o).y - f.y) > 330))) { f.flare = null; f.calm = t + 200; } if (f.court && (t > f.court.until || food || !all.includes(f.court.o) || !fishAt(f.court.o).court)) f.court = null;
      const toward = (x, y, v) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1; tx = dx / d * Math.min(v, d * .2); ty = dy / d * Math.min(v, d * .2); return d; };
      if (way === 'walk') {
        if (f.court) { // males swim through the whole tank, looking for a female that is ready
          const c_ = f.court, e = fishAt(c_.o), k = t - c_.t0, last = c_.until - t < 70;
          if (c_.her) { f.doing = last ? 'carrying a male on her back' : 'waiting on a leaf'; f.y += Math.max(-1.6, Math.min(1.8, foot(f.x, stand_(i) / 3) - art.h / 2 - f.y)); }
          else { f.on = null; f.doing = last ? 'mating with a female' : 'swimming around in search of a female'; const gx = last ? e.x - e.dir * 2 : e.x + Math.cos(k / 13) * 95, gy = last ? e.y - art.h * .3 : e.y - 34 - Math.abs(Math.sin(k / 9)) * 46, d = Math.hypot(gx - f.x, gy - f.y) || 1, v = Math.min(4.5, d * .3); f.x += (gx - f.x) / d * v; f.y += (gy - f.y) / d * v; f.dir = last ? e.dir : Math.sign(gx - f.x) || f.dir; if (k % 34 === 17) heart(f); }
          f.x = Math.min(W - side, Math.max(side, f.x)); f.beat += .8; continue;
        }
        const scare = near(f, large, 115), stand = stand_(i), fan = i.kind === 'bamboo' || i.kind === 'vampire';
        if (food && food.y > foot(food.x, 0) - 40 && !scare) { f.doing = eating; tx = Math.sign(food.x - f.x) * 1.5; if (Math.abs(food.x - f.x) < 9 + art.w * .3) { tx *= .1; bite(food); } f.on = null; }
        else if (scare && rocks.length && !fan) {
          const cover = rocks.reduce((p, q) => Math.abs(p.x * W - f.x) < Math.abs(q.x * W - f.x) ? p : q);
          f.doing = `hiding from ${a(scare)}`; f.on = null; f.wait = 30; if (Math.abs(cover.x * W - f.x) > 6) tx = Math.sign(cover.x * W - f.x) * 1.7;
        } else if (f.wait > 0) { f.wait--; if (!f.on) f.doing ||= 'resting'; else if (Math.random() < .03) f.nudge = Math.random() < .5 ? -1 : 1; if (f.nudge && Math.random() < .3) { tx = f.nudge * .5; if (Math.random() < .1) f.nudge = 0; } if (f.fond && Math.random() < .006) heart(f); }
        else {
          // Pick something to graze on, favorites first, and climb it.
          if (!f.goal || !rocks.includes(f.goal) || Math.random() < .002) { const best = favorites(i).filter(o => rocks.includes(o)), from = best.length && Math.random() < .6 ? best : rocks; f.goal = from[Math.floor(Math.random() * from.length)] ?? null; f.gx = Math.random() * 24 - 12; }
          const gx = f.goal ? f.goal.x * W + f.gx : f.x + f.dir * 40;
          tx = Math.sign(gx - f.x) * go * .7; f.doing = f.goal ? `on its way to the ${lower(spec(f.goal).name)}` : 'looking for food'; f.fond = false;
          if (f.goal && Math.abs(gx - f.x) < 4) { f.wait = 120 + Math.random() * 260; f.on = f.goal.group === 'rock' ? f.goal : null; f.fond = s.loves.includes(f.goal.kind); f.doing = fan ? `fanning the water for food by the ${lower(spec(f.goal).name)}` : `grazing on the ${lower(spec(f.goal).name)}`; f.goal = null; }
        }
        if (!f.on && !f.hop && !fan && Math.random() < .002) f.hop = 26;
        f.x += tx * slow; if (tx) f.dir = Math.sign(tx);
        const up = f.on && rocks.includes(f.on) ? ground(f.x, f.on) : null, floor = (up ?? foot(f.x, stand / 3)) - art.h / 2;
        if (f.hop) { f.hop--; f.y -= f.hop > 13 ? 3 : -1; f.x += f.dir * 1.8; } else f.y += Math.max(-1.6, Math.min(1.8, floor - f.y));
        f.x = Math.min(W - side, Math.max(side, f.x)); f.y = Math.max(top, f.y); f.beat += Math.abs(tx) * 1.1 + (f.hop ? 1 : fan ? .18 : .08);
        continue;
      }
      // Someone holding a finger to the glass: the ones that know you come closer, shy ones watch from a distance.
      const tame = i.trust >= 3 || mood === 'bold' || mood === 'curious' || s.family === 'goldfish' || i.kind === 'betta' || i.kind === 'oscar', called = lure && !food && way !== 'cling' && Math.hypot(lure.x - f.x, lure.y - f.y) < (lure.hold ? 420 : 190);
      // A favorite thing in the tank: visit it now and then.
      if (!f.act && !f.flare && !food && !lure && !rest && !i.guest && !(f.flee > 0) && !f.nip && (way !== 'school' || i === lead) && Math.random() < .0022 * slow) { const best = favorites(i); if (best.length) { f.act = { with: best[Math.floor(Math.random() * best.length)], until: t + 170 + Math.random() * 200 }; hooks.spot?.(i); if (t - lastAct > 480) { lastAct = t; cue('act', { pair: [i.id] }, '!', 34); } } }
      if (f.deed && (t >= f.deed.until || food || called || f.flee > 0 || f.court || f.deed.o && !here().includes(f.deed.o))) f.deed = null;
      if (f.act && (t > f.act.until || food || called || f.flee > 0 || !here().includes(f.act.with))) f.act = null;
      f.behind = false;
      if (f.gulp) { f.doing = i.kind === 'betta' ? 'gulping air at the surface after showing off' : 'dashing up for air'; toward(f.x + f.dir * 20, top - 5, 3.8); if (f.y < top + 2) { f.gulp = 0; bubbles.push({ x: f.x, y: f.y + 8, r: 3 }); } }
      else if (food) { f.doing = eating; toward(food.x, food.y, mood === 'shy' ? 2.6 : 3.8); if (Math.abs(food.x - f.x) < 10 + art.w * .3 && Math.abs(food.y - f.y) < 14 + art.h / 2) bite(food); }
      else if (f.court) courting(i, f, art, toward, bottom);
      else if (called && lure.hold) {
        const d = Math.hypot(lure.x - f.x, lure.y - f.y), n = Math.abs(i.id);
        if (tame) { f.doing = i.trust >= 6 ? 'following your finger, it knows you' : 'following your finger'; toward(lure.x + (mix(n * 5) - .5) * 80, way === 'low' ? bottom : lure.y + (mix(n * 9) - .5) * 50, 2.2 + quick); if (way === 'low' ? Math.abs(lure.x - f.x) < 60 : d < 80) { f.close = (f.close ?? 0) + 1; if (f.close === 30) { heart(f); hooks.follow?.(i); } } }
        else { f.doing = 'watching you from a distance'; f.close = (f.close ?? 0) + 1; if (f.close === 70) hooks.follow?.(i); if (d > 130) toward(lure.x, lure.y, 1.2); else f.dir = Math.sign(lure.x - f.x) || f.dir; }
      } else if (watched.has(i.id)) { // a parent stays with its eggs and drives others away
        const p = nest(watched.get(i.id)), foe = near(f, all.filter(o => o.kind !== i.kind && !o.guest && wayOf(o) !== 'walk'), Math.hypot(p.x - f.x, p.y - f.y) < 110 ? 95 : 0), e = foe && fishAt(foe), k = t / 16 + i.id;
        if (e && Math.hypot(e.x - p.x, e.y - p.y) < 85) { f.doing = `chasing ${a(foe)} away from its eggs`; if (i.kind === 'betta') { f.show = 4; f.doing = `flaring to keep ${a(foe)} away from its eggs`; } toward(e.x, e.y, 3); if (Math.hypot(e.x - f.x, e.y - f.y) < art.w * .6 + 12) { e.flee = 22; e.from = p.x; e.why = 'getting away from a guarding parent'; } }
        else { f.doing = p.way === 'foam' ? 'looking after its bubble nest' : 'fanning fresh water over its eggs'; const s_ = f.x < p.x ? -1 : 1; toward(p.x + s_ * (art.w * .45 + 6) + Math.sin(k) * 3, Math.min(bottom, Math.max(top, p.y + (p.way === 'foam' ? art.h * .5 + 6 : 0))), Math.hypot(p.x - f.x, p.y - f.y) > 70 ? 4 : 2); if (Math.abs(f.vx) < .6) f.dir = -s_; if (p.way === 'foam' && t % 40 === 0) bits.push({ is: 'foam', x: p.x + Math.random() * 30 - 15, y: p.y, until: t + 200 }); }
      } else if (f.sneak || clutch.length && way !== 'cling' && s.family !== 'gourami' && s.family !== 'pleco' && !rest && !(f.flee > 0) && Math.random() < .0012) { // others would like a snack
        f.sneak ??= { e: clutch[Math.floor(Math.random() * clutch.length)], until: t + 110 }; const { e, until } = f.sneak;
        if (t > until || f.flee > 0 || !clutch.includes(e)) f.sneak = null; else { const p = nest(e); f.doing = 'looking for eggs to eat'; toward(p.x - Math.sign(p.x - f.x) * art.w * .4, Math.min(bottom, Math.max(top, p.y)), 2.2); }
      } else if (called && way !== 'low' && mood !== 'lazy' && (mood === 'shy' || tame)) {
        if (mood === 'shy' && !tame) { f.doing = 'startled by your tap'; tx = Math.sign(f.x - lure.x || 1) * 3; ty = (f.y - lure.y) * .02; }
        else { f.doing = 'coming to see who tapped'; toward(lure.x + (mix(Math.abs(i.id) * 5) - .5) * 50, lure.y + (mix(Math.abs(i.id) * 9) - .5) * 30, 2.4); }
      } else if (dance && (s.family === 'cory' || mood === 'playful')) { f.doing = 'dancing in the fresh water'; const k = t / 4 + i.id; toward(f.x + Math.cos(k) * 40, Math.min(bottom, f.y + Math.sin(k * 1.3) * 30), 3.2); }
      else if (state.air && (mood === 'playful' || s.family === 'danio' || mood === 'bold') && Math.abs(state.air.x - f.x) < 320) { f.doing = 'playing in the bubbles'; const k = t / 7 + i.id * 2; toward(state.air.x + Math.sin(k) * 40, TOP + (SAND - TOP) * (.5 + Math.cos(k * .7) * .35), 2.8); }
      else if (i.kind === 'betta' && !rest && !baby(i) && !i.guest && !(f.flee > 0) && (f.flare || (f.flare = threat(i, f, rivals, mood, side)))) {
        if (!f.flare.from) { const keen = BOLD[mood] ?? 1; Object.assign(f.flare, { from: t, gills: Math.round(46 + 26 * keen), long: Math.round(92 + 62 * keen) }); const o = f.flare.o; if ([i.id, o?.id].includes(cues.get('act')?.who.pair[0])) cues.delete('act'); if (!cues.has(`flare${o?.id}`) && [...cues.values()].filter(q => q.sign === 'angry').length < 2) cue(`flare${i.id}`, { pair: o?.kind === 'betta' ? [i.id, o.id] : [i.id] }, 'angry', f.flare.long + (f.flare.male ? 50 : 0)); }
        display(i, f, art, toward, mood);
      } else if (f.flee > 0) { f.flee--; f.doing = f.why ?? 'getting out of the way'; if (!f.flee) f.why = null; tx = Math.sign(f.x - f.from || 1) * 2.6; ty = (Math.random() - .5) * 1.2; }
      else if (nips(i) && !rest && (f.nip || Math.random() < .0012 && near(f, longFins, 220))) {
        f.nip ??= { who: near(f, longFins, 260), until: t + 90 };
        const { who, until } = f.nip;
        if (!who || !all.includes(who) || t > until) f.nip = null;
        else { const e = fishAt(who); f.doing = `nipping at the fins of ${a(who)}`; if (toward(e.x - e.dir * shapeOf(who).w * .42, e.y, 3) < 12) { f.nip = null; f.flee = 30; f.from = e.x; f.why = `darting off after nipping ${a(who)}`; e.flee = 8; e.from = f.x; } }
      } else if (i.kind === 'kisser' && !rest && !baby(i) && (f.kiss || !f.act && Math.random() < .0018)) {
        // Two kissing gouramis face each other, lock lips and push, until one gives way. It is a contest of strength.
        if (!f.kiss) { const o = near(f, mates.filter(m => !baby(m) && !fishAt(m).kiss && !fishAt(m).act), 420); if (o) { const e = fishAt(o), s_ = f.x < e.x ? -1 : 1, at = { x: Math.min(W - art.w * 1.1, Math.max(art.w * 1.1, (f.x + e.x) / 2)), y: Math.min(bottom, Math.max(top, (f.y + e.y) / 2)), until: t + 260 }; f.kiss = { o, at, s: s_ }; e.kiss = { o: i, at, s: -s_ }; } }
        if (f.kiss) {
          const { o, at, s: s_ } = f.kiss, e = fishAt(o), over = t > at.until || !all.includes(o) || !e.kiss || (e.flee > 0);
          if (over) { f.kiss = null; if (e.kiss) e.kiss = null; if (Math.random() < .5) { f.flee = 16; f.from = e.x; f.why = 'backing off after losing the contest'; } }
          else {
            const reach_ = art.w * .5 - 5, push = Math.sin((t - at.until) / 9) * 5 + Math.sin((t - at.until) / 3.1) * 1.5, d = toward(at.x + s_ * (reach_ + (at.met ? 0 : 16)) + (at.met ? push : 0), at.y, 3);
            f.close_ = d < 10; if (f.close_ && e.close_ && !at.met) { at.met = true; at.until = t + 110 + Math.random() * 70; } f.kiss.touch = !!at.met;
            if (d < 40) f.dir = -s_; if (at.met) f.beat += .35; f.doing = at.met ? `locking lips with ${a(o)}, a contest of strength` : `facing ${a(o)}`;
          }
        }
      } else if (f.deed && t < f.deed.until) {
        // Small everyday habits. Corydoras take in sand and blow it out behind the gills (practicalfishkeeping.co.uk).
        const { is, o, goal } = f.deed, k = t - f.deed.t0;
        if (is === 'sift') { f.doing = way === 'low' ? 'pushing its nose into the sand for food' : 'taking mouthfuls of sand and spitting them out'; toward(goal + f.deed.way * k * .35, foot(f.x, 5) - art.h * .5, 1.8); f.face = f.deed.way; if (t % 4 === 0 && Math.abs(goal + f.deed.way * k * .35 - f.x) < 14) for (const [at_, up] of [[.46, .8], [.12, 1.3]]) bits.push({ is: 'sand', x: f.x + f.deed.way * art.w * at_, y: foot(f.x, 3), vx: -f.deed.way * (.4 + Math.random()), vy: -up - Math.random(), until: t + 9 }); }
        else if (is === 'graze') { const b = box(o), x = b.x + b.w * (.5 - f.deed.way * .3) + f.deed.way * Math.sin(k / 26) * b.w * .16, y = (ground(x + f.deed.way * art.w * .3, o) ?? b.y + b.h) - art.h * .35; f.doing = `grazing on the ${lower(spec(o).name)}`; toward(x, y, 2); f.face = f.deed.way; }
        else if (is === 'glass') { f.doing = 'racing up and down the glass'; toward(f.deed.edge, k % 44 < 22 ? top + 10 : bottom, 4.6); f.face = f.deed.edge < W / 2 ? -1 : 1; }
        else if (is === 'shadow') { const e = fishAt(o); f.doing = `swimming side by side with ${a(o)}`; toward(e.x + Math.sin(k / 9) * 9, e.y - art.h * .45 + Math.cos(k / 9) * 6, 3.4); f.face = e.dir; }
        else if (is === 'skim') { f.doing = 'picking food from the surface'; toward(goal + Math.sin(k / 20) * 26, top + 3, 1.6); }
        else if (is === 'sip') { f.doing = k < 45 ? 'rising for a sip of air' : 'sinking back slowly'; toward(goal, k < 45 ? top - 2 : top + 60, k < 45 ? 2 : .9); if (k === 45) for (let q = 0; q < 3; q++) bubbles.push({ x: f.x + f.dir * art.w * .45, y: f.y - q * 3, r: 2 }); }
        else { f.doing = 'standing still and showing its fins'; toward(goal, f.deed.y, .6); f.beat -= .12; }
      } else if (!f.act && !rest && !(f.wait > 0 && way === 'low' && f.push) && way !== 'school' && way !== 'cling' && Math.random() < (way === 'low' ? .007 : .0035)) {
        const stones = rocks.filter(o => o.group === 'rock' && box(o).h < 120), roll = Math.random(), way_ = Math.random() < .5 ? -1 : 1, pal = near(f, mates, 260), base = { t0: t, way: way_, goal: Math.min(W - side - 40, Math.max(side + 40, f.x)), y: f.y, until: t + 110 + Math.random() * 70 };
        const is = way === 'low' ? s.family === 'loach' ? pal && roll < .6 ? 'shadow' : 'sift' : roll < .5 || !stones.length ? 'sift' : roll < .85 ? 'graze' : 'glass' : s.family === 'goldfish' || ['ram', 'krib', 'yellowlab'].includes(i.kind) ? 'sift' : i.kind === 'kisser' && stones.length ? 'graze' : s.family === 'gourami' ? 'sip' : s.family === 'guppy' || s.family === 'molly' ? 'skim' : 'show';
        f.deed = { ...base, is, o: is === 'graze' ? stones[Math.floor(Math.random() * stones.length)] : pal, edge: f.x < W / 2 ? side : W - side }; f.wait = 0;
      } else if (f.act) {
        const o = f.act.with, b = box(o), habit = habitOf(i), float = FLOATS.has(o.kind), it = `the ${lower(spec(o).name)}`, mid = b.x + b.w / 2, sit = f.act.side ??= (Math.random() - .5) * b.w * .5, roofY = TOP + dip + art.h / 2 + 6, k = t / 14 + i.id, peck = Math.sin(t / 2.2) * 2.2;
        if (habit === 'weave') { f.doing = `leading the way ${past(o)} ${it}`; toward(mid + Math.sin(k) * (b.w * .5 + 24), Math.min(bottom, Math.max(top, float ? roofY + 10 : b.y + b.h * .5 + Math.cos(k * .7) * b.h * .25)), go * 1.7); }
        else if (habit === 'nest' && float) { f.doing = `building a bubble nest under ${it}`; toward(mid + sit + Math.sin(k) * 9, roofY + 2, 1.4); if (t % 14 === 0 && Math.abs(mid + sit - f.x) < 22) bits.push({ is: 'foam', x: mid + sit + Math.random() * 26 - 13, y: TOP + dip + 4 + Math.random() * 4, until: t + 500 }); }
        else if (habit === 'lean' || habit === 'nest') { f.doing = float || o.kind === 'lily' ? `lounging just under ${it}` : o.kind === 'moss' ? 'picking bits of moss for its nest' : `resting on a leaf of ${it}`; const y = float || o.kind === 'lily' ? roofY + 6 : Math.min(bottom, Math.max(top, b.y - art.h * .12)); if (toward(mid + sit * .6, y, 1.6) < 6) { tx = ty = 0; f.vx *= .5; f.vy *= .5; } }
        else if (habit === 'shade' || habit === 'hide') { f.doing = habit === 'hide' ? mates.length > 1 ? `piled up under ${it}` : `hiding under ${it}` : `resting in the shade of ${it}`; f.behind = habit === 'hide'; if (toward(mid + sit * .7, bottom, go * 1.6) < 8) tx = ty = 0; }
        else if (habit === 'scrape') { f.doing = `scraping ${it} for something tasty`; toward(mid + sit + Math.sin(k / 3) * 8, way === 'cling' ? bottom : Math.min(bottom, b.y + b.h * .5), 1.3); f.x += Math.sin(t / 2) * .3; }
        else if (habit === 'dig') { f.doing = o.kind === 'arch' || o.kind === 'log' ? `cleaning out a home by ${it}` : `digging a pit by ${it}`; const way_ = sit < 0 ? -1 : 1; if (toward(mid + way_ * (b.w * .4 + 8), foot(f.x, 1.5) - art.h / 2, 1.8) < 16) { ty += peck * .4; f.dir = f.face = -way_; if (t % 4 === 0) bits.push({ is: 'sand', x: f.x + f.dir * art.w * .4, y: foot(f.x, 2), vx: -f.dir * (1 + Math.random()), vy: -1.2 - Math.random(), until: t + 12 }); } }
        else { // nibbling, tugging and cleaning: up close, with small pecks
          f.doing = habit === 'clean' ? `cleaning ${o.group === 'plant' ? 'a leaf of ' : ''}${it}` : habit === 'tug' ? `tugging at ${it}` : `nibbling at ${it}`;
          const from = sit < 0 ? -1 : 1, d = toward(mid + from * (Math.min(b.w * .3, 40) + art.w * .3), Math.min(bottom, Math.max(top, float ? roofY + 6 : b.y + b.h * .42)), 1.8);
          if (d < 14) { tx = -from * peck * .5; ty *= .3; f.dir = f.face = -from; if (habit === 'tug') o.shake = t + 6; }
        }
        if (Math.random() < .012) heart(f);
      } else if (way === 'school') {
        // A school: stay together, match the others, keep a little space, and close up when a large fish passes.
        const scare = s.room <= 3 && near(f, hunters, 120), tight = (i.kind === 'rummy' ? .8 : s.room > 6 ? 1.3 : 1) * (scare ? .6 : 1), high = s.zone === 'top';
        const l = fishAt(lead);
        if (f === l && mates.length > 1 && !rest && !f.act) { if (!(f.dart?.until > t) && Math.random() < .0028) f.dart = { until: t + 30, x: Math.random() < .5 ? -1 : 1, y: (Math.random() - .5) * 1.4 }; else if (!(f.hover > t) && Math.random() < .0016) f.hover = t + 90 + Math.random() * 80; }
        if (l.dart?.until > t && !scare) { // a flash: they burst apart for a moment, then shoot off together
          const q = l.dart.until - t, ox = f.x - l.x, oy = f.y - l.y, d = Math.hypot(ox, oy) || 1;
          if (q > 23) { tx = ox / d * 4.4 + l.dart.x; ty = oy / d * 3.4; } else { tx = l.dart.x * 6.6 * (q / 23 + .35) - ox * .02; ty = l.dart.y * 3 - oy * .03; }
          f.vx += (tx - f.vx) * .35; f.vy += (ty - f.vy) * .35; f.beat += .5; f.doing = 'darting off together';
        } else if (l.hover > t && !scare) { tx = Math.sin(t / 15 + i.id) * .35 + (l.x - f.x) * .004; ty = Math.cos(t / 18 + i.id * 2) * .25 + (l.y - f.y) * .004; for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, wide_ = art.w * .95 + 5; if (d < wide_) { tx += dx / d * (1 - d / wide_) * 1.3; ty += dy / d * (1 - d / wide_) * .9; } } f.face = l.dir; f.doing = 'hovering together'; }
        else if (f === l) {
          if (f.wait-- < 0 || Math.abs(f.gx - f.x) < 12) { f.gx = side + Math.random() * (W - side * 2); f.gy = top + (rest ? .6 : .08) * (bottom - top) + Math.random() * (bottom - top) * (rest ? .35 : high ? .4 : .75); f.wait = 80 + Math.random() * 160; }
          toward(f.gx, f.gy, go * 1.25); f.doing = mates.length ? 'leading its school' : 'looking for others of its kind';
        } else {
          let cx = 0, cy = 0, sx = 0, sy = 0;
          for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, space = (art.w * .75 + 4) * tight; cx += e.x; cy += e.y; if (d < space) { sx += dx / d * (1 - d / space); sy += dy / d * (1 - d / space) * .8; } }
          const n = mates.length, hx = l.x * .5 + cx / n * .5 - f.x, hy = l.y * .5 + cy / n * .5 - f.y;
          tx = l.vx * .8 + hx * .022 / tight + sx * 1.3; ty = l.vy * .8 + hy * .022 / tight + sy * 1.1;
          const v = Math.hypot(tx, ty), cap = go * 1.9; if (v > cap) { tx *= cap / v; ty *= cap / v; }
          f.doing = l.act ? `following its school ${past(l.act.with)} the ${lower(spec(l.act.with).name)}` : `schooling with ${n} ${n === 1 ? 'other' : 'others'}`;
        }
        if (scare) { const e = fishAt(scare); tx += Math.sign(f.x - e.x) * .9; ty += Math.sign(f.y - e.y) * .5; f.doing = `keeping away from ${a(scare)}`; }
        else if (rest) f.doing = 'resting for the night';
      } else if (way === 'low') {
        // Corydoras and loaches stay near the sand, search it, rest side by side and nudge each other. Loaches wake up at night.
        const pal = near(f, s.family === 'loach' ? kin[i.kind] : lows, 200);
        if (f.wait > 0) { f.wait--; if (!f.doing) f.doing = 'resting'; tx = 0; ty = (bottom - f.y) * .08; if (f.push && pal) { const e = fishAt(pal); if (toward(e.x - Math.sign(e.x - f.x) * art.w * .55, e.y, 1.6) < 5) { e.x += Math.sign(e.x - f.x) * 1.5; if (e.wait > 0 && Math.random() < .2) e.wait = 0; } } }
        else {
          f.push = false;
          if (Math.random() < (owl && !night ? .03 : .015)) { const roll = Math.random(); f.wait = 25 + Math.random() * (mood === 'lazy' || owl && !night ? 160 : 70); f.push = roll < .35 && !!pal; f.doing = f.push ? `nudging ${a(pal)}` : i.kind === 'clown' && roll > .8 ? 'lying on its side, just resting' : pal ? 'resting next to a friend' : 'resting'; }
          else {
            if (f.gx === 0 || Math.abs(f.gx - f.x) < 10 || Math.random() < .006) { const x = pal && Math.random() < .7 ? fishAt(pal).x + (Math.random() - .5) * 70 : side + Math.random() * (W - side * 2); f.gx = Math.min(W - side, Math.max(side, x)); }
            toward(f.gx, bottom - Math.abs(Math.sin(t / 9 + i.id)) * 3, go * 1.2); f.doing = i.kind === 'kuhli' ? 'wriggling along the sand' : 'searching the sand for food';
          }
        }
        if (s.family === 'cory' && Math.random() < .0004) { f.gulp = 1; f.wait = 0; }
      } else if (way === 'cling') {
        // Plecos rest on the floor most of the time, or climb the side glass and hold on there with their mouth.
        // The rest starts when it has arrived. One that cannot get there gives up after a while.
        if (f.gx === 0 || f.wait < 0 || (f.late = (f.late ?? 0) + 1) > 2400) {
          f.late = 0; const roll = Math.random(), wood = rocks.filter(o => o.group === 'rock'), o = roll < .3 && wood.length ? wood[Math.floor(Math.random() * wood.length)] : null;
          f.wall = roll > .6 ? Math.random() < .5 ? -1 : 1 : 0; f.gx = f.wall ? f.wall < 0 ? 1 : W - 1 : Math.min(W - side, Math.max(side, o ? o.x * W + (Math.random() - .5) * box(o).w * .6 : side + Math.random() * (W - side * 2))); f.gy = f.wall ? TOP + (SAND - TOP) * (.3 + Math.random() * .45) : 0;
          f.plan = f.wall ? 'stuck to the glass, eating algae' : o ? `resting beside the ${lower(spec(o).name)}` : 'resting on the sand'; f.wait = (night ? 160 : 380) + Math.random() * 300;
        }
        if (f.up && f.up !== f.wall) { ty = 1.5; f.doing = 'climbing down the glass'; if (f.y > bottom - art.w * .5) f.up = 0; } // down the same side, and only then to another place
        else if (f.wall && (f.up || Math.abs(f.x - (f.wall < 0 ? side : W - side)) < 5)) { f.up = f.wall; ty = Math.max(-1.1, Math.min(1.1, (f.gy - f.y) * .2)); if (Math.abs(f.gy - f.y) < 8) f.wait--; f.doing = Math.abs(f.gy - f.y) > 8 ? 'climbing the glass' : f.plan; }
        else { const d = toward(f.wall ? f.wall < 0 ? side : W - side : f.gx, bottom, go * (s.room >= 25 ? 1.8 : 1.3)); f.doing = d > 14 ? 'gliding along the floor' : f.plan; if (d < 14 && !f.wall) f.wait--; if (d < 6) tx = ty = 0; }
      } else {
        // Guppies, gouramis, goldfish and cichlids swim where they like; pairs and groups drift back together.
        const pals = way === 'play' ? fam[s.family] : kin[i.kind], pal = pals.length > 1 && near(f, pals, 400), high = way === 'play' || s.zone === 'top', deep = s.zone === 'bottom';
        if (way === 'play' && !rest && pal && (f.show > 0 || Math.random() < (mood === 'playful' ? .006 : .002))) {
          f.show = f.show > 0 ? f.show - 1 : 60; const e = fishAt(pal), k = t / 5 + i.id;
          toward(e.x + Math.cos(k) * 34, e.y + Math.sin(k) * 14, 2.6); f.doing = `showing off to ${a(pal)}`;
        } else {
          if (f.gx === 0 || f.wait-- < 0 || Math.hypot(f.gx - f.x, f.gy - f.y) < 10) {
            const e = pal && Math.random() < (i.kind === 'betta' ? 0 : .7) ? fishAt(pal) : null, shade = roof.length && (mood === 'shy' || i.kind === 'betta') && Math.random() < .5 && roof[Math.floor(Math.random() * roof.length)], bush = !shade && mood === 'shy' && rocks.filter(o => o.group === 'plant');
            f.gx = e ? e.x + (Math.random() < .5 ? -1 : 1) * (art.w * .55 + shapeOf(pal).w * .5 + Math.random() * 40) : shade ? shade.x * W + (Math.random() - .5) * 30 : bush?.length ? bush[Math.floor(Math.random() * bush.length)].x * W : side + Math.random() * (W - side * 2);
            f.gy = e ? e.y + (Math.random() - .5) * art.h * .9 : shade ? top + 14 : top + (deep ? .55 : 0) * (bottom - top) + Math.random() * (bottom - top) * (deep ? .45 : high ? .55 : 1); f.wait = 70 + Math.random() * (mood === 'lazy' ? 260 : 130);
            f.plan = e ? `swimming with ${a(pal)}` : shade ? `resting in the shade of the ${lower(spec(shade).name)}` : bush?.length ? 'hiding among the plants' : aged ? 'taking it slowly, it is an old fish' : mood === 'lazy' ? 'taking it easy' : s.family === 'goldfish' && Math.random() < .5 ? 'looking around for something to eat' : 'exploring the tank';
          }
          toward(f.gx, f.gy, go * 1.15); f.doing = rest ? 'resting for the night' : f.plan;
        }
      }
      // Everyone keeps a little room, so different kinds do not swim as one knot.
      if (!food && !dance && !watched.has(i.id) && way !== 'cling') for (const o of all) if (o !== i && f.kiss?.o !== o && f.court?.o !== o && f.deed?.o !== o && (way !== 'school' || o.kind !== i.kind) && wayOf(o) !== 'walk') { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y; if (Math.abs(dx) > 220 || Math.abs(dy) > 200) continue; const b = shapeOf(o), big = Math.min(s.room, FISH[o.kind].room) >= 8, nx = dx / ((art.w + b.w) * .45), ny = dy / ((art.h + b.h) * (big ? .4 : .5)), d = Math.hypot(nx, ny) || 1; if (d < 1) { const k = (1 - d) * (f.act ? big ? 1 : .5 : big ? 2.4 : 1.3); tx += (nx || .1) / d * k; if (way !== 'low') ty += (ny || .1) / d * k; } }
      f.vx += (tx - f.vx) * .16; f.vy += (ty - f.vy) * .14;
      f.x += f.vx; f.y += f.vy;
      if (flow && !food && way !== 'low' && way !== 'cling') f.x -= .35; // the current pushes back a little
      if (Math.abs(f.vx) > .3 && Math.sign(f.vx) !== f.dir && t - (f.spun ?? -99) > 10 && !f.flare && !(f.kiss && Math.abs(f.kiss.at.x - f.x) < art.w)) { f.dir = Math.sign(f.vx); f.spun = t; }
      if (f.face) f.dir = f.face;
      if (way === 'cling' && (!f.wall || f.court || f.act || food || f.flee > 0)) f.up = 0;
      if (f.up) { f.x = f.up < 0 ? art.h * .5 - 1 : W - art.h * .5 + 1; f.y = Math.max(TOP + dip + art.w / 2 + 2, f.y); f.vx = 0; } else if (f.x < side) { f.x = side; f.vx = Math.abs(f.vx); } else if (f.x > W - side) { f.x = W - side; f.vx = -Math.abs(f.vx); }
      f.y = Math.max(top, Math.min(Math.max(top, bottom), f.y));
      f.x = x0 + Math.max(-12, Math.min(12, f.x - x0)); f.y = y0 + Math.max(-5, Math.min(5, f.y - y0)); // nothing ever jumps
      f.beat += (way === 'cling' ? .08 : .28) * (aged ? .7 : 1) + Math.hypot(f.vx, f.vy) * .45;
      if (bubbles.length < 7 && Math.random() < .003) bubbles.push({ x: f.x + f.dir * art.w / 2, y: f.y, r: 2 + Math.floor(Math.random() * 4) });
    }
    for (const b of bubbles) { b.y -= b.stone ? 3 : 1.2; b.x += Math.sin((t + b.r * 9) / 6) * .7 - flow * 1.6; }
    bubbles = bubbles.filter(b => b.y > TOP + dip + 5 && b.x > -4);
    for (const f of flakes) {
      const down = f.y < foot(f.x, 2), live = f.food === 'daphnia' || f.food === 'brine';
      if (down) f.y += FOODS[f.food].fall * (f.food === 'daphnia' ? (t + f.k) % 9 < 3 ? -1.4 : 1.6 : 1);
      if (down) f.x += Math.sin(t / (live ? 3 : 7) + f.k) * (live ? 1.1 : f.food === 'flake' ? .6 : .15);
    }
    flakes = flakes.filter(f => t < f.until);
    for (const b of bits) { if (b.is === 'heart') b.y -= .8; else if (b.is === 'spark') { b.x += b.vx; b.y += b.vy; b.vx *= .86; b.vy *= .86; } else if (b.is === 'rain') b.y += 9; else if (b.is === 'fall') { b.y += 5; if (b.y > b.foot) b.until = 0; } else if (b.is === 'egg') { if (!b.still && b.y < b.foot) { b.x += b.vx; b.y += .9; } } else if (b.is === 'sand') { b.x += b.vx; b.y += b.vy; b.vy += .35; } }
    bits = bits.filter(b => t < b.until);
    // Released animals swim off to the side.
    for (const l of leaving) { l.f.dir = 1; l.f.x += 4 + l.f.speed; l.f.y += Math.sin(t / 4) * .8; l.f.beat += 1.6; }
    leaving = leaving.filter(l => l.f.x < W + 160);
  }

  /* ----- drawing ----- */
  const dot = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) { sheet[y * W + x] = v; veil[y * W + x] = 64; } };
  // The part of a picture that is really drawn: left, top, right, bottom.
  const tight = s => s.tight ??= s.d.reduce((a, v, k) => v ? [Math.min(a[0], k % s.w), Math.min(a[1], k / s.w | 0), Math.max(a[2], k % s.w), Math.max(a[3], k / s.w | 0)] : a, [s.w, s.h, 0, 0]);
  const HEART = [[1, 2, 4, 5], [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5], [2, 3, 4], [3]];
  // A fish that turns around gets narrow, shows its front for a moment, and gets long again on the other side.
  const thin_ = new WeakMap(), stood = new WeakMap();
  function turning(s, k) {
    k = Math.max(.2, Math.ceil(k * 5) / 5); if (k >= 1) return s; if (!thin_.has(s)) thin_.set(s, {}); const all = thin_.get(s); if (all[k]) return all[k];
    const w = Math.max(4, Math.round(s.w * k)), d = new Uint8Array(w * s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < w; x++) d[y * w + x] = s.d[y * s.w + Math.min(s.w - 1, Math.floor((x + .5) / w * s.w))];
    const f = s.f && new Int8Array(w * s.h); if (f) for (let y = 0; y < s.h; y++) for (let x = 0; x < w; x++) f[y * w + x] = s.f[y * s.w + Math.min(s.w - 1, Math.floor((x + .5) / w * s.w))];
    return all[k] = { w, h: s.h, d, f };
  }
  // Head up with the belly on the side glass. wall: -1 left, 1 right.
  function climbing(s, wall) {
    if (!stood.has(s)) stood.set(s, {}); const all = stood.get(s); if (all[wall]) return all[wall];
    const w = s.h, h = s.w, d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + (wall > 0 ? x : w - 1 - x)] = s.d[x * s.w + (s.w - 1 - y)];
    return all[wall] = { w, h, d, f: null };
  }
  function paint() {
    const light = lightNow(), night = light === 'night' || light === 'moon', color = tank.color, q = tank.water[tank.at];
    const look = tank.looks[tank.at], tea = look.theme === 'black', line = color ? c.white : night ? 2 : 1, back = color ? tea ? c.t2 : night ? c.w1 : c.w2 : night ? 1 : 2, mark = color ? c.edge : night ? 2 : 1, clear = color ? c.white : night ? 1 : 2, ink = night ? 2 : 1;
    const pool = water(light, color, tank.scenes[tank.at], look); sheet.set(pool[0]); veil.set(pool[1]);
    const surface = TOP + Math.round(dip);
    if (dip > 0) for (let y = TOP; y < surface; y++) sheet.copyWithin(y * W, W * 2, W * 3);
    if (q.w >= 50) { const thick = Math.min(.42, (q.w - 40) / 140); for (let y = surface; y < SAND; y++) for (let x = 0; x < W; x++) if (tone(x + 1, y + 2, thick) === 1) sheet[y * W + x] = color ? c['olive+'] : ink; }
    for (let x = 0; x < W; x++) { const y = surface + Math.round(Math.sin(x / 16 + t / 7) * 1.1 + Math.sin(x / 40 - t / 13) * 1.4); dot(x, y, line); dot(x, y + 1, color ? back : night ? 2 : x % 5 < 2 ? 1 : 2); }
    // Faint streaks show which way the water runs.
    if (look.theme === 'stream') for (let k = 0; k < W / 34; k++) { const long = 9 + mix(k * 7) * 16, y = TOP + 14 + mix(k * 13) * (SAND - TOP - 30), x = W + 30 - (t * (2.2 + mix(k * 3) * 1.6) + mix(k * 17) * (W + 60)) % (W + 60); for (let q = 0; q < long; q++) if (color || q % 3) dot(Math.round(x + q), Math.round(y + Math.sin((x + q) / 23) * 1.5), color ? c.white : ink); }
    if (!night && light !== 'day') {
      const half = Math.round(W * .2), mid = W >> 1;
      for (let x = mid - half; x <= mid + half; x++) for (let y = 5; y < 17; y++) {
        const rim = x === mid - half || x === mid + half || y === 5 || y === 16;
        dot(x, y, color ? y > 12 ? c[{ sun: 'white', warm: 'yellow', grow: 'pink', amber: 'gold' }[light]] : rim ? c.edge : c.lilac : y > 12 ? 2 : rim ? 2 : 1);
      }
    }
    // Plants sway row by row, so one picture gives a new pose in every frame. The wave runs along the tank from left to right.
    const swayOf = (i, s) => { const k = t * Math.PI / 36 - i.x * 5 + i.id, float = FLOATS.has(i.kind), foot = float ? s.line : s.h - 3; return j => { const d = foot - j; return float ? d < 0 ? Math.sin(k - d / 9) * Math.min(3, -d / 7) : 0 : Math.sin(k + d / 26) * Math.min(6, Math.max(0, d) / 14); }; };
    const put = i => {
      const b = box(i), deep = !still && i === state.held ? 9 : i.y, wiggle = i.shake > t ? Math.round(Math.sin(t * 2) * 1.6) : 0;
      const move_ = !still && i.group === 'plant' ? swayOf(i, shapeOf(i)) : null; if (color) cast(shapeOf(i), b.x + wiggle, b.y, 6, 3, { sway: move_ });
      stamp(shapeOf(i), b.x + wiggle, b.y, { night, swap: i.group === 'plant', lean: look.theme === 'stream' && i.group === 'plant' && !FLOATS.has(i.kind) ? -9 - Math.sin(t / 9 + i.x * 20) * 2.5 : 0, sway: !still && i.group === 'plant' ? swayOf(i, shapeOf(i)) : null, form: color, far: color && deep < 3.5 && !FLOATS.has(i.kind) });
      if (still || i !== state.held && i.id !== state.pick && !state.mark?.has(i.id)) return;
      const [l, u, w, h] = tight(shapeOf(i)), x0 = b.x + l - 4, x1 = b.x + w + 4, y0 = b.y + u - 4, y1 = b.y + h + 4;
      for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) dot(x, y, (x + t) % 6 < 3 ? mark : clear);
      for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) dot(x, y, (y + t) % 6 < 3 ? mark : clear);
    };
  const show = (i, f = fishAt(i)) => {
      let s = shapeOf(i, Math.floor(f.beat) % 8); const side = still ? f.dir : f.side ?? f.dir; if (f.up) s = climbing(s, f.up); else s = turning(s, Math.abs(side)); const y = f.y - s.h / 2;
      if (!still && i.id === state.pick) { // a small arrow marks the selected animal
        const ax = Math.round(f.x), ay = Math.round(Math.max(8, y - 7 + Math.sin(t / 3) * 1.5));
        for (let k = 0; k < 7; k++) for (let e = -6 + k; e <= 6 - k; e++) dot(ax + e, ay - 7 + k, k === 0 || Math.abs(e) >= 5 - k ? clear : mark);
      }
      const flip = !f.up && side < 0; if (color) cast(s, f.x - s.w / 2, y, 4, 5, { flip });
      stamp(s, f.x - s.w / 2, y, { flip, night });
    };
    const things = here().filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y), moving = still ? here().filter(i => i.group === 'fish') : swimmers();
    if (color) { // shadows first, so everything else lies on top of them
      for (const i of things) { const b = box(i), [l, , w] = tight(shapeOf(i)), rx = (w - l) / 2 + 3, x = b.x + (l + w) / 2; if (FLOATS.has(i.kind)) shadow(x, foot(x, 7), rx, 6, .4); else { shadow(x + rx * .16, b.y + b.h - 3, rx * 1.14, Math.max(3, Math.min(10, rx * .2)), 1, 1); shadow(x + rx * .05, b.y + b.h - 3, rx * .96, Math.max(2, Math.min(5, rx * .1)), 1.4, 1); touch(shapeOf(i), b.x, b.y); } }
      for (const i of moving) { const f = fishAt(i); if (f.on || f.up) continue; const s = shapeOf(i), way = wayOf(i), y = foot(f.x, way === 'low' || way === 'cling' ? 3.6 : way === 'walk' ? deepAt(f.x, f.y + s.h / 2) : 6), up = Math.max(0, Math.min(1, (y - f.y - s.h / 2) / (SAND - TOP))); shadow(f.x, y, s.w * (.34 + up * .1), Math.max(2, s.w * .06), .95 - up * .6); }
    }
    moving.filter(i => fishAt(i).behind).forEach(i => show(i));
    const mine = tank.eggs.filter(e => e.tank === tank.at), front = e => { const o = things.find(i => i.id === e.on); return o && o.y >= 6; };
    things.filter(i => i.y < 6).forEach(put); mine.filter(e => !front(e)).forEach(eggs);
    moving.filter(i => !fishAt(i).on && !fishAt(i).behind).forEach(i => show(i));
    things.filter(i => i.y >= 6).forEach(put); mine.filter(front).forEach(eggs);
    moving.filter(i => fishAt(i).on).forEach(i => show(i));
    if (still) return light;
    for (const l of leaving) show(l.i, l.f);
    if (state.ghost) stamp(state.ghost.shape, state.ghost.x, state.ghost.y, { night, thin: true });
    for (const f of flakes) crumb(f, t, (x, y, name) => dot(Math.round(f.x) + x, Math.round(f.y) + y, color ? c[name] : name === 'white' || name === 'cream' || name === 'mint+' ? clear : mark));
    for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const d = Math.hypot(j, k); if (d > r + .2) continue; if (color) { if (d > r - .8) dot(x + k, y + j, c.white); } else dot(x + k, y + j, d > r - .8 ? mark : clear); }
    }
    for (const b of bits) {
      const x = Math.round(b.x), y = Math.round(b.y);
      if (b.is === 'heart') HEART.forEach((row, j) => row.forEach(k => dot(x + k - 3, y + j, color ? c.rose : mark)));
      else if (b.is === 'spark') { const n = b.until - t > 5 ? 3 : b.until - t > 2 ? 2 : 1, v = color ? c[b.k % 2 ? 'yellow' : 'white'] : mark; for (let k = -n; k <= n; k++) { dot(x + k, y, v); dot(x, y + k, v); } }
      else if (b.is === 'fall') for (let k = 0; k < 4; k++) dot(x, y + k, color ? c.w4 : mark);
      else if (b.is === 'rain') for (let k = 0; k < 5; k++) dot(x, y + k, color ? c.w4 : mark);
      else if (b.is === 'foam') for (const [j, k] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(x + j, y + k, color ? c.white : mark);
      else if (b.is === 'egg') { for (const [j, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + j, y + k, color ? c['yellow+'] : clear); }
      else for (const k of [0, 1]) dot(x + k, y, color ? c.dune : mark);
    }
    if (q.a > 25) film(q.a, color ? c.green : ink, color ? c.leaf : ink);
    clouds();
    if (state.ring) { const { x, y } = state.ring; for (let k = 0; k < 256; k++) { const r = k / 128 * Math.PI; if (((k >> 2) + t) % 8 < 5) for (const e of [state.ring.r ?? 15, (state.ring.r ?? 15) + 1]) dot(Math.round(x + Math.cos(r) * e), Math.round(y + Math.sin(r) * e), mark); } }
    return light;
  }
  // Green film on the inside of the glass, in soft patches that grow from the edges. Wiped squares stay clear.
  const CELL = 14;
  const patch = (x, y) => { const e = Math.min(x, W - x) / W * 2, d = (y - TOP) / (H - TOP); return Math.max(0, .55 - e * .6) + d * .18 + (Math.sin(x / 31 + Math.sin(y / 23) * 2) + Math.sin(y / 27 + x / 53)) * .16; };
  const dirty = (gx, gy, a) => patch((gx + .5) * CELL, (gy + .5) * CELL) > .62 - a / 215;
  function film(a, light, dark) {
    for (let y = TOP + 3; y < H; y++) for (let x = 0; x < W; x++) { const n = patch(x, y) - .62 + a / 215; if (n > 0 && !wiped.has((y / CELL | 0) * 999 + (x / CELL | 0)) && tone(x, y, Math.min(.4, n * 1.2)) === 1) sheet[y * W + x] = mix(x * 131 + y * 71) < .75 ? light : dark; }
  }
  // Wipes around a point. Returns the share of the film that is gone.
  const brush = () => Math.max(42, H * .15);
  function wipe(x, y, r = brush()) {
    const a = tank.water[tank.at].a;
    for (let gy = 0; gy <= H / CELL; gy++) for (let gx = 0; gx <= W / CELL; gx++) if (Math.hypot((gx + .5) * CELL - x, (gy + .5) * CELL - y) < r) wiped.add(gy * 999 + gx);
    let all = 0, gone = 0;
    for (let gy = 1; gy <= H / CELL; gy++) for (let gx = 0; gx <= W / CELL; gx++) if (dirty(gx, gy, a)) { all++; if (wiped.has(gy * 999 + gx)) gone++; }
    if (Math.random() < .5) bubbles.push({ x, y, r: 2 + Math.floor(Math.random() * 3) });
    return all ? gone / all : 1;
  }
  function develop(light, out) { const n = W * H; if (tank.color) { const p = shades(light, tank.looks[tank.at].theme === 'black'); for (let k = 0; k < n; k++) { const v = veil[k]; out[k] = p[((v & 32 ? 8 : v & 7) + (v & 64 ? 27 : k < W * TOP ? 0 : v & 8 ? 18 : 9)) * 256 + sheet[k]]; } } else { const p = PALETTES[light]; for (let k = 0; k < n; k++) out[k] = p[sheet[k]]; } }
  /* ----- the camera ----- */
  // It moves in on one animal, or on its school, and follows. lens: the part of the picture that is on the screen, from 0 to 1.
  let subject = null, lens = [0, 1], full = null; const cam = { z: 1, x: 0, y: 0 };
  function film_(jump) {
    const i = subject && here().find(o => o.id === subject), l = lens[0] * W, r_ = lens[1] * W, wide = r_ - l; let z = 1, x = cam.cx ?? W / 2, y = cam.cy ?? H / 2;
    if (i) {
      const f = fishAt(i), pals = wayOf(i) === 'school' ? here().filter(o => o.kind === i.kind && o.group === 'fish' && Math.hypot(fishAt(o).x - f.x, fishAt(o).y - f.y) < 170).map(fishAt) : [f], xs = pals.map(p => p.x), ys = pals.map(p => p.y), many = pals.length > 2, spread_ = [Math.max(...xs) - Math.min(...xs) + 50, Math.max(...ys) - Math.min(...ys) + 40];
      x = many ? xs.reduce((a_, b) => a_ + b) / xs.length * .6 + f.x * .4 : f.x; y = many ? ys.reduce((a_, b) => a_ + b) / ys.length * .6 + f.y * .4 : f.y;
      z = Math.max(2, Math.min(3, Math.round(many ? Math.min(wide * .75 / spread_[0], H * .85 / spread_[1]) : wide * .24 / shapeOf(i).w)));
    }
    if (!state.held) { const k = jump ? 1 : .28; cam.z += (z - cam.z) * k; if (Math.abs(cam.z - z) < .03) cam.z = z; cam.cx = (cam.cx ?? x) + (x - (cam.cx ?? x)) * (cam.z < 1.2 ? 1 : k); cam.cy = (cam.cy ?? y) + (y - (cam.cy ?? y)) * (cam.z < 1.2 ? 1 : k); }
    const q = cam.z; cam.x = Math.max(-l / q, Math.min(W - r_ / q, cam.cx - (l + r_) / 2 / q)); cam.y = Math.max(0, Math.min(H - H / q, cam.cy - H / 2 / q)); if (q === 1) cam.x = cam.y = 0;
  }
  function draw(jump = false) {
    if (!img) return;
    film_(jump);
    if (cam.z > 1) {
      if (full?.length !== W * H) full = new Uint32Array(W * H); develop(paint(), full);
      const cols = new Int32Array(W); for (let x = 0; x < W; x++) cols[x] = Math.max(0, Math.min(W - 1, Math.floor(cam.x + x / cam.z)));
      for (let y = 0; y < H; y++) { const row = Math.max(0, Math.min(H - 1, Math.floor(cam.y + y / cam.z))) * W, to = y * W; for (let x = 0; x < W; x++) screen[to + x] = full[row + cols[x]]; }
    } else develop(paint(), screen);
    g.putImageData(img, 0, 0);
  }

  // A small still picture of another tank, for the shelf. Everything is swapped out for a moment and put back.
  const minis = new Map();
  function mini(at, el) {
    const kept = [W, H, SAND, sheet, veil, swim, dip, tank.at, waters], S = size(at);
    if (!minis.has(at)) minis.set(at, { swim: new Map(), waters: new Map() });
    const m = minis.get(at);
    [W, H, SAND, sheet, veil, swim, dip, waters] = [S.w, S.h, S.h - 44, new Uint8Array(S.w * S.h), new Uint8Array(S.w * S.h), m.swim, 0, m.waters]; still = true; tank.at = at;
    try {
      for (const i of here()) if (i.group === 'fish') { const f = fishAt(i); f.x += f.dir * (wayOf(i) === 'cling' ? 0 : 3); f.beat += 1; if (f.x < 30 || f.x > W - 30) f.dir = f.x < 30 ? 1 : -1; }
      const light = paint(), ctx = el.getContext('2d');
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
      const data = ctx.createImageData(W, H), dots = new Uint32Array(data.data.buffer);
      develop(light, dots);
      ctx.putImageData(data, 0, 0);
    } finally { [W, H, SAND, sheet, veil, swim, dip, tank.at, waters] = kept; still = false; }
  }

  return {
    state, step, draw, look(id) { subject = id; }, lens(a_, b) { lens = [a_, b]; }, get near() { return cam.z > 1; }, toWorld: (x, y) => cam.z === 1 ? { x, y } : { x: cam.x + x / cam.z, y: cam.y + y / cam.z },
    court(kind) { const all = here().filter(i => i.group === 'fish' && i.kind === kind), e = tank.eggs.filter(o => o.tank === tank.at && o.kind === kind).at(-1), her = e ? all.find(i => i.id === e.mom) : all.find(i => i.carry), him = e ? all.find(i => i.id === e.dad) : all.find(i => !i.sex && part(i) === 1); if (her && him) court(her, him, e && nest(e)); },
    cue, clouds: cues, // key: 'guest', 'court', 'act', 'born…' or 'egg…'
    cueAt(x, y) { for (const [key, q] of [...cues].reverse()) if (q.box && x > q.box.x - 3 && x < q.box.x + q.box.w + 3 && y > q.box.y - 3 && y < q.box.y + q.box.h + 6) return [key, q]; return null; },
    foot: (x, d) => foot(x * W, d), deepAt, brush,
    // A new animal goes in where the water was tapped.
    drop(i, p) { const f = fishAt(i), low = !['school', 'play', 'roam'].includes(wayOf(i)); f.x = Math.max(12, Math.min(W - 12, p.x)); f.y = Math.max(TOP + 12, Math.min(foot(p.x, low ? 3 : 0) - 8, p.y)); f.vy = 2; f.doing = 'just moved in'; for (let k = 0; k < 6; k++) bubbles.push({ x: f.x + Math.random() * 24 - 12, y: f.y + Math.random() * 10 - 5, r: 2 + Math.floor(Math.random() * 3) }); },
    mini, fishAt, box, nest, shapeOf, swimmers, wipe,
    get W() { return W; }, get H() { return H; }, get SAND() { return SAND; }, get busy() { return dipping > 0; },
    resize(wide, high) {
      if (wide === W && high === H && img) return;
      for (const f of swim.values()) { f.x *= wide / W; f.y *= high / H; f.gx = 0; }
      W = wide; H = high; SAND = H - 44; sheet = new Uint8Array(W * H); veil = new Uint8Array(W * H); waters.clear(); bubbles = []; flakes = []; bits = [];
      view.width = W; view.height = H; img = g.createImageData(W, H); screen = new Uint32Array(img.data.buffer);
    },
    clear(all = true) { if (all) swim.clear(); cues.clear(); bubbles = []; flakes = []; bits = []; leaving = []; lure = null; wiped.clear(); dipping = dip = 0; Object.assign(state, { pick: null, held: null, ghost: null, ring: null, air: null, mark: null }); },
    get t() { return t; },
    forget: id => swim.delete(id), adopt(from, id) { const f = swim.get(from); if (f) swim.set(id, f); swim.delete(from); },
    leave(i) { leaving.push({ i, f: { ...fishAt(i), on: null } }); }, stay() { leaving = []; },
    call(x, y, hold = false) { lure = { x, y, hold, until: t + (hold ? 40 : 45) }; if (!hold || !lure) for (const f of swim.values()) f.close = 0; }, calm() { lure = null; for (const f of swim.values()) f.close = 0; },
    feed(food, n, x, wide = 30) { const F = FOODS[food]; flakes = [...flakes, ...Array.from({ length: n }, (_, k) => ({ x: x === undefined ? 24 + Math.random() * (W - 48) : Math.max(8, Math.min(W - 8, x + (Math.random() - .5) * wide)), y: TOP + 4 + Math.random() * 12, food, k: k + (Math.random() * 3 | 0), bites: F.bites, until: t + 500 }))].slice(-120); },
    change() { dipping = t || 1; state.dance = t + 160; }, wipedAll() { wiped.clear(); }, air(x) { state.air = { x, until: t + 130 }; },
    pop(x, y) { const at = bubbles.findIndex(b => !b.stone && Math.hypot(b.x - x, b.y - y) < 11); if (at < 0) return false; bubbles.splice(at, 1); return true; },
    at(x, y, only) { // only: 'things' leaves the animals out, 'fish' leaves the rest out
      const inside = (b, pad = 3) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
      const hit = only !== 'things' && swimmers().reverse().find(i => { const f = fishAt(i), s = shapeOf(i); return inside({ x: f.x - s.w / 2, y: f.y - s.h / 2, w: s.w, h: s.h }); });
      if (hit || only === 'fish') return hit;
      // Large pieces are mostly gaps, so what counts is what is really drawn there.
      return here().filter(i => i.group !== 'fish' && inside(box(i))).sort((a, b) => b.y - a.y).find(i => { const b = box(i), s = shapeOf(i); for (let j = -4; j <= 4; j += 2) for (let k = -4; k <= 4; k += 2) { const u = Math.round(x - b.x) + k, v = Math.round(y - b.y) + j; if (u >= 0 && v >= 0 && u < s.w && v < s.h && s.d[v * s.w + u]) return true; } return false; });
    },
  };
}
// One piece of food, also used for the pictures on the menu.
export function crumb(f, t, put) {
  const wave = k => Math.round(Math.sin(t / 2 + f.k + k * .8));
  if (f.food === 'flake') { const name = ['orange', 'red', 'leaf'][f.k % 3]; for (let k = 0; k < 4; k++) { put(k, 0, name); if (k && k < 3) put(k, 1, name); } }
  else if (f.food === 'wafer') for (let y = 0; y < 5; y++) for (let x = -6; x <= 6; x++) { if (Math.abs(x) + (y % 4 ? 0 : 1) < 7) put(x, y, y ? 'bark' : 'tan'); }
  else if (f.food === 'daphnia') { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) put(x, y, 'peach'); put(0, 0, 'coal'); put(-1, wave(1), 'brown'); }
  else if (f.food === 'brine') { for (let k = 0; k < 6; k++) { put(k, wave(k), 'pink'); if (k < 3) put(k, wave(k) + 1, 'rose'); } put(-1, wave(0), 'coal'); }
  else if (f.food === 'blood') for (let k = 0; k < 9; k++) { put(k, wave(k), 'red'); put(k, wave(k) + 1, 'red-'); }
  else { // a thick slice, seen at an angle, that gets smaller as it is eaten
    const z = f.small ?? .55 + .45 * (f.bites ?? 60) / 60, rx = 19 * z, ry = 8 * z;
    for (let y = -Math.ceil(ry); y <= ry + 5; y++) for (let x = -Math.ceil(rx); x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry), under = Math.hypot(x / rx, (y - 5) / ry);
      if (d <= 1) put(x, y - 4, d > .9 ? 'leaf' : d > .8 ? 'white' : d < .55 && Math.sin(Math.atan2(y / ry, x / rx) * 6) > .5 && d > .25 ? 'cream' : 'mint');
      else if (under <= 1 && y > 0) put(x, y - 4, under > .93 ? 'leaf-' : 'leaf');
    }
  }
}
