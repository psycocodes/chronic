// Pictures of a whole room: its cork board, and one big page with the leaderboard, the awards and the polaroids together.
import { FORMATS, W, asFile, canvas, loadImage } from './keepsake.js';
import * as P from './keepsake-parts.js';
import { CUT } from './keepsake-stickers.js';
import { short } from './fit-name.js';
import { isPhoto } from './photo.js';
import { fmt } from './payload.js';
import { SATIN } from './room-deck.js';

const { fade, fill, make, put } = P, INK = '#251b2e', RED = '#a8182b', TAU = Math.PI * 2;
export const SITE = 'chronicallyonline.site';

// ---------- what gets drawn, fetched once ----------
const box = new Map();
const fetchOnce = (key, src) => { if (!box.has(key)) box.set(key, loadImage(src).catch((error) => { box.delete(key); throw error; })); return box.get(key); };
const kitSrc = (name) => `/assets/keepsake/kit/${name}.webp`, roomSrc = (name) => `/assets/room/${name}.webp`;
export const letterArt = () => fetchOnce('letters', kitSrc('letters'));
/** Everything a picture needs, by name, once it is here. `onStep` hears how much of it has arrived, from 0 to 1. */
async function gather(faces, onStep) {
  const wanted = [...['letters', 'stickers', 'crease'].map((name) => [name, kitSrc(name)]), ...['cork', 'cork-frame', 'polaroid', 'pins'].map((name) => [name, roomSrc(name)]),
    ...[...new Set(faces)].map((face) => [face, isPhoto(face) ? face : roomSrc(`photo-${face}`)])];
  const have = {}, steps = wanted.length + 1; let done = 0;
  const step = () => onStep?.(++done / steps);
  await Promise.all([...wanted.map(async ([name, src]) => { have[name] = await fetchOnce(name, src); step(); }), Promise.all(P.FONTS.map((font) => document.fonts.load(font))).then(step)]);
  return (name) => {
    if (have[name] || !CUT[name]) return have[name];
    const [x, y, w, h] = CUT[name]; have[name] = canvas(w, h); have[name].getContext('2d').drawImage(have.stickers, x, y, w, h, 0, 0, w, h);
    return have[name];
  };
}

// ---------- the name, cut out of newspapers ----------
/** The cut-out letters are English capitals and figures. Accents come off, everything else is left out, and a room with nothing left gets the class name. */
export function lettersOf(name) {
  const plain = (name ?? '').normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().toUpperCase();
  return plain || `CLASS OF ${new Date().getFullYear()}`;
}
/** The lines and the letter size that fill a space best. A word is only broken when it would come out tiny otherwise. */
export function setLetters(text, wide, tall, biggest) {
  const words = text.split(' '), longest = Math.max(...words.map((word) => word.length));
  let best;
  for (let most = Math.max(3, Math.min(longest, 11)); most <= Math.max(text.length, 3); most++) {
    const lines = [''];
    for (const word of words.flatMap((one) => one.match(new RegExp(`.{1,${most}}`, 'g')))) { const next = `${lines.at(-1)} ${word}`.trim(); if (next.length > most && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
    const long = Math.max(...lines.map((line) => line.length)), size = Math.min(biggest, wide / (long * .9 + .3), (tall - 8) / (lines.length * 1.16));
    if (!best || size > best.size * 1.02) best = { lines, size };
  }
  return best;
}
/** The name as a stack of paper letters, top edge at `y`. Answers with how tall it came out. */
function lettering(ctx, art, text, x, y, wide, tall, biggest) {
  const { lines, size } = setLetters(text, wide, tall, biggest);
  ctx.save(); ctx.shadowColor = '#2a140a8c'; ctx.shadowBlur = size * .07; ctx.shadowOffsetY = size * .05;
  lines.forEach((line, i) => { const part = P.words({ art }, line, 'cutout', { most: line.length, size }); ctx.drawImage(part.img, x - part.w / 2, y + i * size * 1.16, part.w, part.h); });
  ctx.restore();
  return lines.length * size * 1.16 + 8;
}

// ---------- what hangs on the board ----------
const hang = (x0, y0, x1, y1, sag) => (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t)];
/** A folded paper star: every point has a side in the light and a side in the shade. */
function star(ctx, x, y, r, turn) {
  const at = (i) => { const a = turn - Math.PI / 2 + i * Math.PI / 5, s = i % 2 ? r * .47 : r; return [Math.cos(a) * s, Math.sin(a) * s]; };
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < 10; i++) ctx.lineTo(...at(i)); ctx.closePath();
  ctx.save(); ctx.shadowColor = '#2a140a8c'; ctx.shadowBlur = r * .22; ctx.shadowOffsetY = r * .13; ctx.shadowOffsetX = r * .05; ctx.fillStyle = ctx.strokeStyle = '#f6d64e'; ctx.lineWidth = r * .1; ctx.stroke(); ctx.fill(); ctx.restore();
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...at(i)); ctx.lineTo(...at(i + 1)); ctx.fillStyle = i % 2 ? '#d99f1c59' : '#fff6b061'; ctx.fill(); }
  ctx.restore();
}
/** Paper stars on a string. */
function stars(ctx, line, count, r) {
  ctx.strokeStyle = '#6b5a4a'; ctx.lineWidth = Math.max(1, r * .06); ctx.beginPath(); for (let i = 0; i <= 40; i++) ctx.lineTo(...line(i / 40)); ctx.stroke();
  for (let i = 0; i < count; i++) star(ctx, ...line((i + .5) / count), r * [1, .88, .95][i % 3], [-.16, .12, -.05, .2, .06][i % 5]);
}
const CHAIN = ['#f7a1bd', '#d8364a', '#9a5a3c'];
/** A chain of paper loops. Every other loop is seen from the side. */
function chain(ctx, line, r) {
  let long = 0, was = line(0); const marks = [[0, ...was]];
  for (let i = 1; i <= 200; i++) { const now = line(i / 200); long += Math.hypot(now[0] - was[0], now[1] - was[1]); marks.push([long, ...now]); was = now; }
  const count = Math.round(long / (r * 1.28)), step = long / count;
  const spots = Array.from({ length: count }, (_, i) => { const n = marks.findIndex(([d]) => d >= (i + .5) * step), [, x, y] = marks[n], [, px, py] = marks[Math.max(0, n - 1)]; return { x, y, turn: Math.atan2(y - py, x - px), color: CHAIN[i % 3], side: i % 2 }; });
  const loop = ({ x, y, turn, color, side }, front) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
    const rx = r * .98, ry = side ? r * .22 : r * .74; ctx.lineWidth = side ? r * .62 : r * .46; ctx.lineCap = 'butt';
    ctx.strokeStyle = front ? fade(ctx, -rx, 0, rx, 0, P.shade(color, -.1), P.shade(color, .3), color, P.shade(color, -.14)) : P.shade(color, -.13);
    ctx.beginPath(); ctx.ellipse(0, 0, rx * .82, ry, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke(); ctx.restore();
  };
  ctx.save(); ctx.shadowColor = '#2a140a70'; ctx.shadowBlur = r * .3; ctx.shadowOffsetY = r * .22;
  spots.forEach((spot) => loop(spot, false)); spots.forEach((spot) => loop(spot, true)); ctx.restore();
}
/** A blue satin bow with two long tails. */
function bow(ctx, x, y, s) {
  const [lit, plain, dark] = ['#c9defa', '#7da5dc', '#456ba8'], shape = (color, draw) => { ctx.fillStyle = color; ctx.beginPath(); draw(); ctx.closePath(); ctx.fill(); };
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.shadowColor = '#2a140a70'; ctx.shadowBlur = 6 * s; ctx.shadowOffsetY = 4 * s;
  for (const [side, long] of [[-1, 118], [1, 146]]) shape(fade(ctx, 0, 0, side * 34, long, dark, plain, lit, plain, dark), () => { ctx.moveTo(-side * 4, 0); ctx.bezierCurveTo(side * 34, long * .3, side * 2, long * .6, side * 26, long); ctx.lineTo(side * 37, long - 13); ctx.lineTo(side * 47, long - 2); ctx.bezierCurveTo(side * 24, long * .55, side * 56, long * .3, side * 10, -4); });
  for (const side of [-1, 1]) {
    shape(fade(ctx, 0, 0, side * 62, -8, dark, plain, lit, plain), () => { ctx.moveTo(0, -7); ctx.bezierCurveTo(side * 26, -42, side * 66, -36, side * 62, -6); ctx.bezierCurveTo(side * 66, 20, side * 26, 24, 0, 7); });
    ctx.shadowColor = '#0000'; shape(dark, () => { ctx.moveTo(side * 12, -4); ctx.bezierCurveTo(side * 30, -20, side * 50, -18, side * 50, -6); ctx.bezierCurveTo(side * 44, 4, side * 28, 8, side * 12, 3); });
  }
  shape(fade(ctx, -10, 0, 10, 0, dark, lit, plain, dark), () => ctx.roundRect(-10, -11, 20, 23, 6)); ctx.restore();
}
/** What hangs along the top edge of the board, which is `wide` across: a paper chain, stars on a string and a bow. */
function garlands(ctx, x, y, wide, r) {
  chain(ctx, hang(x + r * .6, y, x + wide - r * 1.2, y, r * 2), r * .74);
  stars(ctx, hang(x + r * .2, y + r * .4, x + wide - r * .6, y + r * .4, r * 3.5), Math.max(5, Math.min(13, Math.round(wide / (r * 4.6)))), r);
  bow(ctx, x + wide - r * 1.7, y + r * .5, r / 34);
}
/** The top of the board on the page: the room's name standing on the frame, and what hangs from it. Answers with [height, how much of it lies over the board]. */
export function drawTop(node, letters, name, wide) {
  const small = wide < 620, r = small ? 13 : 22, over = r * 5, room = small ? 190 : 210, ratio = Math.min(3, window.devicePixelRatio || 1), text = lettersOf(name);
  const { lines, size } = setLetters(text, wide - r * 2, room, small ? 62 : 96), high = Math.ceil(lines.length * size * 1.16 + 8 + r * .3), tall = Math.ceil(high + over);
  node.width = wide * ratio; node.height = tall * ratio; node.style.height = `${tall}px`;
  const ctx = node.getContext('2d'); ctx.scale(ratio, ratio);
  garlands(ctx, r * .4, high + r * .3, wide - r * .8, r);
  lettering(ctx, () => letters, text, wide / 2, 0, wide - r * 2, room, small ? 62 : 96);
  return over;
}

// ---------- papers ----------
const shadowed = (ctx, blur, draw) => { ctx.save(); ctx.shadowColor = '#1b0f0a73'; ctx.shadowBlur = blur; ctx.shadowOffsetY = blur * .45; ctx.shadowOffsetX = blur * .14; draw(); ctx.restore(); };
/** Puts a finished part down, turned about its middle, with its shadow. */
const lay = (ctx, part, x, y, turn = 0, blur = 16) => shadowed(ctx, blur, () => { ctx.translate(x, y); ctx.rotate(turn * Math.PI / 180); ctx.drawImage(part.img, -part.w / 2, -part.h / 2, part.w, part.h); });
const stick = (ctx, art, name, x, y, w, turn = 0) => lay(ctx, P.cutout(art(name), w), x, y, turn, 9);
/** A name gets a little smaller to fit, and after that it is cut short, so the widest letters stay readable. */
function named(ctx, name, x, y, font, size, wide, align) {
  ctx.font = font(size * .72); let text = short(name, 24);
  for (let n = 23; n > 2 && ctx.measureText(text).width > wide; n--) text = short(name, n);
  put(ctx, text, x, y, font, size, wide, align);
}
/** A picture that fills a square or, clipped by the caller, a circle. */
function face(ctx, img, x, y, s) { const k = Math.max(s / img.width, s / img.height); ctx.save(); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, x + (s - img.width * k) / 2, y + (s - img.height * k) / 2, img.width * k, img.height * k); ctx.restore(); }
const round = (ctx, img, x, y, d) => { ctx.save(); P.disc(ctx, x, y, d / 2); ctx.clip(); face(ctx, img, x - d / 2, y - d / 2, d); ctx.restore(); };
const PRINT = 1.5; // How tall a polaroid is for its width, with up to four lines under the picture.
const polaroid = (art, m, w) => make(w, w * PRINT, (ctx, _, h) => {
  ctx.drawImage(art('polaroid'), 0, 0, w, h);
  const pad = w * .065, s = w - pad * 2, y = pad + s; face(ctx, art(m.avatar), pad, pad, s); ctx.strokeStyle = '#1c162299'; ctx.lineWidth = Math.max(1, s * .006); ctx.strokeRect(pad, pad, s, s);
  ctx.fillStyle = INK; named(ctx, m.name, pad, y + w * .16, P.show, w * .18, s, 'left');
  put(ctx, `${m.time} a day`, pad, y + w * .285, P.sans, w * .12, s, 'left');
  const [one, two] = m.awards, awards = [one?.title, m.awards.length > 2 ? `and ${m.awards.length - 1} more` : two?.title].filter(Boolean); ctx.fillStyle = awards.length ? RED : '#251b2ecc';
  (awards.length ? awards : [m.app ? `Mostly ${short(m.app, 20)}` : 'Hardly here']).forEach((line, i) => put(ctx, line, pad, y + w * (.395 + i * .105), awards.length ? P.sans : P.thin, w * .1, s, 'left'));
});
const pin = (ctx, art, n, x, y, s) => ctx.drawImage(art('pins'), n % 5 * 96, 0, 96, 96, x - s * .42, y - s * .42, s, s);

/** Places for `count` things of a shape (tall for each 1 wide) that make them about as large as they can be: [x, y, width] of each middle. They stay together when there is room to spare. */
export function spread(count, x, y, w, h, shape, { gap = .1, most = Infinity } = {}) {
  let best = { size: 0 };
  for (let cols = 1; cols <= count; cols++) { const rows = Math.ceil(count / cols), size = Math.min(most, w / (cols + gap * (cols + 1)), h / (rows * shape + gap * (rows + 1))); if (size > best.size * 1.08) best = { size, cols, rows }; }
  const { size, cols, rows } = best, across = Math.min(w / cols, size * 1.35), down = Math.min(h / rows, size * (shape + .3));
  return Array.from({ length: count }, (_, i) => { const row = Math.floor(i / cols), here = row < rows - 1 ? cols : count - cols * (rows - 1); return [x + w / 2 + across * (i % cols + .5 - here / 2), y + h / 2 + down * (row + .5 - rows / 2), size]; });
}

/** The strip of typed paper with what the room adds up to. */
const note = (text, w, size = 34) => make(w, size * 1.75, (ctx, _, h) => { fill(ctx, '#f8f1dc', 0, 0, w, h); P.grain(ctx, w, h, .12); ctx.fillStyle = INK; put(ctx, text, w / 2, h * .66, (s) => `${s}px ChronicTypewriter14`, size, w - 40); });

// ---------- the yearbook ----------
function wall(ctx, h) {
  fill(ctx, '#8fc7bd', 0, 0, W, h);
  for (let x = 0; x < W; x += 90) { fill(ctx, '#a5d5cb', x, 0, 45, h); fill(ctx, '#ffffff4d', x + 44, 0, 2, h); fill(ctx, '#4b8a8033', x - 1, 0, 2, h); }
  for (let y = 36, row = 0; y < h; y += 118, row++) for (let x = row % 2 ? 67.5 : 22.5; x < W; x += 90) { ctx.fillStyle = '#fdf6e0b3'; for (let i = 0; i < 5; i++) { P.disc(ctx, x + Math.cos(i * TAU / 5) * 6, y + Math.sin(i * TAU / 5) * 6, 4.4); ctx.fill(); } ctx.fillStyle = '#efb84a'; P.disc(ctx, x, y, 3.6); ctx.fill(); }
  P.grain(ctx, W, h, .08); ctx.fillStyle = fade(ctx, 0, 0, W, h, '#ffffff38', '#ffffff00', '#12383338'); ctx.fillRect(0, 0, W, h);
}
function corkBoard(ctx, art, x, y, w, h, edge) {
  shadowed(ctx, 46, () => fill(ctx, '#c6925c', x, y, w, h));
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); ctx.scale(.75, .75); ctx.fillStyle = ctx.createPattern(art('cork'), 'repeat'); ctx.fillRect(0, 0, w / .75, h / .75); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.shadowColor = '#2a1206cc'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 8; ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = edge; ctx.strokeRect(x + edge / 2, y + edge / 2, w - edge, h - edge); ctx.restore();
  const img = art('cork-frame'), n = 48, s = img.width; // The frame's corners keep their shape, its sides stretch.
  const cut = [[0, n], [n, s - 2 * n], [s - n, n]], to = (from, long) => [[from, edge], [from + edge, long - 2 * edge], [from + long - edge, edge]], across = to(x, w), down = to(y, h);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) ctx.drawImage(img, cut[i][0], cut[j][0], cut[i][1], cut[j][1], across[i][0], down[j][0], across[i][1], down[j][1]);
}
function yearbookPage(ctx, art, h, { name, people, count, total, page, pages }) {
  wall(ctx, h);
  const square = h < 1200, r = square ? 24 : 30, x = 44, w = W - 88, top = lettering(ctx, art, name, W / 2, h > 1500 ? 60 : 26, W - 130, h > 1500 ? 260 : square ? 120 : 170, h > 1500 ? 150 : 110) + (h > 1500 ? 60 : 26) - r * .5;
  const foot = h - (h > 1500 ? 170 : square ? 78 : 104), inside = top + 40 + r * (square ? 2.8 : 3.6);
  corkBoard(ctx, art, x, top, w, foot - top, 34);
  for (const [i, [px, py, size]] of spread(people.length, x + 34, inside, w - 68, foot - 40 - inside, PRINT, { gap: .13, most: 430 }).entries()) {
    const turn = [-2.4, 1.6, -1, 2.6, -1.8][i % 5]; lay(ctx, polaroid(art, people[i], size), px, py, turn); pin(ctx, art, i, px + Math.sin(turn / 57) * size * .7, py - size * PRINT / 2 + 6, size * .17);
  }
  garlands(ctx, x + 6, top + 14, w - 12, r); lettering(ctx, art, name, W / 2, h > 1500 ? 60 : 26, W - 130, h > 1500 ? 260 : square ? 120 : 170, h > 1500 ? 150 : 110);
  const middle = (foot + h) / 2 + 4;
  lay(ctx, note([`Class of ${new Date().getFullYear()}`, `${count} people`, `${total} a day`, pages > 1 && `page ${page + 1} of ${pages}`, SITE].filter(Boolean).join('  ·  '), 880, h > 1500 ? 34 : 29), W / 2, middle, -.6);
  const size = h > 1500 ? 150 : 100; stick(ctx, art, 'flower-cosmos', 74, foot - 6, size, -12); stick(ctx, art, 'flower-daisy', W - 70, foot - 4, size * .92, 14); if (h > 1500) stick(ctx, art, 'flower-blue', 164, foot + 34, size * .62, 20);
}

// ---------- everything on one page ----------
/** The leaderboard on a sheet out of an exercise book. */
const standings = (art, list, w, h) => make(w, h, (ctx) => {
  fill(ctx, '#fbfaf3', 0, 0, w, h); const title = Math.min(92, h * .18), rows = list.length, step = Math.min(84, (h - title * 1.3 - 24) / rows);
  for (let i = 0, y = title * 1.3; i <= rows && y < h - 8; i++, y += step) fill(ctx, '#7fa9d666', 0, y, w, 2);
  fill(ctx, '#e0707a80', 62, 0, 2, h); P.grain(ctx, w, h, .09); ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff66', '#ffffff00', '#0000000f'); ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = INK; put(ctx, 'Most online', 78, title, P.show, title * .92, w - 100, 'left');
  list.forEach((m, i) => {
    const y = title * 1.3 + (i + .5) * step, d = step * .8, size = Math.min(40, step * .5); ctx.fillStyle = i ? INK : '#c62f3f'; put(ctx, i + 1, 32, y + size * .36, P.show, size * 1.15, 46);
    round(ctx, art(m.avatar), 80 + d / 2, y, d); ctx.fillStyle = INK; put(ctx, m.time, w - 20, y + size * .32, P.mono, size * .82, 170, 'right'); const right = ctx.measureText(m.time).width;
    named(ctx, m.name, 94 + d, y + size * .34, P.show, size * 1.12, w - 94 - d - right - 40, 'left');
  });
});
/** Everybody the leaderboard has no line for, in columns on a strip of the same paper. */
const others = (list, from, w, cols, line) => make(w, Math.ceil(list.length / cols) * line + 26, (ctx, _, h) => {
  fill(ctx, '#fbfaf3', 0, 0, w, h); P.grain(ctx, w, h, .09); const wide = (w - 36) / cols, down = Math.ceil(list.length / cols);
  list.forEach((m, i) => { const x = 22 + Math.floor(i / down) * wide, y = 13 + (i % down + .72) * line; ctx.fillStyle = '#c62f3f'; put(ctx, from + i, x, y, P.sans, line * .66, 40, 'left'); ctx.fillStyle = INK; named(ctx, m.name, x + line * 1.05, y, P.sans, line * .7, wide - line * 1.05 - 14, 'left'); });
});
/** An award: a satin rosette with the winner's face, on a card with what it's for. */
const AWARD = 1.08;
const awardCard = (art, { id, title, value, who }, w) => make(w, w * AWARD, (ctx, _, h) => {
  const [lit, plain, dark] = SATIN[id], x = w / 2, y = w * .295, r = w * .255;
  P.round(ctx, 0, 0, w, h, w * .05); ctx.fillStyle = '#fffaf0'; ctx.fill(); P.grain(ctx, w, h, .08, true); ctx.strokeStyle = plain; ctx.lineWidth = w * .012; P.round(ctx, w * .035, w * .035, w * .93, h - w * .07, w * .03); ctx.stroke();
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * r * .72, y + r * 1.32); ctx.lineTo(x + side * r * .42, y + r * 1.2); ctx.lineTo(x + side * r * .2, y + r * 1.4); ctx.closePath(); ctx.fillStyle = fade(ctx, x, 0, x + side * r * .7, 0, dark, plain, lit, plain); ctx.fill(); }
  const pleats = (count, outer, [a, b, c]) => { for (let i = 0; i < count * 2; i++) { const from = i * Math.PI / count, bright = .5 + .5 * Math.cos(from + 2.4); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, outer * (i % 2 ? 1 : .97), from, from + Math.PI / count + .01); ctx.closePath(); ctx.fillStyle = b; ctx.fill(); ctx.globalAlpha = i % 2 ? .75 - .5 * bright : .15 + .6 * bright; ctx.fillStyle = i % 2 ? c : a; ctx.fill(); ctx.globalAlpha = 1; } };
  pleats(26, r, [lit, plain, dark]); pleats(22, r * .8, ['#fffdf4', '#f3ead2', '#a3916c']);
  P.disc(ctx, x, y, r * .62); ctx.fillStyle = '#c9952a'; ctx.fill(); round(ctx, art(who.avatar), x, y, r * 1.14);
  const small = w < 150; // A small card leaves the number out, so the name can be read.
  ctx.fillStyle = dark; put(ctx, title, x, w * (small ? .79 : .765), P.show, w * (small ? .175 : .155), w * .87); ctx.fillStyle = INK; named(ctx, who.name, x, w * (small ? .955 : .885), P.sans, w * (small ? .15 : .112), w * .84); if (!small) put(ctx, value, x, w * .995, P.thin, w * .1, w * .84);
});
/** A pink checked tablecloth. */
function gingham(ctx, h) {
  const n = 54; fill(ctx, '#fdf3ea', 0, 0, W, h);
  for (let x = 0; x < W; x += n * 2) fill(ctx, '#ec7f9c66', x, 0, n, h);
  for (let y = 0; y < h; y += n * 2) fill(ctx, '#ec7f9c66', 0, y, W, n);
  ctx.save(); ctx.globalAlpha = .1; for (let y = 0; y < h; y += 4) fill(ctx, '#fff', 0, y, W, 2); for (let x = 0; x < W; x += 4) fill(ctx, '#7d2f48', x, 0, 1, h); ctx.restore();
  P.grain(ctx, W, h, .12); ctx.fillStyle = fade(ctx, 0, 0, W, h, '#ffffff40', '#ffffff00', '#7d2f4826'); ctx.fillRect(0, 0, W, h);
}
/** How many polaroids go on the page. The people with awards come first, and everybody else is on the leaderboard. */
const PINNED = { story: 6, tall: 4, post: 4, square: 4 }, CROWD = { story: [3, 9], tall: [2, 10], post: [2, 10], square: [2, 8] }; // With more than ten people: polaroids, and lines on the leaderboard.
function collagePage(ctx, art, h, { name, everyone, board, awards, count, total, format }) {
  gingham(ctx, h);
  const story = format === 'story', square = format === 'square', r = story ? 27 : square ? 13 : 19, y0 = r * 5.7, head = y0 + lettering(ctx, art, name, W / 2, y0, W - 120, story ? 230 : square ? 100 : 150, story ? 130 : 100);
  garlands(ctx, -r * .4, r * .5, W, r);
  lay(ctx, note(`${count} people  ·  ${total} a day together`, 640, square ? 26 : 32), W / 2, head + (square ? 22 : 34), -.8);
  const start = head + (square ? 54 : 84), foot = h - (story ? 130 : square ? 66 : 74), crowd = board.length > 10 && CROWD[format], lines = crowd ? crowd[1] : board.length;
  const rest = crowd && others(board.slice(lines), lines + 1, W - 80, square ? 5 : 4, square ? 32 : 38), end = rest ? foot - rest.h - 14 : foot; if (rest) lay(ctx, rest, W / 2, foot - rest.h / 2, .3);
  const winners = [...everyone].sort((a, b) => b.awards.length - a.awards.length).slice(0, crowd ? crowd[0] : PINNED[format]);
  const photos = (x, y, w, high, most) => spread(winners.length, x, y, w, high, PRINT, { gap: .08, most }).forEach(([px, py, size], i) => { lay(ctx, polaroid(art, winners[i], size), px, py, [-3, 2, -1.4, 3, -2.2, 1.6][i]); stick(ctx, art, i % 2 ? 'gem-pink-tape' : 'gem-tape', px + [6, -8, 4][i % 3], py - size * PRINT / 2 + 3, size * .38, [-6, 5, -3][i % 3]); });
  const prizes = (x, y, w, high) => spread(awards.length, x, y, w, high, AWARD, { gap: .07, most: 250 }).forEach(([px, py, size], i) => lay(ctx, awardCard(art, awards[i], size), px, py, [1.6, -1.2, 1, -1.8, 1.4, -.8][i % 6], 12));
  const list = (x, y, w, high, turn) => { const sheet = standings(art, board.slice(0, lines), w, high); lay(ctx, sheet, x + w / 2, y + high / 2, turn); return sheet; };
  // A short list takes a short sheet.
  const tall = (room) => Math.min(room, 150 + lines * 84);
  if (story || everyone.length < 5) { // The polaroids on top, everything else under them.
    const middle = start + (end - start) * (crowd ? .46 : .56); photos(40, start, W - 80, middle - start, 440); const high = tall(end - middle - 30), top = middle + 20 + (end - middle - 30 - high) / 2;
    list(46, top, 500, high, -1.2); prizes(566, middle + 14, W - 566 - 34, end - middle - 18); stick(ctx, art, 'bow-blue', 90, top, 130, -14);
  } else {
    const high = tall(end - start - 20), top = start + 10 + (end - start - 20 - high) / 2, split = start + (end - start) * (awards.length > 3 ? crowd ? .5 : .57 : .66);
    list(40, top, 470, high, -1); photos(526, start, W - 526 - 28, (awards.length ? split : end) - start, 330); prizes(526, split + 6, W - 526 - 28, end - split - 6);
  }
  lay(ctx, note(SITE, story ? 560 : 440, story ? 34 : 26), W / 2, h - (story ? 66 : 32), .7);
  if (story) { stick(ctx, art, 'flower-cosmos', 92, h - 74, 128, -12); stick(ctx, art, 'flower-daisy', W - 86, h - 78, 118, 14); stick(ctx, art, 'flower-blue', W - 186, h - 48, 78, -10); }
}

/** Draws one page of a room in one shape. `kind` is 'yearbook' or 'group'. */
export async function groupPicture(kind, { name, people, everyone, board, awards, page = 0, pages = 1 }, format, onStep) {
  const h = FORMATS[format][1], out = canvas(W, h), ctx = out.getContext('2d'), art = await gather(everyone.map((m) => m.avatar), onStep);
  const facts = { name: lettersOf(name), count: board.length, total: fmt(board.reduce((sum, m) => sum + m.secs, 0)), people, everyone, board, awards, page, pages, format };
  ctx.lineJoin = 'round'; (kind === 'group' ? collagePage : yearbookPage)(ctx, art, h, facts);
  return asFile(out, `chronic-${kind}${pages > 1 ? `-${page + 1}` : ''}-${format}.png`);
}
