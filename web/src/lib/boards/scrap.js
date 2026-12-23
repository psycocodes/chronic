// A scanned page from a spiral scrapbook: torn photos, magazine letters, a page out of a book about them, marker on coloured paper.
import { H, W, canvas } from '../keepsake.js';
import * as P from '../keepsake-parts.js';
import { C, STAT_SHAPES, board, mixOf, pick, range, statPiece } from '../keepsake-common.js';

const { dice, fade, fill, hand, make, put } = P, PENCIL = '#29222a', PULP = '#f8f4ea';
const typed = (s) => `${s}px ChronicTypewriter14`;
let ruler;
const measure = (text, font) => { ruler ??= canvas(1, 1).getContext('2d'); ruler.font = font; return ruler.measureText(text).width; };

// ---------- paper ----------
let speckles;
/** Specks and fibres over whatever is drawn so far, and a little uneven light, like something out of a scanner. */
function scan(ctx, w, h, strength = 1) {
  if (!speckles) {
    const roll = dice(4), size = 320, s = (speckles = canvas(size, size)).getContext('2d');
    const dots = s.createImageData(size, size); for (let i = 0; i < dots.data.length; i += 4) dots.data.set([...(roll() < .5 ? [255, 255, 255] : [40, 24, 16]), roll() * roll() * 22], i);
    s.putImageData(dots, 0, 0);
    for (let i = 0; i < 150; i++) { const x = roll() * size, y = roll() * size, a = roll() * 7; s.strokeStyle = `rgba(${roll() < .6 ? '255,255,255' : '60,38,24'},${roll() * .16})`; s.lineWidth = .8; s.beginPath(); s.moveTo(x, y); s.quadraticCurveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5, x + Math.cos(a + .8) * 10, y + Math.sin(a + .8) * 10); s.stroke(); }
  }
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = strength; ctx.fillStyle = ctx.createPattern(speckles, 'repeat'); ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1; ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff1f', '#ffffff00', '#2a180f1c'); ctx.fillRect(0, 0, w, h); ctx.restore();
}

/** The outline of a sheet. Sides named in `torn` (t, r, b, l) are ragged, the rest are cut with scissors. `lip` moves the ragged ones in, to where the print stops. */
function sheet(w, h, torn, seed, lip = 0) {
  const roll = dice(seed), fray = dice(seed + 77), path = new Path2D(), inset = Object.fromEntries([...'trbl'].map((side) => [side, torn.includes(side) ? 17 + lip * .8 : 0])), nick = () => roll() * (torn ? 5 : 9);
  const corners = [[inset.l + nick(), inset.t + nick()], [w - inset.r - nick(), inset.t + nick()], [w - inset.r - nick(), h - inset.b - nick()], [inset.l + nick(), h - inset.b - nick()]];
  [...'trbl'].forEach((side, n) => {
    const [x, y] = corners[n], [x2, y2] = corners[(n + 1) % 4], long = Math.hypot(x2 - x, y2 - y), waves = [150, 61, 23, 9].map((size) => [size * (.8 + roll() * .5), roll() * 7]);
    path.lineTo(x, y);
    if (!torn.includes(side)) return;
    for (let at = 5; at < long - 4; at += 3) {
      const ends = Math.min(1, at / 40, (long - at) / 40), ragged = waves.reduce((sum, [size, from], i) => sum + Math.sin(at / size * 6.28 + from) * [6, 4, 2, 1.1][i], 0) + (roll() - .5) * 2.4;
      const d = ragged * ends + lip * (Math.sin(at / 31 + waves[0][1]) * .5 + (fray() - .5) * .35) * ends;
      path.lineTo(x + (x2 - x) * at / long - (y2 - y) / long * d, y + (y2 - y) * at / long + (x2 - x) / long * d);
    }
  });
  path.closePath();
  return path;
}
/** A piece of printed paper. Where it was torn, the white inside of the paper shows. */
const paper = (w, h, torn, seed, draw, { lip = 13, grain = 1 } = {}) => make(w, h, (ctx) => {
  const print = sheet(w, h, torn, seed, lip);
  ctx.fillStyle = PULP; ctx.fill(sheet(w, h, torn, seed));
  ctx.save(); ctx.clip(print); draw(ctx, w, h); ctx.restore();
  ctx.lineWidth = 1.6; ctx.strokeStyle = torn ? '#4a3a2a30' : '#ffffff80'; ctx.stroke(print);
  scan(ctx, w, h, grain);
});

/** Marker letters, each put down by hand. */
function write(ctx, text, x, y, size, roll, color = '#17131a') {
  ctx.font = hand(size); ctx.textAlign = 'left'; ctx.fillStyle = ctx.strokeStyle = color; ctx.lineWidth = size * .035;
  for (const c of text) { ctx.save(); ctx.translate(x, y + (roll() - .5) * size * .07); ctx.rotate((roll() - .5) * .07); ctx.fillText(c, 0, 0); ctx.strokeText(c, 0, 0); ctx.restore(); x += (c === ' ' ? .6 : 1) * ctx.measureText(c).width + size * .025; }
  return x;
}
const wide = (text, size) => [...text].reduce((sum, c) => sum + (c === ' ' ? .6 : 1) * measure(c, hand(size)) + size * .025, 0);

/** A strip of coloured paper with a figure on it. */
function strip({ value, label = '' }, color, seed, { size = 84, most = 500 } = {}) {
  const small = size * .66, gap = label ? size * .24 : 0, long = wide(value, size) + gap + wide(label, small), s = Math.min(1, (most - 70) / long), roll = dice(seed);
  return paper(long * s + 70, size * 1.24, '', seed, (ctx, w, h) => {
    fill(ctx, color, 0, 0, w, h);
    const ink = P.inkOn(color) === '#fff' ? '#fff' : undefined, y = h / 2 + size * s * .27, x = write(ctx, value, 34, y, size * s, roll, ink);
    write(ctx, label, x + gap * s, y - size * s * .02, small * s, roll, ink);
  });
}
const slip = ({ value, label }, seed) => {
  const text = `${value} ${label}`, w = Math.min(470, measure(text, typed(42)) + 60);
  return paper(w, 78, 'l', seed, (ctx) => { fill(ctx, '#f6f0df', 0, 0, w, 78); ctx.fillStyle = '#221c20'; put(ctx, text, w / 2 + 6, 53, typed, 42, w - 58); }, { lip: 5 });
};
const note = ({ value, label }, seed) => paper(306, 172, 'tb', seed, (ctx, w, h) => {
  fill(ctx, '#fbfaf4', 0, 0, w, h); for (let y = 42; y < h; y += 27) fill(ctx, '#7fa9d680', 0, y, w, 1.6); fill(ctx, '#e0707a90', 34, 0, 2, h);
  const roll = dice(seed), big = Math.min(92, 92 * (w - 74) / wide(value, 92)), small = Math.min(48, 48 * (w - 74) / wide(label, 48));
  write(ctx, value, 48, 88, big, roll, '#26315c'); write(ctx, label, 50, 132, small, roll, '#26315c');
}, { lip: 6 });

// ---------- the book ----------
const HABIT = {
  Checker: '“Just a quick check,” said the Checker, for the ninth time since lunch.',
  'Night Owl': 'The Night Owl said goodnight at eleven and meant it at about three.',
  Pacer: 'The Pacer took it a little at a time, the way other people eat a whole cake.',
};
/** A page about them, in their own figures. Leaves out whatever they've switched off. */
function story(kit) {
  const { name, amount, type, apps: [first, second] } = kit, of = (label) => kit.items.find((item) => item.label === label)?.value;
  const [unlocks, daily, pings, peak] = ['unlocks', 'unlocks a day', 'pings a day', 'peak hour'].map(of);
  return [
    `${name} picked up the phone to check the time. ${amount} later, nobody knew what time it was.`,
    HABIT[type],
    first && `${first.name} took ${first.time}${second ? `. ${second.name} took ${second.time}` : ''} and did not say sorry.`,
    (unlocks || daily) && `The phone was unlocked ${unlocks ? `${unlocks} times` : `${daily} times a day`}, mostly to see if anything had happened. Nothing had.`,
    pings && `It buzzed ${pings} times a day, and each time it was treated as news.`,
    peak && `Things were always worst around ${peak}.`,
    'Dinner went cold. The kettle boiled, gave up, and was boiled again. Outside there was a sunset, and several people sent a picture of it.',
    `“I’m listening,” said ${name}, who was not. A chapter of a real book was read, twice, because none of it went in the first time.`,
    'The battery reached one per cent. There was a short silence. Then somebody found the charger, and the evening went on as before.',
  ].filter(Boolean).join(' ');
}
const bookPage = (kit, seed) => paper(560, 690, 'rb', seed, (ctx, w, h) => {
  ctx.fillStyle = fade(ctx, 0, 0, w, 0, '#e9d9a6', '#f3e9c9', '#faf6ea', '#f8f4e8'); ctx.fillRect(0, 0, w, h);
  const left = 52, right = w - 52, size = 22, step = 29, words = story(kit).split(' '), space = measure(' ', typed(size));
  ctx.fillStyle = '#2b2226'; put(ctx, kit.period, left, 42, typed, 18, right - left, 'left');
  put(ctx, `In which ${kit.name} looks up`, left, 92, P.show, 50, right - left, 'left');
  ctx.font = typed(size); ctx.textAlign = 'left';
  for (let y = 134, indent = 26; words.length && y < h; y += step, indent = 0) {
    const line = [words.shift()], room = right - left - indent; let long = ctx.measureText(line[0]).width;
    while (words.length && long + space + ctx.measureText(words[0]).width <= room) { long += space + ctx.measureText(words[0]).width; line.push(words.shift()); }
    const gap = words.length && line.length > 1 ? Math.min(space * 3, space + (room - long) / (line.length - 1)) : space;
    let x = left + indent; for (const word of line) { ctx.fillText(word, x, y); x += ctx.measureText(word).width + gap; }
  }
});

// ---------- faces ----------
const FELTS = ['#e0566f', '#f2ab3a', '#55aede', '#9a86d8', '#64b552', '#ef7fb0', '#f3d23e'];
// How far out the scissors go at each angle.
const CUTS = {
  smile: () => .95, flower: (a) => .58 + .38 * Math.abs(Math.cos(a * 2.5)),
  cat: (a) => Math.max(.8, ...[-2.3, -.84].map((ear) => 1.08 - Math.abs(Math.atan2(Math.sin(a - ear), Math.cos(a - ear))) * .85)),
};
function outline(kind, a) {
  if (kind === 'heart') return [Math.sin(a) ** 3 * .98, -(13 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4)) / 16.5 - .06];
  const s = CUTS[kind](a); return [Math.cos(a) * s, Math.sin(a) * s];
}
/** A face drawn on scrap paper and cut out, never quite round. */
const face = (kind, color, n, d = 104) => make(d, d, (ctx) => {
  const roll = dice(n * 13 + 3), r = d / 2, cut = new Path2D();
  for (let i = 0; i < 60; i++) { const [x, y] = outline(kind, i / 60 * Math.PI * 2), s = r * (.975 + roll() * .025); cut.lineTo(r + x * s, r + y * s); }
  cut.closePath(); ctx.fillStyle = PULP; ctx.fill(cut);
  ctx.save(); ctx.clip(cut); ctx.translate(r + 1.5, r + 1); ctx.scale(.965, .965); ctx.translate(-r, -r); ctx.fillStyle = color; ctx.fill(cut);
  if (kind === 'flower') { P.disc(ctx, r, r, r * .56); ctx.fillStyle = '#fff3c4'; ctx.fill(); }
  ctx.restore(); scan(ctx, d, d);
  ctx.translate(r, r * (kind === 'cat' ? 1.08 : kind === 'heart' ? .92 : 1)); ctx.rotate((roll() - .5) * .3); ctx.scale(...(kind === 'flower' ? [r * .82, r * .82] : [r, r])); ctx.strokeStyle = ctx.fillStyle = PENCIL;
  const mood = n % 5, draw = (...points) => { for (let i = 0; i < 3; i++) { const j = () => (roll() - .5) * .035; ctx.globalAlpha = .62; ctx.lineWidth = .045 + roll() * .02; ctx.beginPath(); ctx.moveTo(points[0] + j(), points[1] + j()); ctx.quadraticCurveTo(points[2] + j(), points[3] + j(), points[4] + j(), points[5] + j()); ctx.stroke(); } ctx.globalAlpha = 1; };
  for (const x of [-.24, .22]) {
    if (mood === 3) draw(x - .13, -.2, x, -.06, x + .13, -.2);
    else { ctx.globalAlpha = .9; ctx.beginPath(); ctx.ellipse(x, -.24, .085, .15, .06, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  if (kind === 'cat') { draw(-.2, .16, -.08, .32, 0, .14); draw(0, .14, .1, .32, .2, .15); for (const side of [-1, 1]) for (const y of [.06, .2]) draw(side * .42, y, side * .55, y - .02, side * .7, y - .06 + y * .4); }
  else if (mood === 4) draw(-.34, .3, 0, .22, .36, .26);
  else { draw(-.46, .14, 0, .72, .46, .12); draw(-.53, .18, -.47, .12, -.41, .1); draw(.41, .08, .47, .1, .53, .17); }
});

// ---------- the page ----------
const PAGES = { kraft: ['Kraft', '#c5b195'], white: ['White', '#f1eee6'], black: ['Black', '#2b282c'], graph: ['Graph', '#f3f1e6'], pink: ['Pink', '#efaec3'] };
const WIRES = { black: ['#050507', '#77747c', '#1b1a1e'], white: ['#b9b6b4', '#ffffff', '#dedbd8'] };
function page(ctx, kit, o) {
  const roll = dice(9), color = PAGES[o.page][1];
  fill(ctx, P.shade(color, -.45), 0, 0, W, H);
  fill(ctx, P.shade(color, -.12), 8, 0, 1062, H); fill(ctx, '#0000004d', 1052, 0, 5, H); fill(ctx, color, 8, 0, 1044, H);
  if (o.page === 'graph') { ctx.fillStyle = '#6fa3cf66'; for (let x = 20; x < 1050; x += 36) ctx.fillRect(x, 0, 1.6, H); for (let y = 14; y < H; y += 36) ctx.fillRect(8, y, 1044, 1.6); }
  const haze = canvas(W / 10, H / 10), soft = haze.getContext('2d');
  for (let i = 0; i < 16; i++) { const x = roll() * 108, y = roll() * 192, r = 20 + roll() * 30, g = soft.createRadialGradient(x, y, 0, x, y, r), tone = i % 2 ? '255,255,255' : '60,35,15'; g.addColorStop(0, `rgba(${tone},.06)`); g.addColorStop(1, `rgba(${tone},0)`); soft.fillStyle = g; soft.fillRect(0, 0, 108, 192); }
  ctx.drawImage(haze, 0, 0, W, H);
  scan(ctx, W, H);
  for (let i = 0; i < 700; i++) { const x = roll() * 1040 + 8, y = roll() * H, a = roll() * 7, long = 1 + roll() * roll() * 9; ctx.strokeStyle = `rgba(${roll() < .6 ? '66,42,26' : '255,250,235'},${.12 + roll() * .3})`; ctx.lineWidth = .8 + roll() * .8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); ctx.stroke(); }
  ctx.fillStyle = fade(ctx, 0, 0, 130, 0, '#1a0f083d', '#1a0f0800'); ctx.fillRect(0, 0, 130, H); ctx.fillStyle = fade(ctx, 960, 0, 1052, 0, '#1a0f0800', '#1a0f0829'); ctx.fillRect(960, 0, 92, H);
  for (let y = 34; y < H && o.binding !== 'none'; y += 74) {
    if (o.binding === 'holes') { P.disc(ctx, 42, y, 15); ctx.fillStyle = '#1b1512'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff70'; ctx.beginPath(); ctx.arc(42, y + 1, 15, .3, 2.8); ctx.stroke(); continue; }
    ctx.fillStyle = '#120d0c'; P.round(ctx, 50, y - 17, 17, 34, 5); ctx.fill();
    for (const d of [-10, 9]) {
      ctx.save(); ctx.shadowColor = '#0000008c'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 5; ctx.translate(0, y + d); ctx.rotate(.02);
      ctx.fillStyle = fade(ctx, 0, -5, 0, 6, ...WIRES[o.binding]); P.round(ctx, -20, -5, 80, 11, 5.5); ctx.fill(); ctx.restore();
    }
  }
}

// ---------- stuck on ----------
const TINTS = {
  bright: ['Highlighter', '#f8ee3c', '#7fe45c', '#ff8fc4', '#66dcf0', '#ffab4a'], pastel: ['Pastel', '#fbe9a6', '#c3e8c8', '#f9c9d8', '#c6dbf6', '#dccdf2'],
  primary: ['Primary', '#f6c722', '#e0392f', '#2f61c6', '#fdfaf0', '#1f9654'], plain: ['Scrap paper', '#f7f2e4', '#e2cfae', '#f3ead2', '#d9d4c8', '#efe0bd'],
};
const tape = (kind, color, seed) => make(190, 56, (ctx, w, h) => {
  ctx.beginPath(); for (let y = 0; y <= h; y += 7) ctx.lineTo(y / 7 % 2 ? 6 : 0, y); for (let y = h; y >= 0; y -= 7) ctx.lineTo(w - (y / 7 % 2 ? 6 : 0), y); ctx.closePath(); ctx.clip();
  ctx.globalAlpha = kind === 'clear' ? .5 : .88; fill(ctx, kind === 'clear' ? '#fbf1d2' : color, 0, 0, w, h);
  if (kind === 'washi') { ctx.fillStyle = '#ffffffb0'; if (seed % 2) for (let x = 12; x < w; x += 28) for (let y = 10; y < h; y += 18) { P.disc(ctx, x + (y > 20 && y < 40 ? 14 : 0), y, 4.5); ctx.fill(); } else for (let x = -40; x < w; x += 26) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 51, 0); ctx.lineTo(x + 11, h); ctx.fill(); } }
  ctx.globalAlpha = .4; ctx.fillStyle = fade(ctx, 0, 0, w, 0, '#fff', '#ffffff00', '#ffffffb0', '#ffffff00', '#fff'); ctx.fillRect(0, 0, w, h);
});

/** Breaks long words up so big cut-out letters stack in a narrow column. Script and chrome words stay whole. */
function stacked(kit) {
  const text = kit.words.trim(), whole = kit.lettering === 'marker' || kit.lettering === 'chrome', most = Math.max(whole ? 7 : 3, Math.ceil(Math.sqrt(text.length * .75)));
  const chop = (word) => { const parts = Math.ceil([...word].length / most), each = Math.ceil([...word].length / parts); return [...word].reduce((out, c, i) => out + (i && i % each === 0 ? ' ' : '') + c, ''); };
  return text && P.words(kit, whole ? text : text.split(/\s+/).map(chop).join(' '), kit.lettering, { most, size: 104, color: C.hot });
}

const RAGGED = { right: 'r', all: 'trbl', none: '' };
const SPOTS = [[128, 318, -14], [352, 142, 8], [676, 156, 12], [984, 744, -9], [116, 742, 6], [668, 612, -12], [420, 1160, 10], [1000, 104, -10], [478, 980, 8], [118, 1062, 14], [520, 146, -6], [440, 1290, -10], [664, 768, 9], [122, 530, 12]];
const TWO = [[318, 1598, -4, 1.06], [806, 1610, 3, .94], [348, 1722, 2.5, .92], [768, 1722, -3.5, 1.06], [336, 1838, -2, 1], [796, 1836, 2, .94]], THREE = [[226, 1638, -5], [556, 1650, 3], [880, 1642, -3], [240, 1812, 4], [566, 1822, -4], [884, 1814, 4]];

export const scrap = {
  name: 'Scrapbook', lettering: 'cutout', words: 'name',
  options: {
    page: pick('Page', Object.fromEntries(Object.entries(PAGES).map(([id, [name]]) => [id, name]))), binding: pick('Binding', { black: 'Black wire', white: 'White wire', holes: 'Punched holes', none: 'None' }),
    layout: pick('Photos', { one: 'One big', two: 'Two', cut: 'You, cut out' }), edge: { ...pick('Photo edges', { right: 'One torn side', all: 'Torn all round', none: 'Cut straight' }), when: (o) => o.layout !== 'cut' },
    tint: pick('Strips', Object.fromEntries(Object.entries(TINTS).map(([id, [name]]) => [id, name]))), faces: pick('Faces', { smile: 'Smileys', cat: 'Cats', heart: 'Hearts', flower: 'Flowers' }), much: range('How many faces', 0, 14, 8),
    tape: pick('Tape', { none: 'None', clear: 'Clear', washi: 'Patterned' }), stats: pick('Stats as', { strip: 'Marker strips', slip: 'Typed slips', note: 'Notebook scraps', ticket: STAT_SHAPES.ticket, badge: STAT_SHAPES.badge }),
  },
  backing: page,
  build(kit, o, seed) {
    const b = board(kit, seed), [, ...given] = TINTS[o.tint], tints = mixOf(seed, given), felts = mixOf(seed + 2, FELTS), torn = RAGGED[o.edge], from = seed * 31 + 7;
    // Shuffle moves everything a little. These hold words, so they move less and never cover each other.
    const tight = (id, label, part, x, y, r, s) => { b.add(id, label, part, x, y, r, s); const last = b.layers.at(-1); for (const [key, home] of [['x', x], ['y', y], ['r', r]]) last[key] = home + (last[key] - home) * .3; };
    const photo = (n, w, h) => paper(w, h, torn, from + n, (ctx) => ctx.drawImage(kit.photo(n, w, h), 0, 0, w, h), { lip: 17, grain: .8 });
    if (o.layout === 'one') b.add('photo', 'Photo', photo(0, 630, 1010), 402, 640, -1.2);
    else if (o.layout === 'two') { b.add('photo-2', 'Second photo', photo(1, 500, 560), 340, 1010, 2.5); b.add('photo', 'Photo', photo(0, 610, 640), 396, 450, -2); }
    else {
      const { img, w } = kit.person(580, 940), body = P.dieCut(img, w, 9, PULP);
      b.add('sheet', 'Coloured paper', paper(620, 900, 'trbl', from, (ctx, sw, sh) => fill(ctx, tints[2], 0, 0, sw, sh)), 400, 640, -2); b.add('photo', 'You', body, 400, body.h > 760 ? 1140 - body.h / 2 : 700, 1);
    }
    b.add('book', 'Book page', bookPage(kit, from + 3), 766, 1150, 1.2);
    const lead = stacked(kit); if (lead) tight('words', 'Your words', lead, 884, 430, 1.5, Math.min(1.25, 318 / lead.w, 520 / lead.h));
    tight('amount', kit.amount, strip({ value: kit.amount }, tints[0], from + 4, { size: 112, most: 440 }), 622, 1382, -2.5);
    tight('line', kit.line, strip({ value: kit.line }, tints[1], from + 5, { size: 92, most: 440 }), 806, 1492, 1.5);
    b.cat(232, 1272, -5, () => P.dieCut(kit.cat, 262, 7, PULP));
    tight('type', kit.type, strip({ value: `the ${kit.type}` }, tints[4], from + 6, { size: 74, most: 340 }), 268, 1462, 3);
    const pairs = o.stats === 'strip' || o.stats === 'slip', count = kit.stats.length, many = mixOf(seed, (pairs ? TWO : THREE).slice(0, count));
    const shapes = { strip: (item, n) => strip(item, tints[(n + 2) % 5], from + 10 + n), slip: (item, n) => slip(item, from + 10 + n), note: (item, n) => note(item, from + 10 + n) };
    kit.stats.forEach((item, n) => { const [x, y, r, s = o.stats === 'badge' ? .88 : 1] = many[n]; tight(`stat-${item.label}`, `${item.value} ${item.label}`, shapes[o.stats]?.(item, n) ?? statPiece(kit, item, n, o.stats), x, y, r, s); });
    if (o.tape !== 'none') [[128, 168, -40], [990, 826, 36], [512, 822, -44]].forEach(([x, y, r], n) => b.add(`tape-${n}`, `Tape ${n + 1}`, tape(o.tape, tints[(n + 2) % 5], n), x, y, r));
    SPOTS.slice(0, o.much).forEach(([x, y, r], n) => b.add(`face-${n}`, `Face ${n + 1}`, face(o.faces, felts[n % felts.length], n + seed), x, y, r));
    // With fewer figures there are empty rows at the foot, so the page moves down to share out the space.
    const down = pairs ? (3 - Math.ceil(count / 2)) * 55 : (2 - Math.ceil(count / 3)) * 82;
    for (const layer of b.layers) layer.y += down;
    return b.layers;
  },
};
