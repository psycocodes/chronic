// What every keepsake board shares: colours, stickers, backgrounds, option types and the usual pieces.
import { H, W } from './keepsake.js';
import * as P from './keepsake-parts.js';

const { dice } = P;
export const C = { cream: '#f6efe0', white: '#fdfdfd', pink: '#ffc4dc', hot: '#f0418f', red: '#c9252d', orange: '#ff9d3c', yellow: '#ffd640', lime: '#c3e552', green: '#2f7a4d', mint: '#bdeed9', sky: '#a9d6f5', blue: '#3d62c4', navy: '#26315c', lilac: '#cdb7f2', purple: '#7a4bc4', brown: '#7b4b32', black: '#2a2730' };

// ---------- stickers ----------
const set = (prefix, names) => names.split(' ').map((name) => `${prefix}-${name}`);
export const STICKERS = {
  Shiny: set('shiny', 'butterfly smile unicorn ladybug cherry frog berry dolphin goldfish ghost cat comet sun cake'),
  Buttons: set('button', 'apple apples bunny flower star bug dots blue yellow turtle plum cat pink plaid daisy purr heart smile'),
  Gems: set('gem', 'star fire flower gold heart pink wing amber sequin glam patch marble pearl blue button rose plaid tape aura glitter pearls pearls-pink'),
  Bows: set('bow', 'red green blue navy velvet stripe dots'),
  Flowers: set('flower', 'daisy pansy poppy cosmos blue fern gum violet white sun lily'),
  Clips: [...set('clip', 'star heart pin bulldog red-pin gold-pin plaid red'), 'patch-star'],
  'From the bag': set('bag', 'phones shades claw keys dice camera star wallet brush band'),
  Fruit: ['food-duck', 'food-passion', 'food-kiwi', 'food-apple', 'food-flower', 'food-orange', 'food-tomato', 'cake-berry-0'],
};
const sizes = { shiny: 150, button: 104, gem: 104, bow: 180, flower: 170, clip: 120, bag: 230, food: 170, cake: 130, patch: 150 };
export const stickerSize = (name) => sizes[name.split('-')[0]];
export const readable = (name) => name.replace(/-\d$/, '').split('-').reverse().join(' ');

// ---------- backgrounds ----------
export const cloth = { denim: 'Denim', foil: 'Foil', croc: 'Croc', linen: 'Green linen', dots: 'Black polka', stripe: 'Candy stripe' };
export const BACKS = { ...cloth, gingham: 'Pink gingham', checker: 'Checkerboard', cream: 'Cream', pink: 'Pink', sky: 'Sky', lilac: 'Lilac', mint: 'Mint', yellow: 'Butter', black: 'Black' };
export function checks(ctx, w, h, size, a, b) {
  ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.fillStyle = b;
  for (let y = 0; y < h; y += size) for (let x = y / size % 2 * size; x < w; x += size * 2) ctx.fillRect(x, y, size, size);
}
export function gingham(ctx, w, h, size, a, b) {
  ctx.fillStyle = a; ctx.fillRect(0, 0, w, h); ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = b;
  for (let x = 0; x < w; x += size * 2) ctx.fillRect(x, 0, size, h);
  for (let y = 0; y < h; y += size * 2) ctx.fillRect(0, y, w, size);
  ctx.restore();
}
function weave(ctx, kit) { ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .75; ctx.fillStyle = ctx.createPattern(kit.art('weave'), 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore(); }
export function spread(ctx, kit, name) {
  if (cloth[name]) { ctx.drawImage(kit.art(`fabric-${name}`), 0, 0, W, H); return; }
  if (name === 'gingham') gingham(ctx, W, H, 54, '#fff5f8', '#f0418f'); else if (name === 'checker') checks(ctx, W, H, 90, '#fffdf4', '#2a2730'); else { ctx.fillStyle = C[name]; ctx.fillRect(0, 0, W, H); }
  weave(ctx, kit);
}
// ---------- shared pieces ----------
export const STAT_SHAPES = { mix: 'A mix', badge: 'Badges', ticket: 'Tickets', price: 'Price stickers', bead: 'Beads', charm: 'Charms' };
export const pins = [C.hot, C.yellow, C.blue, C.lime, C.red, C.lilac, C.orange, C.mint], stubs = ['#f1df7a', '#f3a9c4', '#a9d6f5', '#ff9d3c', '#c3e552'];
export const mixed = ['badge', 'ticket', 'badge', 'price', 'charm', 'bead'];
export function statPiece(kit, item, n, shape) {
  const as = shape === 'mix' ? mixed[n % mixed.length] : shape;
  if (as === 'ticket') return P.ticket(kit, item, stubs[n % stubs.length], 300, 146);
  if (as === 'price') return P.sticker(item, n);
  if (as === 'bead') return P.wordBead(item, n % 2);
  if (as === 'charm') return P.charm(item, pins[(n + 2) % pins.length], P.METALS.gold);
  return P.badge(item, pins[n % pins.length], 186);
}

/** Collects pieces in the order they're stacked, bottom first. */
export function board(kit, seed) {
  const layers = [], roll = dice(seed + 1), wobble = (much) => (seed ? (roll() - .5) * 2 * much : 0);
  const add = (id, label, part, x, y, r = 0, s = 1) => { if (part) layers.push({ id, label, part, x: x + wobble(46), y: y + wobble(46), r: r + wobble(9), s }); };
  const fix = (id, part, x, y) => layers.push({ id, part, x, y, r: 0, s: 1, fixed: true });
  const art = (name, x, y, r, w = stickerSize(name)) => add(name, readable(name), P.cutout(kit.art(name), w), x, y, r);
  const stats = (spots, shape, items = kit.stats) => items.forEach((item, n) => { const [x, y, r = 0, s = 1] = spots[n % spots.length], again = Math.floor(n / spots.length) * 60; add(`stat-${item.label}`, `${item.value} ${item.label}`, statPiece(kit, item, n, shape), x + again, y + again, r, s); });
  const words = (x, y, { most, size, r = 0, color, wide = 960 } = {}) => {
    if (!kit.words.trim()) return;
    const part = P.words(kit, kit.words, kit.lettering, { most, size, color });
    add('words', 'Your words', part, x, y, r, Math.min(1, wide / part.w));
  };
  const cat = (x, y, r, make = () => P.keychain(kit.cat), s = 1) => kit.cat && add('cat', 'Cat', make(), x, y, r, s);
  return { layers, roll, add, fix, art, stats, words, cat };
}
export const mixOf = (seed, list) => { const roll = dice(seed + 5); return seed ? list.map((v) => [roll(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v) : list; };

// ---------- options ----------
export const pick = (label, values, start = Object.keys(values)[0]) => ({ label, values, start });
export const paint = (label, names, start = names.split(' ')[0]) => ({ label, colors: Object.fromEntries(names.split(' ').map((n) => [n, C[n]])), start });
export const range = (label, min, max, start) => ({ label, min, max, start });
export const back = (start) => pick('Background', BACKS, start);
