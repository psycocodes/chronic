// The keepsake boards. Each one lists what can be changed and lays its pieces out; the person moves them from there.
import { H, LOOKS, W, canvas } from './keepsake.js';
import * as P from './keepsake-parts.js';
import { C, STAT_SHAPES, STICKERS, back, board, checks, cloth, gingham, mixOf, paint, pick, range, readable, spread, statPiece, stickerSize } from './keepsake-common.js';
import { file } from './boards/file.js';
import { scrap } from './boards/scrap.js';
import { id } from './boards/id.js';
import { booth } from './boards/booth.js';
import { blog } from './boards/blog.js';

const { dice } = P;

export const WALLS = { hills: 'Green hills', teal: 'Plain teal', night: 'Starry night', sunset: 'Sunset', hearts: 'Hearts' };
function wallpaper(ctx, name) {
  const roll = dice(3), sky = { hills: ['#3f7fe0', '#a9d1f7'], teal: ['#008080', '#008080'], night: ['#120d33', '#4a2a7d'], sunset: ['#ff7eb0', '#ffd68a'], hearts: ['#ffc4dc', '#ffc4dc'] }[name];
  const g = ctx.createLinearGradient(0, 0, 0, H * .75); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (name === 'hills' || name === 'sunset') {
    ctx.save(); ctx.filter = 'blur(16px)'; ctx.fillStyle = '#ffffffb8'; for (let i = 0; i < 9; i++) { const x = roll() * W, y = 120 + roll() * 900; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.ellipse(x + (k - 3) * 48, y + roll() * 34, 70 + roll() * 40, 24 + roll() * 20, 0, 0, 7); ctx.fill(); } } ctx.restore();
    for (const [y, dip, a, b] of [[1290, 150, name === 'hills' ? '#6fb53a' : '#c25a9a', name === 'hills' ? '#3c7f1f' : '#7a3a86'], [1420, -190, name === 'hills' ? '#8fd049' : '#8d4a9e', name === 'hills' ? '#3f8a22' : '#4a2a6d']]) { const hill = ctx.createLinearGradient(0, y - 100, 0, H); hill.addColorStop(0, a); hill.addColorStop(1, b); ctx.fillStyle = hill; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * .3, y - dip, W * .65, y + dip * .7, W, y - dip * .4); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); }
  } else if (name === 'night') for (let i = 0; i < 170; i++) { ctx.fillStyle = `rgba(255,255,255,${.3 + roll() * .7})`; const s = 2 + Math.floor(roll() * 3) * 2, x = roll() * W, y = roll() * H; ctx.fillRect(x - s * 2, y, s * 5, s); ctx.fillRect(x, y - s * 2, s, s * 5); }
  else if (name === 'hearts') { ctx.fillStyle = '#ff8fc0'; const heart = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...']; for (let row = 0; row < 14; row++) for (let col = 0; col < 7; col++) heart.forEach((line, y) => [...line].forEach((on, x) => on === '1' && ctx.fillRect(col * 170 + (row % 2) * 85 - 20 + x * 9, row * 145 + 30 + y * 9, 9, 9))); }
}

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

const FILLS = { mix: 'A mix', buttons: 'Buttons', gems: 'Gems', cars: 'Toy cars', flowers: 'Flowers' };
const MATS = { gingham: 'Gingham', checker: 'Checkerboard', linen: 'Green linen', dots: 'Black polka', cream: 'Cream' };
const frame = {
  name: 'Frame', lettering: 'beads', words: 'name',
  options: { back: back('stripe'), fill: pick('Stuck on it', FILLS), much: range('How many', 0, 60, 46), rail: paint('Frame', 'white pink sky yellow lime red black brown'), mat: pick('Behind the photos', MATS), inside: pick('Photos', { strips: 'Two strips', one: 'One big one', four: 'Four small' }), stats: pick('Stats as', STAT_SHAPES, 'bead') },
  build(kit, o, seed) {
    const b = board(kit, seed), box = { x: 50, y: 170, w: 980, h: 1610, rail: 172 }, iw = box.w - box.rail * 2, ih = box.h - box.rail * 2, roll = dice(seed + 21);
    b.fix('mat', P.make(iw + 8, ih + 8, (ctx, w, h) => {
      if (o.mat === 'gingham') gingham(ctx, w, h, 46, '#fffafc', '#f0418f'); else if (o.mat === 'checker') checks(ctx, w, h, 80, '#fffdf4', '#d3353c'); else if (o.mat === 'cream') { ctx.fillStyle = C.cream; ctx.fillRect(0, 0, w, h); } else ctx.drawImage(kit.art(`fabric-${o.mat}`), 0, 0, w, w * H / W);
      for (const [x, y, x2, y2] of [[0, 0, 0, 46], [0, 0, 40, 0]]) { const g = ctx.createLinearGradient(x, y, x2, y2); g.addColorStop(0, '#0000006b'); g.addColorStop(1, '#0000'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    }), 540, 975);
    if (o.inside === 'strips') { b.add('strip-1', 'Photo strip', P.strip(kit, { shots: 4, w: 256 }), 392, 940, -3); b.add('strip-2', 'Second strip', P.strip(kit, { shots: 4, w: 256, from: 1, paper: '#1d1a24' }), 686, 1000, 3); }
    else if (o.inside === 'one') b.add('photo', 'Photo', P.make(iw - 70, ih - 230, (ctx, w, h) => { ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, w, h); ctx.drawImage(kit.photo(0, w - 40, h - 40), 20, 20, w - 40, h - 40); }), 540, 925, 0);
    else [[400, 640, -5], [684, 700, 4], [398, 1080, 3], [686, 1140, -4]].forEach(([x, y, r], n) => b.add(`photo-${n}`, `Photo ${n + 1}`, P.polaroid(kit, n, [kit.name, kit.amount, kit.type, kit.line][n], 278), x, y, r));
    b.fix('frame', P.woodFrame(C[o.rail], box), 540, 975);
    // Things sit all along the rail, spaced by how many there are.
    const pools = { buttons: STICKERS.Buttons, gems: STICKERS.Gems, flowers: STICKERS.Flowers, mix: [...STICKERS.Buttons.slice(0, 12), ...STICKERS.Gems.slice(0, 12), 'shiny-cherry', 'shiny-frog', 'flower-daisy', 'flower-poppy', 'bow-red', 'bow-blue'] };
    const long = 2 * (box.w + box.h - box.rail * 2), picks = mixOf(seed + 1, pools[o.fill] ?? []);
    for (let i = 0; i < o.much; i++) {
      const lane = (i % 2 ? .3 : .7) + (roll() - .5) * .16, w = box.w - box.rail, h = box.h - box.rail, at = (i + .5) / o.much * long, d = (lane - .5) * box.rail;
      // The name and the first two figures sit on the rail, so nothing goes under them.
      if ((kit.words.trim() && at > w * .16 && at < w * .84) || (kit.stats.length && at > w * 1.1 + h && at < w * 1.9 + h)) continue;
      const [x, y, turn] = at < w ? [at, -d, 0] : at < w + h ? [w + d, at - w, 90] : at < w * 2 + h ? [w * 2 + h - at, h + d, 180] : [-d, long - at, -90];
      const cx = box.x + box.rail / 2 + x, cy = box.y + box.rail / 2 + y, tilt = (roll() - .5) * 50;
      if (o.fill === 'cars') b.add(`car-${i}`, `Toy car ${i + 1}`, P.car(i + seed), cx, cy, turn + tilt * .5 + (i % 5 === 3 ? 180 : 0), .74);
      else { const name = picks[i % picks.length], img = kit.art(name), size = o.fill === 'flowers' ? 135 : 74 + roll() * 34; b.add(`${name}-${i}`, readable(name), P.cutout(img, size * Math.min(1, img.width / img.height) * (name.startsWith('bow') ? 1.2 : 1)), cx, cy, tilt); }
    }
    b.words(540, 255, { most: 16, size: 98, wide: 700 });
    b.stats([[345, 1695, -2], [738, 1692, 2], [540, 1575, 1], [350, 1505, -3], [700, 1478, 3], [540, 385, 0]], o.stats);
    b.cat(892, 1310, 8, () => P.dieCut(kit.cat, 200, 9));
    return b.layers;
  },
};

const METAL = { silver: 'Silver', gold: 'Gold' };
const glass = {
  name: 'Glass', lettering: 'chrome', words: 'name',
  options: { back: back('foil'), style: pick('Style', { enamel: 'Enamel frame', window: 'Painted glass' }), color: paint('Main colour', 'yellow green pink sky lilac red navy cream'), second: paint('Second colour', 'pink cream yellow mint sky purple orange'), trim: { ...pick('Enamel details', { ladybirds: 'Ladybirds', daisies: 'Daisies', swirls: 'Swirls' }), when: (o) => o.style === 'enamel' }, metal: { ...pick('Metal', METAL), when: (o) => o.style === 'enamel' }, painted: pick('Photo', { yes: 'Painted', no: 'As it is' }) },
  build(kit, o, seed) {
    const b = board(kit, seed), first = { ...kit, painted: (w, h) => (o.painted === 'yes' ? P.paintOnGlass(kit.photo(0, w, h)) : kit.photo(0, w, h)) };
    if (o.style === 'window') {
      b.fix('window', P.leadedWindow(first, { glass: [C[o.color] === C.navy ? '#8fa6d8' : P.lift(C[o.color]), C[o.color]], petal: C[o.second] }), 540, 910);
      b.cat(850, 1190, 6, () => P.dieCut(kit.cat, 180, 9));
      b.words(540, 1812, { most: 20, size: 88 });
      return b.layers;
    }
    const box = { w: 900, h: 1310, rail: 150 }, iw = box.w - box.rail * 2, ih = box.h - box.rail * 2;
    b.fix('photo', P.make(iw + 6, ih + 6, (ctx, w, h) => ctx.drawImage(first.painted(w, h), 0, 0, w, h)), 540, 815);
    b.fix('frame', P.enamelFrame({ color: C[o.color], second: C[o.second], metal: o.metal, trim: o.trim }, box), 540, 815);
    const metal = P.METALS[o.metal], tint = [C[o.color], C[o.second], '#ffffff', C[o.second], C[o.color], '#ffffff'], n = kit.stats.length;
    b.add('chain', 'Chain', n && P.make(980, 130, (ctx, w) => { for (let i = 0; i <= 62; i++) { const t = i / 62; ctx.save(); ctx.translate(12 + t * (w - 24), 16 + Math.sin(t * Math.PI) * 92); ctx.rotate(Math.cos(t * Math.PI) * .32); ctx.lineWidth = 4; ctx.strokeStyle = i % 2 ? metal[1] : metal[2]; ctx.beginPath(); ctx.ellipse(0, 0, 10, i % 2 ? 3 : 7, 0, 0, 7); ctx.stroke(); ctx.restore(); } }), 540, 1505);
    kit.stats.forEach((item, i) => { const t = n === 1 ? .5 : .07 + i / (n - 1) * .86, d = Math.min(176, 1000 / n); b.add(`stat-${item.label}`, `${item.value} ${item.label}`, P.charm(item, tint[i % 6], metal, d), 50 + t * 980, 1448 + Math.sin(t * Math.PI) * 92 + d / 2 + 14, (t - .5) * -8); });
    b.add('total', 'Total', P.charm({ value: kit.amount, label: kit.line }, C[o.second], metal, 250), 540, 1385);
    b.cat(890, 1210, 7, () => P.dieCut(kit.cat, 190, 9));
    b.words(540, 1816, { most: 18, size: 92 });
    return b.layers;
  },
};

const ink = paint('Brush colour', 'hot blue red purple green yellow white');
const desk = {
  name: 'Paint', lettering: 'marker', words: 'amount',
  options: { wall: pick('Wallpaper', WALLS), skin: pick('Theme', Object.fromEntries(Object.entries(P.SKINS).map(([id, [name]]) => [id, name]))), page: pick('On the canvas', { person: 'Just you', photo: 'Whole photo' }), ink, doodles: pick('Doodles', { hearts: 'Hearts', stars: 'Stars', crown: 'Crown', none: 'None' }) },
  build(kit, o, seed) {
    const b = board(kit, seed), color = C[o.ink], [first, second, ...others] = mixOf(seed, kit.stats);
    b.add('window-2', 'Photo window', P.photoWindow(o.skin, kit, 1, 350), 855, 320, 0);
    b.add('paint', 'Paint window', P.paintWindow(kit, o.skin, (ctx, x, y, w, h) => {
      if (o.page === 'photo') ctx.drawImage(kit.photo(0, w, h), x, y, w, h);
      else {
        ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.fillStyle = P.lift(color === C.white ? C.pink : color); ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * .56, w * .46, h * .4, 0, 0, 7); ctx.fill();
        const { img, w: pw, h: ph } = kit.person(w * .94, h * .84); ctx.drawImage(img, x + (w - pw) / 2, y + h - ph, pw, ph);
      }
      doodle(ctx, o.doodles, color, x, y, w, h);
    }), 510, 850, 0);
    kit.apps.slice(0, 4).forEach((app, i) => b.add(`app-${i}`, `${app.name} shortcut`, P.shortcut(app), 92 + i * 158, 118, 0));
    if (first) b.add(`stat-${first.label}`, `${first.value} ${first.label}`, P.errorBox(o.skin, first), 730, 1392, 0);
    if (second) b.add(`stat-${second.label}`, `${second.value} ${second.label}`, P.errorBox(o.skin, second), 800, 1570, 0);
    if (others.length) b.add('notes', 'Notepad', P.notepad(o.skin, kit, others), 246, 1448, 0);
    if (kit.apps[0]) b.add('player', 'Now playing', P.player(o.skin, kit.apps[0], kit), 262, 1712, 0);
    b.cat(955, 1090, 5, () => P.dieCut(kit.cat, 210, 8));
    b.words(560, 480, { most: 26, size: 100, r: -4, wide: 700, color: color === C.white || color === C.yellow ? C.hot : color });
    b.add('pointer', 'Pointer', P.pointer(), 650, 1130, 0);
    b.fix('taskbar', P.taskbar(o.skin, kit), W / 2, H - 44);
    return b.layers;
  },
};
/** Drawn with a mouse, badly, on purpose. */
function doodle(ctx, kind, color, x, y, w, h) {
  if (kind === 'none') return;
  const roll = dice(8); ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round';
  const line = (points, at, s) => { ctx.beginPath(); points.forEach(([px, py]) => ctx.lineTo(at[0] + px * s + (roll() - .5) * 5, at[1] + py * s + (roll() - .5) * 5)); ctx.stroke(); };
  const heart = [[0, 1], [-.9, .1], [-.95, -.5], [-.5, -.85], [0, -.35], [.5, -.85], [.95, -.5], [.9, .1], [0, 1]], star = [[0, -1], [.3, -.3], [1, -.25], [.45, .2], [.65, .95], [0, .5], [-.65, .95], [-.45, .2], [-1, -.25], [-.3, -.3], [0, -1]];
  if (kind === 'crown') line([[-1, .6], [-1.1, -.5], [-.5, .1], [0, -.8], [.5, .1], [1.1, -.5], [1, .6], [-1, .6]], [x + w * .5, y + h * .13], w * .17);
  else for (const [u, v, s] of [[.1, .12, 34], [.9, .2, 42], [.09, .5, 28], [.92, .62, 32], [.14, .88, 40]]) line(kind === 'hearts' ? heart : star, [x + w * u, y + h * v], s);
  ctx.restore();
}

const basket = {
  name: 'Basket', lettering: 'cutout', words: 'name',
  options: { back: back('mint'), basket: paint('Basket', 'red hot blue green yellow lilac black'), bill: pick('On the bill', { apps: 'Top apps', stats: 'Stats' }), items: range('Groceries', 0, 6, 5), stats: pick('Stats as', STAT_SHAPES, 'price') },
  build(kit, o, seed) {
    const b = board(kit, seed), apps = mixOf(seed, kit.apps.slice(0, o.items)), places = [[285, 590, -9], [525, 565, 4], [765, 590, 9], [262, 1300, 7], [250, 940, -5], [500, 1390, -7]];
    b.fix('basket', P.basket(C[o.basket]), 540, 1010);
    apps.forEach((app, i) => { const [x, y, r] = places[i]; const pack = P.grocery(app.name, i); b.add(`app-${app.name}`, app.name, pack, x, y, r); b.add(`price-${app.name}`, `${app.name} price`, P.priceTag(app.time), x + 12, y + pack.h / 2 - 14, r + 3); });
    b.add('tray', 'Your picture', P.tray(kit, 0), 508, 1015, -4);
    b.add('bill', 'Receipt', P.receipt(kit, { title: 'Chronic Mart', rows: (o.bill === 'apps' ? kit.apps.slice(0, 7).map((a) => [a.name, a.time]) : kit.items.slice(0, 7).map((i) => [i.label, i.value])), art: kit.art }), 852, 1235, 8, .96);
    b.stats([[190, 1640, -10, .92], [450, 1665, 7, .92], [915, 440, 10, .86], [150, 400, -8, .86], [900, 1725, 5, .86], [660, 1720, -5, .86]], o.stats);
    b.cat(560, 1400, 8, () => P.dieCut(kit.cat, 210, 9));
    b.words(540, 165, { most: 14, size: 116, r: -2 });
    return b.layers;
  },
};

export const BOARDS = { pocket, bag, frame, glass, paint: desk, basket, file, scrap, id, booth, blog };
export const defaults = (version) => ({ ...Object.fromEntries(Object.entries(BOARDS[version].options).map(([key, option]) => [key, option.start])), lettering: BOARDS[version].lettering, look: 'none', cat: 'mine' });
export { LOOKS, STICKERS, readable };

/** Every picture a board can use, so all of them are ready before it's drawn. */
export const artFor = () => [...new Set([...Object.values(STICKERS).flat(), ...Object.values(BOARDS).flatMap((made) => made.art ?? [])]), 'pocket', 'bag', 'weave', 'letters', ...Object.keys(cloth).map((name) => `fabric-${name}`)];

/** Gives each piece its shadow once, so dragging stays quick. What's printed straight on the page has none. Stickers keep theirs from one change to the next. */
const shadowed = new WeakMap();
function ready({ part, ...layer }) {
  const { img, w, h } = part, m = 34, key = Math.round(w);
  if (!shadowed.has(img)) shadowed.set(img, new Map());
  const done = shadowed.get(img);
  if (!done.has(key)) {
    const k = Math.min(1.4, Math.max(1, img.width / w)), out = canvas((w + m * 2) * k, (h + m * 2) * k), ctx = out.getContext('2d');
    ctx.scale(k, k); if (!part.printed) { ctx.shadowColor = '#1b10248a'; ctx.shadowBlur = 18 * k; ctx.shadowOffsetX = 4 * k; ctx.shadowOffsetY = 9 * k; } ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, m, m, w, h);
    done.set(key, out);
  }
  return { ...layer, w, h, m, img: done.get(key) };
}

/** Lays a board out: its background, and its pieces with their usual places. */
export function layOut(version, kit, options, seed, extras) {
  const made = BOARDS[version], backing = canvas(W, H), ctx = backing.getContext('2d');
  if (made.backing) made.backing(ctx, kit, options); else if (options.wall) wallpaper(ctx, options.wall); else spread(ctx, kit, options.back);
  const g = ctx.createRadialGradient(W / 2, H * .45, W * .5, W / 2, H * .5, H * .68); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0000002e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const added = extras.map((e) => ({ id: e.id, label: e.text ? `“${e.text}”` : readable(e.art), part: e.text ? P.words(kit, e.text, e.style, { size: 88 }) : P.cutout(kit.art(e.art), stickerSize(e.art) * 1.25), x: W / 2, y: H / 2, r: 0, s: 1 }));
  return { back: backing, layers: [...made.build(kit, options, seed), ...added].map((layer, z) => ({ ...ready(layer), z })) };
}

// ---------- arranging ----------
/** The pieces as the person left them, bottom first. */
export const arranged = (layers, edits) => layers.map((layer) => ({ ...layer, ...edits[layer.id] })).filter((layer) => !layer.gone).sort((a, b) => a.z - b.z);

const turned = (layer, x, y) => { const a = -layer.r * Math.PI / 180, dx = x - layer.x, dy = y - layer.y; return [(dx * Math.cos(a) - dy * Math.sin(a)) / layer.s, (dx * Math.sin(a) + dy * Math.cos(a)) / layer.s]; };
/** The top piece under a point. Small ones get a little extra room for a thumb. */
export function pieceAt(layers, x, y) {
  return layers.findLast((layer) => {
    const [u, v] = turned(layer, x, y), room = Math.max(0, 45 / layer.s - Math.min(layer.w, layer.h) / 2);
    return Math.abs(u) <= layer.w / 2 + room && Math.abs(v) <= layer.h / 2 + room && (!layer.fixed || solid(layer, u, v));
  });
}
/** Whether a fixed piece really covers a point, or has a hole there. */
function solid(layer, u, v) {
  const x = Math.round((u + layer.w / 2 + layer.m) * layer.img.width / (layer.w + layer.m * 2)), y = Math.round((v + layer.h / 2 + layer.m) * layer.img.height / (layer.h + layer.m * 2));
  return layer.img.getContext('2d').getImageData(x, y, 1, 1).data[3] > 200;
}

export function drawBoard(ctx, backing, layers, chosen) {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(backing, 0, 0);
  for (const layer of layers) {
    ctx.save(); ctx.translate(layer.x, layer.y); ctx.rotate(layer.r * Math.PI / 180); ctx.scale(layer.s, layer.s);
    ctx.drawImage(layer.img, -layer.w / 2 - layer.m, -layer.h / 2 - layer.m, layer.w + layer.m * 2, layer.h + layer.m * 2);
    if (layer.id === chosen) { const p = 10 / layer.s; ctx.setLineDash([18 / layer.s, 12 / layer.s]); for (const [c, l] of [['#fff', 9], ['#3041b6', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = l / layer.s; ctx.strokeRect(-layer.w / 2 - p, -layer.h / 2 - p, layer.w + p * 2, layer.h + p * 2); } }
    ctx.restore();
  }
}
