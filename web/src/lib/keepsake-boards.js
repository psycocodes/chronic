// The keepsake boards. Each one lists what can be changed and lays its pieces out; the person moves them from there.
import { FORMATS, H, W, canvas } from './keepsake.js';
import * as P from './keepsake-parts.js';
import { C, STAT_SHAPES, back, board, mixOf, paint, pick, range, readable, spread, statPiece, stickerSize, stickers } from './keepsake-common.js';
import { file } from './boards/file.js';
import { scrap } from './boards/scrap.js';
import { hang, id } from './boards/id.js';
import { booth } from './boards/booth.js';
import { blog } from './boards/blog.js';

const { dice, fade } = P;

// ---------- the boards ----------
const TRIMS = {
  cute: ['clip-heart', 'shiny-ladybug', 'button-bunny', 'clip-star', 'shiny-frog'], bows: ['bow-red', 'gem-pearls', 'bow-dots', 'gem-heart', 'bow-blue'],
  flowers: ['flower-poppy', 'flower-daisy', 'flower-violet', 'clip-gold-pin', 'flower-sun'], shiny: ['shiny-butterfly', 'gem-star', 'shiny-comet', 'clip-pin', 'shiny-goldfish'],
};
const trims = pick('Trimmings', { cute: 'Cute', bows: 'Bows and pearls', flowers: 'Flowers', shiny: 'Shiny', none: 'None' });
const trimList = (o) => TRIMS[o.trims] ?? [];

const pocket = {
  name: 'Pocket', lettering: 'cutout', words: 'amount',
  options: { back: back('croc'), wash: { ...paint('Pocket', 'denim black white pink lilac green red'), colors: { denim: '#5d87b8', black: C.black, white: '#eceae6', pink: '#f59cc0', lilac: '#b39ae0', green: '#6f8f5a', red: '#c4343c' } }, stats: pick('Stats as', STAT_SHAPES, 'badge'), trims },
  build(kit, o, seed) {
    const b = board(kit, seed), [one, two, ...rest] = mixOf(seed, kit.stats), t = trimList(o);
    b.words(540, 158, { most: 16, size: 104, r: -2, wide: 1000 });
    if (one) b.add('pass-1', `${one.value} ${one.label}`, P.pass(kit, one), 330, 700, -7);
    if (two) b.add('pass-2', `${two.value} ${two.label}`, P.pass(kit, two, '#f3a9c4'), 748, 690, 6);
    b.add('check', 'Guest check', P.guestCheck(kit, kit.apps.slice(0, 4).map((a) => ({ value: a.time, label: a.name }))), 232, 905, -10);
    b.add('receipt', 'Receipt', P.receipt(kit, { title: 'Chronic', rows: kit.items.slice(0, 7).map((i) => [i.label, i.value]), art: kit.art }), 806, 1062, 4);
    b.add('strip', 'Photo strip', P.strip(kit, { shots: 3, w: 250 }), 540, 720, 1.5);
    b.fix('pocket', P.cutout(P.dye(kit.art('pocket'), o.wash === 'denim' ? null : pocket.options.wash.colors[o.wash], { all: true }), 930), 540, 1405);
    if (t[3]) b.art(t[3], 700, 985, 6);
    b.cat(214, 1330, 5);
    b.add('tag', 'Name tag', P.nameTag(kit.name), 520, 1330, -4);
    b.stats([[800, 1300, 8], [455, 1590, -6], [650, 1530, 5], [835, 1530, -9], [330, 1690, 8], [640, 1735, 5]], o.stats, rest);
    if (t[0]) b.art(t[0], 330, 1010, -8); if (t[1]) b.art(t[1], 905, 1700, 10); if (t[2]) b.art(t[2], 215, 1690, -8);
    return b.layers;
  },
};

const falls = {
  scatter: [[170, 870, -14], [500, 880, 8], [855, 850, 12], [250, 1190, 10], [600, 1210, -7], [905, 1180, 9], [160, 1500, -8], [480, 1530, 6], [800, 1500, -10], [300, 1760, 12], [620, 1770, -5], [920, 1760, 7]],
  line: [[520, 800, 6], [380, 960, -14], [690, 985, 12], [430, 1130, -6], [660, 1190, 9], [370, 1295, 14], [690, 1395, -9], [420, 1470, 7], [660, 1590, -8], [370, 1650, 5], [600, 1770, 10], [330, 1810, -8]],
  pile: [[540, 1240, 3], [330, 1370, -18], [760, 1370, 16], [540, 1460, 7], [200, 1570, -24], [880, 1560, 22], [400, 1600, 9], [690, 1610, -11], [170, 1770, 12], [420, 1790, -6], [680, 1790, 8], [910, 1770, -14]],
};
const bag = {
  name: 'Bag', lettering: 'beads', words: 'amount',
  options: { back: back('cream'), bag: { ...paint('Bag', 'butter pink red blue mint lilac black'), colors: { butter: '#f2cf5b', pink: '#f59cc0', red: C.red, blue: '#6d95d6', mint: '#8fd8bb', lilac: '#b79ae8', black: C.black } }, fall: pick('How it falls', { scatter: 'All over', line: 'In a line', pile: 'In a pile' }), much: range('How much falls out', 4, 12, 11), stats: pick('Stats as', STAT_SHAPES, 'mix') },
  build(kit, o, seed) {
    const b = board(kit, seed), spots = falls[o.fall], small = { scatter: 1, line: .8, pile: .94 }[o.fall];
    const [shot, mine, ...things] = mixOf(seed, ['bag-shades', 'bag-keys', 'bag-phones', 'bag-wallet', 'bag-claw', 'bag-camera', 'bag-dice', 'bag-star', 'bag-brush', 'bag-band']);
    const inside = [['strip', 'Photo strip', () => P.strip(kit, { shots: 2, w: 226 })], ['phone', 'Phone', () => ({ ...P.phone(kit), w: 222, h: 222 * 2.04 })], ['cat'], ['polaroid', 'Polaroid', () => P.polaroid(kit, 1, kit.type, 270)], [shot], ['ticket', 'Name tag', () => P.nameTag(kit.name, C.hot, 270)], [mine], ...things.map((name) => [name])];
    // The first figures always fall out; the rest take whatever room is left.
    const queue = []; for (let i = 0, s = 0; queue.length < o.much && i < inside.length; i++) { queue.push(inside[i]); if (s < kit.stats.length && queue.length < o.much) queue.push(['stat', kit.stats[s], s++]); }
    queue.forEach(([id, label, make], n) => {
      const [x, y, r] = spots[n];
      if (id === 'cat') b.cat(x, y, r, undefined, small); else if (id === 'stat') b.add(`stat-${label.label}`, `${label.value} ${label.label}`, statPiece(kit, label, make, o.stats), x, y, r, small);
      else if (make) b.add(id, label, make(), x, y, r, small); else if (id === 'bag-shades') b.art(id, x, y, r + 78, 168); else b.art(id, x, y, r);
    });
    b.fix('bag', P.cutout(P.dye(kit.art('bag'), o.bag === 'butter' ? null : bag.options.bag.colors[o.bag]), 720), 560, 385);
    b.words(540, 96, { most: 26, size: 74, wide: 980 });
    return b.layers;
  },
};

const POOLS = {
  mix: () => ['button', 'gem', 'shiny', 'button', 'gem', 'flower', 'clip', 'bow'].flatMap((kind, n) => mixOf(n + 3, stickers(kind)).slice(0, 14)), buttons: () => stickers('button'), gems: () => stickers('gem'),
  shiny: () => stickers('shiny'), cars: () => [], flowers: () => stickers('flower'),
};
/** Every edge buried in things, three deep, with the photos and the name in the clearing. */
const frame = {
  name: 'Frame', lettering: 'beads', words: 'name',
  options: { back: back('linen'), fill: pick('Stuck all round', { mix: 'A bit of everything', buttons: 'Buttons', gems: 'Gems', shiny: 'Shiny stickers', cars: 'Toy cars', flowers: 'Flowers' }), much: range('How thick', 1, 4, 3), inside: pick('Photos', { strips: 'Two strips', one: 'One big one', four: 'Four small' }), stats: pick('Stats as', STAT_SHAPES, 'bead') },
  build(kit, o, seed) {
    const b = board(kit, seed), h = kit.h, roll = dice(seed + 21), raw = { raw: true }, cars = o.fill === 'cars', pool = mixOf(seed + 1, POOLS[o.fill]()), deep = 118 + o.much * 26;
    const thing = (n, size) => { if (cars) return P.car(kit, n + seed, size * 1.75); const img = kit.art(pool[n % pool.length]), s = Math.min(1, img.width / img.height); return P.cutout(img, size * s); };
    // Places along the edge, evenly spread, so no gap shows and nothing piles up.
    const spots = (lanes, gap) => lanes.flatMap((lane) => { const w = W - lane * 2, tall = h - lane * 2, long = 2 * (w + tall), n = Math.round(long / gap); return Array.from({ length: n }, (_, i) => { const at = (i + (roll() - .5) * .5 + (lane % 7) / 7) / n * long; return at < w ? [lane + at, lane, 0] : at < w + tall ? [W - lane, lane + at - w, 90] : at < w * 2 + tall ? [W - lane - (at - w - tall), h - lane, 180] : [lane, h - lane - (at - w * 2 - tall), -90]; }); });
    const small = { flowers: 1.35, shiny: 1.3, cars: .92 }[o.fill] ?? 1, lanes = [-6, 44, 96, 146, 190].filter((lane) => lane < deep);
    const under = P.make(W, h, (ctx) => mixOf(seed + 9, spots(lanes, 74 * small)).forEach(([x, y, turn], n) => {
      const part = thing(n * 7 + 3, (84 + roll() * 40) * small); ctx.save(); ctx.translate(x + (roll() - .5) * 26, y + (roll() - .5) * 26); ctx.rotate(((cars ? turn : 0) + (roll() - .5) * 70) * Math.PI / 180);
      ctx.shadowColor = '#1b1024a6'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7; ctx.drawImage(part.img, -part.w / 2, -part.h / 2, part.w, part.h); ctx.restore();
    }));
    dim(under.img, o.dull); b.fix('heap', { ...under, printed: true }, W / 2, h / 2, raw);
    // The clearing: name, photos, figures.
    const top = deep + 36, room = h - top * 2, name = 118 * Math.min(1, room / 900), rows = Math.ceil(kit.stats.length / 2), foot = rows * Math.min(78, room * .075) + 10, mid = top + name + (room - name - foot) / 2, tall = room - name - foot - 24, wide = W - deep * 2 - 50;
    const show = (idx, label, part, x, y, r, s) => b.add(idx, label, part, W / 2 + (x - W / 2) * s, mid + y * s, r, s, raw);
    if (o.inside === 'strips') { const shots = tall > 760 ? 4 : tall > 560 ? 3 : 2, one = P.strip(kit, { shots, w: 268 }), s = Math.min(1.12, tall / (one.h + 50)); show('strip-1', 'Photo strip', one, 396, -14, -3, s); show('strip-2', 'Second strip', P.strip(kit, { shots, w: 268, from: 1, paper: '#1d1a24' }), 688, 20, 3, s); }
    else if (o.inside === 'one') b.add('photo', 'Photo', P.make(Math.min(wide, tall * .82), tall - 10, (ctx, w, ph) => { P.fill(ctx, '#fffdf8', 0, 0, w, ph); ctx.drawImage(kit.photo(0, w - 36, ph - 36), 18, 18, w - 36, ph - 36); }), W / 2, mid, -1, 1, raw);
    else { const s = Math.min(1.08, tall / 780); [[398, -200, -5], [686, -180, 4], [400, 190, 3], [688, 205, -4]].forEach(([x, y, r], n) => show(`photo-${n}`, `Photo ${n + 1}`, P.polaroid(kit, n, [kit.name, kit.amount, kit.type, kit.line][n], 292), x, y, r, s)); }
    kit.stats.forEach((item, n) => { const pin = o.stats !== 'bead', last = n === kit.stats.length - 1 && n % 2 === 0; b.add(`stat-${item.label}`, `${item.value} ${item.label}`, statPiece(kit, item, n, o.stats), last ? W / 2 : n % 2 ? 712 : 368, h - top - foot + (Math.floor(n / 2) + .5) * foot / rows, [-2, 2, 1.5, -1.5][n % 4], pin ? .5 : Math.min(1, foot / rows / 66), raw); });
    b.words(W / 2, top + name * .42, { most: 16, size: 112, wide: wide - 20, raw: true });
    b.cat(W - deep - 90, mid + tall * .34, 8, () => P.dieCut(kit.cat, 190, 9), Math.min(1, room / 1100), raw);
    // A few loose ones on top, to move about.
    mixOf(seed + 4, spots([deep - 40], 330)).slice(0, 14).forEach(([x, y, turn], n) => { const part = thing(n * 5 + 11, 128 * small), name = cars ? `Toy car ${n + 1}` : readable(pool[(n * 5 + 11) % pool.length]); b.add(`loose-${n}`, name, part, x, y, (cars ? turn : 0) + (roll() - .5) * 40, 1, raw); });
    return b.layers;
  },
};

const ink = paint('Brush colour', 'hot blue red purple green yellow white');
const desk = {
  name: 'Paint', lettering: 'marker', words: 'amount',
  options: { wall: pick('Wallpaper', { hills: 'Green hills', night: 'Starry night', sunset: 'Sunset', teal: 'Plain teal' }), skin: pick('Theme', Object.fromEntries(Object.entries(P.SKINS).map(([id, [name]]) => [id, name]))), page: pick('On the canvas', { person: 'Just you', photo: 'Whole photo' }), ink, doodles: pick('Doodles', { hearts: 'Hearts', stars: 'Stars', crown: 'Crown', none: 'None' }) },
  backing(ctx, kit, o) {
    if (o.wall === 'teal') { P.fill(ctx, '#008080', 0, 0, W, H); return; }
    const img = kit.art(`wall-${o.wall}`), s = Math.max(W / img.width, kit.h / img.height); ctx.drawImage(img, (W - img.width * s) / 2, (kit.h - img.height * s) * .4, img.width * s, img.height * s);
  },
  build(kit, o, seed) {
    const b = board(kit, seed), color = C[o.ink], [first, second, ...others] = mixOf(seed, kit.stats);
    b.add('window-2', 'Photo window', P.photoWindow(o.skin, kit, 1, 350), 855, 320, 0);
    const you = o.page === 'person' && kit.person(656, 640), cut = you && !you.whole;
    const page = b.add('paint', 'Paint window', P.paintWindow(kit, o.skin, (ctx, x, y, w, h) => {
      if (!cut) { ctx.drawImage(kit.photo(0, w, h), x, y, w, h); return; }
      P.fill(ctx, '#fff', x, y, w, h); ctx.fillStyle = P.lift(color === C.white ? C.pink : color); ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * .56, w * .46, h * .4, 0, 0, 7); ctx.fill();
    }), 510, 850, 0);
    if (cut) b.add('person', 'You, cut out', you, page.x + 49, page.y + 344 - you.h / 2, 0, 1, { on: page });
    if (o.doodles !== 'none') b.add('doodles', 'Doodles', { ...P.make(698, 753, (ctx, w, h) => doodle(ctx, o.doodles, color, 0, 0, w, h)), printed: true }, page.x + 49, page.y - 32, 0, 1, { on: page });
    kit.apps.slice(0, 4).forEach((app, i) => b.add(`app-${i}`, `${app.name} shortcut`, P.shortcut(app), 92 + i * 158, 118, 0));
    if (first) b.add(`stat-${first.label}`, `${first.value} ${first.label}`, P.errorBox(o.skin, first), 730, 1392, 0);
    if (second) b.add(`stat-${second.label}`, `${second.value} ${second.label}`, P.errorBox(o.skin, second), 800, 1570, 0);
    if (others.length) b.add('notes', 'Notepad', P.notepad(o.skin, kit, others), 246, 1448, 0);
    if (kit.apps[0]) b.add('player', 'Now playing', P.player(o.skin, kit.apps[0], kit), 262, 1712, 0);
    b.cat(955, 1090, 5, () => P.dieCut(kit.cat, 210, 8));
    b.words(560, 480, { most: 26, size: 100, r: -4, wide: 700, color: color === C.white || color === C.yellow ? C.hot : color });
    b.add('pointer', 'Pointer', P.pointer(), 650, 1130, 0);
    b.fix('taskbar', P.taskbar(o.skin, kit), W / 2, kit.h - 44, { raw: true });
    return b.layers;
  },
};
/** Drawn with a mouse, badly, on purpose. */
function doodle(ctx, kind, color, x, y, w, h) {
  const roll = dice(8); ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round';
  const line = (points, at, s) => { ctx.beginPath(); points.forEach(([px, py]) => ctx.lineTo(at[0] + px * s + (roll() - .5) * 5, at[1] + py * s + (roll() - .5) * 5)); ctx.stroke(); };
  const heart = [[0, 1], [-.9, .1], [-.95, -.5], [-.5, -.85], [0, -.35], [.5, -.85], [.95, -.5], [.9, .1], [0, 1]], star = [[0, -1], [.3, -.3], [1, -.25], [.45, .2], [.65, .95], [0, .5], [-.65, .95], [-.45, .2], [-1, -.25], [-.3, -.3], [0, -1]];
  if (kind === 'crown') line([[-1, .6], [-1.1, -.5], [-.5, .1], [0, -.8], [.5, .1], [1.1, -.5], [1, .6], [-1, .6]], [x + w * .5, y + h * .13], w * .17);
  else for (const [u, v, s] of [[.1, .12, 34], [.9, .2, 42], [.09, .5, 28], [.92, .62, 32], [.14, .88, 40]]) line(kind === 'hearts' ? heart : star, [x + w * u, y + h * v], s);
  ctx.restore();
}

const basket = {
  name: 'Basket', lettering: 'cutout', words: 'name',
  options: { basket: paint('Basket colour', 'red hot orange yellow lime green sky blue lilac white black'), back: back('mint'), bill: pick('On the bill', { apps: 'Top apps', stats: 'Stats' }), items: range('Groceries', 0, 6, 6), stats: pick('Stats as', STAT_SHAPES, 'price') },
  build(kit, o, seed) {
    const b = board(kit, seed), apps = mixOf(seed, kit.apps.slice(0, o.items)), places = [[285, 590, -9], [525, 565, 4], [765, 590, 9], [262, 1300, 7], [250, 940, -5], [500, 1390, -7]];
    b.fix('basket', P.basket(C[o.basket]), 540, 1010);
    apps.forEach((app, i) => { const [x, y, r] = places[i]; const pack = P.grocery(app, i + seed, kit.art), at = b.add(`app-${app.name}`, app.name, pack, x, y, r); b.add(`price-${app.name}`, `${app.name} price`, P.priceTag(app.time, app.name), at.x + 10, at.y + pack.h / 2 - 26, r + 3, .92, { on: at }); });
    b.add('tray', 'Your picture', P.tray(kit, 0), 508, 1015, -4);
    b.add('bill', 'Receipt', P.receipt(kit, { title: 'Chronic Mart', rows: (o.bill === 'apps' ? kit.apps.slice(0, 7).map((a) => [a.name, a.time]) : kit.items.slice(0, 7).map((i) => [i.label, i.value])), art: kit.art }), 852, 1235, 8, .96);
    b.stats([[190, 1640, -10, .92], [450, 1665, 7, .92], [915, 440, 10, .86], [150, 400, -8, .86], [900, 1725, 5, .86], [660, 1720, -5, .86]], o.stats);
    b.cat(560, 1400, 8, () => P.dieCut(kit.cat, 210, 9));
    b.words(540, 165, { most: 14, size: 116, r: -2 });
    return b.layers;
  },
};

// ---------- one big photo ----------
/** Where the person's head starts, as a share of the page. */
function headAt({ cut }) {
  const small = canvas(72, Math.round(72 * cut.height / cut.width)), ctx = small.getContext('2d', { willReadFrequently: true }); ctx.drawImage(cut, 0, 0, small.width, small.height);
  const { data } = ctx.getImageData(0, 0, small.width, small.height);
  for (let y = 0; y < small.height; y++) { let on = 0; for (let x = 0; x < 72; x++) on += data[(y * 72 + x) * 4 + 3] > 140; if (on > 5) return y / small.height; }
  return 1;
}
const page = (img, h) => ({ img, w: W, h });
/** The big number sits high on the page. It goes behind the person when their head only covers its lower half, and in front when more would be lost. */
function behindYou(kit, o, tall) {
  const scene = kit.scene(W, kit.h), y = Math.max(kit.h * .17, tall * .5 + kit.h * .02);
  return { scene, y, behind: Boolean(scene.cut) && (o.place === 'behind' || (o.place === 'auto' && headAt(scene) * kit.h > y)) };
}
/** Words as wide as the page, drawn at the size they're shown. */
const across = (kit, wide, stretch, color) => { const text = kit.words.trim(); if (!text) return null; const make = (size) => P.words(kit, text, kit.lettering, { most: 40, size, color }), s = 90 * wide / make(90).w, part = make(Math.min(420, s)); return { ...part, h: part.h * stretch }; };
const where = pick('The number goes', { auto: 'Wherever it fits', behind: 'Behind you', front: 'In front' });
const under = (text, { font, size, color, edge }) => P.make(900, size * 1.5, (ctx, w) => { ctx.lineWidth = size * .2; ctx.strokeStyle = edge ?? '#0000'; ctx.font = font(size); ctx.textAlign = 'center'; if (edge) ctx.strokeText(text, w / 2, size); ctx.fillStyle = color; P.put(ctx, text, w / 2, size, font, size, w - 30); });
const two = (n) => String(n).padStart(2, '0');
/** What a camera would have burned into the corner. */
function burned(look, when) {
  if (look === 'digicam' || look === 'film') return P.make(330, 70, (ctx, w) => { ctx.fillStyle = '#ffb03a'; ctx.shadowColor = '#ff5a00'; ctx.shadowBlur = 16; P.put(ctx, `${two(when.getMonth() + 1)} ${two(when.getDate())} '${two(when.getFullYear() % 100)}`, w - 14, 50, P.mono, 48, w - 24, 'right'); });
  if (look !== 'camcorder' && look !== 'night') return null;
  return P.make(330, 70, (ctx, w) => { ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; P.put(ctx, `REC ${two(when.getHours())}:${two(when.getMinutes())}`, w - 14, 50, P.mono, 46, w - 70, 'right'); ctx.fillStyle = '#ff2b3d'; P.disc(ctx, 34, 36, 13); ctx.fill(); });
}

const original = {
  name: 'Original', lettering: 'chrome', words: 'days', look: 'digicam', cat: 'none', panned: true,
  options: { place: where },
  backing(ctx, kit) { ctx.drawImage(kit.scene(W, kit.h).full, 0, 0, W, kit.h); },
  build(kit, o, seed) {
    const b = board(kit, seed), raw = { raw: true }, h = kit.h, big = across(kit, 1010, 1.08), { scene, behind, y } = behindYou(kit, o, big?.h ?? 300);
    if (big) b.add('words', 'The number', big, W / 2, y, 0, 1, raw);
    if (scene.cut) { const you = b.fix('person', { ...page(scene.cut, h), printed: true }, W / 2, h / 2, raw); if (!behind) b.layers.unshift(b.layers.splice(b.layers.indexOf(you), 1)[0]); }
    b.add('line', 'The line under it', { ...under(kit.under, { font: P.show, size: 92, color: '#fff', edge: '#251b4b' }), printed: true }, W / 2, h - 185, 0, 1, raw);
    const date = burned(o.look, new Date()); if (date) b.add('date', 'Date', { ...date, printed: true }, o.look === 'digicam' || o.look === 'film' ? W - 190 : 190, o.look === 'digicam' || o.look === 'film' ? h - 60 : 70, 0, 1, raw);
    b.cat(170, h - 330, -6, () => P.dieCut(kit.cat, 210, 9), 1, raw);
    return b.layers;
  },
};
/** Blur by shrinking, since Safari has no canvas filters. */
function soften(ctx, img, w, h, much) {
  let from = img; for (const k of [4, much]) { const next = canvas(w / k, h / k), c = next.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, next.width, next.height); from = next; }
  const mid = canvas(w / 6, h / 6), m = mid.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(from, 0, 0, mid.width, mid.height); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mid, 0, 0, w, h);
}
const poster = {
  name: 'Poster', lettering: 'serif', words: 'days', look: 'bw', panned: true,
  options: { ink: { ...paint('Lettering colour', 'yellow'), colors: { yellow: '#ffdf2b', white: '#fffdf4', red: '#f0302c', pink: '#ff7db8', lime: '#c9f53f', sky: '#86ccff', orange: '#ff8a2b', black: '#17131a' } }, blur: pick('Background', { soft: 'Blurred', sharp: 'As it is' }), place: where },
  backing(ctx, kit, o) {
    const { full, cut } = kit.scene(W, kit.h);
    // Without a cut-out to put back on top, blurring would only blur them.
    if (o.blur === 'soft' && cut) soften(ctx, full, W, kit.h, 26); else ctx.drawImage(full, 0, 0, W, kit.h);
    ctx.fillStyle = fade(ctx, 0, 0, 0, kit.h, '#00000059', '#00000014', '#00000000', '#00000026', '#000000b3'); ctx.fillRect(0, 0, W, kit.h);
  },
  build(kit, o, seed) {
    const b = board(kit, seed), raw = { raw: true }, h = kit.h, color = poster.options.ink.colors[o.ink], big = across(kit, 1040, h > 1500 ? 1.75 : 1.3, color), { scene, behind, y } = behindYou(kit, o, big?.h ?? 400), said = { font: P.serif, size: 104, color };
    if (big) b.add('words', 'The number', { ...big, printed: true }, W / 2, y, 0, 1, raw);
    if (scene.cut) { const you = b.fix('person', { ...page(scene.cut, h), printed: true }, W / 2, h / 2, raw); if (!behind) b.layers.unshift(b.layers.splice(b.layers.indexOf(you), 1)[0]); }
    b.add('line', 'The line under it', { ...under(kit.under, said), printed: true }, W / 2, h - 120, 0, 1, raw);
    b.cat(W - 160, h - 330, 7, () => P.dieCut(kit.cat, 200, 9), 1, raw);
    return b.layers;
  },
};

export const BOARDS = { hang, id, blog, file, pocket, paint: desk, booth, basket, bag, scrap, frame, original, poster };
export const defaults = (version) => ({ ...Object.fromEntries(Object.entries(BOARDS[version].options).map(([key, option]) => [key, option.start])), lettering: BOARDS[version].lettering, look: BOARDS[version].look ?? 'none', tint: 'blue', flash: 60, dull: 0, cat: BOARDS[version].cat ?? 'mine' });
/** Greys the background down so the pieces stand out. */
function dim(back, much) {
  if (!much) return;
  const { width: w, height: h } = back, was = canvas(w, h), ctx = back.getContext('2d'); was.getContext('2d').drawImage(back, 0, 0); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = much / 100 * .8; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = much / 100 * .6; ctx.fillStyle = '#77747f'; ctx.fillRect(0, 0, w, h);
  // What was see-through stays see-through.
  ctx.globalCompositeOperation = 'destination-in'; ctx.globalAlpha = 1; ctx.drawImage(was, 0, 0); ctx.restore();
}

/** Gives each piece its shadow once, so dragging stays quick. What's printed straight on the page has none. Stickers keep theirs from one change to the next. */
const shadowed = new WeakMap();
function ready({ part, ...layer }, was) {
  // Only photos change while one is being moved. The rest stays as it was, and a photo borrows its old shadow.
  if (was && !layer.slots?.length) return { ...layer, w: was.w, h: was.h, m: was.m, img: was.img };
  if (was && !part.printed) { const { img, w, h, m } = was, k = img.width / (w + m * 2), out = canvas(img.width, img.height), ctx = out.getContext('2d'); ctx.drawImage(img, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(part.img, m * k, m * k, w * k, h * k); return { ...layer, w, h, m, img: out }; }
  const { img, w, h } = part, m = part.printed ? 0 : 34, key = Math.round(w);
  if (part.printed) return { ...layer, w, h, m, img };
  if (!shadowed.has(img)) shadowed.set(img, new Map());
  const done = shadowed.get(img);
  if (!done.has(key)) {
    const k = Math.min(1.4, Math.max(1, img.width / w)), out = canvas((w + m * 2) * k, (h + m * 2) * k), ctx = out.getContext('2d');
    ctx.scale(k, k); ctx.imageSmoothingQuality = 'high';
    // A tight shadow where it touches the page and a loose one from the lamp.
    for (const [color, blur, x, y] of [['#1b102466', 5, 1, 2], ['#1b102470', 22, 5, 11]]) { ctx.shadowColor = color; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = x * k; ctx.shadowOffsetY = y * k; ctx.drawImage(img, m, m, w, h); }
    done.set(key, out);
  }
  return { ...layer, w, h, m, img: done.get(key) };
}

/** How much smaller pieces get on a shorter page. They spread out sideways, so they don't have to shrink as much as the page does. */
const snug = (h) => (h < H ? Math.sqrt(h / H) * .98 : 1);
/** Moves a layout made for the tall page onto this one. */
function settle(layer, h) {
  if (layer.raw) return layer;
  const s = snug(h), base = layer.on && settle(layer.on, h);
  return base ? { ...layer, x: base.x + (layer.x - layer.on.x) * s, y: base.y + (layer.y - layer.on.y) * s, s: layer.s * s } : { ...layer, y: layer.y * h / H, s: layer.s * s };
}
/** A person's own changes, carried over to a page of another shape. */
export const refit = (edits, from, to) => Object.fromEntries(Object.entries(edits).map(([key, { y, s, ...rest }]) => [key, { ...rest, ...(y != null && { y: y * FORMATS[to][1] / FORMATS[from][1] }), ...(s != null && { s: s * snug(FORMATS[to][1]) / snug(FORMATS[from][1]) }) }]));

/** Lays a board out: its background, and its pieces with their usual places. */
export function layOut(version, kit, options, seed, extras) {
  const made = BOARDS[version], h = kit.h, { was } = kit;
  // A page that is all photo only needs that photo again.
  if (made.panned && was) { const back = canvas(W, h); made.backing(back.getContext('2d'), kit, options); dim(back, options.dull); const { cut } = kit.scene(W, h); return { h, back, layers: was.layers.map((layer) => (layer.id === 'person' && cut ? { ...layer, img: cut } : layer)) }; }
  const backing = canvas(W, h), ctx = backing.getContext('2d');
  if (made.backing) made.backing(ctx, kit, options); else spread(ctx, kit, options.back);
  if (!made.panned) { const g = ctx.createRadialGradient(W / 2, h * .45, W * .5, W / 2, h * .5, Math.hypot(W, h) * .6); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0000002e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); }
  dim(backing, options.dull); kit.took();
  const added = extras.map((e) => ({ id: e.id, extra: true, label: e.text ? `“${e.text}”` : readable(e.art), part: e.text ? P.words(kit, e.text, e.style, { size: 88 }) : P.cutout(kit.art(e.art), stickerSize(e.art) * 1.25), x: W / 2, y: H / 2, r: 0, s: 1 }));
  return { h, back: backing, layers: [...made.build(kit, options, seed), ...added].map((layer, z) => { const { on, ...rest } = settle(layer, h); void on; return { ...ready(rest, kit.was?.layers.find((old) => old.id === rest.id)), z }; }) };
}

// ---------- arranging ----------
/** The pieces as the person left them, bottom first. */
export const arranged = (layers, edits) => layers.map((layer) => ({ ...layer, ...edits[layer.id] })).filter((layer) => !layer.gone).sort((a, b) => a.z - b.z);

const turned = (layer, x, y) => { const a = -layer.r * Math.PI / 180, dx = x - layer.x, dy = y - layer.y; return [(dx * Math.cos(a) - dy * Math.sin(a)) / layer.s, (dx * Math.sin(a) + dy * Math.cos(a)) / layer.s]; };
const shapes = new WeakMap();
/** Whether a piece covers a point, or has a hole there. Looked up in a tiny copy, which also gives a finger some slack. */
function solid(layer, u, v) {
  if (!layer.img || Math.min(layer.w, layer.h) * layer.s < 130) return true;
  if (!shapes.has(layer.img)) { const k = 90 / Math.max(layer.img.width, layer.img.height), small = canvas(layer.img.width * k, layer.img.height * k), ctx = small.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(layer.img, 0, 0, small.width, small.height); shapes.set(layer.img, ctx.getImageData(0, 0, small.width, small.height)); }
  const { data, width, height } = shapes.get(layer.img), x = Math.floor((u + layer.w / 2 + layer.m) / (layer.w + layer.m * 2) * width), y = Math.floor((v + layer.h / 2 + layer.m) / (layer.h + layer.m * 2) * height);
  return x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 150;
}
/** The top piece under a point. Small ones get a little extra room for a thumb. */
export function pieceAt(layers, x, y) {
  return layers.findLast((layer) => {
    const [u, v] = turned(layer, x, y), room = Math.max(0, 45 / layer.s - Math.min(layer.w, layer.h) / 2);
    return Math.abs(u) <= layer.w / 2 + room && Math.abs(v) <= layer.h / 2 + room && solid(layer, u, v);
  });
}
/** Moves a piece one step up or down, past the next one it touches. Pieces that hold a place of their own swap with it. */
export function step(layers, piece, up) {
  const at = layers.findIndex((layer) => layer.id === piece.id), reach = (l) => Math.hypot(l.w, l.h) * l.s / 2, way = up ? layers.slice(at + 1) : layers.slice(0, at).reverse();
  const next = way.find((l) => Math.hypot(l.x - piece.x, l.y - piece.y) < (reach(l) + reach(piece)) * .8);
  if (!next) return null;
  const beyond = layers[layers.indexOf(next) + (up ? 1 : -1)];
  return beyond ? (next.z + beyond.z) / 2 : next.z + (up ? 1 : -1);
}

export function drawBoard(ctx, backing, layers) {
  ctx.imageSmoothingQuality = 'high';
  if (backing) ctx.drawImage(backing, 0, 0);
  for (const layer of layers) {
    ctx.save(); ctx.translate(layer.x, layer.y); ctx.rotate(layer.r * Math.PI / 180); ctx.scale(layer.s, layer.s);
    ctx.drawImage(layer.img, -layer.w / 2 - layer.m, -layer.h / 2 - layer.m, layer.w + layer.m * 2, layer.h + layer.m * 2);
    ctx.restore();
  }
}
/** The site's name along the bottom edge, over everything, where a crop takes it off. */
export function mark(ctx, h) {
  ctx.save(); ctx.font = P.sans(27); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#17121f99'; ctx.fillStyle = '#fffffff2';
  ctx.strokeText('chronicallyonline.site', W / 2, h - 16); ctx.fillText('chronicallyonline.site', W / 2, h - 16); ctx.restore();
}
