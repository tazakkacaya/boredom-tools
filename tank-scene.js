// The living picture: draws one tank and moves everything in it. It reads the tank from tank-rules.js and never changes what is owned.
import { base, COLOR, N, cool, crisp, mix, PASTELS, relief, tone } from './art-core.js';
import { BABY } from './art-babies.js';
import { ageOf } from './art-young.js';
import { isBetta, stock, STRAINS } from './fish-facts.js';
import { fishLong, fishShape, glassOf, isSnail } from './art-fish.js';
import { WINGS, wingShape } from './art-wings.js';
import { neonRoom, neonTable, walkers } from './art-neon.js';
import { backdropShape, plantOf, plantShape, rockShape } from './art-plants.js';
import { foam, guards, nests, ready, WAY_WORDS, wayOf as breedsBy } from './tank-family.js';
import { bugDue, favorites, FISH, FLOATS, FOODS, GROUNDS, here, lightNow, loves, named, nightTime, old, pace, part, size, spec, tank, TRAITS, visitor, BOTH } from './tank-rules.js';

export const TOP = 32; // room above the water for floating leaves and for insects in their real size
// The tank is one sheet of numbers: 1 ink and 2 paper, or 8 and up for pastels.
// Black and white only ever uses the first two, so it stays pure.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const INK = [47, 47, 42], PAPER = [253, 250, 243], NIGHTS = { w1: '#7f8cbf', w1w2: '#7783b8', w2: '#6f7bb1', w2w3: '#6774a9', w3: '#606da1', w3w4: '#586599', w4: '#515e91', w4w5: '#4a5788', w5: '#44507f' };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const c = Object.fromEntries(Object.entries(COLOR).map(([name, i]) => [name, i + 7]));
const pack = v => new Uint32Array(new Uint8ClampedArray([...v, 255]).buffer)[0];
// Every lamp has its own color. By moonlight everything stays blue but clear enough to see who is awake.
const gray = v => (v[0] * .3 + v[1] * .59 + v[2] * .11), rich = (v, k) => v.map(q => Math.min(255, Math.max(0, gray(v) + (q - gray(v)) * k)));
const TINTS = { sun: v => blend(v, [255, 246, 226], .08), warm: v => { const w = blend(v, [255, 206, 128], .2); return v[0] > v[2] + 20 ? rich(w, 1.35) : w; }, grow: v => blend(rich(v, 1.45), [255, 176, 226], .09), amber: v => blend(v, [196, 128, 64], .3), moon: v => blend(v, [66, 88, 176], .42), tube: v => blend(v, [150, 236, 226], .16) };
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
const PALETTES = Object.fromEntries(['day', 'night', 'sun', 'warm', 'grow', 'amber', 'moon', 'tube'].map(k => [k, palette(k)]));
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
const TANNIN = [.93, .72, .44], STAIN = [10, 4, 0], tones = Object.keys(PASTELS);
const unpack = n => [n & 255, n >> 8 & 255, n >> 16 & 255], shaded = new Map();
function shades(light, tea) {
  const key = `${light}/${tea}`; if (shaded.has(key)) return shaded.get(key);
  // Row 8 is the warm step, for places that face the light.
  const p = PALETTES[light], out = new Uint32Array(36 * 256), sun = light === 'night' ? [150, 158, 214] : light === 'moon' ? [170, 190, 240] : [255, 247, 218], far = unpack(p[c[tea ? 't2' : 'w3']]);
  for (let k = 0; k < p.length; k++) { const v = unpack(p[k]); DARK.forEach((n, q) => { out[q * 256 + k] = pack(tea ? blend(v, [54, 30, 22], n) : blend(cool(v, n * .8, 1.05), [44, 68, 116], n * .55)); }); out[4 * 256 + k] = pack(blend(v, far, .2)); out[8 * 256 + k] = pack(blend(v, sun, .19)); }
  QUIET.forEach((n, r) => { if (light === 'night' || light === 'moon') n *= .6; for (let k = 0; k < 9 * 256; k++) { const v = unpack(out[k]); out[(r + 1) * 9 * 256 + k] = pack(quiet(v, n)); } });
  for (let r = 0; r < 9; r++) for (let k = 0; k < p.length; k++) out[(27 + r) * 256 + k] = pack(fishTone(unpack(out[k]), r));
  // Tea-colored water works like a filter: it takes most of the blue and some of the green out of all that is in it (owner). The water has its color already, and fish keep a little more of their own so every kind can be told.
  if (tea) for (let k = 9 * 256; k < 36 * 256; k++) { const name = tones[k % 256 - 8]; if (!name || k < 18 * 256 && /^t\d/.test(name)) continue; const v = unpack(out[k]), f = k < 27 * 256 ? .92 : .66, dim_ = light === 'night' || light === 'moon' ? .55 : 1; out[k] = pack(v.map((q, i) => { const w = q * TANNIN[i] + STAIN[i]; return q + (w - q) * f * dim_; })); }
  shaded.set(key, out); return out;
}
// Fish have shade of their own: warm colors turn to dusty rose and gold instead of olive, blues get deeper, and light keeps the color it falls on. Rows 0 to 7 are the steps, 8 is the light.
const fishTone = (v, step) => { if (step === 8) return Math.max(...v) < 130 ? v.map(q => q + (255 - q) * .07) : v.map(q => Math.min(255, q * 1.07 + (255 - q) * .13)); const n = DARK[step] * 1.6, k = Math.max(0, Math.min(1, (v[2] - v[0] + 10) / 40)); return [1.3 * k + .8 * (1 - k), .85 * k + 1.05 * (1 - k), .3 * k + .6 * (1 - k)].map((q, i) => v[i] * (1 - n * q)); };
// The colors of a fish for pictures outside the tank.
export const fishColors = s => { const turn = relief(s); return Uint32Array.from(s.d, (v, k) => v < 8 || !turn[k] ? PALETTES.day[v] : pack(fishTone(unpack(PALETTES.day[v]), turn[k] > 0 ? 8 : ORDER[-turn[k]]))); };
const lower = name => /^(German|Sulawesi|Sterbai|Julii|Amano|Amazon|Endler|Malaysian|Seiryu|Java|Dalmatian|Monte|African|Siamese)/.test(name) ? name : name[0].toLowerCase() + name.slice(1);
export const plain = lower;

/* ---------- how each family lives ---------- */
const WAY = { tetra: 'school', rasbora: 'school', danio: 'school', cory: 'low', loach: 'low', pleco: 'cling', shrimp: 'walk', guppy: 'play', molly: 'play', gourami: 'roam', cichlid: 'roam', goldfish: 'roam', killi: 'roam', goby: 'perch', knife: 'ghost', snail: 'crawl' };
const LOWLY = new Set(['low', 'cling', 'perch']), crawls = i => ['walk', 'crawl'].includes(wayOf(i)); // near the ground, or on it with feet
const wayOf = i => i.kind === 'pygmy' ? 'school' : WAY[FISH[i.kind].family];
// What each family does with a favorite plant or piece. Based on real behaviour: see the notes on loves in fish-facts.js.
const HABIT = { tetra: 'weave', rasbora: 'weave', danio: 'weave', guppy: 'nibble', molly: 'nibble', cory: 'shade', loach: 'hide', pleco: 'scrape', goldfish: 'tug', gourami: 'nest', cichlid: 'dig', killi: 'nibble' };
const habitOf = i => isBetta(i.kind) || i.sex && ['dwarfg', 'honey', 'pearl'].includes(i.kind) ? 'lean' : i.kind === 'paro' ? 'shade' : i.kind === 'kisser' ? 'scrape' : i.kind === 'angel' || i.kind === 'discus' ? 'clean' : HABIT[FISH[i.kind].family];
const LONG = new Set(['betta', ...STRAINS, 'angel', 'guppy', 'cobra', 'koi']), RIVAL = new Set(['betta', ...STRAINS, 'guppy', 'cobra', 'koi']);
const nips = i => i.kind === 'ember' && i.special === 1 || i.kind === 'clown'; // serpae tetras and clown loaches nip long fins

const baby = i => i.group === 'fish' && part(i) < BABY;
// What each kind is known for, besides swimming, eating and breeding. Sources, December 2026:
// guppies bend into an S and quiver, and go up to a predator to look at it (Dill, Hedrick and Fraser, sfu.ca; lakeforest.edu); molly males fight and court with a raised back fin (sciencedaily.com 2019/01/190117142135);
// emperor tetras, galaxy rasboras and zebrafish spar without harm (seriouslyfish.com, Wikipedia, vu.nl); loaches shadow each other, click, and dance along the glass in a group (Seriously Fish, quoted on aquariumadvice.com; webmd.com);
// dwarf gouramis spit water at insects (Jones et al. 2021, doi.org/10.1242/jeb.243477) and gouramis greet others with their feelers (chewy.com); angelfish shimmy and lock lips (aquifarm.com, ratemyfishtank.com);
// oscars beg, move plants and sand, lock jaws and sulk on their side (oscarfishlover.com); convicts stir up food for their young with their fins (Wisenden et al. 1995); female kribs show their purple belly (Baldauf et al. 2011, on a close relative);
// bristlenose males fan in the door of a cave, and plecos sweep their tail to say keep away (planetcatfish.com). Discus bowing is common keepers' knowledge, without a study behind it.
const GESTURES = {
  guppy: ['sigmoid', 'inspect'], cobra: ['sigmoid', 'inspect'], koi: ['sigmoid', 'inspect'], endler: ['sigmoid', 'sigmoid', 'inspect'], molly: ['sail', 'spar'], blackmolly: ['sail', 'spar'],
  emperor: ['spar'], galaxy: ['spar'], harlequin: ['spar'], chili: ['spar'], zebra: ['spar'], giant: ['race'], scissor: ['race'],
  dwarfg: ['shoot', 'feel', 'spar'], honey: ['feel'], pearl: ['feel', 'spar'],
  angel: ['shimmy', 'pair', 'jaw'], discus: ['bow', 'pair', 'bow'], ram: ['pair', 'shimmy'], krib: ['belly', 'pair'], convict: ['findig', 'pair', 'jaw'], oscar: ['beg', 'redo', 'jaw', 'sulk', 'beg'], yellowlab: ['spar'],
  // Version 14: licorice gouramis court head down with every fin spread, killifish leap out of the water, pencilfish aim at one tiny bite, blue neon gobies wag their tail at her (publish.csiro.au/PC/PC19020, on a close relative),
  // bumblebee gobies dance at the door of a cave, and a black ghost looks something over by swimming past it backward (eol.org/pages/223095).
  paro: ['headdown', 'headdown', 'spar'], killi: ['spar', 'leap'], clownkilli: ['spar', 'leap'], pencil: ['aim', 'aim', 'spar'], bumble: ['cavefan', 'spar'], neongoby: ['wag', 'spar'], ghost: ['scan'],
  clown: ['glassdance', 'quarrel', 'sulk'], yoyo: ['glassdance', 'quarrel'], goldfish: ['beg', 'trail'], fantail: ['beg', 'trail'], oranda: ['beg', 'trail'], bristle: ['cavefan', 'sweep'], l46: ['cavefan', 'sweep'], pleco: ['sweep'],
};

// Neon and cardinal tetras: the stripe is made of tiny mirrors that answer to light. It is blue-green by day and deep violet at night, when the red fades too (Lythgoe and Shand 1982, pmc.ncbi.nlm.nih.gov/articles/PMC1251376; link.springer.com/chapter/10.1007/978-94-009-7296-4_10).
// Under the lamp it shines the most (owner). A few others only get a glint that runs over their blue parts.
const DULL = new Set(['guppy', 'endler', 'dwarfg']); // females without the shine of the males
const NEON = new Set(['neon', 'cardinal']), GLINT = new Set(['emperor', 'ram', 'dwarfg', 'zebra', 'endler', 'guppy']), BLUES = new Set([COLOR.blue, COLOR.aqua]), REDS = new Set([COLOR.red, COLOR.rose, COLOR.pink]);
const mixed = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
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
      const k = row * W + col, n = veil[k]; if (n & 8) veil[k] = n & 192 | 16 | ((n & 7) === 4 ? 1 : deeper(n, 2));
    } }
  }
  // Things are darker at the lower right, away from the light, and where they stand in the ground.
  // Light and shade of the picture itself go on top of that. 32 marks a dot in the light.
  const round_ = (s, i, j, far, turn) => {
    const n = Math.max(0, j / s.h - .46) * 2.1 + Math.max(0, i / s.w - .55) * 1.9 + Math.max(0, 6 - (s.h - j)) * .16, at = Math.min(3.99, n), low = Math.floor(at), turned = turn[j * s.w + i], step = Math.max(0, low + (tone(i, j, crisp(at - low)) === 1 ? 1 : 0) - turned);
    return 8 | (far ? step < 2 ? turned > 0 && step < 1 ? 0 : 4 : ORDER[Math.min(5, step - 1)] : turned > 0 && step < 2 ? 32 : ORDER[Math.min(6, step)]);
  };
  function stamp(s, x, y, { flip = false, night = false, swap = false, thin = false, lean = 0, sway = null, form = false, far = false, roof = 0, mask = null, dim = 0, glass = null } = {}) {
    x = Math.round(x); y = Math.round(y); const turn = tank.color && !thin ? relief(s, form) : null, { w, h, d } = s;
    for (let j = 0; j < h; j++) {
      const row = y + j;
      if (row < roof || row >= H) continue; // roof: a fin does not stick out of the water
      const push = (lean ? Math.round(lean * ((h - j) / 100) ** 1.5) : 0) + (sway ? Math.round(sway(j)) : 0); // the current bends what stands in it
      for (let i = 0; i < w; i++) {
        let v = d[j * w + i];
        const col = x + push + (flip ? w - 1 - i : i);
        if (!v || col < 0 || col >= W || thin && (col + row) % 2) continue;
        const seen_ = mask ? mask(col, row) : 1; if (!seen_) continue; // 2: in the dark of a cave
        if (dim) { const q = turn?.[j * w + i] ?? 0, k = row * W + col; if (dim > 1) behind.set(k, sheet[k] | veil[k] << 8); sheet[k] = v === 3 ? 2 : v; veil[k] = (dim > 1 ? 136 : 8) | ORDER[Math.min(6, dim + Math.max(0, -q))]; continue; } // on the back wall: the quiet colors of plants and decor, darker, and never a highlight
        if (v === 3) { if (night) continue; v = 2; } else if (v < 3 && swap && night) v = 3 - v;
        if (halo.size || gleams.size) { const k = row * W + col; halo.delete(k); gleams.delete(k); } // it is in front of a fish that shines
        if (glass && glass[v] < 1) { const k = row * W + col; through.set(k, [v, sheet[k], veil[k], glass[v]]); } else if (through.size) through.delete(row * W + col);
        sheet[row * W + col] = v; veil[row * W + col] = form ? round_(s, i, j, far, turn) : turn?.[j * w + i] ? turn[j * w + i] > 0 ? 104 : 72 | ORDER[-turn[j * w + i]] : 72; if (seen_ === 2) { const k = row * W + col, q = veil[k]; veil[k] = 72 | deeper(q & 32 ? 0 : q, q & 32 ? 1 : 2); }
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
  const BANDS = { neon: ['w3', 'w3w4', 'w4', 'w4', 'w4w5', 'w4w5', 'w5', 'w5', 'w5-'], planted: ['w1', 'w1w2', 'w2', 'w2w3', 'w3', 'w3w4', 'w4', 'w4w5', 'w5'], stream: ['w1', 'w1', 'w1', 'w1w2', 'w1w2', 'w2', 'w2w3', 'w3', 'w3w4'], black: ['t1', 't1t2', 't2', 't2t3', 't3', 't3t4', 't4', 't4t5', 't5'] };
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
  const roomOf = (light, scene) => neonRoom({ W, H, TOP, rim: land().rim, scene, night: light === 'night' || light === 'moon', moon: light === 'moon', far: scene === 'none' ? null : backdropShape(scene, W, SAND + 8 - TOP, true) });
  function water(light, color, scene, look) {
    const { theme, floor, ground: lie } = look, key = `${W}/${H}/${light}/${color}/${scene}/${theme}/${floor}/${lie}`;
    if (waters.has(key)) return waters.get(key);
    const s = new Uint8Array(W * H), veiled = new Uint8Array(W * H), { rise, step, rim: rims } = land(), night = light === 'night' || light === 'moon', lamp = light !== 'day' && !night, bands = BANDS[theme].map(n => c[n]), far = scene === 'none' ? null : backdropShape(scene, W, SAND + 8 - TOP, color), tea = theme === 'black', room = theme === 'neon' && !color ? roomOf(light, scene) : null;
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
          if (room && y < rim) dark = night ? .97 - room.gray[y * W + x] / 255 * .8 : .42 - room.gray[y * W + x] / 255 * .5;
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
  const shapeOf = (i, frame = 0) => i.group === 'fish' ? fishShape(i.kind, fishLong(i.kind, i.sex) * (.36 + .64 * part(i)), frame, tank.color, i.special, baby(i) ? 3 : swim.get(i.id)?.flat ? 10 : i.carry ? 1 : swim.get(i.id)?.kiss?.touch ? 2 : swim.get(i.id)?.show || (i.kind === 'pencil' && swim.get(i.id)?.home ? 9 : 0), ageOf(part(i), BABY), i.sex)
    : i.group === 'plant' ? plantShape(i.kind, { shape: i.shape, size: i.size, grow: part(i), room: Math.round(foot(i.x * W, i.y)) - TOP - 1, color: tank.color }) : rockShape(i.kind, { shape: i.shape, size: i.size, moss: part(i), color: tank.color });
  const fishAt = i => {
    const seed = Math.abs(i.id) * 7 + (i.id < 0 ? 400 : 0), way = wayOf(i);
    if (!swim.has(i.id)) swim.set(i.id, { x: W * (.12 + mix(seed + tank.born % 997) * .76), y: LOWLY.has(way) || way === 'walk' || way === 'crawl' ? SAND - 6 : TOP + 30 + mix(seed + 3) * (SAND - TOP - 60), vx: 0, vy: 0, dir: mix(seed + 5) > .5 ? 1 : -1, speed: .8 + mix(seed + 9) * .5, gx: 0, gy: 0, wait: 0, beat: mix(seed + 11) * 8, doing: '' });
    // A baby starts beside its mother, or where its eggs were.
    if (i.from) { const { fish, egg } = i.from, m = fish && swim.get(fish), p = egg && nest(egg), f = swim.get(i.id); if (m) { f.x = m.x + Math.random() * 20 - 10; f.y = m.y + 6; } else if (p) { f.x = p.x + Math.random() * 16 - 8; f.y = p.y; } delete i.from; }
    return swim.get(i.id);
  };
  // Where the mouth is in a picture that looks to the right, measured from its middle. It sits low in bottom feeders.
  const mouths = new WeakMap(), mouthOf = (s, low) => { if (!mouths.has(s)) { let x = s.w - 1, a_ = 0, b = 0; for (; x > 0; x--) { let n = 0; a_ = b = 0; for (let y = 0; y < s.h; y++) if (s.d[y * s.w + x] && s.d[y * s.w + x] !== 3) { if (!n++) a_ = y; b = y; } if (n > 2 && b - a_ < n + 3) break; } mouths.set(s, [x - s.w / 2, a_ - s.h / 2, b - s.h / 2]); } const [x, a_, b] = mouths.get(s); return [x, low ? b : (a_ + b) / 2]; };
  // The first dot of a plant or stone that a mouth meets when it comes from one side at this height, or from below.
  function edge(o, from, y) {
    const b = box(o), s = shapeOf(o), solid = (u, v) => u >= 0 && v >= 0 && u < s.w && v < s.h && s.d[v * s.w + u] && s.d[v * s.w + u] !== 3;
    if (!from) { for (let q = 0; q < s.w / 2; q++) for (const u of [Math.round(y - b.x) + q, Math.round(y - b.x) - q]) for (let v = s.h - 1; v >= 0; v--) if (solid(u, v)) return [b.x + u, b.y + v]; return [b.x + b.w / 2, b.y + b.h]; }
    for (let q = 0; q < s.h; q++) for (const v of [Math.round(y - b.y) + q, Math.round(y - b.y) - q]) for (let k = 0; k < s.w; k++) { const u = from < 0 ? k : s.w - 1 - k; if (solid(u, v) && solid(u - from, v)) return [b.x + u - from * 2, b.y + v]; }
    return [b.x + b.w / 2, b.y + b.h / 2];
  }
  const stand_ = i => 9 + mix(Math.abs(i.id) * 17) * 26; // where on the floor a shrimp walks
  const near = (f, list, reach) => { let best = null, d = reach; for (const o of list) { const e = fishAt(o), k = Math.hypot(e.x - f.x, (e.y - f.y) * 1.3); if (e !== f && k < d) { d = k; best = o; } } return best; };
    const a = i => i.called ? i.called : i.guest ? 'the visitor' : `${/^[AEIOU]/.test(named(i)) ? 'an' : 'a'} ${plain(named(i))}`;
  const box = i => { const s = shapeOf(i); return { x: Math.round(i.x * W - s.w / 2), y: FLOATS.has(i.kind) ? TOP + dip - s.line + 2 + Math.round(Math.sin(t / 9 + i.x * 30)) : Math.round((foot(i.x * W, i.y) + Math.max(foot(i.x * W - s.w * .3, i.y), foot(i.x * W + s.w * .3, i.y))) / 2) - s.h + 3, w: s.w, h: s.h }; };
  /* ----- caves ----- */
  // Fish go into caves, look out of the door, and swim through hollow wood and under arches (owner). The door of a piece is its largest dark hole, or the widest gap between its legs.
  const DENS = new Set(['arch', 'pot', 'coco', 'log', 'hollow', 'stump']), GATES = new Set(['hollow', 'log', 'arch', 'span', 'roots', 'tangle', 'stump']), doors = new WeakMap();
  function door(s) {
    if (doors.has(s)) return doors.get(s);
    const dark = v => tank.color ? v === c.coal || v === c['coal-'] : v === 1, seen = new Uint8Array(s.w * s.h), list = [];
    if (tank.color) for (let k = 0; k < s.d.length; k++) if (dark(s.d[k]) && !seen[k]) {
      const q = [k], b = { n: 0, x0: 1e9, x1: 0, y0: 1e9, y1: 0 }; seen[k] = 1;
      while (q.length) { const p = q.pop(), x = p % s.w, y = p / s.w | 0; b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (u >= 0 && v >= 0 && u < s.w && v < s.h && !seen[v * s.w + u] && dark(s.d[v * s.w + u])) { seen[v * s.w + u] = 1; q.push(v * s.w + u); } }
      if (b.n > 40) list.push(b);
    }
    let best = list.sort((p, q) => q.n - p.n)[0] ?? null;
    if (!best) { // an arch: the gap at its foot, up to the stone or wood above it
      const y = s.h - 9, solid = x => s.d[y * s.w + x] > 3; let from = -1; for (let x = 1; x < s.w; x++) { if (solid(x - 1) && !solid(x)) from = x; if (solid(x) && !solid(x - 1) && from > 0) { if (!best || x - from > best.x1 - best.x0) best = { n: 0, x0: from, x1: x - 1, y0: 0, y1: s.h - 4, gap: true }; from = -1; } }
      if (best) { const mid = best.x0 + best.x1 >> 1; let v = y; while (v > 0 && !(s.d[v * s.w + mid] > 3)) v--; best.y0 = v + 1; }
    }
    if (best) { best.dark = dark; best.cx = (best.x0 + best.x1) / 2; } doors.set(s, best); return best;
  }
  // What can be seen of a fish that is in or behind a piece. side: the side of the door on which it is still, or again, in front of the wall.
  function hidden(f) {
    const { o, side } = f.cave, s = shapeOf(o), b = box(o), D = door(s); if (!D || !f.cave.at || f.cave.at === 'go') return null;
    return (x, y) => { const u = x - b.x, v = y - b.y; if (u < 0 || v < 0 || u >= s.w || v >= s.h) return 1; const q = s.d[v * s.w + u]; if (!(q > 3)) return D.gap && u > D.x0 && u < D.x1 && v > D.y0 && o.kind === 'arch' ? 2 : 1; if (D.dark(q)) return 2; return side && (u - D.cx) * side > 0 ? 1 : 0; };
  }
  const denFor = (i, f, art, rocks, reach, through) => { // a cave nearby that is large enough, and has room
    const list = []; for (const o of rocks) { if (!(through ? GATES : DENS).has(o.kind) || o === state.held) continue; const s = shapeOf(o), D = door(s); if (!D) continue; const b = box(o), long = tight(art)[2] - tight(art)[0], tall = tight(art)[3] - tight(art)[1];
      if (Math.abs(b.x + D.cx - f.x) > reach || tall > (D.y1 - D.y0) * (D.gap ? .95 : 1.12) || b.y + D.y1 > H) continue;
      const room = d => d > 0 ? s.w - D.x0 : D.x1, dir = through && D.gap ? Math.sign(b.x + D.cx - f.x) || 1 : room(1) > room(-1) ? 1 : -1, inn = b.x + (dir > 0 ? D.x0 : D.x1) - dir * (long / 2 + 9), out = b.x + (dir > 0 ? s.w : 0) + dir * (long / 2 + 5); if (inn < long / 2 || inn > W - long / 2 || through && (out < long / 2 || out > W - long / 2)) continue; if (!through && (room(dir) < long * .98 || D.gap && o.kind !== 'arch')) continue;
      const inside = [...swim.values()].filter(q => q.cave?.o === o && !q.cave.through).length; if (!through && inside >= Math.max(1, Math.min(4, Math.floor(room(dir) / long)))) continue; list.push({ o, dir }); }
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  };
  // In through the door, a while in the dark with its head in the door now and then, and out again. Or through, and out at the other end.
  function lodge(i, f, art, rocks, side, slow) {
    const q = f.cave, { o, dir } = q, s = shapeOf(o), b = box(o), D = door(s); if (!rocks.includes(o) || !D || o === state.held) { f.cave = null; return; }
    const [l, u, r_, low] = tight(art), half = (r_ - l) / 2, sole = low - art.h / 2, it = `the ${lower(spec(o).name)}`, near_ = b.x + (dir > 0 ? D.x0 : D.x1), way = wayOf(i), walks = LOWLY.has(way) || way === 'walk';
    const gy = Math.min(foot(Math.max(b.x, Math.min(b.x + s.w, f.x)), Math.max(3, o.y)) - sole, walks || D.gap && !q.high ? b.y + D.y1 - sole : b.y + Math.min(D.y1 - sole + 1, (D.y0 + D.y1) / 2)) - (D.gap && !walks ? Math.min(q.high ?? 0, D.y1 - D.y0 - art.h * 1.1) : 0);
    const go = (x, y, v) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1, k = Math.min(v, d * .3); f.vx += (dx / d * k - f.vx) * .3; f.vy += (dy / d * k - f.vy) * .3; f.x += f.vx; f.y += f.vy; return d; };
    const pace_ = (q.scared ? 3.6 : way === 'walk' ? 1.1 : 1.7) * slow, look = d => { f.dir = d; }; f.on = f.up = null; f.touch = false; f.lean = (f.lean ?? 0) * .7; f.tilt = (f.tilt ?? 0) * .7; f.at_ = null;
    const back = b.x + (dir > 0 ? s.w : 0);
    if (!q.at || q.at === 'go') {
      q.at = 'go'; q.side = 0; if (q.wait > 0) { q.wait--; f.beat += .3; f.vx *= .9; f.vy *= .9; f.x += f.vx; f.y += f.vy; f.doing = `waiting for its turn at ${it}`; return; }
      const x = near_ - dir * (half + 7), far = go(Math.min(W - half - 2, Math.max(half + 2, x)), gy, pace_ * 1.5); if (Math.abs(x - f.x) > 6) look(Math.sign(x - f.x)); else look(dir); f.doing = q.scared ? `racing for ${it}` : q.through ? `on its way to ${it}` : `looking into ${it}`;
      if (far < 5 || (q.late = (q.late ?? 0) + 1) > 420) { if (far > 12) { f.cave = null; return; } q.at = 'in'; q.side = -dir; f.side = dir; look(dir); }
    } else if (q.at === 'in') { if ((q.slow_ = (q.slow_ ?? 0) + 1) > 400) { f.cave = null; return; } look(dir); go(f.x + dir * 12, gy, pace_); f.doing = q.through ? `swimming ${D.gap ? 'under' : 'into'} ${it}` : `slipping into ${it}`; if ((f.x - near_) * dir > half + 1) { q.side = 0; q.at = q.through ? 'through' : 'stay'; q.until = t + (q.long ?? 260 + Math.random() * 700); } }
    else if (q.at === 'through') { look(dir); go(f.x + dir * 12, gy, pace_); f.doing = `swimming through ${it}`; if ((f.x - back) * dir > half + 2 || f.x < half + 3 || f.x > W - half - 3) { f.cave = null; f.gx = 0; f.wait = 0; } }
    else if (q.at === 'stay') { // it turns around in the dark, comes to the door, and draws back
      const peek = Math.sin(t / 60 + i.id * 2) > (q.scared || q.sleep ? .55 : -.25), x = b.x + D.cx + dir * (half - (peek ? Math.min(half * .7, (D.x1 - D.x0) * .32) : -(D.x1 - D.x0) * .5 - 2)), cap = back - dir * (half * .82); go(dir > 0 ? Math.min(x, Math.max(cap, near_ + half)) : Math.max(x, Math.min(cap, near_ - half)), gy, .8); look(-dir); f.vx *= .8;
      f.doing = q.sleep ? `asleep in ${it}` : q.scared ? `hiding in ${it}` : peek ? `looking out of ${it}` : `resting in the dark of ${it}`; if (t > q.until) { q.at = 'out'; q.side = -dir; look(-dir); }
    } else { look(-dir); go(f.x - dir * 12, gy, pace_); f.doing = `coming out of ${it}`; if ((near_ - f.x) * dir > half + 3 || f.x < half + 3 || f.x > W - half - 3) { f.cave = null; f.gx = 0; f.wait = 0; f.nap = t + 900; } }
    f.x = Math.max(half + 2, Math.min(W - half - 2, f.x)); f.beat += (q.at === 'stay' ? .12 : .3) + Math.hypot(f.vx, f.vy) * .4;
    if (way === 'walk') { const v = Math.hypot(f.vx, f.vy); f.tilt = (f.tilt ?? 0) / .7; f.tilt += ((v > .6 ? Math.max(-.95, Math.min(.95, Math.atan2(f.vy, Math.abs(f.vx)))) : 0) - f.tilt) * .3; }
  }
  // Which kinds look for a cave of their own accord. Kribs, convicts and rams live by caves, loaches and small plecos sleep in them, and gobies and licorice gouramis breed in them (sources: see the notes in fish-facts.js).
  const HOMEBODY = new Set(['kuhli', 'clown', 'yoyo', 'bristle', 'l46', 'krib', 'convict', 'ram', 'yellowlab', 'bumble', 'paro', 'dwarfg']);
  function wantsCave(i, f, art, mates, all, rocks, hunters, s, way, mood, rest, lead) {
    if (f.nap > t && !(f.flee > 0) || f.act || f.court || f.deed || f.build || f.flare || f.kiss || f.gulp || f.sneak || f.hop || f.ride || f.up || f.hold?.is === 'wall' || f.wall && way === 'cling' || lure || i.guest || dipping || f.home?.nap) return;
    const small = s.room <= 6 && way !== 'school', foe = small && (f.flee > 14 || Math.random() < .03 && near(f, hunters, 95)); if (foe && (way !== 'walk' || i.kind !== 'bamboo' && i.kind !== 'vampire')) { const d = denFor(i, f, art, rocks, 210, false); if (d) { f.flee = 0; f.home = null; f.cave = { ...d, scared: true, long: 160 + Math.random() * 260 }; return; } }
    if (rest) { if (HOMEBODY.has(i.kind) && s.family !== 'loach' && s.family !== 'pleco' && !(f.home && Math.abs(f.home.x - f.x) < 12) && Math.random() < .02) { const d = denFor(i, f, art, rocks, 420, false); if (d) { f.home = null; f.cave = { ...d, sleep: true, long: 1e9 }; } } return; }
    if (way === 'walk' || way === 'perch' && i.kind !== 'bumble') return;
    const roll = Math.random(), keen = HOMEBODY.has(i.kind) ? .0022 : mood === 'shy' && way !== 'school' ? .0012 : 0;
    if (roll < keen) { const d = denFor(i, f, art, rocks, 520, false); if (d) f.cave = d; return; }
    if (roll > (way === 'school' ? i === lead ? .9987 : 2 : s.room >= 25 ? .9997 : .9994)) {
      const d = denFor(i, f, art, rocks, 460, true); if (!d) return; f.cave = { ...d, through: true, high: Math.random() * 40 };
      if (way === 'school') { const row = mates.map(o => [o, fishAt(o)]).filter(([, e]) => !e.court && !e.act && !e.cave && Math.hypot(e.x - f.x, e.y - f.y) < 230).sort((p, q) => Math.hypot(p[1].x - f.x, p[1].y - f.y) - Math.hypot(q[1].x - f.x, q[1].y - f.y)); row.forEach(([, e], n) => { e.cave = { ...f.cave, wait: 5 + n * 9, high: Math.random() * 40 }; e.deed = null; }); }
    }
  }
  // Where eggs lie: on a leaf or stone, in the door of a cave, under floating plants, between fine leaves, or on the glass.
  function nest(e) {
    const i = e.on && here().find(o => o.id === e.on); if (!i) return { x: e.x * W, y: TOP + (SAND - TOP) * .45, way: 'glass' };
    const b = box(i), k = i.kind, mid = b.x + b.w / 2, side = (e.x - .5) * .6 * b.w;
    if (FLOATS.has(k)) return { x: mid + side * .6, y: TOP + dip + 5, way: FISH[e.kind].family === 'gourami' && !['kisser', 'paro'].includes(e.kind) ? 'foam' : 'loose' };
    if (['arch', 'pot', 'coco', 'log', 'hollow'].includes(k)) { // the darkest place in the picture is its door
      const s = shapeOf(i), coal = tank.color ? c.coal : 1; let n = 0, sx = 0, sy = 0; for (let y = 0; y < s.h; y += 2) for (let x = 0; x < s.w; x += 2) if (s.d[y * s.w + x] === coal) { n++; sx += x; sy = Math.max(sy, y); }
      return { x: n > 3 ? b.x + sx / n : mid, y: n > 3 ? b.y + sy - 5 : foot(mid, i.y) - 6, way: 'patch' };
    }
    if (['sword', 'jungle', 'crypt', 'anubias', 'fern', 'lace', 'banana'].includes(plantOf(k)) || i.group === 'plant' && isSnail(e.kind)) return { x: mid + side * .5, y: b.y + b.h * .5, way: 'patch' };
    if (i.group === 'rock') { const s = shapeOf(i), col = Math.min(s.w - 1, Math.max(0, Math.round(s.w / 2 + side * .5))); let y = 0; while (y < s.h && !(s.d[y * s.w + col] > 3 || s.d[y * s.w + col] && s.d[y * s.w + col] !== 3)) y++; return { x: b.x + col, y: b.y + y + 5, way: 'patch' }; }
    return { x: mid, y: b.y + b.h * .62, way: 'loose', w: b.w * .32, h: b.h * .28 };
  }
  // The nest of a male that blows bubbles, if he has one. It sits where his eggs will be.
  const nestOf = i => i.nest && here().some(o => o.id === i.nest.on) ? nest({ on: i.nest.on, x: i.nest.x, kind: i.kind }) : null;
  // A raft of small bubbles that gets wider and thicker. Gouramis weave bits of plant into it (tfhmagazine.com).
  function raft(p, n, kind, seed) {
    const wide = 5 + n * (kind === 'pearl' ? 19 : 14), deep = 2 + n * (kind === 'pearl' ? 5 : 7), color = tank.color;
    for (let y = 0; y < deep; y += 2) for (let x = -wide * (1 - y / deep * .45); x <= wide * (1 - y / deep * .45); x += 3) {
      const k = mix(Math.round(x) * 31 + y * 77 + seed), X = Math.round(p.x + x + (y % 4 ? 1.5 : 0) + k), Y = Math.round(p.y - 3 + y + Math.sin(t / 9 + x / 7) * .5);
      if (!isBetta(kind) && k > .8) { dot(X, Y, color ? c.leaf : 1); dot(X + 1, Y, color ? c.green : 1); continue; }
      for (const [a_, b] of [[1, 0], [0, 1], [2, 1], [1, 2]]) dot(X + a_ - 1, Y + b, color ? c[k < .3 ? 'w1' : 'white'] : 2); dot(X, Y + 1, color ? c.w3 : 1);
    }
  }
  const rafts = () => { for (const i of here()) if (i.nest?.n > .03 && nests(i) && !tank.eggs.some(e => e.dad === i.id)) { const p = nestOf(i); if (p) raft(p, i.nest.n, i.kind, i.id); } };
  const EGG = { snail: 'peach', killi: 'cream', goby: 'white', cory: 'gold', cichlid: 'peach', gourami: 'cream', goldfish: 'yellow', pleco: 'orange', loach: 'mint' };
  // One egg, small and round.
  const pearl = (x, y) => { for (let j = -1; j < 3; j++) for (let k = -1; k < 3; k++) if ((j === -1 || j === 2) + (k === -1 || k === 2) < 2) dot(x + j, y + k, !tank.color ? 2 : j + k > 2 ? c.orange : j + k < 1 ? c.white : c['yellow+']); };
  const hypot2 = Math.hypot;
  // Eggs get dark eyes shortly before they hatch, and gently shine until then.
  function eggs(e) {
    const p = nest(e), tint = EGG[FISH[e.kind].family] ?? 'white', late = (Date.now() - e.laid) / (e.until - e.laid) > .6, mark = tank.color ? c.edge : 1, big = FISH[e.kind].room >= 5;
    const dad = p.way === 'foam' && here().find(o => o.id === e.dad), now_ = dad && swim.get(dad.id)?.court?.all; if (p.way === 'foam') raft(p, Math.max(.75, dad?.nest?.n ?? 0), e.kind, dad?.id ?? e.id);
    const mom = p.way === 'loose' && here().find(o => o.id === e.mom), lay = mom && swim.get(mom.id)?.court?.all; const seen = lay?.clutch === e ? lay.placed - 1 : p.way === 'loose' ? e.n : now_?.real ? Math.round(e.n * Math.min(1, now_.placed / 12)) : p.way === 'foam' ? e.n : (Date.now() - e.laid - 7000) / 600; // a father puts them in one by one
    if (e.kind === 'ramshorn') for (let y = -11; y <= 9; y++) for (let x = -14; x <= 13; x++) if (hypot2(x / 14, y / 10) < 1 && (hypot2(x / 14, y / 10) > .84 || (x + y) % 3 === 0)) dot(Math.round(p.x) + x, Math.round(p.y) - 3 + y, tank.color ? c['peach+'] : 2); // one lump of clear jelly
    for (let k = 0; k < Math.min(e.n, seen); k++) {
      const a = mix(k * 13 + e.id * 7), b = mix(k * 29 + e.id * 3); let x, y;
      if (p.way === 'glass') { x = p.x + (k % 4) * 5 + (k >> 2 & 1) * 2; y = p.y + (k >> 2) * 5; } else if (p.way === 'patch') { x = p.x + (k % 4 - 1.5) * 6 + (k >> 2 & 1) * 3 - 1; y = p.y + (k >> 2) * 5 - 8; } else if (p.way === 'foam') { x = p.x + (a - .5) * 22; y = p.y + 1 + b * 4; } else [x, y] = stuck(e, k);
      x = Math.round(x); y = Math.round(y);
      if (p.way === 'loose' || p.way === 'glass' && !big) { pearl(x, y); if (late) dot(x + 1, y + 1, tank.color ? c.coal : 1); continue; }
      if (e.kind === 'assassin') { for (let j = -2; j <= 2; j++) for (let q = -2; q <= 2; q++) if (Math.abs(j) === 2 || Math.abs(q) === 2) dot(x + q, y + j, tank.color ? c.w1 : 2); dot(x, y, tank.color ? late ? c.coal : c.gold : 1); continue; } // a square capsule with one egg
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
  // A shrimp off the ground swims along its own body (owner: it goes where its nose points). Only the body turns, and the body decides the way, so it can never slide up or down level.
  // Something too steep above or below is reached by passing it and turning around, as real ones do.
  function paddle(f, art, x, y, v) {
    const side = Math.min(W / 2, art.w * .4 + 4); x = Math.max(side, Math.min(W - side, x)); const dx = x - f.x, dy = y - f.y, far = Math.hypot(dx, dy);
    if (dx * f.dir < -art.w * .45 && t - (f.spun ?? -99) > 10) { f.dir = Math.sign(dx); f.spun = t; }
    const want = Math.max(-.95, Math.min(.95, Math.atan2(dy, Math.max(Math.abs(dx), 3)))); f.tilt = (f.tilt ?? 0) + (want - (f.tilt ?? 0)) * .3;
    f.pace = (f.pace ?? 0) + (Math.min(v, .6 + far * .12) - (f.pace ?? 0)) * .25;
    f.x = Math.max(side, Math.min(W - side, f.x + Math.cos(f.tilt) * f.pace * f.side)); f.y += Math.sin(f.tilt) * f.pace * Math.abs(f.side); f.beat += .5 + f.pace * .35;
    return Math.abs(dx) < art.w * .5 && Math.abs(dy) < 4;
  }
  // The outline of a piece at one height, seen from the left (-1) or the right.
  function flank(o, w, y) { const b = box(o), s = shapeOf(o), v = Math.round(y - b.y); if (v < 0 || v >= s.h) return null; for (let k = 0; k < s.w; k++) { const u = w < 0 ? k : s.w - 1 - k; if (s.d[v * s.w + u] > 3) return b.x + u; } return null; }
  // Is there enough stone or wood around a point for a pleco to lie flat on it?
  function face(o, x, y, m) { const b = box(o), s = shapeOf(o); for (const [p, q] of [[0, 0], [1, 0], [-1, 0], [0, .8], [0, -.8], [.6, .6], [-.6, .6], [.6, -.6], [-.6, -.6]]) { const u = Math.round(x + p * m - b.x), v = Math.round(y + q * m - b.y); if (u < 0 || v < 0 || u >= s.w || v >= s.h || !(s.d[v * s.w + u] > 3)) return false; } return true; }
  const b_ = q => q.o ? box(q.o).y + box(q.o).h * .8 : 0;
  /* ----- courtship ----- */
  // What pairs do before and while they breed, by the way they breed. Sources, December 2026: acikders.ankara.edu.tr (betta: circling under the nest, then the embrace), fishkeeper.co.uk (goldfish: the spawning chase; angelfish: cleaning the place),
  // practicalfishkeeping.co.uk, aquifarm.com and seriouslyfish.com (corydoras: she lays on glass or leaves). Guppies dance bent and quivering in front of a female.
  const FORM = { live: 'dance', shrimp: 'swarm', lava: 'swarm', mouth: 'passes', scatter: 'chase', under: 'chase', bush: 'chase', glass: 'tee', nest: 'embrace', upright: 'passes', slab: 'passes', cave: 'passes', den: 'door', float: 'wind', mop: 'chase', roots: 'chase', broad: 'chase', leafcave: 'door', jelly: 'slide', capsule: 'slide' };
  let lastCourt = 0;
  function court(her, him, spot) {
    const clutch = tank.eggs.find(e => e.dad === him.id && e.mom === her.id && Date.now() - e.laid < 6e4); if (clutch && breedsBy(her.kind) !== 'nest') spot = nest(clutch);
    const way = breedsBy(her.kind), f = fishAt(her), m = fishAt(him), own = way === 'nest' && nestOf(him), on = WAY_WORDS(her.kind).on, all = on ? here().filter(o => on.includes(plantOf(o.kind))) : [], o = spot ? null : all[Math.floor(Math.random() * all.length)], b = o && box(o);
    const p = own || spot || (b ? { x: b.x + b.w / 2, y: FLOATS.has(o.kind) ? TOP + 8 : o.group === 'plant' ? b.y + b.h * .45 : (ground(b.x + b.w / 2, o) ?? b.y) - 6 } : { x: f.x, y: f.y }), c_ = { form: FORM[way], site: { x: Math.min(W - 70, Math.max(70, p.x)), y: p.y }, t0: t, until: t + (way === 'nest' ? 1500 : 230), side: Math.random() < .5 ? -1 : 1, is: 'lure', at: t, round: 0, mouth: 0, placed: 0, eggs: [], real: !!clutch, clutch };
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
    const night_ = lightNow() === 'night', color = tank.color, rim = color ? c.edge : 1, fill = color ? c.white : 2, l = cam.z > 1 ? cam.x + 18 : lens[0] * W + 18, r_ = cam.z > 1 ? cam.x + (reel ? out.w : W) / cam.z - 18 : lens[1] * W - 18, taken = [];
    for (const q of cues.values()) {
      if (reel && (q.sign === '!' || q.until > 1e8)) continue; // in the cinema only feelings are shown, no calls for a look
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
    const ok = here().filter(i => i.group === 'fish' && !fishAt(i).court && ready(i)), kinds = [...new Set(ok.map(i => stock(i.kind)))].filter(k => BOTH.has(k) ? ok.filter(i => i.kind === k).length > 1 : ok.some(i => stock(i.kind) === k && i.sex) && ok.some(i => stock(i.kind) === k && !i.sex));
    if (!kinds.length) return; const both = ok.filter(i => BOTH.has(i.kind)); if (both.length > 1 && Math.random() < 1 / kinds.length) return court(both[0], both[1 + Math.floor(Math.random() * (both.length - 1))]);
    const k = kinds[Math.floor(Math.random() * kinds.length)], one = s_ => { const l = ok.filter(i => stock(i.kind) === k && !!i.sex === s_); return l[Math.floor(Math.random() * l.length)]; }; if (BOTH.has(k)) return; court(one(true), one(false));
  }
  // Only a pair that has really laid shows eggs. Each one leaves her, drifts to its place between the leaves and sticks there; practice shows none (owner: eggs fell and disappeared).
  const places = new Map(), stuck = (e, k) => { const i = here().find(o => o.id === e.on), at = `${e.id}/${k}/${W}/${i && part(i).toFixed(2)}/${i?.x}/${i?.y}/${i && FLOATS.has(i.kind) ? t : 0}`; if (!places.has(at)) { if (places.size > 400) places.clear(); places.set(at, spot_(e, k)); } return places.get(at); };
  const spot_ = (e, k) => { const p = nest(e), a = mix(k * 13 + e.id * 7), b = mix(k * 29 + e.id * 3); const x = p.x + (a - .5) * 2 * (p.w ?? 16), y = p.y + (b - .5) * 2 * (p.h ?? 5) + (p.w ? 0 : 5), i = here().find(o => o.id === e.on); if (!i) return [x, y];
    // the nearest dot of the plant itself, so no egg hangs in the water beside it
    const o = box(i), s = shapeOf(i); let best = null, d = 1e9; for (let v = 1; v < s.h - 2; v++) for (let u = 1; u < s.w - 1; u++) { const c_ = s.d[v * s.w + u]; if (!c_ || c_ === 3 || !s.d[v * s.w + u + 1]) continue; const q = (o.x + u - x) ** 2 + (o.y + v - y) ** 2; if (q < d) { d = q; best = [o.x + u, o.y + v]; } } return best ?? [x, y]; };
  const laying = (c_, f) => { const e = c_.all.clutch, s = c_.all; if (e && t !== s.dropped && t % 5 === 0 && s.placed < e.n) { s.dropped = t; const [x, y] = stuck(e, s.placed++); bits.push({ is: 'egg', own: true, still: true, x: f.x - f.dir * 6, y: f.y + 4, to: [x, y], until: t + 9 }); } };
  function courting(i, f, art, toward, low) {
    const c_ = f.court, e = fishAt(c_.o), her = c_.her, { site, side: s_ } = c_, k = t - c_.t0, last = c_.until - t < 75, w = art.w, shiver = () => { f.x += Math.sin(t * 2.1) * 1.2; f.beat += .7; };
    if (c_.form === 'dance') {
      if (her) { f.doing = last ? 'letting a male come close' : 'watching a male dance for her'; toward(site.x + Math.sin(k / 45) * 55, site.y, 1.1); }
      else if (last) { f.doing = 'swimming close beside a female'; toward(e.x - e.dir * w * .3, e.y + 5, 4.5); f.face = e.dir; }
      else { f.doing = 'dancing in front of a female'; toward(e.x + e.dir * (shapeOf(c_.o).w * .5 + w * .5), e.y + Math.sin(k / 3) * 6, 4.5); f.face = -e.dir; shiver(); }
    } else if (c_.form === 'chase') {
      if (her && !last) { if (k % 24 === 0 || !c_.goal) c_.goal = { x: site.x + (Math.random() - .5) * 240, y: site.y + (Math.random() - .5) * 90 }; f.doing = 'leading a male through the plants'; toward(c_.goal.x, c_.goal.y, 4.4); }
      else if (i.kind === 'harlequin') { f.roll = true; f.doing = 'upside down under a leaf, side by side'; toward(site.x + (her ? -3 : 3), site.y + (her ? 0 : 5), 3.6); f.face = s_; shiver(); }
      else if (her) { f.doing = c_.real ? 'scattering eggs between the leaves' : 'trying out a place for eggs'; toward(site.x, site.y, 3.6); shiver(); laying(c_, f); }
      else if (last) { f.doing = 'quivering beside a female'; toward(site.x + 4, site.y + art.h * .4, 4); f.face = e.dir; shiver(); }
      else { f.doing = FISH[i.kind].family === 'goldfish' ? 'chasing a female and nudging her belly' : 'chasing a female'; toward(e.x - e.dir * w * .5, e.y + art.h * .25, 5); }
    } else if (c_.form === 'tee') { // she drinks at his side, then sticks her eggs on the glass
      if (!her) { f.doing = last ? 'resting after the T position' : 'holding still in the T position'; toward(site.x, low, 1.8); if (Math.abs(site.x - f.x) < 8) { f.face = -s_; if (!last) f.x += Math.sin(t * 2.1) * .5; } }
      else if (!last) { f.doing = 'nudging the side of a male'; toward(e.x + s_ * w * .62, low, 3); f.face = -s_; if (Math.abs(e.x + s_ * w * .62 - f.x) < 8) shiver(); }
      else { f.doing = c_.real ? 'sticking her eggs on the glass' : 'trying out a place on the glass'; toward(site.x + s_ * 80, TOP + (SAND - TOP) * .45, 3.4); if (c_.real && t % 8 === 0 && k > 180) bits.push({ is: 'egg', x: f.x + f.dir * w * .3, y: f.y, vx: 0, still: true, until: t + 90 }); }
    } else if (c_.form === 'embrace') under(i, f, e, art, toward, low);
    else if (c_.form === 'passes') {
      f.doing = k < 90 || !c_.real ? 'cleaning a place for eggs' : her ? 'laying a row of eggs' : 'following her over the eggs'; toward(site.x + Math.cos(k / 17 + (her ? 0 : Math.PI)) * w * .6, site.y - (her ? 0 : art.h * .12), 2.8); if (k < 90) { f.x += Math.sin(t / 1.6) * .9; } else if (k % 34 < 12) shiver();
    } else if (c_.form === 'door') {
      if (her) { f.doing = 'nudging a male to let her in'; toward(e.x + s_ * w * .8 + Math.sin(t / 2.4) * 3, e.y + 2, 1.8); f.face = -s_; } else { f.doing = 'fanning at the door of his cave'; toward(site.x, Math.min(low, site.y + 10), 1.6); f.face = s_; f.beat += .3; }
    } else { const a_ = k / 7 + (her ? Math.PI : 0); f.doing = 'winding around each other'; toward(site.x + Math.cos(a_) * w * .22, Math.max(TOP + 20, Math.min(low, site.y + 24)) + Math.sin(a_) * 12, 3.6); if (last && her) laying(c_, f); }
    if (k % 34 === 17 && !her && !(c_.form === 'embrace' && ['catch', 'store', 'off'].includes(c_.all.is))) heart(f);
  }
  // Under the bubble nest: he dances and leads her there, they circle, he wraps around her, the eggs sink, he catches them with his mouth and blows them into the bubbles, again and again. At the end he sends her away
  // (animaldiversity.org on Betta splendens; fishkeeper.co.uk on honey gouramis). Without real eggs it stays at the dance.
  function under(i, f, e, art, toward, low) {
    const c_ = f.court, S = c_.all, her = c_.her, w = art.w, q = t - S.at, { x, y } = c_.site, y0 = y + art.h * .5 + 10, s_ = c_.side, next = is => { if (!her) { S.is = is; S.at = t; } }, mouth = toward.mouth();
    if (S.is === 'lure') {
      if (her) { f.doing = q < 60 ? 'watching a male dance' : 'following him to his nest'; if (q < 60) toward(f.x + Math.sin(t / 20) * 6, Math.min(low, Math.max(y0 + 20, f.y)), .8); else toward(x - s_ * w * .8, y0 + 16, 2.2); }
      else if (q < 60) { f.show = 5; f.doing = 'dancing with spread fins for a female'; toward(e.x + e.dir * (w * .9 + Math.sin(q / 5) * 8), e.y + Math.sin(q / 4) * 7, 4); f.face = -e.dir; f.beat += .6; }
      else { f.show = 5; f.doing = 'leading her to his bubble nest'; toward(x + Math.sin(q / 6) * 8, y0, 3); if (q > 125) next('circle'); }
    } else if (S.is === 'circle') {
      const a_ = q / 8 + (her ? Math.PI : 0); f.doing = 'circling under the bubble nest'; toward(x + Math.cos(a_) * w * .5, y0 + 6 + Math.sin(a_) * 9, 3.4); if (q > (S.real ? 44 : 130)) next(S.real ? 'hug' : 'off');
    } else if (S.is === 'hug') {
      f.doing = her ? 'in the embrace of a male' : 'wrapped around a female'; toward(x + (her ? -3 : 3), y0 + 4 + q * .4, 3); f.face = her ? 1 : -1; f.beat -= .25;
      if (!her && q === 30) for (let k = 0; k < 5; k++) { const b = { is: 'egg', own: true, x: e.x + k * 5 - 10, y: e.y + 7 + k % 2 * 4, vx: (k - 2) * .4, foot: foot(e.x, 4), until: t + 400 }; bits.push(b); S.eggs.push(b); }
      if (q > 42) next('catch');
    } else if (S.is === 'catch') {
      if (her) { f.doing = 'resting after the embrace'; toward(x - s_ * w * 1.35, y0 + 6, 3); f.beat -= .2; }
      else {
        S.eggs = S.eggs.filter(b => b.until > t); const b = S.eggs.reduce((p, o) => !p || o.y > p.y ? o : p, null); f.doing = 'catching the sinking eggs in his mouth';
        if (q < 16) { f.face = Math.sign(e.x - f.x) || 1; toward(f.x, f.y, .5); } else if (b) { toward.reach(b.x, b.y, .2, 3.6); if (Math.hypot(mouth[0] - b.x, mouth[1] - b.y) < 8 || q > 190) { b.until = 0; S.mouth++; } } else next('store');
      }
    } else if (S.is === 'store') {
      if (her) { f.doing = 'getting ready for the next embrace'; toward(x - s_ * w * 1.35, y0 + 12, 1.4); }
      else { f.doing = 'blowing the eggs into his bubble nest'; const d = toward.reach(x - s_ * 5, y + 3, -.42, 3.4, s_); if (d < 6 && q > 14 || q > 80) { S.placed += S.mouth; S.mouth = 0; for (let k = 0; k < 5; k++) bits.push({ is: 'foam', x: x + Math.random() * 20 - 10, y: y + Math.random() * 6, until: t + 12 }); S.round++; next(S.round < 4 ? 'circle' : 'off'); } }
    } else if (S.real) {
      if (her) { f.doing = 'leaving the nest to him'; toward(x < W / 2 ? W - w : w, low, 2.6); } else { f.show = 5; f.doing = q < 45 ? 'driving the female away from the eggs' : 'going back to his nest'; q < 45 ? toward(e.x, e.y, 2.4) : toward(x, y0, 2.6); if (q > 80) S.done = true; }
    } else { f.doing = her ? 'swimming off, not ready yet' : 'going back to his bubble nest'; toward(her ? (x < W / 2 ? W - w : w) : x, her ? low : y0, 1.6); if (!her && q > 50) S.done = true; }
    if (S.mouth && !her) bits.push({ is: 'egg', own: true, still: true, x: mouth[0] - 1, y: mouth[1], until: t + 1 });
    if (S.done) { f.court = null; e.court = null; }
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
    const keen = (BOLD[mood] ?? 1) * (i.sex ? .4 : 1), male = !i.sex && near(f, rivals.filter(r => r !== i && isBetta(r.kind) && !r.sex && !baby(r) && !fishAt(r).court && !(fishAt(r).flee > 0)), 230);
    if (male) return Math.random() < .1 * keen / (1 + Math.min(4, f.met?.[male.id] ?? 0) * .2) ? { o: male, male: true } : null;
    const o = near(f, rivals.filter(r => r !== i && !baby(r) && !fishAt(r).court), 130);
    if (o && Math.random() < .03 * keen / (1 + (f.met?.[o.id] ?? 0) * .35)) return { o };
    const wall = f.x < side + W * .16 ? -1 : f.x > W - side - W * .16 ? 1 : 0;
    return wall && Math.random() < .004 * keen ? { wall } : null;
  }
  function display(i, f, art, toward, mood) {
    const d = f.flare, k = t - d.from, e = d.o ? fishAt(d.o) : { x: d.wall < 0 ? -10 : W + 10, y: f.y }, who = d.o ? a(d.o) : 'its own reflection', s_ = d.s ??= Math.sign(f.x - e.x) || 1, rival = isBetta(d.o?.kind);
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
  // Picks one of the gestures of its kind that fits right now, and tells the other one if it takes two.
  function gesture(i, f, art, mates, all, large, rocks, side) {
    const list = GESTURES[i.kind], is = list[Math.floor(Math.random() * list.length)], free = o => { const e = fishAt(o); return !baby(o) && !o.guest && !e.court && !e.deed && !e.act && !e.kiss && !e.flare && !e.build && !e.cave && !(e.flee > 0); }, pals = mates.filter(free), pal = near(f, pals, 320), base = { is, t0: t, way: f.dir, goal: f.x, y: f.y, until: t + 130 + Math.random() * 60 };
    const two = (o, more = {}) => { if (!o) return false; const e = fishAt(o), s_ = f.x < e.x ? -1 : 1, mid = { x: Math.min(W - art.w * 1.2, Math.max(art.w * 1.2, (f.x + e.x) / 2)), y: (f.y + e.y) / 2, win: Math.random() < .5 ? i.id : o.id, ...more }; f.deed = { ...base, o, s: s_, mid }; e.deed = { ...base, o: i, s: -s_, mid, way: e.dir }; return true; }, one = more => { f.deed = { ...base, ...more }; return true; };
    const male = near(f, pals.filter(o => !o.sex), 320), female = near(f, pals.filter(o => o.sex), 320);
    if (is === 'sigmoid') { const o = !i.sex && near(f, all.filter(o => o.sex && o !== i && FISH[o.kind].family === 'guppy' && !baby(o)), 260); return o ? one({ o, until: t + 90 }) : false; }
    if (is === 'inspect') { const o = near(f, large.filter(o => FISH[o.kind].family !== 'goldfish'), 330); return o ? one({ o, until: t + 150 }) : false; }
    if (is === 'headdown' || is === 'wag') return !i.sex && female ? one({ o: female, until: t + 130 }) : false;
    if (is === 'leap') return f.y < TOP + (SAND - TOP) * .45 && !here().some(o => FLOATS.has(o.kind) && Math.abs(o.x * W - f.x) < box(o).w / 2 + 70) ? one({ goal: Math.min(W - 90, Math.max(90, f.x + f.dir * 30)), way: f.x > W - 170 ? -1 : f.x < 170 ? 1 : f.dir, until: t + 150 }) : false;
    if (is === 'aim') { const p = rocks.filter(o => o.group === 'plant'), o = p[Math.floor(Math.random() * p.length)]; return o ? one({ o, s: Math.random() < .5 ? -1 : 1, up: .15 + Math.random() * .4, until: t + 170 }) : false; }
    if (is === 'scan') { const o = Math.random() < .5 && near(f, all.filter(o => o !== i && free(o) && FISH[o.kind].room > 3), 400) || rocks[Math.floor(Math.random() * rocks.length)]; return o ? one({ o, until: t + 240 }) : false; }
    if (is === 'sail') return !i.sex && pal ? one({ o: pal, until: t + 100 }) : false;
    if (['spar', 'quarrel', 'jaw'].includes(is)) return is === 'spar' ? !i.sex && two(male) : two(pal);
    if (['shimmy', 'bow', 'pair'].includes(is)) return two(pals.length ? near(f, pals.filter(o => o.sex !== i.sex), 500) ?? pal : null);
    if (is === 'belly') return i.sex && male ? one({ o: male, until: t + 100 }) : false;
    if (is === 'feel') { const o = near(f, all.filter(o => o !== i && !o.guest && !crawls(o)), 160), p = rocks.filter(o => o.group === 'plant'); return o ? one({ o, until: t + 80 }) : p.length ? one({ o: p[Math.floor(Math.random() * p.length)], until: t + 130 }) : false; }
    if (is === 'shoot') { const x = Math.min(W - 60, Math.max(60, f.x + (Math.random() - .5) * 200)); bits.push({ is: 'fly', x, y: TOP - 13, x0: x, until: t + 150 }); return one({ goal: x, fly: bits.at(-1), until: t + 150 }); }
    if (is === 'race' || is === 'glassdance') { const all_ = [i, ...pals].slice(0, 6), edge = f.x < W / 2 ? side + 6 : W - side - 6; if (all_.length < 2 || Math.random() > 1.6 / (mates.length + 1)) return false; all_.forEach((o, n) => { fishAt(o).deed = { ...base, n, edge, until: t + 170 }; }); return true; }
    if (is === 'findig') return mates.some(baby) ? one({}) : false;
    if (is === 'redo') { const p = rocks.filter(o => o.group === 'plant' || box(o).h < 40); return p.length ? one({ o: p[Math.floor(Math.random() * p.length)], until: t + 190 }) : false; }
    if (is === 'trail') return pal ? one({ o: pal, until: t + 170 }) : false;
    if (is === 'cavefan') { const p = rocks.filter(o => ['arch', 'pot', 'coco', 'log', 'hollow'].includes(o.kind)); return !i.sex && !(i.kind === 'bumble' && !female) && p.length ? one({ o: p[Math.floor(Math.random() * p.length)], until: t + 320 }) : false; }
    if (is === 'sweep') { const o = near(f, all.filter(o => o !== i && ['pleco', 'cory', 'loach'].includes(FISH[o.kind].family)), 80); return o && !f.up ? one({ o, until: t + 60 }) : false; }
    if (is === 'sulk') return one({ until: t + 200 });
    return is === 'beg' ? one({ goal: W * (.3 + Math.random() * .4), until: t + 170 }) : false;
  }
  // Encounters between kinds (owner: they ignored each other). Small fish follow one that digs and snap up what it stirs up, as tetras do behind wild corydoras (cajapio.ufma.br, Bol. Lab. Hidrobiol. 28; Sabino et al. 2017, publish.csiro.au/MF/MF15294);
  // cichlids hold a corner and shoo others out (practicalfishkeeping.co.uk); kissing gouramis nibble at the side of large calm fish (keepers' knowledge). Touching noses, swimming along and playing tag are the game's own, to make a mixed tank feel alive.
  const MEETS = new Set(['greet', 'along', 'tag', 'crumbs', 'shoo', 'peck', 'sniff']), TERRITORY = new Set(['bumble', 'paro', 'convict', 'krib', 'ram', 'yellowlab', 'dwarfg', 'oscar']), CALM = new Set(['angel', 'discus', 'goldfish', 'fantail', 'oranda', 'pleco', 'pearl']);
  const digs = o => { const e = fishAt(o); return e.touch && e.gap < 14 && (e.deed?.is === 'sift' || e.act && habitOf(o) === 'dig'); };
  function meet(i, f, art, mates, all, mood, way, bottom) {
    const s = FISH[i.kind], free = o => { const e = fishAt(o); return !baby(o) && !e.court && !e.deed && !e.act && !e.kiss && !e.flare && !e.build && !e.home && !e.up && !e.cave && !(e.flee > 0) && !e.gulp; }, others = all.filter(o => o !== i && stock(o.kind) !== stock(i.kind) && !o.guest && !crawls(o)), base = { t0: t, way: f.dir, goal: f.x, y: f.y };
    if (all.filter(o => MEETS.has(fishAt(o).deed?.is)).length > 3 + all.length / 12) return false;
    const say = o => { if (t - lastAct > 480) { lastAct = t; cue('act', { pair: [i.id, o.id] }, '!', 34); } return true; };
    if (s.family === 'loach' && t > (f.fed ?? 0)) { const o = near(f, all.filter(o => isSnail(o.kind) && !(fishAt(o).shut > t) && fishAt(o).at === 'floor'), 260); if (o) { f.fed = t + 700 + Math.random() * 900; f.deed = { ...base, is: 'sniff', o, until: t + 130 }; return say(o); } }
    const digger = s.room <= 6 && (way === 'school' || way === 'play') && t > (f.full ?? 0) && near(f, others.filter(digs), 280);
    if (digger) { [i, ...mates.filter(o => free(o) && Math.hypot(fishAt(o).x - f.x, fishAt(o).y - f.y) < 120)].slice(0, 4).forEach((o, n) => { const q = fishAt(o); q.full = t + 900 + Math.random() * 900; q.deed = { ...base, is: 'crumbs', o: digger, n, until: t + 170 }; }); return say(digger); }
    if (TERRITORY.has(i.kind) && t > (f.mad ?? 0)) { const o = near(f, others.filter(o => free(o) && (i.kind === 'bumble' || FISH[o.kind].room <= s.room * 1.6)), i.kind === 'bumble' ? 46 : 80); if (o) { f.mad = t + 500 + Math.random() * 500; const e = fishAt(o); f.deed = { ...base, is: 'shoo', o, until: t + 70 }; e.flee = 24; e.from = f.x; e.why = `leaving the corner of ${a(i)}`; return say(o); } }
    if (i.kind === 'kisser') { const o = near(f, others.filter(o => CALM.has(o.kind) && free(o)), 300); if (o) { f.deed = { ...base, is: 'peck', o, n: 0, until: t + 210 }; return say(o); } }
    if (way === 'school' && Math.random() < .7) return false;
    const eats = (p, q) => ['angel', 'oscar', 'ghost'].includes(p.kind) && FISH[q.kind].room <= 3, o = near(f, others.filter(o => free(o) && !eats(o, i) && !eats(i, o) && wayOf(o) !== 'cling' && !(isBetta(i.kind) && LONG.has(o.kind)) && !(isBetta(o.kind) && LONG.has(i.kind)) && LOWLY.has(way) === LOWLY.has(wayOf(o))), 240); if (!o) return false;
    const e = fishAt(o), quick = p => ['school', 'play'].includes(wayOf(p)), roll = Math.random();
    if (quick(i) && quick(o) && roll < (mood === 'playful' ? .6 : .22)) { const mid = {}; f.deed = { ...base, is: 'tag', o, s: 1, mid, until: t + 200 }; e.deed = { ...base, is: 'tag', o: i, s: -1, mid, until: t + 200 }; return say(o); }
    if (roll < .5) { f.deed = { ...base, is: 'along', o, s: Math.random() < .5 ? -1 : 1, until: t + 190 }; return say(o); }
    const s_ = f.x < e.x ? -1 : 1, mid = { x: Math.min(W - art.w * 1.2, Math.max(art.w * 1.2, (f.x + e.x) / 2)), y: LOWLY.has(way) ? null : (f.y + e.y) / 2 }; f.deed = { ...base, is: 'greet', o, s: s_, mid, until: t + 130 }; e.deed = { ...base, is: 'greet', o: i, s: -s_, mid, until: t + 130 }; return say(o);
  }
  // Where and how each kind sleeps, with open eyes. Zebrafish float, level or with the head slightly up (Wikipedia, Sleep in fish); goldfish hover upright near the bottom (petmd.com); neons drift among plants, some nose down (fishtankworld.com; keepers on fishlore.com);
  // bettas rest on a broad leaf; most others sleep where they normally swim. Loaches, plecos and shrimp are awake at night.
  function bed(i, f, art, s, way, mates, top, bottom, side) {
    const n = Math.max(0, mates.concat(i).sort((a_, b) => a_.id - b.id).indexOf(i)), k = mix(Math.abs(i.id) * 23), fits = x => Math.min(W - side - 4, Math.max(side + 4, x)), plants = here().filter(o => o.group === 'plant' && !FLOATS.has(o.kind)), roof = here().filter(o => FLOATS.has(o.kind)), pick = l => l[Math.floor(mix(i.kind.length * 31 + i.kind.charCodeAt(0) * 7 + tank.at) * l.length)];
    const dir = mix(i.kind.length * 5 + i.kind.charCodeAt(1)) > .5 ? 1 : -1, home = (x, y, ang, doing, d = dir) => ({ x: fits(x), y: Math.min(bottom, Math.max(top + 4, y)), floor: y >= bottom, ang, doing, dir: d });
    if (way === 'school') { const bush = pick(plants), x = bush ? bush.x * W : W / 2, row = n % 3, danio = s.family === 'danio', y = top + (bottom - top) * (s.zone === 'top' ? .3 : .66); return home(x + (Math.floor(n / 3) - mates.length / 6) * art.w * 1.12 + row * art.w * .4 + k * 8, y + (row - 1) * art.h * 1.35 + k * 8, danio ? -.14 : NEON.has(i.kind) ? .34 : .16, i.kind === 'pencil' ? 'asleep at a slant, in its striped night dress' : danio ? 'asleep, floating with its head a little up' : 'asleep, drifting with its nose down'); }
    if (way === 'low') return home(W * (.2 + mix(i.kind.charCodeAt(0) * 3 + tank.at) * .6) + (n - mates.length / 2) * art.w * .72, bottom, 0, mates.length ? 'asleep in a pile with its friends' : 'asleep on the sand', n % 3 ? dir : -dir);
    if (s.zone === 'film') return home(W * (.12 + .76 * k), top + 6 + k * 8, 0, 'asleep right under the surface', k > .5 ? 1 : -1);
    if (isBetta(i.kind)) { const leaf = plants.filter(o => ['anubias', 'sword', 'jungle', 'tiger', 'crypt'].includes(o.kind)), o = leaf[n]; if (o) { const x = o.x * W + (k - .5) * box(o).w * .3; return { ...home(x, 0, .1, `asleep on a leaf of the ${lower(spec(o).name)}`, k > .5 ? 1 : -1), y: (ground(x, o) ?? bottom) - art.h * .3, floor: false, leaf: true }; } if (roof.length && n < leaf.length + roof.length) { const q = roof[n - leaf.length]; return home(q.x * W, top + 8, -.1, `asleep under the ${lower(spec(q).name)}`, k > .5 ? 1 : -1); } }
    if (s.family === 'gourami' && roof.length) { const o = roof[n % roof.length]; return home(o.x * W + (k - .5) * 60, top + 16 + k * 16, -.08, `asleep under the ${lower(spec(o).name)}`, k > .5 ? 1 : -1); }
    if (s.family === 'goldfish') return home(W * (.2 + .6 * k), bottom - 14 - k * 16, .12, 'asleep, hovering near the bottom', k > .5 ? 1 : -1);
    if (way === 'play') return home(W * (.12 + .76 * k), top + (bottom - top) * (.12 + mix(Math.abs(i.id) * 41) * .4), .08, 'asleep among the plants', k > .5 ? 1 : -1);
    if (art.h > art.w * .75) return home(W * (.2 + .6 * mix(i.kind.charCodeAt(0) * 9 + tank.at)) + (n - mates.length / 2) * art.w * 1.15, top + (bottom - top) * .55, .1, 'asleep, hanging still in the water');
    const cave = here().find(o => ['arch', 'pot', 'coco', 'log', 'hollow'].includes(o.kind)); if (cave && ['krib', 'convict', 'yellowlab'].includes(i.kind)) return home(cave.x * W + (n - mates.length / 2) * art.w * 1.05, bottom, .05, `asleep by the ${lower(spec(cave).name)}`);
    return home(W * (.15 + .7 * k), bottom, .05, 'asleep on the bottom', k > .5 ? 1 : -1);
  }
  // Naps by day and under the lamp: out of the light under floating plants, or tucked in behind a plant. In bright tanks goldfish look for darker spots among plants (petmd.com), and keepers see tetras
  // float behind plants and gouramis lie down under broad leaves by day (fishlore.com). A school naps together. At any time about one animal in fifteen naps, and one in ten under the evening lamp.
  function nook(f, art, way, s, top, bottom) {
    const low = LOWLY.has(way), all = [];
    for (const o of here()) {
      if (o.group !== 'plant' || part(o) < .5 || Math.abs(o.x * W - f.x) > 460) continue; const b = box(o), it = `the ${lower(spec(o).name)}`;
      if (FLOATS.has(o.kind)) { if (!low) for (let k = 0; k < 3; k++) { const x = Math.min(W - 1, Math.max(0, Math.round(b.x + b.w * (.2 + Math.random() * .6)))), y = Math.round(top + art.h * .3 + 6 + Math.random() * 34); all.push({ x, y, n: (1 + (gloom?.[y * W + x] ?? 20) / 12) * (s.zone === 'top' ? 2 : 1), doing: `napping in the shade of ${it}` }); } }
      else if (b.h > art.h * 1.25 && b.w > art.w * .55) all.push({ x: b.x + b.w * (.3 + Math.random() * .4), y: low ? bottom : b.y + b.h * (.35 + Math.random() * .4), n: s.zone === 'top' ? 1.5 : 4, behind: true, doing: `napping behind ${it}`, front: `napping beside ${it}` });
    }
    let n = Math.random() * all.reduce((q, o) => q + o.n, 0); return all.find(o => (n -= o.n) <= 0);
  }
  // Nothing pops from in front of a plant to behind it: a fish only changes sides where no plant or stone is in its way.
  const SPOTS = [-.36, -.18, 0, .18, .36].flatMap(x => [-.22, 0, .22].map(y => [x, y]));
  function clearOf(f, art) {
    let hits = 0; const near_ = here().filter(o => { if (o.group === 'fish' || FLOATS.has(o.kind)) return false; const b = box(o); return Math.abs(b.x + b.w / 2 - f.x) < (b.w + art.w) / 2 && Math.abs(b.y + b.h / 2 - f.y) < (b.h + art.h) / 2; });
    for (const o of near_) { const s = shapeOf(o), b = box(o); for (const [x, y] of SPOTS) { const u = Math.round(f.x + x * art.w - b.x), v = Math.round(f.y + y * art.h - b.y); if (u >= 0 && v >= 0 && u < s.w && v < s.h && s.d[v * s.w + u] > 3 && ++hits > 1) return false; } }
    return true;
  }
  function act_(i, f, art, toward, top, bottom, side, k) {
    const d = f.deed, { is, o, mid, s: s_ } = d, thing = o && o.group !== 'fish', e = o && !thing ? fishAt(o) : null, who = o ? thing ? `the ${lower(spec(o).name)}` : a(o) : '', left = d.until - t, w = art.w, shake = v => { f.x += Math.sin(t * 2.1) * v; f.beat += .6; }, reach = e ? (w + shapeOf(o).w) * .5 : 0;
    if (mid && e.deed?.o !== i) { f.deed = null; return; } // the other one was called away
    if (is === 'sigmoid') { f.show = 5; f.doing = `bending into an S and quivering for ${who}`; toward(e.x + e.dir * reach * .8, e.y + Math.sin(k / 4) * 5, 4.4); f.face = -e.dir; shake(1.3); }
    else if (is === 'headdown') { f.show = 5; f.doing = `almost standing on his head for ${who}, with every fin spread`; const d_ = toward(e.x + e.dir * (reach * .5 + 9), Math.min(bottom - w * .3, e.y - 4 + Math.sin(k / 9) * 3), 2.4); f.face = -e.dir; if (d_ < 30) f.nose = 1.15 + Math.sin(k / 7) * .12; f.beat += .3; }
    else if (is === 'wag') { f.show = 5; f.doing = `wagging his tail at ${who}`; toward(e.x + e.dir * reach * .95, e.y, 2.6); f.face = -e.dir; if (Math.abs(e.x - f.x) < reach * 1.3) shake(k % 30 < 20 ? 1.4 : .2); }
    else if (is === 'leap') { // up to speed, out into the air in an arc, and back with a splash
      const surf = TOP + dip + 1, dir = d.way; f.touch = true; f.face = dir;
      if (!d.off) { f.doing = 'getting ready to leap'; f.nose = -.6; f.gait = 2; if (toward(d.goal, surf + art.h * .5 + 5, 4.6) < 7 || k > 90) { d.off = t; bits.push({ is: 'ring', x: f.x, y: surf, until: t + 14 }); } }
      else { const q = (t - d.off) / 15; f.doing = 'leaping out of the water'; f.leap = true; f.vx = dir * 4; f.vy = 0; f.x += dir * .6; f.y = Math.max(f.y - 5, Math.min(f.y + 5, surf + art.h * .5 - Math.sin(Math.PI * Math.min(1, q)) * (TOP - 6) * .95)); f.nose = -.75 + 1.5 * Math.min(1, q); if (q >= 1) { bits.push({ is: 'ring', x: f.x, y: surf, until: t + 14 }); for (const v of [-1.4, -.5, .6, 1.5]) bits.push({ is: 'jet', x: f.x + v * 4, y: surf, vx: v, vy: -2.2 - Math.random(), until: t + 12 }); f.deed = null; } }
    }
    else if (is === 'aim') { const b = box(o), p = edge(o, s_, b.y + b.h * d.up); f.doing = k % 60 < 42 ? `aiming at something tiny on ${who}` : 'picking it off'; toward.reach(p[0] + s_ * (k % 60 < 42 ? 7 : 0), p[1], -.3, 2.2, -s_); }
    else if (is === 'scan') { const b = thing ? box(o) : { x: e.x - shapeOf(o).w / 2, y: e.y - shapeOf(o).h / 2, w: shapeOf(o).w, h: shapeOf(o).h }, dir = d.way || 1, q = Math.min(1, k / 170), from = b.x + b.w / 2 + dir * (b.w / 2 + w * .7); f.doing = `gliding backward past ${who}, feeling it with electricity`; toward(from - dir * q * (b.w + w * .8), Math.min(bottom, Math.max(top, b.y + b.h * .35)), 2.3); f.face = dir; f.back = true; }
    else if (is === 'sniff') { f.doing = `nosing at the shell of ${who}`; if (toward.reach(e.x + (f.x < e.x ? -4 : 4), e.y, .3, 2.6, f.x < e.x ? 1 : -1) < 12 && !(e.shut > t)) { e.shut = t + 90; e.why = a(i); } }
    else if (is === 'greet') {
      if (left > 30) { const d_ = toward(mid.x + s_ * (w * .5 + (k < 45 ? 7 : 1)), Math.min(bottom, mid.y ?? bottom) + Math.sin(k / 6) * 1.2, 2.8); f.face = -s_; f.doing = d_ < 10 && k > 40 ? `touching noses with ${who}` : `swimming up to ${who} to say hello`; }
      else { f.doing = `swimming on after meeting ${who}`; f.face = s_; toward(f.x + s_ * 70, f.y - 5, 2.2); }
    }
    else if (is === 'along') { const size_ = shapeOf(o), lowly = LOWLY.has(wayOf(o)); f.doing = `swimming along with ${who}`; toward(e.x - e.dir * (lowly ? reach : w * .2), lowly ? bottom : e.y + s_ * (art.h + size_.h) * .42, 3.4); if (Math.abs(e.x - f.x) < reach * 1.4) f.face = e.dir; }
    else if (is === 'tag') {
      const mine = (Math.floor(k / 48) % 2 ? -1 : 1) === s_; f.doing = `${mine ? 'chasing' : 'running from'} ${who} in a game of tag`; f.gait = 1.9;
      if (mine) toward(e.x - e.dir * reach * .8, e.y, 4.3); else { if (mid.x === undefined || t > mid.new || Math.hypot(mid.x - f.x, mid.y - f.y) < 24) { mid.x = Math.min(W - 50, Math.max(50, f.x + (f.x < e.x ? -1 : 1) * (70 + Math.random() * 130))); if (f.x < 90 || f.x > W - 90) mid.x = W / 2; mid.y = top + Math.random() * (bottom - top) * .85; mid.new = t + 40; } toward(mid.x, mid.y, 4.7); }
    }
    else if (is === 'crumbs') { if (!digs(o) && (d.lost = (d.lost ?? 0) + 1) > 25) { f.deed = null; return; } const b = shapeOf(o), n = d.n; f.doing = `snapping up what ${who} stirs up`; toward.reach(e.x + e.dir * (b.w * .5 + 6 + n * 7), Math.min(foot(e.x, 4) - 2, e.y + b.h * .3) - (n % 2) * 9 - Math.max(0, Math.sin(k / 5 + n)) * 5, .35, 3.4, -e.dir); }
    else if (is === 'shoo') { if (k < 26) { f.show = 5; f.doing = `shooing ${who} out of its corner`; toward(e.x, e.y, 3.7); } else { f.doing = 'back in its own corner'; toward(d.goal, d.y, 2); } }
    else if (is === 'peck') { f.doing = `nibbling at the side of ${who}`; if (toward.reach(e.x - e.dir * shapeOf(o).w * .1, e.y + 2 + Math.sin(k / 3) * 2, .05, 3) < 9 && ++d.n > 50) { f.deed = null; e.flee = 14; e.from = f.x; e.why = `shaking off ${a(i)}`; } }
    else if (is === 'inspect') { // closer, stop, closer, and off again
      const go_ = k % 40 < 16; if (left > 26) { f.doing = `inching closer to ${who} for a good look`; f.face = Math.sign(e.x - f.x) || 1; if (go_) toward(e.x - f.face * (reach + 14), e.y, 1.7); } else { f.doing = `darting back after a good look at ${who}`; f.face = Math.sign(f.x - e.x) || 1; toward(f.x + f.face * 90, f.y + 10, 5); }
    }
    else if (is === 'sail') { f.show = 5; f.doing = `raising his big back fin at ${who}`; toward(e.x + e.dir * reach * .75, e.y - 6, 3.2); f.face = Math.floor(k / 34) % 2 ? e.dir : -e.dir; shake(.6); }
    else if (is === 'spar' || is === 'quarrel') { // side by side, turning around each other, until one gives way
      if (left > 24) { f.show = 5; f.doing = is === 'spar' ? `sizing up ${who} with spread fins` : `squabbling with ${who} and clicking loudly`; const q = k / 11 + (s_ > 0 ? 0 : Math.PI); toward(mid.x + Math.cos(q) * w * .55, Math.min(bottom, mid.y + Math.sin(q) * art.h * .8), 3.2); f.face = Math.sin(q) > 0 ? -1 : 1; f.beat += .5; if (is === 'quarrel' && k % 9 === 0) bits.push({ is: 'click', x: f.x + f.dir * w * .5, y: f.y - 4, until: t + 4 }); }
      else if (mid.win === i.id) f.doing = `chasing off ${who}`, toward(e.x, e.y, 2.8); else { f.doing = `giving way to ${who}`; f.face = s_; toward(f.x + s_ * 80, f.y, 4); }
    }
    else if (is === 'jaw') { const touch = k > 24, push = touch ? Math.sin(k / 8) * 5 : 0; if (left > 20) { f.show = 5; f.doing = `${touch ? 'locking jaws with' : 'facing'} ${who}${touch ? ' to settle who is the boss' : ''}`; toward(mid.x + s_ * (w * .5 - 4) + push, mid.y, 3); f.face = -s_; f.beat += .3; } else if (mid.win !== i.id) { f.doing = `backing off from ${who}`; f.face = s_; toward(f.x + s_ * 90, f.y + 12, 3.4); } else f.doing = 'standing its ground'; }
    else if (is === 'shimmy') { f.show = 5; f.doing = `shimmying at ${who}`; toward(mid.x + s_ * w * .62, mid.y, 2.4); f.face = -s_; if (k > 20) shake(1); }
    else if (is === 'bow') { f.show = 5; const bow = Math.sin(k / 9 + (s_ > 0 ? 0 : Math.PI)); f.doing = `bowing to ${who}`; toward(mid.x + s_ * w * .66, mid.y + (k > 20 ? bow * 11 : 0), 2.6); f.face = -s_; }
    else if (is === 'pair') { const lead = s_ > 0, x = mid.x + (d.way || 1) * k * 1.1, turn = Math.floor(k / 80) % 2 ? -1 : 1; mid.gx ??= mid.x; if (lead) mid.gx = Math.min(W - side, Math.max(side, mid.gx + turn * (mid.dir ??= x < W / 2 ? 1 : -1) * 1.5)); f.doing = `swimming fin to fin with ${who}`; toward(mid.gx + s_ * 5, mid.y + s_ * art.h * .33, 2.6); f.face = turn * (mid.dir ?? 1); }
    else if (is === 'belly') { f.show = 5; f.doing = `curving her body to show ${who} her purple belly`; toward(e.x + e.dir * reach * .8, e.y + 4, 3); f.face = Math.floor(k / 26) % 2 ? 1 : -1; shake(1); }
    else if (is === 'feel') { if (thing) { const b = box(o); f.doing = `touching ${who} with its long feelers`; f.face = d.way; toward(b.x + b.w / 2 - d.way * w * .55, Math.min(bottom, Math.max(top, b.y + b.h * .3 + Math.sin(k / 8) * 5)), 2); } else { f.doing = `greeting ${who} with its long feelers`; f.face = Math.sign(e.x - f.x) || 1; toward(e.x - f.face * reach * .9, e.y - 6 + Math.sin(k / 6) * 3, 2.8); } }
    else if (is === 'shoot') { const b = d.fly, s = f.x < d.goal ? 1 : -1; f.doing = b.hit ? 'eating the fly it shot down' : 'spitting water at a fly above the surface'; if (b.hit) toward.reach(b.x, b.y, -.4, 3, s); else toward.reach(d.goal - s * 10, TOP + dip + 1, -.55, 2.8, s); if (k > 40 && !b.hit && k % 16 < 6) bits.push({ is: 'jet', x: toward.mouth()[0], y: TOP + dip + 1, vx: (b.x - toward.mouth()[0]) / 9 + Math.random() * .3, vy: -3.1, until: t + 11 }); if (k > 92 && !b.hit) b.hit = true; if (b.hit && k > 125) b.until = 0; }
    else if (is === 'race' || is === 'glassdance') { if (is === 'race') { f.doing = 'racing through the tank with its group'; const q = (k + d.n * -5) % 100; toward(q < 50 ? W - side - 20 : side + 20, Math.min(bottom, d.y + Math.sin(k / 9 + d.n) * 16), 5.2); } else { f.doing = 'dancing up and down the glass with its group'; toward(d.edge + (d.n % 3) * (d.edge < W / 2 ? 9 : -9), (k + d.n * 6) % 56 < 28 ? top + 10 : bottom, 4.6); f.face = d.edge < W / 2 ? -1 : 1; } }
    else if (is === 'findig') { f.doing = 'stirring up food for its young with its fins'; toward(d.goal + Math.sin(k / 24) * 16, foot(f.x, 4) - art.h * .46, 1.8); f.face = d.way; shake(.7); if (t % 3 === 0) bits.push({ is: 'sand', x: f.x + Math.random() * w * .5 - w * .25, y: foot(f.x, 4), vx: Math.random() * 2 - 1, vy: -1.4 - Math.random(), until: t + 11 }); }
    else if (is === 'redo') { const b = box(o), s = d.way || 1; f.doing = `moving ${who} around, it likes its home its own way`; const near_ = toward.reach(...edge(o, -s, b.y + b.h * .72), .3, 2.6, s) < 10; if (near_) { f.x += Math.sin(t / 1.7) * 1.6; o.shake = t + 6; if (t % 4 === 0) bits.push({ is: 'sand', x: b.x + b.w / 2, y: foot(b.x + b.w / 2, o.y), vx: Math.random() * 2.4 - 1.2, vy: -1.3, until: t + 10 }); } }
    else if (is === 'trail') { f.doing = `trailing along behind ${who}`; toward(e.x - e.dir * reach * 1.05, e.y + Math.sin(k / 12) * 5, 3); f.face = e.dir; }
    else if (is === 'cavefan') { const p = nest({ on: o.id, x: .5, kind: i.kind }); f.doing = 'fanning water at the door of his cave'; toward(p.x, Math.min(bottom, p.y + 6), 2); f.face = d.way || 1; f.beat += .5; }
    else if (is === 'sweep') { f.doing = `sweeping its tail to keep ${who} away`; f.face = Math.sign(f.x - e.x) || 1; f.beat += 1.1; f.x += Math.sin(t / 1.5) * .8; if (k > 34 && !(e.flee > 0) && Math.abs(e.x - f.x) < 60) { e.flee = 14; e.from = f.x; e.why = 'moving out of the way of a tail'; } }
    else if (is === 'sulk') { f.lie = Math.abs(f.y - bottom) < 10; f.doing = i.kind === 'clown' ? 'lying on its side, just resting' : 'lying on its side at the bottom, sulking'; toward(d.goal, bottom + 6, 1.6); f.beat -= .22; }
    else if (is === 'beg') { f.doing = 'wiggling at the front glass, begging for food'; toward(d.goal + Math.sin(k / 5) * 9, top + 16 + Math.sin(k / 9) * 5, 3.2); f.beat += .7; if (k % 40 === 30) bubbles.push({ x: f.x + f.dir * w * .4, y: f.y, r: 2 }); }
  }
  /* ----- snails ----- */
  // A snail is always on something: the ground and what stands on it, the glass at the sides, or, a ramshorn, the underside of the surface. It goes from one to the next at the corners and never swims.
  // Nerites clean the glass and climb out of the water for a while; ramshorns walk upside down under the surface and drop when they are in trouble (ask.ifas.ufl.edu/in1234);
  // assassins lie in the sand with only their siphon out and come up when they smell a ramshorn (aquariumcoop.com). The hunt always fails here: nobody dies (owner).
  function slither(i, f, art, mates, all, rocks, food, eating, side, large, slow) {
    const kind = i.kind, half = art.h / 2 - 1, edge_ = q => q < 0 ? half : W - half, surf = TOP + dip + 1, v = (kind === 'nerite' ? .34 : .4) * slow * (baby(i) ? .8 : 1), little = i.kind === 'ramshorn'; f.at ??= 'floor'; f.doing ||= 'gliding along'; f.dry = false;
    const flat = x => (f.on && rocks.includes(f.on) ? ground(x, f.on) ?? foot(x, 6 + i.id % 6) : foot(x, 6 + i.id % 6)) - half, go = x => { const d = x - f.x; if (Math.abs(d) < 1) return true; f.dir = Math.sign(d); f.x += f.dir * Math.min(v, Math.abs(d)); f.beat += .16; return false; };
    const done = () => { f.side = f.dir; f.x = Math.min(W - half, Math.max(half, f.x)); };
    if (f.at === 'fall') { f.up = 0; f.roll = f.down = false; f.show = 7; f.doing = `letting go and sinking away${f.why ? ` from ${f.why}` : ''}`; f.y += 1.15; f.x += Math.sin(t / 7 + i.id) * .35; if (f.y >= foot(f.x, 6 + i.id % 6) - half) { f.at = 'floor'; f.on = null; f.shut = t + 60; f.goal = null; } return done(); }
    const big = !(f.brave > t) && near(f, all.filter(o => FISH[o.kind].family === 'loach' || large.includes(o)), 46); if (big && f.at !== 'roof') { f.shut = t + 70; f.brave = t + 900 + Math.random() * 900; f.why = a(big); }
    if (f.shut > t) { f.show = 7; f.dug = 0; f.doing = f.why ? `pulled into its shell, away from ${f.why}` : 'pulled into its shell'; if (f.at === 'floor' && !f.up) f.y += Math.max(-1, Math.min(1, flat(f.x) - f.y)); return done(); } if (f.shut) { f.shut = 0; f.why = ''; }
    if (f.court) { const c_ = f.court, e = fishAt(c_.o), late = c_.until - t < 90; if (f.at !== 'floor') { f.court = null; return done(); } if (t === c_.all.t0 + 1 && Math.abs(e.x - f.x) > 60) { c_.until = f.court.until = t + 900; } f.dug = 0; if (c_.her) { f.doing = late || Math.abs(e.x - f.x) < 12 ? 'carrying its mate on its shell' : 'waiting for its mate'; } else if (go(e.x - e.dir * 4) || Math.abs(e.x - f.x) < 9) { f.doing = 'riding on the shell of its mate'; f.on = c_.o; f.dir = e.dir; f.y += Math.max(-.6, Math.min(.6, e.y - art.h * .5 - f.y)); if (t % 60 === 0) heart(f); return done(); } else f.doing = 'following the trail of a mate'; f.on = null; f.up = 0; f.y += Math.max(-.6, Math.min(.6, flat(f.x) - f.y)); return done(); }
    if (food && food.y > foot(food.x, 0) - 30 && f.at === 'floor') { f.dug = 0; f.doing = Math.abs(food.x - f.x) < art.w * .5 ? eating : 'smelling food and gliding over'; f.goal = null; f.on = null; f.up = 0; if (Math.abs(food.x - f.x) < art.w * .5) { if (t % 3 === 0) bite(food); } else { go(food.x); f.x += f.dir * .25; } f.y += Math.max(-1, Math.min(1, flat(f.x) - f.y)); return done(); }
    // The hunt.
    if (kind === 'assassin' && f.at === 'floor') {
      const prey = t > (f.sated ?? 0) && near(f, all.filter(o => o.kind === 'ramshorn' && fishAt(o).at === 'floor' && !(fishAt(o).shut > t)), 330);
      if (prey) { const e = fishAt(prey); f.dug = 0; f.goal = null; f.doing = `following the smell of ${a(prey)}`; f.hunt = (f.hunt ?? 0) + 1; f.x += f.dir * .22; go(e.x); if (Math.abs(e.x - f.x) < art.w * .75) { e.shut = t + 150; e.why = a(i); f.sated = t + 2600 + Math.random() * 2600; f.wait = 90; f.hunt = 0; f.doing = `giving up: ${a(prey)} closed its shell`; if (t - lastAct > 480) { lastAct = t; cue('act', { pair: [i.id, prey.id] }, '!', 34); } } else if (f.hunt > 1100) { f.hunt = 0; f.sated = t + 1800; } f.on = null; f.up = 0; f.y += Math.max(-1, Math.min(1, flat(f.x) - f.y)); return done(); }
      if (f.dug > t) { f.show = 8; f.doing = 'buried in the sand, only its snorkel out'; f.y += Math.max(-.4, Math.min(.4, foot(f.x, 6 + i.id % 6) - half - f.y)); f.beat += .05; return done(); }
    }
    if (f.wait > 0) { f.wait--; f.beat += .05; if (f.at === 'floor' && !f.up) f.y += Math.max(-.6, Math.min(.6, flat(f.x) - f.y)); if (f.at === 'roof') f.y = surf + half; if (f.at === 'wall' && f.goal?.dry) f.dry = true; return done(); }
    // Where to next?
    if (!f.goal) {
      const roll = Math.random(), wall = kind === 'nerite' ? .55 : little ? .3 : .08;
      if (kind === 'assassin' && roll > .55 && !f.on) { f.dug = t + 700 + Math.random() * 1600; return done(); }
      if (roll < wall) f.goal = { at: 'wall', s: f.at === 'wall' ? f.up : f.x < W / 2 ? -1 : 1, y: TOP + (SAND - TOP) * (.15 + Math.random() * .65), dry: kind === 'nerite' && Math.random() < .16 };
      else if (little && roll < .5) f.goal = { at: 'roof', s: f.x < W / 2 ? -1 : 1, x: side + 30 + Math.random() * (W - side * 2 - 60) };
      else { const best = favorites(i).filter(o => rocks.includes(o)), from = best.length && Math.random() < .5 ? best : rocks.filter(o => Math.abs(o.x * W - f.x) < 330), o = from[Math.floor(Math.random() * from.length)]; f.goal = o && Math.random() < .75 ? { at: 'floor', o, x: o.x * W + (Math.random() - .5) * box(o).w * .5 } : { at: 'floor', x: side + Math.random() * (W - side * 2) }; f.goal.s = f.x < W / 2 ? -1 : 1; }
      if (f.goal.dry) f.goal.y = surf - art.w * .3;
    }
    const g = f.goal, rest_ = more => { f.goal = more ? { ...g } : null; if (!more) f.goal = null; f.wait = 200 + Math.random() * 500; };
    if (f.at === 'floor') {
      f.down = false; const to = g.at === 'floor' ? g.x : g.s < 0 ? half : W - half, o = f.on && rocks.includes(f.on) ? f.on : null, b = o && box(o); if (o && (f.x < b.x + 3 || f.x > b.x + b.w - 3)) f.on = null;
      if (g.o && !f.on) { const q = box(g.o); if (f.x > q.x + 6 && f.x < q.x + q.w - 6 && Math.abs(q.x + q.w / 2 - f.x) < q.w * .5) f.on = g.o; }
      const y = flat(f.x), off = y - f.y; if (f.up ? Math.abs(off) > 2 : Math.abs(off) > 10) { if (!f.up) f.up = f.dir; f.down = off > 0; f.y += Math.sign(off) * Math.min(v * 1.3, Math.abs(off)); f.beat += .16; f.doing = `${f.down ? 'climbing down from' : 'climbing up'} ${f.on ? `the ${lower(spec(f.on).name)}` : 'something'}`; if (f.down && !f.on) f.doing = 'climbing down'; f.side = f.dir; return; }
      f.up = 0; f.y += Math.max(-.7, Math.min(.7, off)); if (go(to)) { if (g.at === 'floor') { const it = f.on && `the ${lower(spec(f.on).name)}`; f.doing = kind === 'assassin' ? 'smelling the water with its siphon' : it ? `grazing on ${it}` : 'grazing on the ground'; f.goal = null; f.wait = 200 + Math.random() * 500; } else { f.at = 'wall'; f.up = g.s; f.on = null; } } else f.doing = g.at === 'floor' ? g.o ? `gliding toward the ${lower(spec(g.o).name)}` : 'gliding over the ground' : 'gliding toward the glass';
      return done();
    }
    if (f.at === 'wall') {
      const s_ = f.up || g.s, floor_ = foot(edge_(s_), 6) - art.w * .4, stay = g.at === 'wall' && g.s === s_, to = stay ? g.y : g.at === 'floor' || g.at === 'wall' ? floor_ : surf + art.w * .4, d = to - f.y; f.up = s_; f.x = edge_(s_);
      if (Math.abs(d) < 1) { if (stay) { f.doing = g.dry ? 'sitting above the water for a while' : 'cleaning the glass'; f.dry = !!g.dry; f.wait = 260 + Math.random() * 600; if (g.dry) f.goal = { at: 'wall', s: s_, y: TOP + (SAND - TOP) * .4 }; else f.goal = null; if (g.dry) f.dry = true; } else if (g.at === 'roof') { f.at = 'roof'; f.up = 0; f.dir = -s_; f.y = surf + half; } else { f.at = 'floor'; f.up = 0; f.down = false; f.dir = -s_; if (g.at === 'wall') f.goal = null; } return; }
      f.down = d > 0; f.y += Math.sign(d) * Math.min(v, Math.abs(d)); f.beat += .16; f.dry = f.y - art.w / 2 < surf; f.doing = f.dry && !f.down ? 'climbing out of the water' : `cleaning the glass on its way ${f.down ? 'down' : 'up'}`; return;
    }
    // Upside down under the surface.
    f.roll = true; f.up = 0; f.y = surf + half; if (g.at !== 'roof') { if (little && Math.random() < .5) { f.at = 'fall'; f.roll = false; f.why = ''; return; } if (go(g.s < 0 ? half : W - half)) { f.at = 'wall'; f.up = g.s; f.roll = false; } f.doing = 'walking upside down under the surface'; return done(); }
    f.doing = 'walking upside down under the surface'; if (go(g.x)) { f.goal = null; f.wait = 160 + Math.random() * 320; f.doing = 'hanging from the surface, taking a breath'; } done();
  }
  // Grown nerites leave small hard white eggs on wood and stone. They never hatch in fresh water, and wear off after months.
  const specks = () => { const n = Math.min(14, here().filter(i => i.kind === 'nerite' && i.sex && part(i) === 1).length * 5); if (!n || still) return; const on = here().filter(i => i.group === 'rock' && box(i).h > 14 && i.y < 6); if (!on.length) return;
    for (let k = 0; k < n; k++) { const o = on[k % on.length], s = shapeOf(o), b = box(o), u = Math.floor((.2 + mix(o.id * 7 + k * 19) * .6) * s.w); let v = 0; while (v < s.h && !(s.d[v * s.w + u] > 3)) v++; v += 3 + Math.floor(mix(k * 23 + o.id) * (s.h - v) * .4); if (s.d[v * s.w + u] > 3) { dot(b.x + u, b.y + v, tank.color ? c.white : 2); dot(b.x + u + 1, b.y + v, tank.color ? c.cream : 2); } } };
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
    for (const i of all) { (kin[stock(i.kind)] ??= []).push(i); (fam[FISH[i.kind].family] ??= []).push(i); }
    if (!rest && !dance && t % 45 === 0 && t - lastCourt > 900 && Math.random() < .5) flirt();
    for (const i of all) {
      const f = fishAt(i), s = FISH[i.kind], art = shapeOf(i), [own_, quick] = TRAITS[i.trait ?? 5], mood = own_ === 'shy' && shade_ ? 'calm' : own_, way = wayOf(i), side = Math.min(W / 2, art.w * .4 + 4), owl = s.family === 'loach' || s.family === 'pleco';
      const aged = !i.guest && old(i), top = TOP + dip + art.h / 2 + 2, bottom = foot(f.x, f.deed?.is === 'sift' ? 5 : way === 'perch' ? 4 : LOWLY.has(way) ? 3 : -2) - (way === 'perch' ? tight(art)[3] - art.h / 2 + 1 : art.h / 2);
      const go = f.speed * quick * slow * (i.carry ? .7 : 1) * (rest && way !== 'low' && !owl ? .4 : 1) * (s.room >= 25 ? .75 : 1) * (s.family === 'danio' ? 1.5 : 1) * (aged ? .7 : 1);
      const near_ = flakes.length && !f.nip ? flakes.filter(x => Math.hypot(x.x - f.x, x.y - f.y) < 260 && (LOWLY.has(way) || way === 'walk' || way === 'crawl' ? x.y > foot(x.x, 0) - 60 || loves(i.kind, x.food) : !FOODS[x.food].heavy || loves(i.kind, x.food))) : [];
      const food = near_.length ? near_.reduce((p, q) => Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(q.x - f.x, q.y - f.y) ? p : q) : null, eating = food && `eating ${FOODS[food.food].name.toLowerCase()}`;
      const mates = kin[stock(i.kind)].filter(o => o !== i), lead = kin[stock(i.kind)][0];
      let tx = 0, ty = 0; const x0 = f.x, y0 = f.y, b0 = f.beat; // the speed it wants right now, and where it was
      f.side ??= f.dir; f.side += Math.max(-.4, Math.min(.4, f.dir - f.side)); f.face = 0; f.show = 0; f.gait = 0; f.leap = f.back = false; if (f.flare && (food || lure || rest || f.court || f.flee > 0 || watched.has(i.id) || f.flare.o && (!all.includes(f.flare.o) || Math.hypot(fishAt(f.flare.o).x - f.x, fishAt(f.flare.o).y - f.y) > 330))) { f.flare = null; f.calm = t + 200; } if (f.court && (t > f.court.until || food || !all.includes(f.court.o) || !fishAt(f.court.o).court)) f.court = null;
      const toward = (x, y, v) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1; toward.far = dx; tx = dx / d * Math.min(v, d * .2); ty = dy / d * Math.min(v, d * .2); return d; };
      // reach: brings the mouth, not the middle of the picture, exactly to a point (owner). ang: nose up is below 0, nose down above.
      const surf = TOP + dip + 1, low_ = way === 'low' || way === 'cling'; f.nose = 0; f.touch = false;
      toward.mouth = () => { const [mx, my] = mouthOf(art, low_), a_ = f.lean ?? 0; return [f.x + (mx * Math.cos(a_) - my * Math.sin(a_)) * f.dir, f.y + mx * Math.sin(a_) + my * Math.cos(a_)]; };
      const reach = toward.reach = (x, y, ang, v = 2.4, dir = Math.abs(x - f.x) > art.w * .3 ? Math.sign(x - f.x) : f.dir) => {
        const [mx, my] = mouthOf(art, low_), a_ = f.lean ?? 0, cx = x - (mx * Math.cos(a_) - my * Math.sin(a_)) * dir, cy = y - mx * Math.sin(a_) - my * Math.cos(a_), d = toward(cx, cy, v);
        f.face = dir; f.nose = d < art.w * 1.4 ? ang : ang * .3; f.touch = true; f.gap = d; if (d < 8) { const go__ = (cx - f.x) * .35; f.x += go__ * dir < -.8 ? -.8 * dir : go__; f.y += (cy - f.y) * .35; tx = ty = 0; f.vx *= .5; f.vy *= .5; } return d;
      };
      if (f.cave && (food && f.cave.at !== 'in' || f.court || dance || watched.has(i.id) || !rest && f.cave.sleep || state.held === f.cave.o)) { const q = f.cave; if (!q.at || q.at === 'go' || state.held === q.o) f.cave = null; else if (q.at === 'stay') q.until = q.sleep && !food ? Math.min(q.until, t + Math.random() * 90) : 0, q.sleep = q.sleep && q.until > t; }
      if (!f.cave && way !== 'crawl' && way !== 'ghost' && !food && !watched.has(i.id)) wantsCave(i, f, art, mates, all, rocks, hunters, s, way, mood, rest, lead);
      if (f.cave) { lodge(i, f, art, rocks, side, slow); if (f.cave) { f.x = x0 + Math.max(-9, Math.min(9, f.x - x0)); f.y = y0 + Math.max(-6, Math.min(6, f.y - y0)); continue; } }
      if (way === 'crawl') { slither(i, f, art, mates, all, rocks, food, eating, side, large, slow); continue; }
      if (way === 'walk') {
        if (f.court) { // males swim through the whole tank, looking for a female that is ready
          const c_ = f.court, e = fishAt(c_.o), k = t - c_.t0, last = c_.until - t < 70;
          if (c_.her) { f.doing = last ? 'carrying a male on her back' : 'waiting on a leaf'; const y = foot(f.x, stand_(i) / 3) - art.h / 2; if (Math.abs(y - f.y) > 6) paddle(f, art, f.x + f.dir * 30, y, 1.8); else { f.tilt = (f.tilt ?? 0) * .7; f.y += (y - f.y) * .2; } }
          else {
            f.on = null; f.doing = last ? 'mating with a female' : 'swimming around in search of a female'; if (k % 34 === 17) heart(f);
            const gx = last ? e.x - e.dir * 2 : e.x + Math.cos(k / 26) * 95, gy = last ? e.y - art.h * .3 : e.y - 34 - Math.abs(Math.sin(k / 18)) * 46;
            if (last && Math.hypot(gx - f.x, gy - f.y) < 7) { f.dir = e.dir; f.tilt = (f.tilt ?? 0) * .7; f.x += (gx - f.x) * .1; f.y += (gy - f.y) * .1; } else paddle(f, art, gx, gy, 4);
          }
          f.x = Math.min(W - side, Math.max(side, f.x)); f.beat += .4; continue;
        }
        const scare = near(f, large, 115), stand = stand_(i), fan = i.kind === 'bamboo' || i.kind === 'vampire';
        // Shrimp like to pick at the shell of a snail that passes by.
        if (f.ride && (t > f.ride.until || scare || food || !all.includes(f.ride.o) || fishAt(f.ride.o).at !== 'floor')) f.ride = f.on = null;
        else if (!f.ride && !scare && !food && !fan && !f.hop && Math.random() < .0012) { const o = near(f, all.filter(o => isSnail(o.kind) && fishAt(o).at === 'floor' && !fishAt(o).up), 90); if (o && !all.some(q => fishAt(q).ride?.o === o)) f.ride = { o, until: t + 260 }; }
        if (f.ride) { const e = fishAt(f.ride.o), gy = e.y - shapeOf(f.ride.o).h * .32 - art.h * .34, dx = e.x - e.dir * 3 - f.x; f.doing = Math.abs(dx) > 10 ? `walking over to ${a(f.ride.o)}` : `picking at the shell of ${a(f.ride.o)}`; f.on = f.ride.o; if (Math.abs(dx) > art.w * .5 || Math.abs(gy - f.y) > 6) paddle(f, art, f.x + dx, gy, 1.8); else { f.tilt = (f.tilt ?? 0) * .7; f.x += Math.max(-.5, Math.min(.5, dx)); f.y += (gy - f.y) * .2; f.beat += .3; } continue; }
        let aim = null; // where it is going, in case it has to swim there
        if (food && food.y > foot(food.x, 0) - 40 && !scare) { f.doing = eating; aim = food.x; tx = Math.sign(food.x - f.x) * 1.5; if (Math.abs(food.x - f.x) < 9 + art.w * .3) { tx *= .1; if (Math.abs(food.y - f.y) < art.h + 6) bite(food); } f.on = null; }
        else if (scare && rocks.length && !fan) {
          const cover = rocks.reduce((p, q) => Math.abs(p.x * W - f.x) < Math.abs(q.x * W - f.x) ? p : q);
          f.doing = `hiding from ${a(scare)}`; f.on = null; f.wait = 30; aim = cover.x * W; if (Math.abs(cover.x * W - f.x) > 6) tx = Math.sign(cover.x * W - f.x) * 1.7;
        } else if (f.wait > 0) { f.wait--; if (!f.on) f.doing ||= 'resting'; else if (Math.random() < .03) f.nudge = Math.random() < .5 ? -1 : 1; if (f.nudge && Math.random() < .3) { tx = f.nudge * .5; if (Math.random() < .1) f.nudge = 0; } if (f.fond && Math.random() < .006) heart(f); }
        else {
          // Pick something to graze on, favorites first, and climb it.
          if (!f.goal || !rocks.includes(f.goal) || Math.random() < .002) { const best = favorites(i).filter(o => rocks.includes(o)), from = best.length && Math.random() < .6 ? best : rocks; f.goal = from[Math.floor(Math.random() * from.length)] ?? null; f.gx = Math.random() * 24 - 12; }
          const gx = f.goal ? f.goal.x * W + f.gx : f.x + f.dir * 40;
          aim = gx; tx = Math.sign(gx - f.x) * go * .7; f.doing = f.goal ? `on its way to the ${lower(spec(f.goal).name)}` : 'looking for food'; f.fond = false;
          // A stone or a piece of wood: it swims up to the top from a little way off, instead of rising through it.
          const roof_ = f.goal?.group === 'rock' ? ground(gx, f.goal) : null, lift = roof_ === null ? 0 : f.y - (roof_ - art.h / 2);
          if (lift > 8 && Math.abs(gx - f.x) < Math.max(30, lift * 1.3)) f.climb = { o: f.goal, x: gx, y: roof_ - art.h / 2, until: t + 240 };
          if (f.goal && (Math.abs(gx - f.x) < 4 || f.climb && paddle(f, art, f.climb.x, f.climb.y, fan ? 1.6 : 2.4) || t > f.climb?.until)) { f.wait = 120 + Math.random() * 260; f.on = f.goal.group === 'rock' ? f.goal : null; f.fond = s.loves.includes(plantOf(f.goal.kind)); f.doing = fan ? `fanning the water for food by the ${lower(spec(f.goal).name)}` : `grazing on the ${lower(spec(f.goal).name)}`; f.goal = null; }
        }
        if (scare && !f.hop && !fan && !(f.flick > t - 90)) { f.flick = t; f.dir = Math.sign(fishAt(scare).x - f.x) || 1; } // a flick of the tail shoots it backward (petmd.com)
        if (f.climb && (f.goal !== f.climb.o || scare || food)) f.climb = null;
        if (t - (f.flick ?? -99) < 9) { // tail first and up, nose down, straight along its body
          f.doing = `flicking its tail to shoot away from ${a(scare ?? i)}`; f.tilt = (f.tilt ?? 0) + ((t - f.flick < 6 ? .55 : 0) - (f.tilt ?? 0)) * .5; const v = (t - f.flick < 6 ? 5.8 : 3.5) * Math.max(0, f.side * f.dir); // it turns first
          f.x = Math.min(W - side, Math.max(side, f.x - Math.cos(f.tilt) * v * f.dir)); f.y = Math.max(top, f.y - Math.sin(f.tilt) * v); f.pace = 0; f.beat += 1.5; continue;
        }
        if (f.climb) { f.y = Math.max(top, f.y); continue; }
        if (!rest && !scare && Math.random() < .00005) { bits.push({ is: 'shell', s: fishShape(i.kind, art.w * .8, 0, tank.color, 0, 3), x: f.x, y: f.y + 2, flip: f.dir < 0, until: t + 900 }); f.wait = 60; f.on = null; f.doing = 'slipping out of its old shell'; f.x += f.dir * 10; }
        if (!f.on && !f.hop && !fan && !food && !scare && Math.random() < .002) f.hop = { x: f.x + f.dir * (60 + Math.random() * 60), y: f.y - 24 - Math.random() * 30, until: t + 60 };
        const at = x => { const up = f.on && rocks.includes(f.on) ? ground(x, f.on) : null; return (up ?? foot(x, stand / 3)) - art.h / 2; };
        if (f.hop && (food || scare || t > f.hop.until || paddle(f, art, f.hop.x, Math.max(top, f.hop.y), 2.6))) f.hop = null;
        else if (!f.hop) {
          const gap = at(f.x) - f.y; if (Math.abs(gap) > 7) f.land ??= f.x + f.dir * Math.max(24, Math.abs(gap) * 1.2); else if (Math.abs(gap) < 3) f.land = null;
          if (f.land != null) { const x = f.on ? f.x : aim !== null && Math.abs(aim - f.x) > Math.abs(gap) * 1.2 ? aim : f.land; if (!f.on && Math.abs(f.land - f.x) < 10) f.land += f.dir * 30; f.land = Math.max(side, Math.min(W - side, f.land)); paddle(f, art, x, at(f.on ? f.x : x), scare ? 3 : fan ? 1.6 : 2.2); }
          else { // on its feet: it lies along the slope it walks on, and swims off an edge instead of sliding down it
            if (f.on && tx && Math.abs(at(f.x + Math.sign(tx) * 3) - f.y) > 6) { if (f.wait > 0) { tx = 0; f.nudge = -f.nudge; } else f.on = null; }
            if (tx) f.dir = Math.sign(tx); f.x += tx * slow * Math.max(0, f.side * f.dir); const r = Math.max(4, art.w * .22), rise = at(f.x + r * f.dir) - at(f.x - r * f.dir), want = Math.abs(rise) > r * 3 ? 0 : Math.max(-.6, Math.min(.6, Math.atan2(rise, r * 2)));
            f.tilt = (f.tilt ?? 0) + (want - (f.tilt ?? 0)) * .2; f.y += Math.max(-.35, Math.min(.35, (at(f.x) - f.y) * .4)); f.pace = Math.abs(tx); f.beat += Math.abs(tx) * 1.1 + (fan ? .18 : .08);
          }
        }
        f.x = Math.min(W - side, Math.max(side, f.x)); f.y = Math.max(top, f.y);
        continue;
      }
      // Someone holding a finger to the glass: the ones that know you come closer, shy ones watch from a distance.
      const tame = i.trust >= 3 || mood === 'bold' || mood === 'curious' || s.family === 'goldfish' || isBetta(i.kind) || i.kind === 'oscar', called = lure && !food && way !== 'cling' && Math.hypot(lure.x - f.x, lure.y - f.y) < (lure.hold ? 420 : 190);
      // A favorite thing in the tank: visit it now and then.
      if (!f.act && !f.home && !f.flare && !food && !lure && !rest && !i.guest && !(f.flee > 0) && !f.nip && (way !== 'school' || i === lead) && !['perch', 'ghost', 'cling'].includes(way) && Math.random() < .0022 * slow) { const best = favorites(i); if (best.length) { f.act = { with: best[Math.floor(Math.random() * best.length)], until: t + 170 + Math.random() * 200 }; hooks.spot?.(i); if (t - lastAct > 480) { lastAct = t; cue('act', { pair: [i.id] }, '!', 34); } } }
      if (f.deed && (t >= f.deed.until || food || called || f.flee > 0 || f.court || f.deed.o && !here().includes(f.deed.o))) f.deed = null;
      if (f.act && (t > f.act.until || food || called || f.flee > 0 || !here().includes(f.act.with))) f.act = null;
      const tucked = !!(f.home?.nap && f.home.behind); if (tucked !== !!f.veiled && clearOf(f, art)) f.veiled = tucked;
      f.behind = !!f.veiled; f.flat = false; f.lie = f.roll = false;
      // Bedtime: when it gets dark everyone turns in at its own moment. When the light comes on they wake up one after another.
      const sleeper = way !== 'cling' && way !== 'ghost' && s.family !== 'loach' && !dance && !state.air;
      if (f.home?.nap && (rest || !sleeper || t > f.home.nap || food || called || f.flee > 0 || f.court || f.nip || f.gulp || watched.has(i.id) || f.deed)) { f.home = null; f.rested = t + 500; }
      if (rest && sleeper) { f.wake = null; f.drowsy ??= t < 5 ? 0 : t + 20 + Math.random() * 260; if (t >= f.drowsy && !f.home) { f.home = bed(i, f, art, s, way, mates, top, bottom, side); f.act = f.deed = f.build = f.kiss = f.sneak = null; if (t < 5) { f.x = f.home.x; f.y = f.home.y; f.dir = f.home.dir; f.lean = f.home.ang; } } }
      else if (f.home?.nap) f.drowsy = null;
      else if (f.home) { f.wake ??= t + Math.random() * 70; if (t >= f.wake || !sleeper) f.home = f.drowsy = f.wake = null; } else {
        f.drowsy = null; const free_ = sleeper && !i.guest && way !== 'perch' && s.zone !== 'film' && !food && !lure && !(f.flee > 0) && !(f.act || f.court || f.deed || f.build || f.flare || f.kiss || f.sneak || f.gulp || f.nip) && !watched.has(i.id);
        if (free_ && (way !== 'school' || i === lead) && t > (f.rested ?? 0) && Math.random() < (shade_ ? .0007 : .0003) * (own_ === 'lazy' || aged ? 2 : own_ === 'playful' ? .5 : 1) && all.filter(o => fishAt(o).home).length < all.length * .3) {
          const q = nook(f, art, way, s, top, bottom), until = t + 700 + Math.random() * 1100; if (q) for (const [n, o] of (way === 'school' ? [i, ...mates] : [i]).entries()) fishAt(o).yawn = { q, until: until + Math.random() * 60, at: t + (n && Math.random() * 60), dx: n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * art.w * .62 : 0, dy: n ? (Math.random() - .5) * art.h * 3 : 0 };
        }
        if (f.yawn && t >= f.yawn.at) { const { q, until, dx, dy } = f.yawn; f.yawn = null; if (free_) f.home = { x: Math.min(W - side - 4, Math.max(side + 4, q.x + dx)), y: Math.min(bottom, Math.max(top + 4, q.y + dy)), floor: LOWLY.has(way), ang: .07, dir: f.dir, doing: q.doing, front: q.front, behind: q.behind, nap: until }; }
      }
      if (!f.gulp) f.up_ = null;
      if (f.gulp) {
        const u = f.up_ ??= { dir: f.x + f.dir * (art.w + 50) > W || f.x + f.dir * (art.w + 50) < 0 ? -f.dir : f.dir, n: 0, t0: t }; u.x ??= f.x + u.dir * (art.w * .5 + 24); f.doing = isBetta(i.kind) ? 'gulping air at the surface after showing off' : 'dashing up for air';
        if (reach(u.x, surf, -.6, 4, u.dir) < 3) u.n++; if (u.n > 7 || t - u.t0 > 220) { f.gulp = 0; const [x, y] = toward.mouth(); bubbles.push({ x, y: y + 8, r: 3 }); }
      }
      else if (food) { f.doing = eating; if (reach(food.x, food.y, food.y < surf + 10 ? -.5 : food.y > foot(food.x, 0) - 8 ? low_ ? .22 : .55 : Math.max(-.35, Math.min(.35, (food.y - f.y) / 60)), mood === 'shy' ? 2.6 : 3.8) < 9) bite(food); }
      else if (f.court) { courting(i, f, art, toward, bottom); if (i.kind === 'paro' && f.court && !f.court.her && t - f.court.t0 < 120) { f.show = 5; f.nose = 1.1 + Math.sin(t / 7) * .12; f.doing = 'courting almost upside down, with every fin spread'; } }
      else if (called && lure.hold) {
        const d = Math.hypot(lure.x - f.x, lure.y - f.y), n = Math.abs(i.id);
        if (tame) { f.doing = i.trust >= 6 ? 'following your finger, it knows you' : 'following your finger'; toward(lure.x + (mix(n * 5) - .5) * 80, way === 'low' ? bottom : lure.y + (mix(n * 9) - .5) * 50, 2.2 + quick); if (way === 'low' ? Math.abs(lure.x - f.x) < 60 : d < 80) { f.close = (f.close ?? 0) + 1; if (f.close === 30) { heart(f); hooks.follow?.(i); } } }
        else { f.doing = 'watching you from a distance'; f.close = (f.close ?? 0) + 1; if (f.close === 70) hooks.follow?.(i); if (d > 130) toward(lure.x, lure.y, 1.2); else f.dir = Math.sign(lure.x - f.x) || f.dir; }
      } else if (watched.has(i.id)) { // a parent stays with its eggs and drives others away
        const p = nest(watched.get(i.id)), foe = near(f, all.filter(o => stock(o.kind) !== stock(i.kind) && !o.guest && !crawls(o)), Math.hypot(p.x - f.x, p.y - f.y) < 110 ? 95 : 0), e = foe && fishAt(foe), k = t / 16 + i.id;
        if (e && Math.hypot(e.x - p.x, e.y - p.y) < 85) { f.doing = `chasing ${a(foe)} away from its eggs`; if (isBetta(i.kind)) { f.show = 4; f.doing = `flaring to keep ${a(foe)} away from its eggs`; } toward(e.x, e.y, 3); if (Math.hypot(e.x - f.x, e.y - f.y) < art.w * .6 + 12) { e.flee = 22; e.from = p.x; e.why = 'getting away from a guarding parent'; } }
        else { f.doing = p.way === 'foam' ? 'looking after its bubble nest' : 'fanning fresh water over its eggs'; const s_ = f.x < p.x ? -1 : 1; toward(p.x + s_ * (art.w * .45 + 6) + Math.sin(k) * 3, Math.min(bottom, Math.max(top, p.y + (p.way === 'foam' ? art.h * .5 + 6 : 0))), Math.hypot(p.x - f.x, p.y - f.y) > 70 ? 4 : 2); if (Math.abs(f.vx) < .6) f.dir = -s_; if (p.way === 'foam' && t % 40 === 0) bits.push({ is: 'foam', x: p.x + Math.random() * 30 - 15, y: p.y, until: t + 200 }); }
      } else if (f.sneak || clutch.length && way !== 'cling' && way !== 'ghost' && i.kind !== 'neongoby' && s.family !== 'gourami' && s.family !== 'pleco' && !rest && !f.home && !(f.flee > 0) && Math.random() < .0012) { // others would like a snack
        f.sneak ??= { e: clutch[Math.floor(Math.random() * clutch.length)], until: t + 110 }; const { e, until } = f.sneak;
        if (t > until || f.flee > 0 || !clutch.includes(e)) f.sneak = null; else { const p = nest(e); f.doing = 'looking for eggs to eat'; if (!f.eye || Math.abs(p.x - f.x) > art.w * .9) f.eye = Math.sign(p.x - f.x) || 1; reach(p.x, p.y + 3, Math.max(-.4, Math.min(.5, (p.y - f.y) / 40)), 2.2, f.eye); }
      } else if (called && way !== 'low' && mood !== 'lazy' && (mood === 'shy' || tame)) {
        if (mood === 'shy' && !tame) { f.doing = 'startled by your tap'; tx = Math.sign(f.x - lure.x || 1) * 3; ty = (f.y - lure.y) * .02; }
        else { f.doing = 'coming to see who tapped'; toward(lure.x + (mix(Math.abs(i.id) * 5) - .5) * 50, lure.y + (mix(Math.abs(i.id) * 9) - .5) * 30, 2.4); }
      } else if (f.home) {
        const h = f.home, floor_ = way === 'low' || h.floor, d = toward(h.x + (floor_ ? 0 : Math.sin(t / 47 + i.id) * 2.5), floor_ ? bottom : h.leaf ? h.y : Math.min(bottom, h.y + Math.sin(t / 31 + i.id * 2) * 1.6), h.nap ? 1.8 : 1.2);
        if (h.leaf && d < 60) f.touch = true; if (d > 16) f.doing = h.nap ? 'looking for a quiet spot to nap' : 'looking for a place to sleep'; else { f.doing = h.behind && !f.veiled ? h.front : h.doing; f.face = h.dir; f.nose = h.ang; f.gait = .05; if (h.leaf) f.touch = true; if (Math.random() < .00025) { h.dir = -h.dir; if (way !== 'low') h.x = Math.min(W - side, Math.max(side, h.x + (Math.random() - .5) * 40)); } } // now and then one turns over
      } else if (dance && (s.family === 'cory' || mood === 'playful')) { f.doing = 'dancing in the fresh water'; const k = t / 4 + i.id; toward(f.x + Math.cos(k) * 40, Math.min(bottom, f.y + Math.sin(k * 1.3) * 30), 3.2); }
      else if (state.air && (mood === 'playful' || s.family === 'danio' || mood === 'bold') && Math.abs(state.air.x - f.x) < 320) { f.doing = 'playing in the bubbles'; const k = t / 7 + i.id * 2; toward(state.air.x + Math.sin(k) * 40, TOP + (SAND - TOP) * (.5 + Math.cos(k * .7) * .35), 2.8); }
      else if (isBetta(i.kind) && !rest && !baby(i) && !i.guest && !(f.flee > 0) && (f.flare || (f.flare = threat(i, f, rivals, mood, side)))) {
        if (!f.flare.from) { const keen = BOLD[mood] ?? 1; Object.assign(f.flare, { from: t, gills: Math.round(46 + 26 * keen), long: Math.round(92 + 62 * keen) }); const o = f.flare.o; if ([i.id, o?.id].includes(cues.get('act')?.who.pair[0])) cues.delete('act'); if (!cues.has(`flare${o?.id}`) && [...cues.values()].filter(q => q.sign === 'angry').length < 2) cue(`flare${i.id}`, { pair: isBetta(o?.kind) ? [i.id, o.id] : [i.id] }, 'angry', f.flare.long + (f.flare.male ? 50 : 0)); }
        display(i, f, art, toward, mood);
      } else if (f.flee > 0 && way === 'cling') f.flee = 0; // it stays put and trusts its armor
      else if (f.flee > 0) { f.flee--; f.doing = f.why ?? 'getting out of the way'; if (!f.flee) f.why = null; tx = Math.sign(f.x - f.from || 1) * 2.6; ty = (Math.random() - .5) * 1.2; }
      else if (!rest && !i.guest && nests(i) && (f.build || t > (f.pause ?? 0) && roof.length && Math.random() < ((i.nest?.n ?? 0) < 1 ? .006 : .0008) * (kin[stock(i.kind)].some(o => o.sex && !baby(o) && Math.hypot(fishAt(o).x - f.x, fishAt(o).y - f.y) < 110) ? 4 : 1))) {
        // Up for a gulp of air, then under the plant to blow bubbles coated with spit, for hours. No female is needed, but one that swims by makes him hurry (Wikipedia, animaldiversity.org).
        if (!f.build) { if (!foam(i, 0)) f.pause = t + 600; else f.build = { t0: t, until: t + 260 + Math.random() * 300, way: Math.random() < .5 ? -1 : 1 }; f.act = f.deed = null; }
        const p = f.build && nestOf(i); if (!p || t > f.build.until || f.court) { f.build = null; f.pause = t + 200 + Math.random() * 500; }
        else {
          const k = (t - f.build.t0) % 54, g_ = f.build.way, it = roof.find(o => o.id === i.nest.on), weave = !isBetta(i.kind) && Math.floor((t - f.build.t0) / 54) % 3 === 2;
          if (k < 20) { f.doing = weave ? 'fetching a bit of plant for his nest' : 'taking a gulp of air for his nest'; if (weave) toward(p.x - g_ * (art.w * .5 + 46), top + 26, 2.6); else reach(p.x - g_ * 26, surf, -.5, 3, g_); if (k === 18 && !weave) { const [x, y] = toward.mouth(); bubbles.push({ x, y: y + 6, r: 2 }); } }
          else if (k < 44) { f.doing = weave ? 'weaving bits of plant into his nest' : `blowing a bubble nest under the ${lower(spec(it).name)}`; reach(p.x - g_ * 5 + Math.sin(k / 2) * 2, p.y + 3, -.42, 2.6, g_); if (k > 28 && k % 3 === 0) { bits.push({ is: weave ? 'leaf' : 'foam', x: p.x + Math.random() * 24 - 12, y: p.y + 2 + Math.random() * 5, until: t + 9 }); i.nest.n = Math.min(1, i.nest.n + .012); } }
          else { f.doing = 'looking over his bubble nest'; f.face = g_; toward(p.x - g_ * art.w * .5, top + 14, 1.4); }
        }
      }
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
        if (is === 'sift') { f.doing = way === 'low' ? 'pushing its nose into the sand for food' : 'taking mouthfuls of sand and spitting them out'; const gx = goal + f.deed.way * k * .35, d = reach(gx, foot(gx, 5) + 1, way === 'low' ? .3 : s.family === 'goldfish' ? .7 : .55, 2, f.deed.way); if (t % 4 === 0 && d < 8) for (const [at_, up] of [[0, .8], [.3, 1.3]]) bits.push({ is: 'sand', x: gx - f.deed.way * art.w * at_, y: foot(gx, 5) - at_ * art.w * .3, vx: -f.deed.way * (.4 + Math.random()), vy: -up - Math.random(), until: t + 9 }); }
        else if (is === 'graze') { const b = box(o), x = b.x + b.w * (.5 + Math.sin(k / 26) * .2); f.doing = `grazing on the ${lower(spec(o).name)}`; reach(x, (ground(x, o) ?? b.y + b.h * .5) - 2 + Math.max(0, Math.sin(k / 2.5)) * 1.5, .5, 2.2, f.deed.way); }
        else if (is === 'glass') { f.doing = 'racing up and down the glass'; toward(f.deed.edge, k % 44 < 22 ? top + 10 : bottom, 4.6); f.face = f.deed.edge < W / 2 ? -1 : 1; }
        else if (is === 'shadow') { const e = fishAt(o); f.doing = `swimming side by side with ${a(o)}`; toward(e.x + Math.sin(k / 9) * 9, e.y - art.h * .45 + Math.cos(k / 9) * 6, 3.4); f.face = e.dir; }
        else if (is === 'skim') { f.doing = 'picking food from the surface'; reach(goal + f.deed.way * k * .3, surf + Math.max(0, Math.sin(k / 4)) * 3, -.3, 2.2, f.deed.way); }
        else if (is === 'sip') {
          f.doing = k < 12 ? 'rising for a sip of air' : 'sinking back slowly';
          if (k < 12) { if (reach(goal, surf, -.55, 2.4, f.deed.way) > 3 && (f.deed.late = (f.deed.late ?? 0) + 1) < 150) { f.deed.t0++; f.deed.until++; } } else toward(goal - f.deed.way * art.w * .5, top + 60, .9);
          if (k === 12) { const [x, y] = toward.mouth(); for (let q = 0; q < 3; q++) bubbles.push({ x, y: y + 9 - q * 3, r: 2 }); }
        }
        else if (is === 'show') { f.show = 5; f.doing = 'standing still and showing its fins'; toward(goal, f.deed.y, .6); f.beat -= .12; }
        else act_(i, f, art, toward, top, bottom, side, k);
      } else if (!f.act && !rest && !i.guest && !baby(i) && way !== 'cling' && !(f.build || f.flare || f.kiss) && !(way === 'ghost' && !(f.out > t)) && Math.random() < .0035 && meet(i, f, art, mates.filter(o => !fishAt(o).home), all.filter(o => !fishAt(o).home), mood, way, bottom)) f.doing ||= '';
      else if (!f.act && !rest && !i.guest && !baby(i) && GESTURES[i.kind] && !(way === 'ghost' && !(f.out > t)) && !(f.build || f.flare || f.kiss) && Math.random() < (way === 'school' ? .0011 : way === 'cling' ? .0018 : .0034) && gesture(i, f, art, mates, all, large, rocks, side)) f.doing ||= '';
      else if (!f.act && !rest && !(f.wait > 0 && way === 'low' && f.push) && !['school', 'cling', 'perch', 'ghost'].includes(way) && Math.random() < (way === 'low' ? .007 : GESTURES[i.kind] ? .0014 : .0035)) {
        const stones = rocks.filter(o => o.group === 'rock' && box(o).h < 120), roll = Math.random(), way_ = Math.random() < .5 ? -1 : 1, pal = near(f, mates, 260), base = { t0: t, way: way_, goal: Math.min(W - side - 40, Math.max(side + 40, f.x)), y: f.y, until: t + 110 + Math.random() * 70 };
        const is = way === 'low' ? s.family === 'loach' ? pal && roll < .6 ? 'shadow' : 'sift' : roll < .5 || !stones.length ? 'sift' : roll < .85 ? 'graze' : 'glass' : s.family === 'goldfish' || ['ram', 'krib', 'yellowlab'].includes(i.kind) ? 'sift' : i.kind === 'kisser' && stones.length ? 'graze' : s.family === 'gourami' ? 'sip' : s.family === 'guppy' || s.family === 'molly' ? 'skim' : 'show';
        f.deed = { ...base, is, o: is === 'graze' ? stones[Math.floor(Math.random() * stones.length)] : pal, edge: f.x < W / 2 ? side : W - side }; f.wait = 0;
      } else if (f.act) {
        const o = f.act.with, b = box(o), habit = habitOf(i), float = FLOATS.has(o.kind), it = `the ${lower(spec(o).name)}`, mid = b.x + b.w / 2, sit = f.act.side ??= (Math.random() - .5) * b.w * .5, roofY = TOP + dip + art.h / 2 + 6, k = t / 14 + i.id, peck = Math.sin(t / 2.2) * 2.2;
        if (habit === 'weave') { f.doing = `leading the way ${past(o)} ${it}`; toward(mid + Math.sin(k) * (b.w * .5 + 24), Math.min(bottom, Math.max(top, float ? roofY + 10 : b.y + b.h * .5 + Math.cos(k * .7) * b.h * .25)), go * 1.7); }
        else if (habit === 'nest' && float && nests(i)) { f.act = null; f.pause = 0; if (foam(i, 0)) f.build = { t0: t, until: t + 320, way: Math.random() < .5 ? -1 : 1 }; }
        else if (habit === 'nest' && float) { f.doing = `resting under ${it}`; toward(mid + sit + Math.sin(k) * 9, roofY + 2, 1.4); }
        else if (habit === 'lean' || habit === 'nest') { f.doing = float || o.kind === 'lily' ? `lounging just under ${it}` : o.kind === 'moss' ? 'picking bits of moss for its nest' : `resting on a leaf of ${it}`; const y = float || o.kind === 'lily' ? roofY + 6 : Math.min(bottom, Math.max(top, b.y - art.h * .12)); if (toward(mid + sit * .6, y, 1.6) < 6) { tx = ty = 0; f.vx *= .5; f.vy *= .5; } }
        else if (habit === 'shade' || habit === 'hide') { f.doing = habit === 'hide' ? mates.length > 1 ? `piled up under ${it}` : `hiding under ${it}` : `resting in the shade of ${it}`; f.behind = habit === 'hide'; if (toward(mid + sit * .7, bottom, go * 1.6) < 8) tx = ty = 0; }
        else if (habit === 'scrape') { f.doing = `scraping ${it} for something tasty`; const x = mid + sit + Math.sin(k / 3) * 8, s_ = sit < 0 ? 1 : -1; if (o.group === 'rock') reach(x, (ground(x, o) ?? b.y + b.h * .5) - 2, way === 'cling' ? .2 : .5, 1.8, s_); else { const p = edge(o, -s_, Math.min(foot(x, 1) - 8, b.y + b.h * .55)); reach(p[0] + peck * .4, p[1] + Math.sin(k) * 3, .1, 1.8, s_); } }
        else if (habit === 'dig') { f.doing = o.kind === 'arch' || o.kind === 'log' ? `cleaning out a home by ${it}` : `digging a pit by ${it}`; const way_ = sit < 0 ? -1 : 1; const gx = mid + way_ * (b.w * .4 + 4); if (reach(gx, foot(gx, 2) + 1 + peck * .5, .6, 2.2, -way_) < 10) { if (t % 4 === 0) bits.push({ is: 'sand', x: gx, y: foot(gx, 2), vx: way_ * (1 + Math.random()), vy: -1.2 - Math.random(), until: t + 12 }); } }
        else { // nibbling, tugging and cleaning: up close, with small pecks
          f.doing = habit === 'clean' ? `cleaning ${o.group === 'plant' ? 'a leaf of ' : ''}${it}` : habit === 'tug' ? `tugging at ${it}` : `nibbling at ${it}`;
          const from = sit < 0 ? -1 : 1, p = float ? edge(o, 0, mid + sit) : edge(o, from, Math.max(surf + 16, Math.min(foot(mid, 1) - 8, b.y + b.h * .42)));
          if (reach(p[0] + (float ? 0 : -from * peck * .5), p[1] + (float ? peck * .5 : 0), float ? -.5 : .08, 2, -from) < 10 && habit === 'tug') o.shake = t + 6;
        }
        if (Math.random() < .012) heart(f);
      } else if (way === 'school') {
        // A school: stay together, match the others, keep a little space, and close up when a large fish passes.
        const scare = s.room <= 3 && near(f, hunters, 120), tight = (i.kind === 'rummy' ? .8 : s.room > 6 ? 1.3 : 1) * (scare ? .6 : 1), high = s.zone === 'top';
        const l = fishAt(lead);
        if (f === l && mates.length > 1 && !rest && !f.act) { if (!(f.dart?.until > t) && Math.random() < .0028) { const ahead = f.dir > 0 ? W - f.x : f.x, on = ahead < W * .32 || ahead < W * .6 && Math.random() < .3 ? -f.dir : f.dir, deep = (f.y - top) / Math.max(1, bottom - top); f.dart = { from: t, until: t + 50, x: on, y: (Math.random() - deep) * .5 }; } else if (!(f.hover > t) && Math.random() < .0016) f.hover = t + 90 + Math.random() * 80; }
        // Each fish starts a moment after the ones next to it, with its own speed and angle, so the dart runs through the school as a wave (Rahman et al. 2020, doi.org/10.1088/1748-3190/aba2f6).
        const d_ = !scare && l.dart?.until > t ? l.dart : null; if (d_ && f.dash?.of !== d_) f.dash = { of: d_, at: d_.from + Math.min(9, Math.hypot(f.x - l.x, f.y - l.y) / 13) + (f === l ? 0 : Math.random() * 2), v: .84 + Math.random() * .32, y: d_.y + (Math.random() - .5) * .3, again: 17 + Math.floor(Math.random() * 6) };
        if (d_ && t >= f.dash.at) { // it bends and turns, a few hard tail beats, a glide, a second smaller kick, and a glide back into the school
          const { at, v, y, again } = f.dash, k = t - at, ahead = Math.max(0, (d_.x > 0 ? W - side - f.x : f.x - side) - 10), kick = k < 2 ? 0 : k < 9 ? 8.6 : k >= again && k < again + 5 ? 5.6 : 0, power = Math.min(kick * v * Math.min(1.1, .72 + art.w / 160), ahead * .12);
          f.doing = 'darting off together'; f.gait = kick || k < 2 ? 2 : .55; if (k < 2) { if (f.dir !== d_.x) { f.dir = d_.x; f.spun = t; } if (f.vx * d_.x < 0) f.vx *= .3; }
          if (kick) { f.show = 6; f.vx += (d_.x * power - f.vx) * .42; f.vy += (y * power - f.vy) * .34; } else { f.vx *= .93; f.vy *= .88; if (Math.abs(f.vx) > ahead * .12) f.vx = Math.sign(f.vx) * ahead * .12; }
          tx = f.vx + (kick ? 0 : (l.x - f.x) * .004); ty = f.vy + (kick ? 0 : (l.y - f.y) * .008);
          for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, wide_ = art.w * .7 + 4; if (d < wide_) ty += dy / d * (1 - d / wide_) * 2; }
        } else if (l.hover > t && !scare) { tx = Math.sin(t / 15 + i.id) * .35 + (l.x - f.x) * .004; ty = Math.cos(t / 18 + i.id * 2) * .25 + (l.y - f.y) * .004; for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, wide_ = art.w * .95 + 5; if (d < wide_) { tx += dx / d * (1 - d / wide_) * 1.3; ty += dy / d * (1 - d / wide_) * .9; } } f.face = l.dir; f.doing = 'hovering together'; if (i.kind === 'scissor') { f.doing = 'hovering, its tail snipping like scissors'; if (t % 14 < 6) f.beat += 1.2; } }
        else if (f === l && s.room <= 6 && !rest && (f.with || Math.random() < .0004 && (f.with = { o: near(f, Object.values(kin).map(q => q[0]).filter(q => q !== i && wayOf(q) === 'school' && FISH[q.kind].room <= 6 && !fishAt(q).with && !fishAt(q).act), 520), until: t + 420 + Math.random() * 400, up: Math.random() < .5 ? -1 : 1 }).o)) {
          // Small shoaling fish of different kinds sometimes move as one group for a while.
          const { o, until, up } = f.with; if (!o || t > until || !all.includes(o)) f.with = null; else { const e = fishAt(o); toward(e.x - e.dir * 24, Math.min(bottom, Math.max(top, e.y + up * (art.h + shapeOf(o).h) * .9)), go * 1.5); f.doing = `leading its school along with the ${lower(spec(o).name)}s`; }
        } else if (f === l) {
          if (f.wait-- < 0 || Math.abs(f.gx - f.x) < 12) { f.gx = side + Math.random() * (W - side * 2); f.gy = top + (rest ? .6 : .08) * (bottom - top) + Math.random() * (bottom - top) * (rest ? .35 : high ? .4 : .75); f.wait = 80 + Math.random() * 160; }
          toward(f.gx, f.gy, go * 1.25); f.doing = mates.length ? 'leading its school' : 'looking for others of its kind';
        } else {
          let cx = 0, cy = 0, sx = 0, sy = 0;
          for (const o of mates) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1, space = (art.w * .75 + 4) * tight; cx += e.x; cy += e.y; if (d < space) { sx += dx / d * (1 - d / space); sy += dy / d * (1 - d / space) * .8; } }
          const n = mates.length, hx = l.x * .5 + cx / n * .5 - f.x, hy = l.y * .5 + cy / n * .5 - f.y;
          tx = l.vx * .8 + hx * .022 / tight + sx * 1.3; ty = l.vy * .8 + hy * .022 / tight + sy * 1.1;
          const v = Math.hypot(tx, ty), cap = go * 1.9; if (v > cap) { tx *= cap / v; ty *= cap / v; }
          f.doing = l.with?.o ? `schooling together with the ${lower(spec(l.with.o).name)}s` : l.act ? `following its school ${past(l.act.with)} the ${lower(spec(l.act.with).name)}` : `schooling with ${n} ${n === 1 ? 'other' : 'others'}`;
        }
        // Between darts they also swim in short bursts and glides, each in its own rhythm (McKee et al. 2020, pmc.ncbi.nlm.nih.gov/articles/PMC7661294; Li et al. 2021, PMC7809443).
        if (!(d_ && t >= f.dash.at) && !(l.hover > t && !scare)) { if (!(f.kick?.until > t)) f.kick = { on: !f.kick?.on, until: t + (f.kick?.on ? 4 + Math.random() * 6 : 5 + Math.random() * 5) }; const g = f.kick.on ? 1.28 : .74; tx *= g; ty *= g; f.gait = f.kick.on ? Math.min(2, .9 + Math.hypot(f.vx, f.vy) * .4) : .5; }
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
            toward(f.gx, bottom - Math.abs(Math.sin(t / 9 + i.id)) * 3, go * 1.2); f.nose = s.family === 'cory' ? .16 : .09; f.doing = i.kind === 'kuhli' ? 'wriggling along the sand' : 'searching the sand for food';
          }
        }
        if (s.family === 'cory' && Math.random() < .0004) { f.gulp = 1; f.wait = 0; }
      } else if (way === 'cling') {
        // Plecos hold on to something with their mouth, or lie on the sand. They only swim to get from one place to the next, in short quick dashes (owner).
        // A place is the sand, the glass, the top of a piece of wood or stone, or its steep side, which they climb from the ground.
        let q = f.hold; if (q && (q.o && !rocks.includes(q.o) || q.o && q.o === state.held || (f.late = (f.late ?? 0) + 1) > 2600)) q = f.hold = null;
        const sole = tight(art)[3] - art.h / 2 - 1, reach_ = art.w * .27;
        if (!q || q.left < 0 && !f.up) {
          f.late = 0; q = null; const roll = Math.random(), big = rocks.filter(o => o.group === 'rock' && box(o).w > art.w * .5 && box(o).h > 16), dear = favorites(i).filter(o => big.includes(o)), from = dear.length && Math.random() < .5 ? dear : big, o = roll < .6 && big.length ? from[Math.floor(Math.random() * from.length)] : null, left = (night ? 260 : 520) + Math.random() * 700;
          if (o) { const b = box(o), it = `the ${lower(spec(o).name)}`;
            const steep = Math.random() < .45; for (let k = 0; k < 14 && !q && !steep; k++) { const x = b.x + b.w * (.12 + Math.random() * .76); if (x < side || x > W - side) continue; const y0_ = ground(x - reach_, o), y1_ = ground(x + reach_, o), ym = ground(x, o); if (y0_ && y1_ && ym && Math.abs(y1_ - y0_) < reach_ * 1.5 && Math.abs((y0_ + y1_) / 2 - ym) < 7 && ym > top + 10) q = { is: 'top', o, x, left, plan: `stuck to ${it}, scraping off algae`, rest: `resting on ${it}` }; }
            for (let k = 0; k < 12 && !q; k++) { const w_ = Math.random() < .5 ? -1 : 1, y = b.y + b.h * (.3 + Math.random() * .4), e0 = flank(o, w_, y - reach_), e1 = flank(o, w_, y + reach_), em = flank(o, w_, y); if (e0 && e1 && em && Math.abs(e0 - e1) < 12 && em > art.w * .5 && em < W - art.w * .5 && y - reach_ * 2 > top) q = { is: 'side', o, wall: -w_, w: w_, y, left, plan: `stuck to the side of ${it}`, rest: `stuck to the side of ${it}` }; }
          }
          // Flat on the back wall, or on the face of a large stone or trunk: then we see it from above.
          if (!q && !baby(i) && Math.random() < (o ? .8 : .6) || !baby(i) && o && Math.random() < .3) for (let k = 0; k < 16; k++) {
            const m = art.w * .34, b = o && box(o), x = o ? b.x + b.w * (.15 + Math.random() * .7) : art.w * .55 + Math.random() * (W - art.w * 1.1), low_y = o ? b.y + b.h : land().rim[Math.max(0, Math.min(W - 1, Math.round(x)))] - m, y = o ? b.y + b.h * (.15 + Math.random() * .7) : top + m + Math.random() * Math.max(0, low_y - top - m); if (y > low_y || o && !face(o, x, y, m)) continue;
            q = { is: 'wall', o, x, y, turn: -Math.PI / 2 + (Math.random() - .5) * (Math.random() < .3 ? 5 : 1.8), left: left * 1.2, plan: o ? `stuck to the ${lower(spec(o).name)}, scraping off algae` : 'stuck to the back wall, scraping off algae', rest: o ? `resting on the face of the ${lower(spec(o).name)}` : 'resting on the back wall' }; break;
          }
          if (!q) q = roll > .8 ? { is: 'glass', wall: roll > .9 ? 1 : -1, y: TOP + (SAND - TOP) * (.3 + Math.random() * .45), left, plan: 'stuck to the glass, eating algae', rest: 'resting on the glass' } : { is: 'sand', x: side + Math.random() * (W - side * 2), left: left * .8, plan: 'resting on the sand', rest: 'resting on the sand' };
          f.hold = q; if (q.o && dear.includes(q.o)) { hooks.spot?.(i); heart(f); }
        }
        f.touch = true; const speed = 3.2 * slow * (s.room >= 25 ? 1.15 : 1), idle = Math.sin(t / 260 + i.id) > .2; f.wall = q.wall ?? 0; if (q.left >= 0 && f.still) q.left--;
        if (q.is === 'sand' || q.is === 'top') {
          const surf_ = x => q.is === 'sand' ? foot(x, 3) + 1 : ground(x, q.o), a0 = surf_(q.x - reach_), a1 = surf_(q.x + reach_), ang = q.is === 'top' && a0 && a1 ? Math.atan2(a1 - a0, reach_ * 2) : 0, y = (surf_(q.x) ?? f.y + sole) - sole * Math.cos(ang) + (q.is === 'top' ? 1 : 0), far = Math.hypot(q.x - f.x, y - f.y);
          if (far > 6 && !(f.still && far < 12)) { f.still = false; f.on = far < 16 ? q.o ?? null : null; const same = q.is === 'sand' && Math.abs(f.y - y) < 26; f.doing = same ? 'gliding along the floor' : q.o ? `dashing over to the ${lower(spec(q.o).name)}` : 'dashing down to the sand'; toward(q.x, same ? foot(f.x, 3) + 1 - sole : y - Math.min(14, Math.abs(q.x - f.x) * .12), same ? speed * .55 : speed); }
          else { f.still = true; f.on = q.o ?? null; f.touch = true; f.nose = ang * f.dir; if (!idle && q.is === 'top') { const nx = q.x + f.dir * .1, n0 = ground(nx + f.dir * reach_, q.o); if (n0 && Math.abs(n0 - ground(q.x, q.o)) < reach_ * .9 && nx > side && nx < W - side) q.x = nx; else f.face = -f.dir; } tx = (q.x - f.x) * .3; ty = (y - f.y) * .3; f.vx *= .3; f.vy *= .3; f.doing = idle ? q.rest : q.plan; }
        } else if (q.is === 'wall') {
          const m = art.w * .34, level = f.dir > 0 ? 0 : Math.PI, near__ = (a_, b) => Math.atan2(Math.sin(a_ - b), Math.cos(a_ - b)); f.behind = !q.o;
          if (!q.on) { f.still = false; const d = toward(q.x, q.y, speed); f.doing = q.o ? `dashing over to the ${lower(spec(q.o).name)}` : 'dashing over to the back wall'; if (d < 6) { q.on = true; q.ang = level; } }
          if (q.on) { // it turns slowly, creeps forward over the wall, and turns level again before it lets go
            const done = q.left < 0, want = done ? near__(q.ang, 0) ** 2 < near__(q.ang, Math.PI) ** 2 ? 0 : Math.PI : q.turn, off = near__(want, q.ang); q.ang += Math.max(-.05, Math.min(.05, off * .12)); f.flat = true; f.still = true; f.on = q.o ?? null; f.vx *= .3; f.vy *= .3; const go_ = !done && !idle && Math.abs(off) < .3 ? .16 : 0;
            if (go_) { const nx = q.x + Math.cos(q.ang) * go_, ny = q.y + Math.sin(q.ang) * go_, free_ = q.o ? face(q.o, nx, ny, m) : nx > art.w * .5 && nx < W - art.w * .5 && ny > top + m && ny < land().rim[Math.round(nx)] - m * .8; if (free_) { q.x = nx; q.y = ny; } else q.turn = q.ang + (i.id & 1 ? 1 : -1) * (1.2 + Math.random()); if (Math.random() < .003) q.turn += (Math.random() - .5) * 1.6; }
            tx = (q.x - f.x) * .3; ty = (q.y - f.y) * .3; f.doing = idle || done ? q.rest : q.plan; f.crawl = go_ ? .1 : Math.abs(off) > .1 ? .16 : .015; if (done && Math.abs(near__(want, q.ang)) < .12) { f.face = Math.cos(want) > 0 ? 1 : -1; f.side = f.face; f.hold = null; f.flat = false; f.still = false; }
          }
        } else { // up a wall: to its foot along the ground, then up, and down again before it goes elsewhere
          const wallX = y => q.is === 'glass' ? q.wall < 0 ? 0 : W : flank(q.o, q.w, y) ?? f.edge ?? f.x, base_ = foot(f.x, q.o ? q.o.y : 3) - art.w * .42, x0_ = q.is === 'glass' ? q.wall < 0 ? side : W - side : wallX(b_(q)) + q.w * art.w * .46;
          if (!f.up) { f.still = false; f.on = null; const gone = Math.max(side, Math.min(W - side, x0_)), d = toward(gone, bottom, speed * .8); f.doing = d > 40 ? f.y < bottom - 12 ? 'dashing down to the ground' : 'gliding along the floor' : 'about to climb'; if (Math.abs(gone - f.x) < 6 && f.y > bottom - 9) { if (q.left < 0) f.hold = null; else { f.up = q.wall; f.y = f.y; } } }
          if (f.up) { const done = q.left < 0, to = done ? base_ + 8 : q.y, d = to - f.y; ty = Math.max(-1.2, Math.min(1.4, d * .2)); f.edge = q.is === 'glass' ? wallX(f.y) : wallX(f.y - reach_ * 1.2); f.still = Math.abs(d) < 6 && !done; if (!done && f.still) { q.y += idle ? 0 : Math.sin(t / 90 + i.id) * .12; } f.on = q.o ?? null; f.doing = done ? 'climbing down' : f.still ? idle ? q.rest : q.plan : q.o ? `climbing the ${lower(spec(q.o).name)}` : 'climbing the glass'; if (done && f.y > base_) { f.up = 0; f.hold = null; f.on = null; } }
        }
      } else if (way === 'perch') {
        // Gobies have no use for open water: they sit on their fins on a stone and hop to the next one. The blue neon goby creeps on and scrapes while it sits.
        const creep = i.kind === 'neongoby', stones = rocks.filter(o => o.group === 'rock'), s_ = f.seat;
        if (!s_ || f.wait-- < 0 || s_.on && !rocks.includes(s_.on)) {
          const love = favorites(i).filter(o => o.group === 'rock'), close = stones.filter(o => Math.abs(o.x * W - f.x) < 300), from = love.length && Math.random() < .4 ? love : close, o = Math.random() < .72 && from.length ? from[Math.floor(Math.random() * from.length)] : null;
          const x = Math.min(W - side, Math.max(side, o ? o.x * W + (Math.random() - .5) * box(o).w * .6 : f.x + (Math.random() - .5) * 260)), high = o && ground(x, o); f.seat = { x, on: high && high > TOP + 40 ? o : null }; f.wait = creep ? 260 + Math.random() * 420 : 70 + Math.random() * 260; f.hops = 0;
        }
        const q = f.seat, sole = tight(art)[3] - art.h / 2 + 1, floor_ = (q.on && ground(q.x, q.on) || foot(q.x, 4)) - sole, far = Math.hypot(q.x - f.x, floor_ - f.y), it = q.on ? `the ${lower(spec(q.on).name)}` : 'the sand';
        if (far > 7) { f.hops++; f.doing = `hopping over to ${it}`; toward(q.x, floor_ - Math.min(26, Math.abs(q.x - f.x) * .3), creep ? 2.6 : f.hops % 22 < 14 ? 4.4 : .8); f.wait = Math.max(f.wait, 40); if (f.hops > 260) f.seat = null; }
        else { tx = (q.x - f.x) * .2; ty = (floor_ - f.y) * .3; f.vx *= .4; f.vy *= .4; if (creep && !rest) { const nx = q.x + f.dir * .16, y_ = q.on ? ground(nx, q.on) : foot(nx, 4); if (!y_ || Math.abs(y_ - sole - floor_) > 3 || nx < side || nx > W - side) f.face = -f.dir; else q.x = nx; f.doing = `scraping the thin green layer off ${it}`; } else { f.doing = `sitting on ${it}, watching`; if (Math.random() < .008) f.face = -f.dir; } }
        f.on = q.on && far < 14 ? q.on : null; f.still = far <= 7;
      } else if (way === 'ghost') {
        // The black ghost hides while it is light and explores in the dark, swimming forward and backward alike.
        const dens = rocks.filter(o => ['hollow', 'log', 'mosslog', 'roots', 'stump', 'arch', 'span', 'tangle'].includes(o.kind)), den = dens.length ? dens.reduce((p, q) => box(q).w > box(p).w ? q : p) : null, dim = rest || now === 'amber' && Math.sin(t / 700 + i.id) > .2; if (dim) f.out = t + 60;
        if (!dim) { const b = den && box(den), out_ = f.den ||= den && den.x > .5 ? -1 : 1, x = Math.min(W - side, Math.max(side, b ? b.x + b.w / 2 + out_ * (b.w / 2 - art.w * .14) + Math.sin(t / 90) * 9 : W * .12)), d = toward(x, bottom - (b ? Math.min(b.h * .22, 26) : 0), 1.9); f.doing = d > 30 ? 'slipping back into its hiding place' : `peeking out from ${den ? `behind the ${lower(spec(den).name)}` : 'a corner'}, waiting for the dark`; f.behind = !!den && d < 120; f.face = d < 40 ? out_ : 0; } // only its head looks out
        else {
          f.den = 0; if (!f.gx || Math.hypot(f.gx - f.x, f.gy - f.y) < 16 || f.wait-- < 0) { const to = Math.random() < .5 && rocks.length ? rocks[Math.floor(Math.random() * rocks.length)].x * W : side + Math.random() * (W - side * 2); f.gx = Math.min(W - side, Math.max(side, to)); f.gy = top + (bottom - top) * (.35 + Math.random() * .6); f.back_ = Math.random() < .42; f.wait = 260; }
          toward(f.gx, f.gy, 1.9 * slow); const to = Math.sign(f.gx - f.x) || 1; if (Math.abs(f.gx - f.x) > 20) f.face = f.back_ ? -to : to; f.back = f.back_; f.doing = f.back_ ? 'gliding backward through the dark' : 'exploring in the dark, feeling its way with electricity';
        }
      } else {
        // Guppies, gouramis, goldfish and cichlids swim where they like; pairs and groups drift back together.
        const pals = way === 'play' ? fam[s.family] : kin[stock(i.kind)], pal = pals.length > 1 && near(f, pals, 400), high = way === 'play' || s.zone === 'top', deep = s.zone === 'bottom';
        if (way === 'play' && !rest && pal && (f.parade > 0 || Math.random() < (mood === 'playful' ? .006 : .002))) {
          f.parade = f.parade > 0 ? f.parade - 1 : 60; if (f.parade % 20 < 12) f.show = 5; const e = fishAt(pal), k = t / 5 + i.id;
          toward(e.x + Math.cos(k) * 34, e.y + Math.sin(k) * 14, 2.6); f.doing = `showing off to ${a(pal)}`;
        } else {
          if (f.gx === 0 || f.wait-- < 0 || s.zone !== 'film' && Math.hypot(f.gx - f.x, f.gy - f.y) < 10) {
            const e = pal && Math.random() < (isBetta(i.kind) ? 0 : .7) ? fishAt(pal) : null, his = nests(i) && i.nest?.n > .2 && Math.random() < .4 && nestOf(i), shade = !his && roof.length && (mood === 'shy' || isBetta(i.kind)) && Math.random() < .5 && roof[Math.floor(Math.random() * roof.length)], bush = !his && !shade && mood === 'shy' && rocks.filter(o => o.group === 'plant');
            f.gx = e ? e.x + (Math.random() < .5 ? -1 : 1) * (art.w * .55 + shapeOf(pal).w * .5 + Math.random() * 40) : shade ? shade.x * W + (Math.random() - .5) * 30 : bush?.length ? bush[Math.floor(Math.random() * bush.length)].x * W : side + Math.random() * (W - side * 2);
            if (his) f.gx = his.x + Math.random() * 30 - 15; f.gy = his ? top + 12 : e ? e.y + (Math.random() - .5) * art.h * .9 : shade ? top + 14 : top + (deep ? .62 : 0) * (bottom - top) + Math.random() * (bottom - top) * (deep ? .38 : high ? .55 : 1); f.wait = 70 + Math.random() * (mood === 'lazy' ? 260 : 130);
            if (s.zone === 'film') { f.gy = top + Math.random() * 18; f.wait = 90 + Math.random() * 260; }
            const nook = i.kind === 'paro' && Math.random() < .6 && rocks.filter(o => ['almond', 'arch', 'pot', 'coco', 'log', 'hollow', 'crypt'].includes(o.kind)), o_ = nook?.length && nook[i.id % nook.length]; if (o_) { f.gx = o_.x * W + (Math.random() - .5) * box(o_).w * .8; f.gy = bottom - Math.random() * 24; f.wait = 160 + Math.random() * 300; }
            f.plan = o_ ? `keeping close to the ${lower(spec(o_).name)}` : s.zone === 'film' ? 'hanging still under the surface, watching for something small' : his ? 'staying close to his bubble nest' : e ? `swimming with ${a(pal)}` : shade ? `resting in the shade of the ${lower(spec(shade).name)}` : bush?.length ? 'hiding among the plants' : aged ? 'taking it slowly, it is an old fish' : mood === 'lazy' ? 'taking it easy' : s.family === 'goldfish' && Math.random() < .5 ? 'looking around for something to eat' : 'exploring the tank';
          }
          toward(f.gx, f.gy, go * 1.15); f.doing = rest ? 'resting for the night' : f.plan;
        }
      }
      const ax_ = tx, ay_ = ty;
      // Everyone keeps a little room, so different kinds do not swim as one knot.
      if (!food && !dance && !watched.has(i.id) && way !== 'cling' && !(way === 'perch' && f.still && !f.deed) && !f.leap) for (const o of all) if (o !== i && f.kiss?.o !== o && f.court?.o !== o && f.deed?.o !== o && (way !== 'school' || o.kind !== i.kind) && !crawls(o) && !fishAt(o).cave) { const e = fishAt(o), dx = f.x - e.x, dy = f.y - e.y; if (Math.abs(dx) > 220 || Math.abs(dy) > 200) continue; const b = shapeOf(o), big = Math.min(s.room, FISH[o.kind].room) >= 8, nx = dx / ((art.w + b.w) * .45), ny = dy / ((art.h + b.h) * (big ? .4 : .5)), d = Math.hypot(nx, ny) || 1; if (d < 1) { const k = (1 - d) * (f.act ? big ? 1 : .5 : big ? 2.4 : 1.3); tx += (nx || .1) / d * k; if (way !== 'low') ty += (ny || .1) / d * k; } }
      if (f.home && !food) { const h = f.home; if (way !== 'low' && !isBetta(i.kind)) { h.x = Math.min(W - side, Math.max(side, h.x + (tx - ax_) * .5)); if (way === 'school' || way === 'play') h.y = Math.min(bottom, Math.max(top + 2, h.y + (ty - ay_) * .35)); } tx = ax_; ty = ay_; } // two that lie in each other's way move their beds, not each other
      // Fish swim nose first (owner). One that has to face a certain way in the end still turns around to get there, and only backs up over the last bit, slowly. The black ghost is the one that really swims backward.
      if (way !== 'ghost' && way !== 'cling' && !f.back) {
        const far = toward.far ?? 0; if (f.face && far * f.face < 0 && Math.abs(far) > art.w * (f.round ? .3 : .55)) { f.round = true; f.face = Math.sign(far); } else f.round = false;
        f.slid = f.vx * f.dir < -.1 ? (f.slid ?? 0) - f.vx * f.dir : 0; if (f.slid > art.w * .5) f.about = t + 40; if (f.about > t && f.face && Math.abs(f.vx) > .1) f.face = Math.sign(f.vx); // a slow drift that goes on too long
        const to = f.face || f.dir, slow_ = .8; if (f.face && tx * to < -slow_) tx = -slow_ * to; if (f.face && f.vx * to < -slow_) f.vx *= .7;
      }
      f.vx += (tx - f.vx) * .16; f.vy += (ty - f.vy) * .14;
      f.x += f.vx; f.y += f.vy;
      if (flow && !food && !LOWLY.has(way)) f.x -= .35; // the current pushes back a little
      if (Math.abs(f.vx) > .3 + Math.abs(f.vy) * .4 && Math.sign(f.vx) !== f.dir && t - (f.spun ?? -99) > 10 && !f.flare && !(f.kiss && Math.abs(f.kiss.at.x - f.x) < art.w)) { f.dir = Math.sign(f.vx); f.spun = t; }
      if (f.face) f.dir = f.face;
      if (way === 'cling') { if (f.court || f.act || f.deed || food) { f.up = 0; f.hold = null; f.still = false; f.on = null; } else if (!f.wall) f.up = 0; }
      if (f.up && f.hold?.is === 'side') { const x = f.edge + f.hold.w * (mouthOf(art, true)[1] - 1); f.x += Math.max(-3, Math.min(3, x - f.x)); f.vx = 0; } else if (f.up) { const m = way === 'cling' ? mouthOf(art, true)[1] : art.h * .5 - 1; f.x = f.up < 0 ? m : W - m; f.y = Math.max(TOP + dip + art.w / 2 + 2, f.y); f.vx = 0; } else if (f.x < side) { f.x = side; f.vx = Math.abs(f.vx); } else if (f.x > W - side) { f.x = W - side; f.vx = -Math.abs(f.vx); }
      if (!f.touch) f.y = Math.max(f.wasUp && f.y < top ? f.y + .8 : top, Math.min(Math.max(top, bottom), f.y)); f.wasUp = f.touch || f.wasUp && f.y < top;
      if (f.deed && f.touch && f.gap > 10 && !['sip', 'shoot'].includes(f.deed.is) && (f.deed.far = (f.deed.far ?? 0) + 1) < 200) { f.deed.t0++; f.deed.until++; } // its time starts when it has arrived
      f.lean = (f.lean ?? 0) + (f.nose - (f.lean ?? 0)) * .22;
      f.x = x0 + Math.max(-12, Math.min(12, f.x - x0)); f.y = y0 + Math.max(-5, Math.min(5, f.y - y0)); // nothing ever jumps
      f.beat += f.gait ? f.gait * (aged ? .8 : 1) : (way === 'cling' ? f.flat ? f.crawl : f.still ? .02 : .2 : .28) * (aged ? .7 : 1) + Math.hypot(f.vx, f.vy) * .45; if (way === 'perch' && f.still && !f.deed) f.beat = b0 + .1; if (f.back) f.beat = b0 - .55;
      f.beat = Math.min(f.beat, b0 + 2); // there are 8 pictures in one tail beat: with more than 2 per step the tail seems to stand still or jump
      // The nose points where it swims, instead of sliding up and down with a level body.
      const small = (way === 'school' || way === 'play') && !f.touch && !f.nose && !f.lie && !f.roll && !f.flare; // only small fish; the others stay level (owner)
      f.tilt = (f.tilt ?? 0) + ((small ? Math.max(-.6, Math.min(.6, Math.atan2(f.y - y0, Math.abs(f.x - x0) + 1.4))) : 0) - (f.tilt ?? 0)) * .3;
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
    breathe(now); wings(night, now);
    for (const b of bits) { if (b.is === 'heart') b.y -= .8; else if (b.is === 'spark') { b.x += b.vx; b.y += b.vy; b.vx *= .86; b.vy *= .86; } else if (b.is === 'rain') b.y += 9; else if (b.is === 'fall') { b.y += 5; if (b.y > b.foot) b.until = 0; } else if (b.to) { const left = Math.max(1, b.until - t); b.x += (b.to[0] - b.x) / left; b.y += (b.to[1] - b.y) / left; } else if (b.is === 'egg') { if (!b.still && b.y < b.foot) { b.x += b.vx; b.y += b.own ? .55 : .9; } } else if (b.is === 'fly') { if (b.hit) b.y = Math.min(TOP + dip + 1, b.y + 2.4); else { b.x = b.x0 + Math.sin(t / 6) * 7; b.y = TOP - 13 + Math.sin(t / 3.3) * 2; } } else if (b.is === 'jet') { b.x += b.vx; b.y += b.vy; b.vy += .34; } else if (b.is === 'sand') { b.x += b.vx; b.y += b.vy; b.vy += .35; } }
    bits = bits.filter(b => t < b.until);
    // Released animals swim off to the side.
    for (const l of leaving) { l.f.dir = 1; l.f.x += 4 + l.f.speed; l.f.y += Math.sin(t / 4) * .8; l.f.beat += 1.6; }
    leaving = leaving.filter(l => l.f.x < W + 160);
  }

  /* ----- drawing ----- */
  // Dots that shine get their color at the very end, after light and shade. halo: a soft light around them.
  let gleams = new Map(), halo = new Map();
  function shine(i, f, s, x0, y0, flip) {
    const strong = NEON.has(i.kind), light = lightNow(), asleep = light === 'night' || light === 'moon', want = asleep ? 0 : light === 'day' ? .72 : 1;
    f.sheen = f.sheen === undefined || still ? want : f.sheen + (want - f.sheen) * (1 - .98 ** Math.max(0, t - (f.seen ?? t))); f.seen = t; const L = f.sheen, x1 = Math.round(x0), y1 = Math.round(y0), at = ((t * .022 + mix(Math.abs(i.id) * 3) * 3) % 3) - .4, spread = strong ? L > .5 ? (L - .5) * .75 : 0 : 0;
    for (let j = 0; j < s.h; j++) for (let q = 0; q < s.w; q++) {
      const v = s.d[j * s.w + q]; if (v < 8) continue; const b = base(v - 7), blue = BLUES.has(b), red = strong && REDS.has(b); if (!blue && !red) continue;
      const x = x1 + (flip ? s.w - 1 - q : q), y = y1 + j; if (x < 0 || x >= W || y < 0 || y >= H) continue; const k = y * W + x, u = q / s.w, spark = Math.max(0, 1 - Math.abs(u - at) / .1) * Math.min(1, L * 1.2);
      if (!strong) { if (spark > .05) gleams.set(k, [v, [214, 250, 255], spark * .6]); continue; }
      if (red) { if (b === COLOR.pink && L > .4) continue; gleams.set(k, L > .4 ? [v, [255, 74, 96], (L - .4) * .95] : [v, [128, 112, 156], (.4 - L) * 1.7]); continue; }
      const turn = .5 + .5 * Math.sin(u * 5 + f.x * .03 + (f.lean || f.tilt || 0) * 5 + f.beat * .12), bright = mixed([54, 138, 255], [30, 232, 224], turn), dark = [98, 78, 196]; // it turns from blue to green with the angle
      let to = mixed(dark, bright, Math.min(1, L / .7)); if (Math.floor((v - 8) / N) === 2 && L > .3) to = mixed(to, [226, 255, 252], .3); to = mixed(to, [240, 255, 255], spark * .85); gleams.set(k, [v, to, .55 + .4 * L]);
      if (spread > 0) for (let e = 1; e < 6; e++) for (const g_ of [k - e * W, k + e * W, k - e, k + e]) { const a_ = spread * (1 - e / 6); if (g_ >= W * TOP && g_ < W * H && a_ > (halo.get(g_) ?? 0)) halo.set(g_, a_); }
    }
  }
  const glow = out => {
    const put_ = (k, to, a_) => { const n = out[k], r = n & 255, g_ = n >> 8 & 255, b = n >> 16 & 255; out[k] = (255 << 24 | Math.round(b + (to[2] - b) * a_) << 16 | Math.round(g_ + (to[1] - g_) * a_) << 8 | Math.round(r + (to[0] - r) * a_)) >>> 0; };
    for (const [k, a_] of halo) if (!gleams.has(k)) put_(k, [96, 226, 255], a_);
    for (const [k, [v, to, a_]] of gleams) if (sheet[k] === v && veil[k] & 64) put_(k, to, Math.min(1, a_)); // not where something stands in front
  };
  let sign = 0; // 8 for bubbles, which are shaded like the water around them. 128 while signs are drawn: hearts, clouds and marks are not in the water, so shade and tea leave them alone
  const dot = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) { sheet[y * W + x] = v; veil[y * W + x] = sign === 8 ? 8 : 64 | sign; } };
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
  // Lying on its side it looks flat. Upside down is for eggs under a leaf.
  const flat_ = new WeakMap(), over_ = new WeakMap(), remade = (map, s, h, row) => { if (map.has(s)) return map.get(s); const d = new Uint8Array(s.w * h), f = s.f && new Int8Array(s.w * h); for (let y = 0; y < h; y++) { const q = row(y) * s.w; d.set(s.d.subarray(q, q + s.w), y * s.w); if (f) f.set(s.f.subarray(q, q + s.w), y * s.w); } const out = { w: s.w, h, d, f }; map.set(s, out); return out; };
  const lying = s => { const h = Math.max(4, Math.round(s.h * .62)); return remade(flat_, s, h, y => Math.min(s.h - 1, Math.floor((y + .5) / h * s.h))); }, upside = s => remade(over_, s, s.h, y => s.h - 1 - y);
  // Nose up or down, or leaning to put its mouth on something: the whole picture turns around its middle.
  // Three slides, across, down and across (Paeth 1986), move every dot and lose none, so a turned fish stays as thick as a level one. Sliding only once made it look deflated (owner).
  const turned_ = new WeakMap();
  function leaning(s, a_) {
    const k = Math.round(a_ / .08); if (!k) return s; if (!turned_.has(s)) turned_.set(s, {}); const all = turned_.get(s); if (all[k]) return all[k];
    const an = k * .08, side_ = Math.tan(an / 2), fall = Math.sin(an), co = Math.cos(an), si = Math.abs(fall), w = Math.ceil(s.w * co + s.h * si) + 4, h = Math.ceil(s.h * co + s.w * si) + 4, d = new Uint8Array(w * h), f = s.f && new Int8Array(w * h);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const v = s.d[y * s.w + x]; if (!v) continue; const cy = y - (s.h >> 1), x1 = x - (s.w >> 1) - Math.round(side_ * cy), y1 = cy + Math.round(fall * x1), x2 = x1 - Math.round(side_ * y1) + (w >> 1), y2 = y1 + (h >> 1);
      if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) continue; d[y2 * w + x2] = v; if (f) f[y2 * w + x2] = s.f[y * s.w + x];
    }
    return all[k] = { w, h, d, f };
  }
  // Head up with the belly on the side glass. wall: -1 left, 1 right.
  function climbing(s, wall) {
    if (!stood.has(s)) stood.set(s, {}); const all = stood.get(s); if (all[wall]) return all[wall];
    const w = s.h, h = s.w, d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + (wall > 0 ? x : w - 1 - x)] = s.d[x * s.w + (s.w - 1 - y)];
    return all[wall] = { w, h, d, f: null };
  }
  // A flat picture turned to any side: first by quarters, then by leaning the rest.
  const quarters = new WeakMap();
  function facing(s, a_) {
    const n = Math.round(a_ / (Math.PI / 2)), k = (n % 4 + 4) % 4; if (!quarters.has(s)) quarters.set(s, {}); const all = quarters.get(s);
    if (!all[k]) { const odd = k & 1, w = odd ? s.h : s.w, h = odd ? s.w : s.h, d = new Uint8Array(w * h), f = s.f && new Int8Array(w * h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const [u, v] = k === 0 ? [x, y] : k === 1 ? [s.h - 1 - y, x] : k === 2 ? [s.w - 1 - x, s.h - 1 - y] : [y, s.w - 1 - x]; d[v * w + u] = s.d[y * s.w + x]; if (f) f[v * w + u] = s.f[y * s.w + x]; } all[k] = { w, h, d, f }; }
    return under(leaning(all[k], a_ - n * Math.PI / 2));
  }
  // The light comes from above, whichever way it is turned: the lower part of the body and of every fin lies in its own shade.
  const under_ = new WeakMap();
  function under(s) {
    if (under_.has(s)) return under_.get(s); const { w, h, d } = s, f = new Int8Array(w * h);
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { if (!d[y * w + x]) continue; let e = y; while (e < h && d[e * w + x]) e++; const long = e - y; for (let k = y; k < e; k++) { const q = (k - y) / long, own = s.f?.[k * w + x] || 10; f[k * w + x] = Math.max(6, own - (q > .78 ? 2 : q > .5 ? 1 : 0)); } y = e; }
    const out = { w, h, d, f }; under_.set(s, out); return out;
  }
  // Its shadow on the wall behind it, a little lower and softer at the edge.
  function wallShade(s, x, y) { x = Math.round(x) + 3; y = Math.round(y) + 5; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { if (!s.d[j * s.w + i]) continue; const u = x + i, v = y + j; if (u < 0 || u >= W || v < TOP + 2 || v >= H) continue; const k = v * W + u, n = veil[k]; if (n & 80) continue; const edge_ = !s.d[(j + 1) * s.w + i] || !s.d[j * s.w + i + 1] || !s.d[j * s.w + i - 1]; if (edge_ && (u + v) % 2) continue; veil[k] = n & 8 | 16 | ((n & 7) === 4 ? 2 : deeper(n, 2)); } }
  // Plants sway row by row, so one picture gives a new pose in every frame. The wave runs along the tank from left to right.
  const swayOf = (i, s) => { const k = t * Math.PI / 36 - i.x * 5 + i.id, float = FLOATS.has(i.kind), foot = float ? s.line : s.h - 3; const deep = float && s.h - s.line > 70; return j => { const d = foot - j; return float ? d < 0 ? deep ? Math.sin(k + d / 34) * Math.min(7, -d / 16) : Math.sin(k - d / 9) * Math.min(3, -d / 7) : 0 : Math.sin(k + d / 26) * Math.min(6, Math.max(0, d) / 14); }; };
  // The current bends what stands in it.
  const bent = i => tank.looks[tank.at].theme === 'stream' && i.group === 'plant' && !FLOATS.has(i.kind) ? -9 - Math.sin(t / 9 + i.x * 20) * 2.5 : 0;

  /* ----- oxygen from the plants ----- */
  // Pearling: in good light a leaf gives off oxygen faster than the water takes it up. Silvery beads form at many points under and along the edges of the leaves, cling there, grow, and let go one by one. Only a few at a time, so the leaves stay clear (owner).
  // A small wound does it differently: a fast string of tiny bubbles from one single point, all the way up in a line (ukaps.org, buceplant.com, forum.aquariumcoop.com).
  const leaves = new Map(); let rising = [];
  const spots = o => { // the points on a plant where beads can hang
    const s = shapeOf(o), has = leaves.get(o.id); if (has?.s === s) return has;
    const all = [], at = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.d[y * s.w + x] > 3;
    for (let k = 0; k < 400 && all.length < Math.min(4, 1 + s.w * s.h / 4200); k++) { const u = Math.floor(mix(o.id * 31 + k * 7) * s.w), v = Math.floor(mix(o.id * 17 + k * 13) * s.h * .86); if (at(u, v) && (k % 3 === 0 || !at(u, v + 1) && !at(u, v + 2) && (at(u - 1, v) || at(u + 1, v))) && all.every(p => Math.hypot(p.u - u, p.v - v) > 18)) all.push({ u, v: v + 1, r: 0, most: .8 + mix(k * 3 + o.id) * .9, wait: mix(k * 5 + o.id) * 900 }); }
    let tip = null; if (mix(o.id * 5) < .4) for (let v = 1; v < s.h * .5 && !tip; v++) for (let u = 1; u < s.w - 1; u++) if (at(u, v)) { tip = { u, v: v - 1 }; break; }
    const out = { s, all, tip }; leaves.set(o.id, out); return out;
  };
  const hang = (o, p, s, b = box(o), bend = bent(o), sway = swayOf(o, s)) => { const j = p.v; return { x: b.x + p.u + Math.round(bend * ((s.h - j) / 100) ** 1.5) + Math.round(sway(j)), y: b.y + j }; };
  function breathe(now) {
    const green = here().filter(i => i.group === 'plant' && part(i) >= .5 && !FLOATS.has(i.kind)), lit = now !== 'night' && now !== 'moon', power = lit ? now === 'grow' ? 1.5 : 1 : 0, flow = tank.looks[tank.at].theme === 'stream' ? 1 : 0;
    for (const o of green) {
      const { s, all, tip } = spots(o);
      for (const p of all) { if (p.wait > 0) { p.wait -= power; continue; } if (p.r < p.most) { p.r += .009 * power; continue; } if (rising.length < 70 && lit && Math.random() < .02) { const { x, y } = hang(o, p, s); if (y > TOP + 14) rising.push({ x, y, x0: x, r: p.r, k: Math.random() * 9 }); p.r = 0; p.wait = 300 + Math.random() * 1300; } }
      if (tip && lit && (t + o.id * 97) % 900 < 420 && (t + o.id) % 5 === 0 && rising.length < 90) { const { x, y } = hang(o, tip, s); if (y > TOP + 24) rising.push({ x, y, x0: x, r: (t + o.id) % 15 ? .6 : 1, line: true, k: o.id }); }
    }
    for (const b of rising) { // a string keeps its line, a bead wobbles more the larger it is
      if (b.y <= TOP + dip + 3) { b.stay = (b.stay ?? 0) + 1; continue; }
      b.y -= b.line ? 1.5 : .8 + b.r * .35; b.x0 -= flow * .8; b.r += .002; b.x = b.x0 + (b.line ? Math.sin(b.y / 26 + b.k) * 2 : Math.sin(b.y / 7 + b.k) * (.4 + b.r * .7));
    }
    rising = rising.filter(b => !b.stay || b.stay < (b.line ? 3 : 14));
  }
  // One bead: a bright glint above, clear inside, and a cool rim below.
  function bead(x, y, r, color, clear) {
    x = Math.round(x); y = Math.round(y); const glint = color ? c.white : clear, skin = color ? c['w1'] : clear, low = color ? c.w4 : clear;
    if (r < .9) return dot(x, y, glint);
    if (r < 1.6) { dot(x, y, glint); dot(x + 1, y, skin); dot(x, y + 1, skin); return dot(x + 1, y + 1, low); }
    for (const [j, k] of [[0, -1], [1, -1], [-1, 0], [-1, 1]]) dot(x + j, y + k, skin); for (const [j, k] of [[2, 0], [2, 1], [0, 2], [1, 2]]) dot(x + j, y + k, low); dot(x, y, glint); if (r > 2.2) dot(x + 1, y, glint);
  }

  /* ----- insects in the air above the water ----- */
  // Now and then one flies in, rests on a floating plant or at the edge of the water, and flies on. Dragonflies and butterflies come by day, moths at night.
  let wing = null;
  const perch = w => { // where its feet are now
    const o = w.on && here().find(i => i.id === w.on.id); if (w.on && !o) return null;
    if (!o) return { x: w.gx, y: TOP + dip - 1 };
    const s = shapeOf(o), b = box(o); return { x: b.x + w.on.u + Math.round(swayOf(o, s)(w.on.v)), y: b.y + w.on.v };
  };
  function choose_(w) { // a flat leaf that stands clear of the water, or else the side of the tank
    const all = []; for (const o of here()) if (FLOATS.has(o.kind) && part(o) > .4) { const s = shapeOf(o), b = box(o); for (let u = 4; u < s.w - 4; u += 3) { let v = 0; while (v < s.h && !(s.d[v * s.w + u] > 3)) v++; const y = b.y + v; if (y > TOP - 10 && y < TOP + 3 && b.x + u > 26 && b.x + u < W - 26) all.push({ id: o.id, u, v }); } }
    w.on = all.length && Math.random() < .85 ? all[Math.floor(Math.random() * all.length)] : null; if (!w.on) { w.edge = Math.random() < .5 ? -1 : 1; w.gx = w.edge < 0 ? 11 : W - 11; }
  }
  function wings(night, now) {
    if (!wing) {
      if (t % 25 || !bugDue()) return; // once or twice a day (owner)
      const kinds = Object.keys(WINGS).filter(k => WINGS[k].by === (night ? 'night' : 'day')), kind = kinds[Math.floor(Math.random() * kinds.length)], from = Math.random() < .5 ? -1 : 1;
      wing = { kind, x: from < 0 ? -20 : W + 20, y: 6 + Math.random() * 6, vx: 0, vy: 0, dir: -from, mode: 'in', k: 0, born: t }; choose_(wing); if (night && now !== 'night' && now !== 'moon') wing.round = 160 + Math.random() * 160; return;
    }
    const w = wing, fast = w.kind === 'dragonfly' || w.kind === 'damselfly', sway_ = Math.sin(t / 2.1) * (fast ? .6 : 2.4); w.k++; w.beat = (w.beat ?? 0) + 1;
    const go = (x, y, v) => { const dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy) || 1, q = Math.min(v, d * .25); w.vx += (dx / d * q - w.vx) * (fast ? .35 : .16); w.vy += (dy / d * q - w.vy) * .3; w.x += w.vx; w.y += w.vy; if (Math.abs(w.vx) > .4) w.dir = Math.sign(w.vx); return d; };
    if (w.mode === 'in') {
      if (w.round > 0) { w.round--; go(W / 2 + Math.cos(w.k / 13) * W * .17, 11 + Math.sin(w.k / 6.5) * 6, 5); w.y += sway_ * .3; return; } // round and round the lamp
      const p = perch(w); if (!p) return choose_(w); const far = Math.abs(p.x - w.x);
      if (fast && far > 60) { if (!w.stop || t > w.stop.until) w.stop = { x: Math.max(20, Math.min(W - 20, w.x + Math.sign(p.x - w.x) * (50 + Math.random() * 130))), y: 5 + Math.random() * 9, until: t + 16 + Math.random() * 22 }; go(w.stop.x, w.stop.y, 11); return; } // a dash, then hanging still in the air, then another dash
      const d = go(p.x, far > 26 ? 9 + sway_ : p.y - 1, fast ? 5 : 3.2); if (!fast) w.y += sway_ * .35;
      if (d < 3 && far < 3) { Object.assign(w, { mode: 'rest', until: t + 500 + Math.random() * 900, vx: 0, vy: 0, sat: t }); if (w.edge) w.dir = w.edge; hooks.wing?.(w.kind, w.on ? here().find(i => i.id === w.on.id)?.kind : null); }
    } else if (w.mode === 'rest') {
      const p = perch(w); if (!p || t > w.until || state.held && state.held.id === w.on?.id || lure && Math.hypot(lure.x - w.x, lure.y - w.y) < 60) { w.mode = fast && p && Math.random() < .5 ? 'dip' : 'out'; w.k = 0; w.away = w.x < W / 2 ? 1 : -1; w.dips = 3; return; }
      w.x = p.x; w.y = p.y; if (!w.edge && Math.random() < .0015) w.dir *= -1;
    } else if (w.mode === 'dip') { // it taps the water with the tip of its tail, as when it lays its eggs
      const to = w.goal ??= { x: Math.max(40, Math.min(W - 40, w.x + w.away * (34 + Math.random() * 30))), down: false }, d = go(to.x, to.down ? TOP + dip - 3 : 10, 5);
      if (d < 3) { if (!to.down) to.down = true; else { bits.push({ is: 'ring', x: w.x - w.dir * 14, y: TOP + dip + 1, until: t + 14 }); w.goal = null; if (--w.dips <= 0) w.mode = 'out'; } }
    } else { go(w.x + w.away * 60, 5, fast ? 9 : 4); if (!fast) w.y += sway_ * .5; if (w.x < -30 || w.x > W + 30) wing = null; }
  }
  function flutter(night, color) {
    if (!wing || still) return; const w = wing, rest_ = w.mode === 'rest', nap = t - (w.sat ?? 0), open = nap % 150 < 60 ? 'rest' : nap % 150 < 68 || nap % 150 > 142 ? 'half' : 'open', moth = w.kind === 'moth';
    let s = wingShape(w.kind, rest_ ? open : w.mode === 'dip' && w.goal?.down ? 'dip' : 'fly', Math.floor(w.beat * (w.kind.endsWith('fly') ? 1 : .5)), color), foot_ = s.foot, left = s.w / 2 + (w.kind.endsWith('fly') ? w.dir * 9 : 0);
    if (rest_ && w.edge) { s = leaning(s, -1.2); foot_ = s.h / 2 + 6; left = s.w / 2 + w.dir * 5; }
    stamp(s, w.x - left, w.y - foot_ + (rest_ ? 0 : 8), { flip: w.dir < 0, night: night && !color });
  }
  function paint() {
    gleams = new Map(); halo = new Map(); behind.clear(); through.clear();
    const light = lightNow(), night = light === 'night' || light === 'moon', color = tank.color, q = tank.water[tank.at];
    const look = tank.looks[tank.at], tea = look.theme === 'black', line = color ? c.white : night ? 2 : 1, back = color ? tea ? c.t2 : night ? c.w1 : c.w2 : night ? 1 : 2, mark = color ? c.edge : night ? 2 : 1, clear = color ? c.white : night ? 1 : 2, ink = night ? 2 : 1;
    const pool = water(light, color, tank.scenes[tank.at], look); sheet.set(pool[0]); veil.set(pool[1]); bare = pool;
    const surface = TOP + Math.round(dip);
    if (dip > 0) for (let y = TOP; y < surface; y++) sheet.copyWithin(y * W, W * 2, W * 3);
    if (q.w >= 50) { const thick = Math.min(.42, (q.w - 40) / 140); for (let y = surface; y < SAND; y++) for (let x = 0; x < W; x++) if (tone(x + 1, y + 2, thick) === 1) sheet[y * W + x] = color ? c['olive+'] : ink; }
    for (let x = 0; x < W; x++) { const y = surface + Math.round(Math.sin(x / 16 + t / 7) * 1.1 + Math.sin(x / 40 - t / 13) * 1.4); dot(x, y, line); dot(x, y + 1, color ? back : night ? 2 : x % 5 < 2 ? 1 : 2); }
    // Faint streaks show which way the water runs.
    if (look.theme === 'stream') for (let k = 0; k < W / 34; k++) { const long = 9 + mix(k * 7) * 16, y = TOP + 14 + mix(k * 13) * (SAND - TOP - 30), x = W + 30 - (t * (2.2 + mix(k * 3) * 1.6) + mix(k * 17) * (W + 60)) % (W + 60); for (let q = 0; q < long; q++) if (color || q % 3) dot(Math.round(x + q), Math.round(y + Math.sin((x + q) / 23) * 1.5), color ? c.white : ink); }
    // A thin column of air from a stone behind the plants.
    if (look.theme === 'neon') { sign = 8; for (let k = 0; k < 44; k++) { const up = (t * (.011 + mix(k * 5) * .007) + mix(k * 11)) % 1, y = Math.round(SAND - 6 - up * (SAND - TOP - 12)), x = Math.round(W * .8 + Math.sin(up * 9 + k) * (1 + up * 5) + (mix(k * 3) - .5) * (2 + up * 9)); dot(x, y, line); if (up > .5 && k % 3 === 0) dot(x + 1, y, line); } sign = 0; }
    if (!night && light !== 'day' && !(color && look.theme === 'neon')) {
      const half = Math.round(W * .2), mid = W >> 1;
      for (let x = mid - half; x <= mid + half; x++) for (let y = 5; y < 17; y++) {
        const rim = x === mid - half || x === mid + half || y === 5 || y === 16;
        dot(x, y, color ? y > 12 ? c[{ sun: 'white', warm: 'yellow', grow: 'pink', amber: 'gold', tube: 'aqua' }[light]] : rim ? c.edge : c.lilac : y > 12 ? 2 : rim ? 2 : 1);
      }
    }
    const put = i => {
      const b = box(i), deep = !still && i === state.held ? 9 : i.y, wiggle = i.shake > t ? Math.round(Math.sin(t * 2) * 1.6) : 0;
      const move_ = !still && i.group === 'plant' ? swayOf(i, shapeOf(i)) : null; if (color) cast(shapeOf(i), b.x + wiggle, b.y, 6, 3, { sway: move_ });
      stamp(shapeOf(i), b.x + wiggle, b.y, { night, swap: i.group === 'plant', lean: bent(i), sway: !still && i.group === 'plant' ? swayOf(i, shapeOf(i)) : null, form: color, far: color && deep < 3.5 && !FLOATS.has(i.kind) });
      if (!still && i.group === 'plant' && leaves.has(i.id) && !FLOATS.has(i.kind) && part(i) >= .5) { const { s, all } = spots(i), bend = bent(i), sway = swayOf(i, s); for (const p of all) if (p.wait <= 0 && p.r > .5) { const q_ = hang(i, p, s, b, bend, sway); if (q_.y > surface + 6) { sign = 8; bead(q_.x, q_.y, p.r, color, clear); sign = 0; } } }
      if (still || i !== state.held && i.id !== state.pick && !state.mark?.has(i.id)) return;
      const [l, u, w, h] = tight(shapeOf(i)), x0 = b.x + l - 4, x1 = b.x + w + 4, y0 = b.y + u - 4, y1 = b.y + h + 4;
      for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) dot(x, y, (x + t) % 6 < 3 ? mark : clear);
      for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) dot(x, y, (y + t) % 6 < 3 ? mark : clear);
    };
  const show = (i, f = fishAt(i)) => {
      let s = shapeOf(i, Math.floor(f.beat) % 8); const side = still ? f.dir : f.side ?? f.dir; const tall = s.h; if (f.flat && f.hold) s = facing(s, f.hold.ang); else if (f.up) { s = climbing(s, f.up); if (f.down) s = upside(s); } else { if (f.lie) s = lying(s); else if (f.roll) s = upside(s); s = turning(s, Math.abs(side)); if (!still && !f.lie && !f.roll) s = leaning(s, (f.lean ?? 0) + ((f.tilt ?? 0) + (i.kind === 'pencil' && !f.touch ? -.5 : 0)) * Math.abs(side)); } // it levels out while it turns around
      const y = f.y - s.h / 2 + (f.lie ? (tall - s.h) / 2 : 0);
      if (!still && i.id === state.pick) { // a small arrow marks the selected animal
        const ax = Math.round(f.x), ay = Math.round(Math.max(8, y - 7 + Math.sin(t / 3) * 1.5));
        for (let k = 0; k < 7; k++) for (let e = -6 + k; e <= 6 - k; e++) dot(ax + e, ay - 7 + k, k === 0 || Math.abs(e) >= 5 - k ? clear : mark);
      }
      const flip = !f.up && !f.flat && side < 0, mask = !still && f.cave ? hidden(f) : null; if (color && !mask && !f.flat) cast(s, f.x - s.w / 2, y, 4, 5, { flip });
      if (color && f.flat && f.hold) { wallShade(s, f.x - s.w / 2, y); stamp(s, f.x - s.w / 2, y, { night, dim: f.hold.o ? 1 : 2 }); return; }
      stamp(s, f.x - s.w / 2, y, { flip, night, mask, glass: color ? glassOf(i.kind) : null, roof: f.leap || f.dry ? 0 : Math.max(0, TOP + Math.round(dip) - 2) });
      if (color && !mask && (NEON.has(i.kind) || GLINT.has(i.kind)) && !(i.sex && DULL.has(i.kind))) shine(i, f, s, f.x - s.w / 2, y, flip);
    };
    // Food that is grazed on, such as cucumber, lies in front of plants and decor so it stays in sight, but behind the animals that eat it (owner). Small bits float in front.
    const meal = big => { for (const f of flakes) if (!!FOODS[f.food].bites === big) crumb(f, t, (x, y, name) => dot(Math.round(f.x) + x, Math.round(f.y) + y, color ? c[name] : name === 'white' || name === 'cream' || name === 'mint+' ? clear : mark)); };
    const things = here().filter(i => i.group !== 'fish').sort((a, b) => a.y - b.y), moving = still ? here().filter(i => i.group === 'fish') : swimmers();
    if (color) { // shadows first, so everything else lies on top of them
      for (const i of things) { const b = box(i), [l, , w] = tight(shapeOf(i)), rx = (w - l) / 2 + 3, x = b.x + (l + w) / 2; if (FLOATS.has(i.kind)) shadow(x, foot(x, 7), rx, 6, .4); else { shadow(x + rx * .16, b.y + b.h - 3, rx * 1.14, Math.max(3, Math.min(10, rx * .2)), 1, 1); shadow(x + rx * .05, b.y + b.h - 3, rx * .96, Math.max(2, Math.min(5, rx * .1)), 1.4, 1); touch(shapeOf(i), b.x, b.y); } }
      for (const i of moving) { const f = fishAt(i); if (f.on || f.up || f.flat || f.cave?.at && f.cave.at !== 'go') continue; const s = shapeOf(i), way = wayOf(i), y = foot(f.x, LOWLY.has(way) ? 3.6 : way === 'walk' || way === 'crawl' ? deepAt(f.x, f.y + s.h / 2) : 6), up = Math.max(0, Math.min(1, (y - f.y - s.h / 2) / (SAND - TOP))); shadow(f.x, y, s.w * (.34 + up * .1), Math.max(2, s.w * .06), .95 - up * .6); }
    }
    const housed = new Map(); if (!still) for (const i of moving) { const q = fishAt(i).cave; if (q?.at && q.at !== 'go' && things.includes(q.o)) housed.set(q.o, [...housed.get(q.o) ?? [], i]); } const lodged = i => { const q = !still && fishAt(i).cave; return q && housed.get(q.o)?.includes(i); }, set_ = i => { put(i); housed.get(i)?.forEach(o => show(o)); };
    moving.filter(i => fishAt(i).behind && !lodged(i)).forEach(i => show(i));
    const mine = tank.eggs.filter(e => e.tank === tank.at), front = e => { const o = things.find(i => i.id === e.on); return o && o.y >= 6; };
    things.filter(i => i.y < 6).forEach(set_); rafts(); specks(); mine.filter(e => !front(e)).forEach(eggs);
    const slabs = still ? [] : flakes.filter(f => FOODS[f.food].bites), eats = i => slabs.length && slabs.some(o => { const f = fishAt(i), s = shapeOf(i); return Math.abs(o.x - f.x) < s.w / 2 + 20 && Math.abs(o.y - f.y) < s.h / 2 + 10; });
    const free = moving.filter(i => !fishAt(i).on && !fishAt(i).behind && !lodged(i)), eaters = free.filter(i => !fishAt(i).flat && eats(i)); free.filter(i => !eaters.includes(i)).forEach(i => show(i));
    things.filter(i => i.y >= 6).forEach(set_); mine.filter(front).forEach(eggs);
    if (!still) meal(true); eaters.forEach(i => show(i));
    moving.filter(i => fishAt(i).on && !lodged(i)).forEach(i => show(i));
    if (still) return light;
    for (const l of leaving) show(l.i, l.f);
    if (state.ghost) stamp(state.ghost.shape, state.ghost.x, state.ghost.y, { night, thin: true });
    meal(false);
    sign = 8; for (const b of bubbles) {
      const x = Math.round(b.x), y = Math.round(b.y), r = b.r;
      for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const d = Math.hypot(j, k); if (d > r + .2) continue; if (color) { if (d > r - .8) dot(x + k, y + j, c.white); } else dot(x + k, y + j, d > r - .8 ? mark : clear); }
    }
    for (const b of rising) bead(b.x, b.y, b.r, color, clear); sign = 0;
    for (const b of bits) {
      const x = Math.round(b.x), y = Math.round(b.y);
      if (b.is === 'heart') { sign = 128; HEART.forEach((row, j) => row.forEach(k => dot(x + k - 3, y + j, color ? c.rose : mark))); sign = 0; }
      else if (b.is === 'fly') { for (const [j, k] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0]]) dot(x + j, y + k, color ? c.coal : 1); if (!b.hit) { const up = t % 2; for (const k of [0, 1]) { dot(x + k, y - 1 - up, color ? c.shade : 1); dot(x + 1 + k, y - 1 - up, color ? c.grey : 1); } } }
      else if (b.is === 'jet') { dot(x, y, color ? c.w5 : 1); dot(x, y + 1, color ? c.w4 : 1); }
      else if (b.is === 'ring') { const r_ = 9 - Math.max(0, b.until - t) * .5; for (const e of [-1, 1]) for (let k = 0; k < 3; k++) dot(Math.round(b.x + e * (r_ + k)), y, clear); }
      else if (b.is === 'click') for (const [j, k] of [[2, -2], [3, -3], [3, 0], [4, 0], [2, 2], [3, 3]]) dot(x + j * 1, y + k, color ? c.edge : mark);
      else if (b.is === 'shell') stamp(b.s, b.x - b.s.w / 2, b.y - b.s.h / 2, { flip: b.flip, night, thin: true });
      else if (b.is === 'leaf') { dot(x, y, color ? c.leaf : mark); dot(x + 1, y, color ? c.green : mark); }
      else if (b.is === 'spark') { const n = b.until - t > 5 ? 3 : b.until - t > 2 ? 2 : 1, v = color ? c[b.k % 2 ? 'yellow' : 'white'] : mark; for (let k = -n; k <= n; k++) { dot(x + k, y, v); dot(x, y + k, v); } }
      else if (b.is === 'fall') for (let k = 0; k < 4; k++) dot(x, y + k, color ? c.w4 : mark);
      else if (b.is === 'rain') for (let k = 0; k < 5; k++) dot(x, y + k, color ? c.w4 : mark);
      else if (b.is === 'foam') for (const [j, k] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(x + j, y + k, color ? c.white : mark);
      else if (b.is === 'egg' && b.own) { pearl(x, y); }
      else if (b.is === 'egg') { for (const [j, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + j, y + k, color ? c['yellow+'] : clear); }
      else for (const k of [0, 1]) dot(x + k, y, color ? c.dune : mark);
    }
    if (q.a > 25) film(q.a, color ? c.green : ink, color ? c.leaf : ink);
    flutter(night, color); sign = 128; clouds();
    if (state.ring) { const { x, y } = state.ring; for (let k = 0; k < 256; k++) { const r = k / 128 * Math.PI; if (((k >> 2) + t) % 8 < 5) for (const e of [state.ring.r ?? 15, (state.ring.r ?? 15) + 1]) dot(Math.round(x + Math.cos(r) * e), Math.round(y + Math.sin(r) * e), mark); } }
    sign = 0; return light;
  }
  // Green film on the inside of the glass, in soft patches that grow from the edges. Wiped squares stay clear.
  const CELL = 14;
  const patch = (x, y) => { const e = Math.min(x, W - x) / W * 2, d = (y - TOP) / (H - TOP); return Math.max(0, .55 - e * .6) + d * .18 + (Math.sin(x / 31 + Math.sin(y / 23) * 2) + Math.sin(y / 27 + x / 53)) * .16; };
  let grime = null; const patches = () => { if (grime?.w !== W || grime.h !== H) { const d = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = patch(x, y); grime = { w: W, h: H, d }; } return grime.d; }; // worked out once per size
  const dirty = (gx, gy, a) => patch((gx + .5) * CELL, (gy + .5) * CELL) > .62 - a / 215;
  function film(a, light, dark) { const d = patches();
    for (let y = TOP + 3; y < H; y++) for (let x = 0; x < W; x++) { const n = d[y * W + x] - .62 + a / 215; if (n > 0 && !wiped.has((y / CELL | 0) * 999 + (x / CELL | 0)) && tone(x, y, Math.min(.4, n * 1.2)) === 1) sheet[y * W + x] = mix(x * 131 + y * 71) < .75 ? light : dark; }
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
  // Floating plants take the light away from what is below them (owner). Their shade falls straight down by day, a little to the left like the beams, and spreads away from the lamp in the evening, when it is strongest.
  // The deeper it falls, the softer its edge. On top of that the whole tank gets darker the more of the surface is covered.
  const THICK = { duck: .55, salvinia: .8, frogbit: .9, redroot: .75, lettuce: 1 }; let gloom = null; const glooms = new Map();
  // Real shade under floating plants has no edge: the light comes from everywhere and scatters in the water (owner). So it is one smooth fade, not steps: wide and weak, and weaker the deeper it gets.
  // The map holds how much light is missing, in percent. Red goes first, as in deep water, and tea-colored water turns to brown.
  const LESS = tea => Array.from({ length: 101 }, (_, n) => (tea ? [.95, 1.02, 1.1] : [1.28, .92, .62]).map(q => Math.round(256 * (1 - Math.min(.9, n / 100 * q))))), DIM = [LESS(false), LESS(true)];
  function shading(light) {
    const roof = here().filter(i => FLOATS.has(i.kind) && part(i) > .15); if (!roof.length) return null;
    const lamp = light !== 'day' && light !== 'night' && light !== 'moon', key = `${tank.at}/${W}/${H}/${lamp ? 'lamp' : light}/${roof.map(i => `${i.kind}${Math.round(i.x * W)}.${i.size}.${i.shape}.${Math.round(part(i) * 20)}`).join()}`;
    if (glooms.has(key)) return glooms.get(key);
    const M = 420, n = W + M * 2, cover = new Float32Array(n); for (const i of roof) { const s = shapeOf(i), b = box(i), thick = THICK[i.kind] * Math.min(1, .4 + part(i) * .7); for (let u = 0; u < s.w; u++) { const x = b.x + u + M; if (x < M || x >= M + W) continue; for (let v = 0; v < s.line; v++) if (s.d[v * s.w + u] > 3) { cover[x] = Math.max(cover[x], thick); break; } } }
    const one = new Float64Array(n + 1), two = new Float64Array(n + 2); for (let x = 0; x < n; x++) one[x + 1] = one[x] + cover[x]; for (let x = 0; x <= n; x++) two[x + 1] = two[x] + one[x]; // summed twice: that gives a round, soft average in one step
    const sum = x => { if (x <= 0) return 0; if (x >= n) return two[n] + (x - n) * one[n]; const k = Math.floor(x); return two[k] + (two[k + 1] - two[k]) * (x - k); }, all = one[n] / W, map = new Uint8Array(W * H);
    const [local, whole] = lamp ? [24, 21] : light === 'day' ? [14, 13] : [5, 5], far = H * 1.6, veil_ = whole * Math.max(0, all - .1) ** 1.15;
    for (let y = TOP + 2; y < H; y++) {
      const down = y - TOP, soft = 9 + down * .5, near_ = local * (1 - .5 * down / (H - TOP)) * Math.min(1, down / 16), over = veil_ * Math.min(1, down / 24);
      for (let x = 0; x < W; x++) { const u = M + (lamp ? W / 2 + (x - W / 2) * far / (far + down) : x + down * .3); map[y * W + x] = Math.max(0, Math.min(100, Math.round(over + near_ * (sum(u + soft) - 2 * sum(u) + sum(u - soft)) / soft ** 2 + (tone(x, y, .5) === 1 ? .25 : -.25)))); }
    }
    if (glooms.size > 8) glooms.clear(); glooms.set(key, map); return map;
  }
  // What clings to the back wall is as far away as the plants on the backdrop, so it is a little softer than the rest (owner): half its own dots, half their blur, and the water in front of it takes a bit of its color.
  // 128 without 64 marks such a dot, and behind holds what was there before. Whatever is drawn over it later clears the mark.
  const behind = new Map();
  // A shell of glass (glassOf in art-fish.js) mixes with what lies behind it. through: the dot, what was there before, and how solid it is.
  const through = new Map(), neon = { on: false }, lit = (p, k, s, v) => (v & 192) === 192 ? p[s] : neon.on && neon.back[k] && s === bare[0][k] && v === bare[1][k] ? neon.back[k] : (neon.on ? neon.table : p)[(neon.on ? neon.level[k] * 9216 : 0) + ((v & 32 ? 8 : v & 7) + (v & 64 ? 27 : k < W * TOP ? 0 : v & 8 ? 18 : 9)) * 256 + s];
  function clear_(out, p) {
    for (const [k, [own, s, v, solid]] of through) { if (sheet[k] !== own || !(veil[k] & 64)) continue; const a = out[k], b = lit(p, k, s, v), m = n => Math.round((b >> n & 255) + ((a >> n & 255) - (b >> n & 255)) * solid); out[k] = (255 << 24 | m(16) << 16 | m(8) << 8 | m(0)) >>> 0; }
  }
  function hazy(out, p) {
    if (!behind.size) return; const far_ = k => (veil[k] & 192) === 128, done = []; const wide = 1; // only a touch of blur: the pattern must stay readable (owner)
    for (const [k, was] of behind) {
      if (!far_(k)) continue; let r_ = 0, g_ = 0, b = 0, n = 0, all = 0; for (let y = -wide; y <= wide; y++) for (let x = -wide; x <= wide; x++) { const q = k + y * W + x; if (q < 0 || q >= out.length) continue; all++; if (!far_(q)) continue; const v = out[q]; r_ += v & 255; g_ += v >> 8 & 255; b += v >> 16 & 255; n++; }
      const old = was >> 8, water_ = lit(p, k, was & 255, old), part_ = n / all, mist = .2 + (1 - part_) * .3, own = out[k], to = [water_ & 255, water_ >> 8 & 255, water_ >> 16 & 255];
      done.push(k, ...[r_, g_, b].map((v, i) => { const q = v / n * .45 + (own >> i * 8 & 255) * .55; return Math.round(q + (to[i] - q) * mist); }));
    }
    for (let i = 0; i < done.length; i += 4) out[done[i]] = (255 << 24 | Math.min(255, done[i + 3]) << 16 | Math.min(255, done[i + 2]) << 8 | Math.min(255, done[i + 1])) >>> 0;
  }
  function develop(light, out) { gloom = tank.color ? shading(light) : null; const n = W * H; if (tank.color) { const p = shades(light, tank.looks[tank.at].theme === 'black'); neon.on = tank.looks[tank.at].theme === 'neon'; if (neon.on) { const r = roomOf(light, tank.scenes[tank.at]); Object.assign(neon, { back: r.alt && !still && t % 420 < 26 && mix(Math.floor(t / 3)) < .45 ? r.alt : still ? r.back : walkers(r, W, H, t), level: r.level, table: neonTable(p, light, [c.white, c.w1]) }); const { back, level, table } = neon, [b0, b1] = bare, roof = W * TOP; for (let k = 0; k < n; k++) { const s = sheet[k], v = veil[k]; out[k] = s === b0[k] && v === b1[k] && back[k] ? back[k] : (v & 192) === 192 ? p[s] : table[level[k] * 9216 + ((v & 32 ? 8 : v & 7) + (v & 64 ? 27 : k < roof ? 0 : v & 8 ? 18 : 9)) * 256 + s]; } } else for (let k = 0; k < n; k++) { let v = veil[k]; if ((v & 192) === 192) { out[k] = p[sheet[k]]; continue; }  out[k] = p[((v & 32 ? 8 : v & 7) + (v & 64 ? 27 : k < W * TOP ? 0 : v & 8 ? 18 : 9)) * 256 + sheet[k]]; } clear_(out, p); hazy(out, p); glow(out); if (gloom) { const less = DIM[tank.looks[tank.at].theme === 'black' ? 1 : 0]; for (let k = W * TOP; k < n; k++) { let q = gloom[k]; if (!q || (veil[k] & 192) === 192) continue; if (veil[k] & 64) q = Math.min(100, q * 1.2 | 0); // fish swim through the shade and get as dark as all the rest, their shine too (owner)
      const [a, b, d] = less[q], v = out[k]; out[k] = (255 << 24 | ((v >> 16 & 255) * d >> 8) << 16 | ((v >> 8 & 255) * b >> 8) << 8 | (v & 255) * a >> 8) >>> 0; } } } else { const p = PALETTES[light]; for (let k = 0; k < n; k++) out[k] = p[sheet[k]]; } }
  /* ----- the camera ----- */
  // It moves in on one animal, or on its school, and follows. lens: the part of the picture that is on the screen, from 0 to 1.
  let subject = null, lens = [0, 1], full = null; const cam = { z: 1, x: 0, y: 0 };
  function film_(jump) {
    if (reel) return shoot();
    const i = subject && here().find(o => o.id === subject), l = lens[0] * W, r_ = lens[1] * W, wide = r_ - l; let z = 1, x = cam.cx ?? W / 2, y = cam.cy ?? H / 2;
    if (i) {
      const f = fishAt(i), pals = wayOf(i) === 'school' ? here().filter(o => o.kind === i.kind && o.group === 'fish' && Math.hypot(fishAt(o).x - f.x, fishAt(o).y - f.y) < 170).map(fishAt) : [f], xs = pals.map(p => p.x), ys = pals.map(p => p.y), many = pals.length > 2, spread_ = [Math.max(...xs) - Math.min(...xs) + 50, Math.max(...ys) - Math.min(...ys) + 40];
      x = many ? xs.reduce((a_, b) => a_ + b) / xs.length * .6 + f.x * .4 : f.x; y = many ? ys.reduce((a_, b) => a_ + b) / ys.length * .6 + f.y * .4 : f.y;
      z = Math.max(2, Math.min(3, Math.round(many ? Math.min(wide * .75 / spread_[0], H * .85 / spread_[1]) : wide * .24 / shapeOf(i).w)));
    }
    if (!state.held) { const k = jump ? 1 : .28; cam.z += (z - cam.z) * k; if (Math.abs(cam.z - z) < .03) cam.z = z; cam.cx = (cam.cx ?? x) + (x - (cam.cx ?? x)) * (cam.z < 1.2 ? 1 : k); cam.cy = (cam.cy ?? y) + (y - (cam.cy ?? y)) * (cam.z < 1.2 ? 1 : k); }
    const q = cam.z; cam.x = Math.max(-l / q, Math.min(W - r_ / q, cam.cx - (l + r_) / 2 / q)); cam.y = Math.max(0, Math.min(H - H / q, cam.cy - H / 2 / q)); if (q === 1) cam.x = cam.y = 0;
  }
  /* ----- the cinema ----- */
  // A director picks what to show (owner): one animal, a school, a slow glide past the plants, or something that is going on. Rare things, such as courting or a display, cut in.
  // steady: the camera stands still during a scene, for people who asked for less motion.
  // One zoom for the whole film, so the pixels never change size, and no view of the whole tank with bars around it (owner). The camera is on a tripod: it stands still and only turns when its subject is about to swim off.
  // out: the size of the picture. It fills the screen in any shape.
  let reel = null, out = { w: W, h: H }; const BAR = 0xff1c1814;
  function going() {
    const all = [], put_ = (what, rank, i, o) => all.push({ what, rank, ids: o && o.group === 'fish' && here().includes(o) ? [i.id, o.id] : [i.id], key: `${what}/${i.kind}` });
    for (const i of swimmers()) {
      const f = fishAt(i), d = f.doing ?? ''; if (f.cave?.at) { if (d.startsWith('looking out')) put_('peek', 2, i); continue; }
      if (f.court) { if (f.court.her) put_('court', 6, i, f.court.o); } else if (f.flare?.from) put_('flare', 6, i, f.flare.o); else if (f.kiss?.o) put_('kiss', 5, i, f.kiss.o);
      else if (d.includes('its eggs')) put_('guard', 4, i); else if (f.build) put_('nest', 4, i); else if (f.ride) put_('ride', 4, i, f.ride.o); else if (f.sneak) put_('sneak', 2, i);
      else if (f.deed) put_('deed', 3, i, f.deed.o); else if (d.startsWith('eating')) put_('eat', 3, i); else if (f.home) { if (d.startsWith('napping') || d.startsWith('asleep')) put_('sleep', 1.5, i); } else if (f.flat) put_('wall', 2, i); else if (baby(i)) put_('baby', 2.5, i);
    }
    return all;
  }
  const keep_ = () => { reel.old = screen.slice(); reel.mix = 7; };
  function cutTo() {
    if (reel.shot) keep_(); reel.skip = false;
    const old = ago => Math.min(1, ago / 1400), since = key => t - (reel.seen.get(key) ?? -9999), all = going().map(q => [q, q.rank ** 1.6 * old(since(q.key)) ** 2 * old(since(q.what) * 2) / (q.rank < 3 ? 3 : 1)]), solo = swimmers().filter(i => !fishAt(i).cave?.at && !baby(i)), i = solo[Math.floor(Math.random() * solo.length)], pack = solo.filter(o => wayOf(o) === 'school' && solo.filter(q => q.kind === o.kind).length > 3), one = pack[Math.floor(Math.random() * pack.length)];
    if (i) all.push([{ what: 'one', rank: 1, ids: [i.id], key: `one/${i.kind}` }, 5 * old(since(`one/${i.kind}`)) + .5]); if (one) all.push([{ what: 'school', rank: 1, ids: [one.id], key: `school/${one.kind}` }, 6 * old(since(`school/${one.kind}`)) + .3]);
    all.push([{ what: 'glide', rank: 1, ids: [], key: 'glide' }, !solo.length || reel.close > 4 ? 1e6 : reel.close > 1 ? 8 : 0]);
    // Every kind gets its turn: the many corys of a tank count as one, and a family that was just on waits.
    const kin_ = q => q.ids.length ? FISH[here().find(i => i.id === q.ids[0])?.kind]?.family ?? '' : '', many = {}; for (const [q] of all) many[q.key] = (many[q.key] ?? 0) + 1; for (const o of all) { o[1] /= many[o[0].key]; if (o[0].ids.length) o[1] *= .05 + old(since(`kin/${kin_(o[0])}`)) ** 2; }
    let n = Math.random() * all.reduce((q, o) => q + o[1], 0); const q = (all.find(o => (n -= o[1]) <= 0) ?? all.at(-1))[0];
    reel.seen.set(q.key, t).set(q.what, t).set(`kin/${kin_(q)}`, t); reel.close = q.what === 'glide' ? 0 : reel.close + 1; const long = { glide: reel.shot ? 420 : 200, one: 340, school: 380, sleep: 260, wall: 280 }[q.what] ?? 340;
    Object.assign(q, { from: t, until: t + long + Math.random() * 90, z: Math.max(2, Math.ceil(out.w / W), Math.ceil(out.h / H), Math.round(out.w / 480)), vx: 0, vy: 0, way: Math.random() < .5 ? 1 : -1 });
    if (q.what === 'glide') { const w = out.w / q.z / 2, far = Math.min(W / 2 - w, 170); q.x = W / 2 - q.way * far + (Math.random() - .5) * 2 * Math.max(0, W / 2 - w - far); q.y = H * (.5 + Math.random() * .25); q.pace = reel.steady ? 0 : far * 2 / (q.until - t); }
    reel.shot = q; const p = aimAt(q); cam.z = q.z; cam.cx = p.x; cam.cy = p.y; frame_();
  }
  // Where the camera looks: at the middle of its subjects, with some room in front of the one that swims.
  function aimAt(q) {
    if (q.what === 'glide') return { x: q.x + q.way * (t - q.from) * q.pace, y: q.y, w: W / 2, h: H / 2 };
    const all = q.ids.map(id => here().find(i => i.id === id)).filter(Boolean); if (!all.length) return null; const i = all[0], f = fishAt(i), s = shapeOf(i);
    const pals = q.what === 'school' ? here().filter(o => o.kind === i.kind && o.group === 'fish' && Math.hypot(fishAt(o).x - f.x, fishAt(o).y - f.y) < 150) : all.filter(o => Math.abs(fishAt(o).x - f.x) < out.w / q.z * .75 + s.w * .3), xs = pals.map(o => fishAt(o).x), ys = pals.map(o => fishAt(o).y), mean = l => l.reduce((a_, b) => a_ + b, 0) / l.length;
    return { x: mean(xs) + (pals.length > 1 ? 0 : f.dir * Math.min(out.w / Math.max(2, q.z) * .1, s.w * .5)), y: mean(ys), w: Math.max(...xs) - Math.min(...xs) + s.w, h: Math.max(...ys) - Math.min(...ys) + s.h };
  }
  const frame_ = () => { const w = out.w / cam.z, h = out.h / cam.z; cam.x = w >= W ? (W - w) / 2 : Math.max(0, Math.min(W - w, cam.cx - w / 2)); cam.y = h >= H ? (H - h) / 2 : Math.max(0, Math.min(H - h, cam.cy - h / 2)); };
  function shoot() {
    if (reel.t === t) return; reel.t = t; const q = reel.shot;
    if (!q) return cutTo();
    if (reel.mix) reel.mix--;
    const p = aimAt(q), lone = p && q.ids.length ? { x: p.x - cam.cx, y: p.y - cam.cy } : null, lost = !p || reel.steady && lone && (Math.abs(lone.x) > out.w / q.z * .42 || Math.abs(lone.y) > out.h / q.z * .45);
    if (lost && p && t - q.from < 300) { keep_(); cam.cx = p.x; cam.cy = p.y; } // a new view of the same animal
    else {
      if (q.rank > 1 && t % 5 === 0 && !going().some(o => o.what === q.what && o.ids[0] === q.ids[0])) q.until = Math.min(q.until, Math.max(q.from + 300, t + 90)); // it is over: a last look, and on
      const rare = t % 5 === 0 && q.rank < 5 && t - q.from > 300 && going().some(o => o.rank >= 5 && t - (reel.seen.get(o.key) ?? -9999) > 600);
      if (lost || t > q.until || rare || reel.skip) return cutTo();
    }
    if (p && q.what === 'glide') { cam.cx = p.x; cam.cy = p.y; } else if (p && !reel.steady) {
      const past = (d, room) => Math.sign(d) * Math.max(0, Math.abs(d) - room), limit = v => Math.max(-7, Math.min(7, v)); q.vx += (limit(past(p.x - cam.cx, out.w / q.z * .15) * .09) - q.vx) * .2; q.vy += (limit(past(p.y - cam.cy, out.h / q.z * .13) * .09) - q.vy) * .2; cam.cx += q.vx; cam.cy += q.vy;
      const w = out.w / q.z / 2, h = out.h / q.z / 2; if (W > w * 2) cam.cx = Math.max(w, Math.min(W - w, cam.cx)); if (H > h * 2) cam.cy = Math.max(h, Math.min(H - h, cam.cy)); // no waiting at the glass before it turns back
    } frame_();
  }
  // One scene melts into the next in half a second. In black and white it dissolves in dots, like every other shade.
  function melt() {
    if (!reel?.mix || reel.old?.length !== screen.length) return; const n = screen.length, was = reel.old, v = reel.mix / 7, a_ = Math.round(v * 256), b = 256 - a_;
    if (tank.color) for (let k = 0; k < n; k++) { const p = was[k], q = screen[k]; screen[k] = (255 << 24 | (((p & 0xff00ff) * a_ + (q & 0xff00ff) * b) >>> 8 & 0xff00ff) | (((p >>> 8 & 255) * a_ + (q >>> 8 & 255) * b) & 0xff00)) >>> 0; }
    else { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let k = 0; k < n; k++) if ((B[(Math.floor(k / out.w) & 3) * 4 + (k % out.w & 3)] + .5) / 16 < v) screen[k] = was[k]; }
  }
  // A close-up lens: behind the animal on show, the far water and its painted plants go soft (from the owner's reference film, where the background is a blur). Only dots that nothing has been drawn over are softened, and only with each other, so no fish or plant gets a halo.
  let bare = null, soft_ = null;
  function lensBlur() {
    const x0 = Math.max(0, Math.floor(cam.x) - 6), x1 = Math.min(W, Math.ceil(cam.x + out.w / cam.z) + 6), y0 = Math.max(TOP + 3, Math.floor(cam.y) - 6), y1 = Math.min(H, Math.ceil(cam.y + out.h / cam.z) + 6), w = x1 - x0, h = y1 - y0, n = w * h, R_ = 4; if (h < 1) return; const rim = land().rim;
    if (soft_?.n !== n) soft_ = { n, on: new Uint8Array(n), a: Array.from({ length: 4 }, () => new Float32Array(n)) }; const { on, a: A_ } = soft_;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y + y0) * W + x + x0; on[y * w + x] = y + y0 < rim[x + x0] - 1 && sheet[k] === bare[0][k] && veil[k] === bare[1][k] ? 1 : 0; }
    for (let y = 0; y < h; y++) { let r = 0, g_ = 0, b = 0, m = 0; const add = (x, s_) => { if (x < 0 || x >= w || !on[y * w + x]) return; const v = full[(y + y0) * W + x + x0]; r += s_ * (v & 255); g_ += s_ * (v >> 8 & 255); b += s_ * (v >> 16 & 255); m += s_; }; for (let x = 0; x < R_; x++) add(x, 1); for (let x = 0; x < w; x++) { add(x + R_, 1); add(x - R_ - 1, -1); const k = y * w + x; A_[0][k] = r; A_[1][k] = g_; A_[2][k] = b; A_[3][k] = m; } }
    for (let x = 0; x < w; x++) { let r = 0, g_ = 0, b = 0, m = 0; const add = (y, s_) => { if (y < 0 || y >= h) return; const k = y * w + x; r += s_ * A_[0][k]; g_ += s_ * A_[1][k]; b += s_ * A_[2][k]; m += s_ * A_[3][k]; }; for (let y = 0; y < R_; y++) add(y, 1); for (let y = 0; y < h; y++) { add(y + R_, 1); add(y - R_ - 1, -1); if (on[y * w + x] && m > 0) full[(y + y0) * W + x + x0] = (255 << 24 | b / m << 16 | g_ / m << 8 | r / m) >>> 0; } }
  }
  function draw(jump = false) {
    if (!img) return;
    film_(jump);
    if (reel) {
      if (full?.length !== W * H) full = new Uint32Array(W * H); develop(paint(), full); if (tank.color && reel.shot?.ids.length) lensBlur(); const z = cam.z, cols = new Int32Array(out.w); for (let x = 0; x < out.w; x++) { const u = Math.floor(cam.x + x / z); cols[x] = u < 0 || u >= W ? -1 : u; }
      for (let y = 0, last = -2; y < out.h; y++) { const v = Math.floor(cam.y + y / z), to = y * out.w; if (v < 0 || v >= H) screen.fill(BAR, to, to + out.w); else if (v === last) screen.copyWithin(to, to - out.w, to); else { const row = v * W; for (let x = 0; x < out.w; x++) screen[to + x] = cols[x] < 0 ? BAR : full[row + cols[x]]; } last = v; }
    } else if (cam.z > 1) {
      if (full?.length !== W * H) full = new Uint32Array(W * H); develop(paint(), full);
      const cols = new Int32Array(W); for (let x = 0; x < W; x++) cols[x] = Math.max(0, Math.min(W - 1, Math.floor(cam.x + x / cam.z)));
      for (let y = 0; y < H; y++) { const row = Math.max(0, Math.min(H - 1, Math.floor(cam.y + y / cam.z))) * W, to = y * W; for (let x = 0; x < W; x++) screen[to + x] = full[row + cols[x]]; }
    } else develop(paint(), screen);
    melt();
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
      for (const i of here()) if (i.group === 'fish') { const f = fishAt(i); f.x += f.dir * (['cling', 'crawl', 'perch'].includes(wayOf(i)) ? 0 : 3); f.beat += 1; if (f.x < 30 || f.x > W - 30) f.dir = f.x < 30 ? 1 : -1; }
      const light = paint(), ctx = el.getContext('2d');
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
      const data = ctx.createImageData(W, H), dots = new Uint32Array(data.data.buffer);
      develop(light, dots);
      ctx.putImageData(data, 0, 0);
    } finally { [W, H, SAND, sheet, veil, swim, dip, tank.at, waters] = kept; still = false; }
  }

  return {
    state, step, draw, look(id) { subject = id; },
    // The cinema. film: starts or stops it. next: on to another scene. shot: what is on now.
    film(on, steady = false) { reel = on ? { seen: new Map(), shot: null, close: 99, mix: 0, steady } : null; subject = null; Object.assign(cam, { z: 1, x: 0, y: 0, cx: undefined, cy: undefined }); }, next() { if (reel) reel.skip = true; }, get shot() { return reel?.shot; },
    lens(a_, b) { lens = [a_, b]; }, get near() { return cam.z > 1; }, toWorld: (x, y) => cam.z === 1 ? { x, y } : { x: cam.x + x / cam.z, y: cam.y + y / cam.z },
    court(kind) { const all = here().filter(i => i.group === 'fish' && stock(i.kind) === stock(kind)), e = tank.eggs.filter(o => o.tank === tank.at && stock(o.kind) === stock(kind)).at(-1), her = e ? all.find(i => i.id === e.mom) : all.find(i => i.carry), him = e ? all.find(i => i.id === e.dad) : all.find(i => !i.sex && part(i) === 1); if (her && him) court(her, him, e && nest(e)); },
    cue, clouds: cues, // key: 'guest', 'court', 'act', 'born…' or 'egg…'
    // The insect under a point. shoo: it flies off. come: one comes now, for tests.
    wingAt: (x, y) => wing && Math.abs(wing.x - x) < 17 && y > wing.y - 22 && y < wing.y + 7 ? wing : null, shoo() { if (wing?.mode === 'rest') wing.until = 0; }, come(kind) { if (kind) { wing = { kind, x: -20, y: 8, vx: 0, vy: 0, dir: 1, mode: 'in', k: 0, born: t }; choose_(wing); } return wing; }, get wing() { return wing; },
    cueAt(x, y) { for (const [key, q] of [...cues].reverse()) if (q.box && x > q.box.x - 3 && x < q.box.x + q.box.w + 3 && y > q.box.y - 3 && y < q.box.y + q.box.h + 6) return [key, q]; return null; },
    foot: (x, d) => foot(x * W, d), deepAt, brush,
    // A new animal goes in where the water was tapped.
    drop(i, p) { const f = fishAt(i), low = !['school', 'play', 'roam'].includes(wayOf(i)); f.x = Math.max(12, Math.min(W - 12, p.x)); f.y = Math.max(TOP + 12, Math.min(foot(p.x, low ? 3 : 0) - 8, p.y)); f.vy = 2; f.doing = 'just moved in'; if (isSnail(i.kind)) f.at = 'fall'; for (let k = 0; k < 6; k++) bubbles.push({ x: f.x + Math.random() * 24 - 12, y: f.y + Math.random() * 10 - 5, r: 2 + Math.floor(Math.random() * 3) }); },
    mini, fishAt, box, nest, shapeOf, swimmers, wipe,
    get W() { return W; }, get H() { return H; }, get SAND() { return SAND; }, get busy() { return dipping > 0; },
    // frame: the size of the picture in the cinema, which can be larger than the tank.
    resize(wide, high, frame = { w: wide, h: high }) {
      if (wide === W && high === H && img && frame.w === out.w && frame.h === out.h) return; out = frame; const food = flakes.map(f => ({ ...f, x: f.x * wide / W, y: f.y * high / H }));
      for (const f of swim.values()) { f.x *= wide / W; f.y *= high / H; f.gx = 0; if (f.home) { f.home.x *= wide / W; f.home.y *= high / H; } }
      W = wide; H = high; SAND = H - 44; sheet = new Uint8Array(W * H); veil = new Uint8Array(W * H); waters.clear(); bubbles = []; flakes = food; bits = [];
      view.width = out.w; view.height = out.h; img = g.createImageData(out.w, out.h); screen = new Uint32Array(img.data.buffer);
    },
    clear(all = true) { if (all) swim.clear(); cues.clear(); bubbles = []; flakes = []; bits = []; rising = []; leaves.clear(); wing = null; leaving = []; lure = null; wiped.clear(); dipping = dip = 0; Object.assign(state, { pick: null, held: null, ghost: null, ring: null, air: null, mark: null }); },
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
