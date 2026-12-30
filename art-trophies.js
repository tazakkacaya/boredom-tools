// Trophies: a small statue on a stand. Staged ones come in bronze, silver, gold, jade and crystal, milestones in gold.
// The statue is a picture from the tank or a small sign, cast in metal: light places get the light tone of the metal, dark ones the dark tone.
import { COLOR, E, N, PASTELS, clamp, finish, floor, grid, hypot, names, once, put, round, sin } from './art-core.js';
import { fishShape } from './art-fish.js';
import { plantShape, rockShape } from './art-plants.js';

const METAL = { bronze: ['bark-', 'brown-', 'brown', 'peach', 'cream'], silver: ['edge', 'slate', 'shade', 'silver', 'white'], gold: ['olive-', 'gold-', 'gold', 'yellow', 'yellow+'], jade: ['dusk-', 'leaf-', 'leaf', 'mint', 'mint+'], crystal: ['deep-', 'deep', 'blue', 'w3', 'white'] };
const RANK = Object.fromEntries(Object.keys(PASTELS).map(name => { const [r, g, b] = [1, 3, 5].map(i => parseInt(PASTELS[name].slice(i, i + 2), 16)); return [COLOR[name] + 7, clamp(floor(((r * .3 + g * .59 + b * .11) - 95) / 32), 0, 4)]; }));
// Signs for things that are not in the tank, drawn as rows of text.
const SIGNS = {
  egg: ['  ###  ', ' ##### ', ' ##### ', '#######', '#######', '#######', ' ##### '],
  heart: [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '], drop: ['   #   ', '   #   ', '  ###  ', ' ##### ', '#######', '#######', ' ##### '], star: ['   #   ', '   #   ', '#######', ' ##### ', ' ##### ', '##   ##'],
  sun: ['#  #  #', ' #####  ', ' ##### ', '#######', ' ##### ', ' ##### ', '#  #  #'], can: [' ##### ', '#######', '#     #', '# ### #', '# ### #', '#     #', '#######'], bubble: ['  ###  ', ' #   # ', '#  #  #', '#     #', '#     #', ' #   # ', '  ###  '],
  tick: ['      #', '     ##', '#   ## ', '## ##  ', ' ###   ', '  #    '], ring: ['  ###  ', ' ##### ', '###  ##', '##    #', '###  ##', ' ##### ', '  ###  '], shelf: ['### ###', '# # # #', '#######', '       ', '### ###', '# # # #', '#######'], tank: ['#######', '#     #', '# ##  #', '#### ##', '# ##  #', '#    ##', '#######'],
};
const WHAT = { fish: ['fish', 'platy', 44], color: ['fish', 'betta', 46], raiser: ['fish', 'goldfish', 50], river: ['fish', 'zebra', 46], guests: ['fish', 'angel', 34], life: ['fish', 'cherry', 33], plants: ['plant', 'sword'], garden: ['plant', 'anubias'], decor: ['rock', 'seiryu'], home: ['rock', 'arch'], friend: 'heart', breeder: 'egg', care: 'drop', cook: 'can', pop: 'bubble', goals: 'tick', days: 'sun',
  l5: ['fish', 'guppy', 42], l10: ['fish', 'cobra', 46], l15: ['fish', 'betta', 52], l20: ['fish', 'pearl', 54], l25: ['fish', 'clown', 58], l30: ['fish', 'oscar', 62, 3], house: 'tank', week: 'drop', big: 'ring', shelf: 'shelf' };
const DIGITS = { I: ['#', '#', '#', '#', '#'], V: ['# #', '# #', '# #', '# #', ' # '], 0: ['###', '# #', '# #', '# #', '###'], 1: [' #', '##', ' #', ' #', ' #'], 2: ['## ', '  #', ' # ', '#  ', '###'], 3: ['## ', '  #', ' # ', '  #', '## '], 5: ['###', '#  ', '## ', '  #', '## '] };
function statue(what) {
  if (typeof what === 'string') { const rows = SIGNS[what], z = 5, w = 7 * z, h = rows.length * z, d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[floor(y / z)][floor(x / z)] === '#') d[y * w + x] = 1 + clamp(round(3.4 - (x + y) / (w + h) * 4 + (x % z === 0 || y % z === 0 ? .8 : 0)), 0, 4); return { w, h, d }; }
  const [group, kind, long, look = 0] = what, s = group === 'fish' ? fishShape(kind, long, 1, true, look) : group === 'plant' ? plantShape(kind, { size: 0, shape: 1, grow: 1, color: true }) : rockShape(kind, { size: 0, shape: 2, color: true });
  return { w: s.w, h: s.h, d: s.d.map(v => v >= 8 ? 1 + RANK[v] : 0) };
}
// stage: 0 to 4 picks the metal. text: the number on the stand.
export const trophyShape = (key, { metal = 'gold', text = '', color = true } = {}) => once(`trophy/${key}/${metal}/${text}/${color}`, () => {
  const s = statue(WHAT[key]), W = 74, H = 78, g = grid(W, H), ramp = METAL[metal], foot = 58, cell = k => E(k > 1 ? 2 : 1, ramp[k]);
  const level = s.d.reduce((a, v, i) => v ? Math.max(a, floor(i / s.w)) : a, 0), ox = round((W - s.w) / 2), oy = foot - level - 3;
  for (let x = W / 2 - 1; x <= W / 2 + 1; x++) for (let y = foot - 9; y < foot; y++) put(g, x, y, cell(1)); // a short pin holds it up
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.d[y * s.w + x]; if (v) put(g, ox + x, oy + y - (typeof WHAT[key] === 'string' || WHAT[key][0] === 'fish' ? 5 : 0), cell(v - 1)); }
  // The stand: a plate, a block with the number, and a wider base.
  for (let y = foot; y < H - 1; y++) for (let x = 0; x < W; x++) { const half = y < foot + 3 ? 17 : y < foot + 15 ? 14 : 20, u = x - W / 2 + .5; if (Math.abs(u) > half) continue; put(g, x, y, y < foot + 3 || y >= foot + 15 ? cell(u < -half * .3 ? 4 : u < half * .5 ? 3 : 2) : E(1, u < -8 ? 'edge' : 'coal')); }
  const glyphs = [...text].map(ch => DIGITS[ch]).filter(Boolean), wide = glyphs.reduce((n, r) => n + r[0].length + 1, -1) * 2 - 1; let x0 = round((W - wide) / 2);
  for (const rows of glyphs) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') for (const a of [0, 1]) for (const b of [0, 1]) put(g, x0 + i * 2 + a, foot + 4 + j * 2 + b, E(2, ramp[4])); })); x0 += rows[0].length * 2 + 2; }
  return finish(g, color);
});
