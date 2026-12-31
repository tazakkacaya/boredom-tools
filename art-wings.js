// Insects that visit the air above the tank: dragonfly, damselfly, two butterflies and a moth. They face right.
// A dragonfly rests with its wings spread out to the side, a damselfly folds them over its back (Wikipedia, Dragonfly and Damselfly; espacepourlavie.ca). A butterfly closes them upright and opens them now and then, a moth lays them over its back like a roof.
import { E, FREE, PI, cos, curve, finish, floor, grid, hypot, line, max, min, once, put, sin } from './art-core.js';

export const WINGS = {
  dragonfly: { name: 'Red dragonfly', by: 'day', fact: 'A dragonfly rests with its wings spread, always ready to go. Its young live under water for months.' },
  damselfly: { name: 'Blue damselfly', by: 'day', fact: 'A damselfly folds its wings over its back. That is how you tell it from a dragonfly.' },
  yellow: { name: 'Yellow butterfly', by: 'day', fact: 'A butterfly closes its wings upright when it rests, and opens them to warm up in the sun.' },
  blue: { name: 'Blue butterfly', by: 'day', fact: 'Its wings are pale below and blue above. You see the blue when it opens them.' },
  moth: { name: 'Brown moth', by: 'night', fact: 'A moth lays its wings over its back like a roof. It is out at night, and lamps confuse it.' },
};
const LOOK = {
  yellow: { z: 1.12, top: 'yellow', under: 'yellow+', rim: 'coal', dot: 'gold', body: 'brown' }, blue: { z: .62, top: 'blue', under: 'silver', rim: 'edge', dot: 'orange', body: 'slate' }, moth: { z: .74, top: 'tan', under: 'tan', rim: 'brown', dot: 'cream', body: 'brown' },
};
const inside = (p, x, y) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
const fill = (g, pts, cell) => { for (let y = floor(min(...pts.map(p => p[1]))); y <= max(...pts.map(p => p[1])) + 1; y++) for (let x = floor(min(...pts.map(p => p[0]))); x <= max(...pts.map(p => p[0])) + 1; x++) if (inside(pts, x + .01, y + .01)) put(g, x, y, cell(x, y)); };
const leg = (g, x, y, dx, dy) => line(g, x, y, x + dx, y + dy, E(5, 'edge') | FREE);

// A long clear wing from a root, at an angle, 0 straight back and a quarter turn straight up.
function glass(g, x, y, a, long, wide, tint, spot) {
  for (let r = 0; r <= long; r += .5) for (let s = -1; s <= 1; s += .25) { const w = wide * sin(PI * min(1, (r / long) ** .7 * .86 + .06)) * s, px = x - cos(a) * r - sin(a) * w, py = y - sin(a) * r + cos(a) * w; put(g, px, py, E(2, spot && r > long * .8 && r < long * .93 && s < 0 ? spot : r / long < .18 ? tint : Math.abs(s) > .8 ? 'silver' : 'w1') ); }
  line(g, x, y, x - cos(a) * long * .94, y - sin(a) * long * .94, E(2, 'silver'));
}
// Sizes follow the fish, at about 9.5 dots for a centimetre: a common scarlet dragonfly is 4 cm long and a common bluetail damselfly just under 3 (nparks.gov.sg),
// a common grass yellow spans 35 to 45 mm (butterflycircle.com, mybis.gov.my) and a lesser grass blue only 20 to 25 (butterflycircle.blogspot.com). The moth is a small one.
function odonata(kind, pose, beat) {
  const big = kind === 'dragonfly', g = grid(big ? 56 : 40, 38), x = big ? 38 : 25, y = 22, main = big ? 'red' : 'blue', dark = big ? 'wine' : 'deep', tint = big ? 'peach' : 'w1', fly = pose === 'fly', dip = pose === 'dip';
  const up = [1.9, 1.2, -.7, .5][beat % 4], long = big ? 22 : 13;
  // the wings on the far side first
  if (fly) { glass(g, x - 1, y - 2, PI / 2 - .25 + (up > 0 ? 0 : PI), long * .9 * Math.abs(up) / 1.9 + 3, 2, tint); }
  else if (big) { glass(g, x - 2, y - 2, .5, long, 2, tint, 'brown'); glass(g, x + 1, y - 2, .8, 16, 1.9, tint, 'brown'); }
  // the body: a long thin tail in rings, a thick chest, a round head with large eyes
  const n = big ? 25 : 17, drop = dip ? .62 : fly ? .03 : big ? -.05 : .04;
  for (let k = 0; k <= n; k++) { const px = x - 3 - k * cos(drop), py = y + k * sin(drop) + (dip ? (k / n) ** 2 * 3 : 0), c = E(k % 5 === 4 ? 1 : 2, k % 5 === 4 ? dark : k > n - 3 && !big ? 'aqua' : main); put(g, px, py, c); if (big) put(g, px, py + 1, c); }
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) if (hypot(i / (big ? 4.4 : 3), j / (big ? 3.1 : 1.7)) <= 1) put(g, x + i, y + j * (big ? 1 : .9), E(2, j < 0 && !big ? dark : i % 3 ? main : dark));
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (hypot(i, j) <= (big ? 2.4 : 1.5)) put(g, x + (big ? 6 : 4) + i, y - 1 + j, E(j < 1 ? 1 : 2, j < 1 ? big ? 'wine' : 'deep' : main)); put(g, x + (big ? 7 : 4), y - 2, E(2, 'white'));
  if (!fly) { leg(g, x + 1, y + 2, 0, 3); leg(g, x + 3, y + 2, 1, 3); leg(g, x + 5, y + 1, 2, 4); }
  if (fly) glass(g, x + 1, y - 2, PI / 2 + .3 + (up > 0 ? 0 : PI), long * Math.abs(up) / 1.9 + 3, 2.4, tint, 'brown');
  else if (big) { glass(g, x - 2, y, -.24, long, 2, tint, 'brown'); glass(g, x + 2, y, -.62, 11, 1.9, tint, 'brown'); }
  else glass(g, x - 1, y - 1, .1, long, 1.3, tint, 'edge');
  return g;
}
// open: from 0 with the wings closed upright to 1 with them spread. In flight the wings go up and down.
function butterfly(kind, pose, beat) {
  const l = LOOK[kind], z = l.z, moth = kind === 'moth', g = grid(40, 44), x = 20, y = 24, fly = pose === 'fly', up = fly ? [1, .45, -.7, .35][beat % 4] : 1;
  const wing = (k, lean, show, shade) => { // k: how high, below 0 for down
    const Y = h => y - 1 - h * k, X = (u, h) => x + u + lean * h, fore = curve([[1, 0], [5, 7], [8, 13], [4, 15.5], [-1, 12], [-3, 6], [-2, 0]].map(([u, h]) => [X(u * z, h * z), Y(h * z)]), 5), hind = curve([[1, 0], [-3, 7.5], [-8, 9], [-10.5, 5], [-8, 1], [-3, -1.5], [1, 0]].map(([u, h]) => [X(u * z, h * z), Y(h * z)]), 5);
    const cell = (q, r) => { const h0 = (y - 1 - r) / k, h = h0 / z, u = (q - x - lean * h0) / z; return show === 'top' ? h > 12.4 - Math.abs(u - 3) * .1 || u < -8.6 ? E(1, l.rim) : hypot(u - 3, h - 9) < 1.1 ? E(1, l.dot) : E(shade ? 1 : 2, l.top) : hypot(u + 6, h - 4.5) < 1.2 || hypot(u - 3, h - 9.5) < 1 ? E(1, l.dot) : (Math.round(u * 1.2 + h) % 5 === 0) ? E(1, `${l.under.replace('+', '')}-`) : E(2, l.under); };
    fill(g, hind, cell); fill(g, fore, cell);
  };
  const body = () => { for (let k = z < .7 ? -3 : -5; k <= 4; k++) { put(g, x + k, y + (k < -2 ? 1 : 0), E(1, l.body)); if (k > -4 && k < 3) put(g, x + k, y + 1, E(1, l.body)); } put(g, x + 5, y, E(1, 'coal')); for (const [a, b] of [[3, -4], [5, -3]]) line(g, x + 5, y - 1, x + 5 + a, y - 1 + b, E(5, 'edge') | FREE); if (!fly) { leg(g, x - 1, y + 2, -1, 2); leg(g, x + 2, y + 2, 1, 2); } };
  if (moth && !fly) { // a roof over the back, broad behind, with a pale band
    body(); fill(g, [[x + 5, y + .5], [x + 3, y - 2], [x, y - 4], [x - 9, y + 1], [x - 8, y + 3], [x + 3, y + 3]], (q, r) => { const u = q - x + (r - y) * .5; return u > -5 && u < -3 ? E(2, 'cream') : hypot(q - x + 1, r - y + 1) < 1.5 ? E(1, 'brown') : u < -7.4 ? E(1, 'brown') : (Math.round(u + r) % 4 === 0) ? E(1, 'tan-') : E(2, 'tan'); });
    return g;
  }
  if (fly) { wing(up * .86, .22, 'top', true); body(); wing(up, -.05, up > 0 ? 'under' : 'top'); }
  else { const open = pose === 'open' ? 1 : pose === 'half' ? .5 : 0; if (open) wing(1 - open * .2, .3 * open, 'top'); body(); wing(1 - open * .55, -.34 * open, open ? 'top' : 'under', open > 0); }
  return g;
}
// pose: 'rest', 'half' and 'open' (butterflies), 'fly' with beat 0 to 3, or 'dip' for a dragonfly that touches the water. foot: how far the feet are below the middle.
export const wingShape = (kind, pose, beat = 0, color = true) => once(`wing/${kind}/${pose}/${beat % 4}/${color}`, () => { const o = kind === 'dragonfly' || kind === 'damselfly', s = finish(o ? odonata(kind, pose, beat) : butterfly(kind, pose, beat), color, true); s.foot = o ? 29 : 30; return s; });
