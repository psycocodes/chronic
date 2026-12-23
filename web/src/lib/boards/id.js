// A club card for people who are always online, scanned with whatever was in their pocket.
import { H, W, canvas } from '../keepsake.js';
import * as P from '../keepsake-parts.js';
import { BACKS, C, board, mixOf, paint, pick, spread } from '../keepsake-common.js';

const { make, put, fill, round, disc, fade, shade, dice, show, sans, mono, hand } = P;
const type = (s) => `${s}px ChronicTypewriter14`, INK = '#1d1a24', CLUB = 'Chronic Scrollers Club', TAU = Math.PI * 2;
const lines = (ctx, x, y, step, font, size, wide, ...rows) => rows.forEach((row, i) => put(ctx, row, x, y + i * step, font, size, wide, 'left'));
/** Typed hard enough to leave a dent. */
const typed = (ctx, text, x, y, size, wide = 900, align = 'left') => { put(ctx, text, x, y, type, size, wide, align); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = size * .035; ctx.strokeText(text, x, y); };

// ---------- paper, ink and metal ----------
const kept = {};
const once = (name, draw) => (kept[name] ??= draw());
/** A cat only has to be redrawn once in each ink; a photo can change at any time. */
const redrawn = (kit, how, w, h, color = '') => { const draw = () => how(portrait(kit, w, h), color); return kit.cat ? once(`${w} ${color} ${kit.cat.src}`, draw) : draw(); };
const specks = () => once('specks', () => make(190, 190, (ctx) => { const roll = dice(4); for (let i = 0; i < 2600; i++) fill(ctx, roll() > .5 ? '#fff' : '#000', roll() * 190, roll() * 190, 1 + roll(), 1 + roll()); }).img);
function grain(ctx, w, h, much = .06) { ctx.save(); ctx.globalAlpha = much; ctx.fillStyle = ctx.createPattern(specks(), 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore(); }
/** Crumpled paper: one sheet broken into flat pieces that each catch the light differently. */
function crumple(ctx, w, h, seed, folds = 16, much = 1) {
  const roll = dice(seed), pieces = [[[0, 0], [w, 0], [w, h], [0, h]]], size = (p) => Math.abs(p.reduce((sum, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return sum + x * b - a * y; }, 0));
  for (let i = 0; i < folds; i++) {
    const p = pieces.splice(pieces.reduce((best, q, n) => (size(q) > size(pieces[best]) ? n : best), 0), 1)[0], t = [0, 1].map((k) => p.reduce((sum, q) => sum + q[k], 0) / p.length), a = roll() * TAU, side = ([x, y]) => (x - t[0]) * Math.cos(a) + (y - t[1]) * Math.sin(a), one = [], two = [];
    p.forEach((q, n) => { const next = p[(n + 1) % p.length], d = side(q), e = side(next); (d < 0 ? one : two).push(q); if (d < 0 !== e < 0) { const k = d / (d - e), cut = [q[0] + (next[0] - q[0]) * k, q[1] + (next[1] - q[1]) * k]; one.push(cut); two.push(cut); } });
    pieces.push(one, two);
  }
  ctx.save(); ctx.lineWidth = 1.6;
  for (const p of pieces) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], [a, b, c] = [roll(), roll(), roll() * .5];
    if (roll() > .5) [box[0], box[2]] = [box[2], box[0]];
    ctx.beginPath(); p.forEach((q) => ctx.lineTo(...q)); ctx.closePath(); ctx.fillStyle = fade(ctx, ...box, ...[a * a, c, b * b].map((v) => `rgba(52,54,86,${v * .24 * much})`)); ctx.fill();
    ctx.strokeStyle = fade(ctx, ...box, `rgba(255,255,255,${.85 * much})`, `rgba(255,255,255,0)`, `rgba(60,62,90,${.2 * much})`); ctx.stroke();
  }
  ctx.restore();
}
/** Paper with an edge that isn't quite straight. */
function sheet(ctx, w, h, seed, rough = 5) {
  const roll = dice(seed), n = 9, j = () => roll() * rough; ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(i / n * w + j(), j()); for (let i = 0; i < n; i++) ctx.lineTo(w - j(), i / n * h + j());
  for (let i = 0; i < n; i++) ctx.lineTo(w - i / n * w - j(), h - j()); for (let i = 0; i < n; i++) ctx.lineTo(j(), h - i / n * h - j());
  ctx.closePath(); ctx.clip();
}
// Where the face is in each cat's picture: its middle and how wide it is.
const FACES = { 589: [.605, .8], 594: [.405, .66], 481: [.5, .9] };
function portrait(kit, w, h) {
  if (!kit.cat) return kit.photo(0, w / 1.4, h / 1.4);
  const out = canvas(w, h), [mid, wide] = FACES[kit.cat.width] ?? [.5, 1], s = w / (kit.cat.width * wide);
  out.getContext('2d', { willReadFrequently: true }).drawImage(kit.cat, w / 2 - kit.cat.width * mid * s, h * .03, kit.cat.width * s, kit.cat.height * s);
  return out;
}
/** Redraws a picture dot by dot. `dot` gets how light it is there and a way to look at its neighbours, and answers [r, g, b, a]. */
function etch(img, dot) {
  const { width: w, height: h } = img, ctx = img.getContext('2d'), image = ctx.getImageData(0, 0, w, h), d = image.data, light = new Float32Array(w * h);
  for (let i = 0; i < light.length; i++) light[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
  const at = (x, y) => light[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let i = 0; i < light.length; i++) { if (!d[i * 4 + 3]) continue; const [r, g, b, a] = dot(light[i], i % w, i / w | 0, at); d.set([r, g, b, a * d[i * 4 + 3]], i * 4); }
  const out = canvas(w, h); out.getContext('2d').putImageData(image, 0, 0);
  return out;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), clamp = (v) => Math.max(0, Math.min(1, v));
const engraved = (img, color) => { const c = rgb(color); return etch(img, (l, x, y) => [...c, clamp((1.02 - l * 1.35 - (Math.sin((y + l * 9 + Math.sin(x / 26) * 3) * 1.45) + 1) * .32) * 3.2)]); };
const stamped = (img, color, flip) => { const c = rgb(color); return etch(img, (l) => [...c, clamp((flip ? l - .4 : .5 - l) * 5 + .12)]); };
const struck = (img) => etch(img, (l, x, y, at) => { const lit = (at(x + 3, y + 3) - at(x - 3, y - 3)) * -2.6 + (l - .4) * .35, v = lit > 0 ? 255 : 30; return [v, v, v + 4, clamp(Math.abs(lit)) * .85]; });
/** Letters round a circle, over the top of it or along the bottom. */
function around(ctx, text, r, font, under) {
  ctx.save(); ctx.font = font; ctx.textAlign = 'center'; const turn = under ? -1 : 1; let a = -turn * ctx.measureText(text).width / r / 2;
  for (const c of text) { const step = ctx.measureText(c).width / r; a += turn * step / 2; ctx.save(); ctx.rotate(a); ctx.translate(0, under ? r : -r); ctx.fillText(c, 0, 0); ctx.restore(); a += turn * step / 2; }
  ctx.restore();
}
/** The club's sign: an eye that won't close. */
function eye(ctx, s, wide = 3) {
  ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .95, s, 0); ctx.quadraticCurveTo(0, s * .95, -s, 0); ctx.stroke(); disc(ctx, 0, 0, s * .34); ctx.stroke(); disc(ctx, 0, 0, s * .13); ctx.stroke();
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) / 9 * Math.PI, x = Math.cos(a), y = Math.sin(a); ctx.beginPath(); ctx.moveTo(x * s * .98, y * s * .74); ctx.lineTo(x * s * 1.4, y * s * 1.2); ctx.stroke(); }
}

// ---------- the card ----------
const CARD = { ...paint('Card', 'yellow pink mint sky lilac orange white black'), colors: { yellow: '#fbf08c', pink: '#ffb9d6', mint: '#b5ecd3', sky: '#b4dbf7', lilac: '#d3c1f6', orange: '#ffb469', white: '#f8f6f0', black: '#2b2833' } };
const dark = (o) => o.card === 'black';
const number = (kit) => `No. CSC${String([...kit.name].reduce((n, c) => n * 31 + c.codePointAt(0), 7) % 1e6).padStart(6, '0')}`;
const since = (kit) => kit.period.match(/[A-Z][a-z]{2} \d+, \d{4}/)?.[0] ?? kit.period.match(/\d{4}/)?.[0] ?? 'birth';

const stamp = (kit, color, d, flip) => make(d, d, (ctx) => {
  ctx.translate(d / 2, d / 2); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 6; disc(ctx, 0, 0, d / 2 - 5); ctx.stroke(); ctx.lineWidth = 2.5; disc(ctx, 0, 0, d * .335); ctx.stroke();
  around(ctx, CLUB.toUpperCase(), d * .375, sans(d * .082)); around(ctx, 'STILL ONLINE', d * .435, sans(d * .082), true);
  ctx.save(); disc(ctx, 0, 0, d * .32); ctx.clip();
  if (kit.cat) ctx.drawImage(stamped(portrait(kit, 260, 300), color, flip), -d * .3, -d * .29, d * .6, d * .69); else eye(ctx, d * .2, 5);
  ctx.restore();
  // Ink never takes evenly.
  ctx.globalCompositeOperation = 'destination-out'; ctx.translate(-d / 2, -d / 2); grain(ctx, d, d, .32); ctx.fillStyle = fade(ctx, 0, 0, d, d, '#0000', '#0000', '#0006'); ctx.fillRect(0, 0, d, d);
});
const press = (ctx, kit, o, x, y, d, turn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); if (!dark(o)) ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(stamp(kit, C[o.stamp], d, dark(o)).img, -d / 2, -d / 2, d, d); ctx.restore(); };

function mugshot(ctx, kit, n, x, y, w, h, ink) {
  ctx.drawImage(kit.photo(n, w, h), x, y, w, h); ctx.strokeStyle = '#0000002b'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'butt'; const g = 7, l = 38;
  for (const [cx, cy, a, b] of [[x - g, y - g, 1, 1], [x + w + g, y - g, -1, 1], [x - g, y + h + g, 1, -1]]) { ctx.beginPath(); ctx.moveTo(cx + a * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + b * l); ctx.stroke(); }
}
/** Printed labels with the answers written in by hand. */
function form(ctx, kit, o, x, y, w, step, size, rows) {
  const ink = dark(o) ? '#fff' : INK, roll = dice(7);
  rows.forEach(([label, answer, big = 1.75], i) => {
    const at = y + i * step; ctx.fillStyle = ink; typed(ctx, label, x, at, size); const from = x + ctx.measureText(label).width + 12;
    fill(ctx, ink, from, at + 5, x + w - from, 1.8); ctx.save(); ctx.fillStyle = dark(o) ? '#ffe45e' : { navy: '#22307c', black: '#201d28', red: '#c0202c', green: '#1d6b45', purple: '#6a35b0' }[o.pen];
    ctx.translate(from + 14, at - 1); ctx.rotate(-.012 - roll() * .02); ctx.transform(1, 0, -.12, 1, 0, 0); put(ctx, answer, 0, 0, hand, size * big, x + w - from - 24, 'left'); ctx.restore();
  });
}
const answers = (kit) => [['Name', kit.name], ['Online since', since(kit)], ['Place of issue', 'bed'], ['Time served', kit.amount]];
function pair(ctx, x, y, gap, kit) { typed(ctx, 'TITLE:', x, y, 22); typed(ctx, `THE ${kit.type.toUpperCase()}`, x, y + 28, 22, gap - 16); typed(ctx, 'EXPIRES:', x + gap, y, 22); typed(ctx, 'ONE MORE VIDEO', x + gap, y + 28, 22, 220); }

const FRONT = {
  wide: [900, 580, (ctx, kit, o, ink) => {
    put(ctx, CLUB, 46, 92, show, 66, 356, 'left'); typed(ctx, `IDENTIFICATION CARD ${number(kit)}`, 424, 88, 23, 430);
    mugshot(ctx, kit, 0, 62, 132, 256, 306, ink); P.bars(ctx, 56, 466, 146, 52, 8, ink);
    form(ctx, kit, o, 372, 162, 482, 54, 27, answers(kit)); ctx.fillStyle = ink; pair(ctx, 372, 372, 250, kit);
    ['This card lets the holder watch one more video,', 'reply in three to five days and take the phone', 'into the bathroom. It cannot be taken away.'].forEach((row, i) => typed(ctx, row, 372, 440 + i * 21, 17.5, 482));
    form(ctx, kit, o, 372, 536, 482, 0, 27, [['Signature', kit.name, 2.1]]); press(ctx, kit, o, 286, 470, 162, -.22);
  }],
  tall: [600, 930, (ctx, kit, o, ink) => {
    put(ctx, CLUB, 300, 136, show, 88, 508); typed(ctx, `IDENTIFICATION CARD ${number(kit)}`, 300, 172, 22, 500, 'center');
    mugshot(ctx, kit, 0, 54, 212, 304, 356, ink); ctx.fillStyle = ink;
    [['TITLE:', `THE ${kit.type.toUpperCase()}`], ['EXPIRES:', 'ONE MORE VIDEO']].forEach(([a, b], i) => { typed(ctx, a, 384, 232 + i * 76, 22); typed(ctx, b, 384, 262 + i * 76, 22, 172); });
    form(ctx, kit, o, 46, 628, 508, 53, 28, [...answers(kit), ['Signature', kit.name, 2.1]]);
    P.bars(ctx, 46, 868, 508, 34, 8, ink); press(ctx, kit, o, 438, 482, 216, -.2);
  }],
};
const RULES = ['1. No phones at the table. Yours is fine.', '2. Everybody gets one more video.', '3. Nobody stays on read for a full year.', '4. Bedtime is only a suggestion.', '', 'If found, please text. Do not call.'];
const BACK = [900, 580, (ctx, kit, o, ink) => {
  ctx.fillStyle = fade(ctx, 0, 44, 0, 138, '#1c1717', '#3a302e', '#1f1a19'); ctx.fillRect(0, 44, 900, 94); grain(ctx, 900, 138, .05); ctx.fillStyle = ink;
  put(ctx, 'House rules', 50, 218, show, 74, 400, 'left'); RULES.forEach((row, i) => typed(ctx, row, 50, 272 + i * 36, 23, 520));
  mugshot(ctx, kit, 1, 624, 182, 220, 262, ink); P.bars(ctx, 50, 494, 490, 44, 12, ink);
  form(ctx, kit, o, 616, 506, 232, 0, 23, [['Also me', 'tired']]);
}];

/** The printed card, in its plastic or without. */
function card(kit, o, [w, h, print]) {
  const base = CARD.colors[o.card], ink = dark(o) ? '#fff' : INK, pad = o.finish === 'none' ? 0 : 30, all = [w + pad * 2, h + pad * 2];
  return make(...all, (ctx) => {
    if (pad) { round(ctx, 1, 1, all[0] - 2, all[1] - 2, 38); ctx.fillStyle = fade(ctx, 0, 0, ...all, '#ffffff6b', '#e9eef624', '#ffffff52', '#dfe6f01f', '#ffffff66'); ctx.fill(); ctx.strokeStyle = '#8f98a866'; ctx.lineWidth = 1.5; ctx.stroke(); round(ctx, 4, 4, all[0] - 8, all[1] - 8, 35); ctx.strokeStyle = '#ffffffd9'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.save(); ctx.translate(pad, pad); round(ctx, 0, 0, w, h, 26); ctx.save(); ctx.clip();
    fill(ctx, base, 0, 0, w, h); grain(ctx, w, h, .035); if (o.finish === 'holo') rainbow(ctx, w, h, dark(o) ? .34 : .6); ctx.save(); ctx.translate(w * .66, h * .55); ctx.rotate(-.25); ctx.strokeStyle = dark(o) ? '#ffffff24' : '#0000001a'; eye(ctx, Math.min(w, h) * .3, 5); ctx.restore();
    ctx.fillStyle = ink; print(ctx, kit, o, ink);
    if (h > w) { round(ctx, w / 2 - 46, 26, 92, 20, 10); ctx.fillStyle = '#17131f'; ctx.fill(); }
    ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff4d', '#ffffff00', '#ffffff14', '#ffffff00', '#ffffff2e', '#00000012'); ctx.fillRect(0, 0, w, h);
    if (o.finish === 'holo') watching(ctx, w, h);
    ctx.restore(); ctx.strokeStyle = shade(base, -.22); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    if (pad) for (const [x, wide] of [[.13, 34], [.18, 8], [.78, 46]]) { ctx.save(); round(ctx, 4, 4, all[0] - 8, all[1] - 8, 35); ctx.clip(); ctx.fillStyle = '#ffffff1f'; ctx.beginPath(); const at = all[0] * x; ctx.moveTo(at + 130, 0); ctx.lineTo(at + 130 + wide, 0); ctx.lineTo(at - 130 + wide, all[1]); ctx.lineTo(at - 130, all[1]); ctx.fill(); ctx.restore(); }
  });
}
function rainbow(ctx, w, h, much) {
  ctx.save(); ctx.globalAlpha = much; ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ff9ae2', '#fff0a0', '#9affd6', '#9ad0ff', '#d79aff', '#ff9abc', '#fff0a0', '#9afff0', '#a8b4ff', '#ff9ae2'); ctx.fillRect(0, 0, w, h); ctx.restore();
}
function watching(ctx, w, h) {
  ctx.save(); ctx.globalAlpha = .28; ctx.strokeStyle = '#fff'; for (let y = 0; y < h + 60; y += 74) for (let x = y / 74 % 2 * 62; x < w + 60; x += 124) { ctx.save(); ctx.translate(x, y); ctx.rotate(-.3); eye(ctx, 24, 2); ctx.restore(); }
  ctx.restore();
}
const cord = (color) => make(300, 470, (ctx) => {
  for (const turn of [-.2, .2]) { ctx.save(); ctx.translate(150, 400); ctx.rotate(turn); ctx.fillStyle = fade(ctx, -21, 0, 21, 0, shade(color, -.3), color, shade(color, .15), color, shade(color, -.25)); ctx.fillRect(-21, -460, 42, 470); ctx.save(); ctx.rotate(-Math.PI / 2); ctx.fillStyle = P.inkOn(color); ctx.globalAlpha = .9; put(ctx, `${CLUB}   ${CLUB}`, 230, 10, show, 32, 420); ctx.restore(); ctx.restore(); }
  const metal = P.METALS.silver; round(ctx, 118, 372, 64, 34, 6); ctx.fillStyle = fade(ctx, 0, 372, 0, 406, ...metal, metal[1]); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = fade(ctx, 134, 0, 166, 0, metal[1], '#fff', metal[1]); round(ctx, 135, 404, 30, 60, 14); ctx.stroke();
});

// ---------- pocket things that carry a figure ----------
/** '612h' reads better as hours. */
const spell = ({ value, label }) => { const hours = value.match(/^([\d,.]+)h$/); return hours ? [hours[1], 'HOURS', label] : [value, '', label]; };
const NOTES = [['#e9f6ee', '#7fd0c4', '#1c6d86', '#26315c'], ['#fdeef3', '#f3a6c8', '#a8488a', '#5a1d4c'], ['#fff6dc', '#f4c063', '#b0641c', '#5f2f10'], ['#eef0ff', '#a7b0f0', '#4b52b8', '#23265f']];
/** A note's paper and its fine lines, the slow part, printed once in each colour. */
const plate = (n) => once(`plate ${n}`, () => make(600, 300, (ctx, w, h) => {
  const [paper, wash, line] = NOTES[n];
  ctx.fillStyle = fade(ctx, 0, 0, w, 60, paper, paper, wash, P.lift(wash)); ctx.fillRect(0, 0, w, h); ctx.lineWidth = .8; ctx.strokeStyle = line; ctx.globalAlpha = .42;
  for (let k = 0; k < 26; k++) { ctx.beginPath(); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 214 + k * 3.4 + Math.sin(x / 46 + k * .16) * (26 - k * .6)); ctx.stroke(); }
  for (const [x, y, r, petals] of [[446, 148, 168, 14], [70, 262, 74, 9]]) for (let k = 0; k < 15; k++) { ctx.beginPath(); for (let a = 0; a <= 140; a++) { const t = a / 140 * TAU, s = r * (.62 + k * .026) * (1 + .1 * Math.sin(petals * t + k * .42)); ctx.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s * .86); } ctx.stroke(); }
}).img);
/** Play money, in hours. */
function money(kit, item, n) {
  const [, wash, , ink] = NOTES[n % 4], [big, unit, label] = spell(item);
  return make(600, 300, (ctx, w, h) => {
    sheet(ctx, w, h, 2, 2); ctx.drawImage(plate(n % 4), 0, 0, w, h);
    ctx.save(); ctx.beginPath(); ctx.ellipse(446, 150, 102, 122, 0, 0, TAU); ctx.clip(); ctx.fillStyle = fade(ctx, 0, 30, 0, 270, '#fffdf6', P.lift(wash)); ctx.fillRect(340, 20, 220, 270);
    ctx.drawImage(redrawn(kit, engraved, 300, 360, ink), 342, 32, 208, 250); ctx.restore(); ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(446, 150, 102, 122, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(446, 150, 108, 128, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = ink; put(ctx, 'THE BANK OF CHRONIC', 28, 42, sans, 17, 290, 'left'); const tall = put(ctx, big, 26, unit ? 144 : 152, show, unit ? 128 : 116, 296, 'left');
    if (unit) put(ctx, unit, 28, 144 + tall * .1 + 32, show, 48, 200, 'left'); put(ctx, label.toUpperCase(), 28, unit ? 222 : 196, sans, 28, 290, 'left');
    put(ctx, 'CANNOT BE SPENT. IT ALREADY WAS.', 28, 276, sans, 15, 290, 'left'); ctx.save(); ctx.translate(584, 150); ctx.rotate(-Math.PI / 2); put(ctx, `ZZ 0000${n + 1} AM`, 0, 0, mono, 20, 180); ctx.restore();
    ctx.globalAlpha = .8; ctx.fillStyle = fade(ctx, 318, 0, 350, 300, '#f7a8e0', '#fff4a8', '#a8f7d8', '#a8c8ff', '#e2a8ff', '#ffd0a8', '#a8f0ff'); ctx.fillRect(316, 0, 20, h); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffffa8'; ctx.lineWidth = 1.5; for (let y = -10; y < h; y += 14) { ctx.beginPath(); ctx.moveTo(316, y); ctx.lineTo(336, y + 14); ctx.stroke(); }
    crumple(ctx, w, h, n + 3, 7, .55); grain(ctx, w, h, .03); ctx.fillStyle = fade(ctx, 170, 0, 206, 0, '#fff0', '#0000001c', '#ffffff66', '#fff0'); ctx.fillRect(170, 0, 36, h);
  });
}
/** The back of a ticket, with its magnetic stripe. */
const stub = (kit, item, n) => make(470, 300, (ctx, w, h) => {
  round(ctx, 0, 0, w, h, 20); ctx.clip(); fill(ctx, ['#f3efe6', '#fbe9ee', '#e8f2ea'][n % 3], 0, 0, w, h); ctx.fillStyle = ctx.strokeStyle = '#4d4a52'; const [big, unit, label] = spell(item);
  ctx.save(); ctx.translate(44, 36); eye(ctx, 17, 2.5); ctx.restore(); put(ctx, 'Last Train Home', 74, 44, sans, 25, 220, 'left'); put(ctx, 'Missed again', w - 24, 44, P.thin, 19, 140, 'right');
  ctx.fillStyle = fade(ctx, 0, 62, 0, 122, '#2a2222', '#4a3d3b', '#2c2423'); ctx.fillRect(0, 62, w, 60); ctx.fillStyle = '#ffffff0f'; for (const y of [70, 84, 97, 111]) ctx.fillRect(0, y, w, 1.5);
  ctx.fillStyle = '#2a2730'; put(ctx, unit ? `${big} hours` : big, 24, 212, show, 104, 240, 'left'); put(ctx, label, 26, 246, sans, 28, w - 52, 'left');
  ctx.save(); ctx.translate(284, 148); ctx.strokeStyle = '#4d4a52'; ctx.lineWidth = 1.8; ctx.strokeRect(0, 0, 162, 74); ctx.fillStyle = '#6d6974'; put(ctx, 'Reason for travel', 9, 20, P.thin, 16, 140, 'left'); ctx.rotate(-.05); ctx.fillStyle = '#22307c'; put(ctx, ['snacks', 'charger', 'water'][n % 3], 78, 62, hand, 44, 140); ctx.restore();
  ctx.fillStyle = '#6d6974'; put(ctx, 'Valid from the bed to the kitchen and straight back.', 26, 278, P.thin, 17, w - 52, 'left');
  crumple(ctx, w, h, n + 11, 3, .5); grain(ctx, w, h, .05); ctx.strokeStyle = '#0000001f'; ctx.lineWidth = 3; round(ctx, 0, 0, w, h, 20); ctx.stroke();
});
const GOLD = ['#fff3c4', '#c89b3c', '#8a6420', '#e9c56b', '#fff6d6', '#a67a2b'], SILVER = ['#ffffff', '#b4b7c2', '#7f8492', '#dcdfe7', '#ffffff', '#969ba9'];
/** Two metals, with the cat on it instead of a king. */
const coin = (kit, item, n) => make(250, 250, (ctx, d) => {
  const r = d / 2, [ring, middle] = n >> 1 & 1 ? [GOLD, SILVER] : [SILVER, GOLD], [big, unit, label] = spell(item), core = r * .73; ctx.translate(r, r);
  disc(ctx, 0, 0, r - 1); ctx.fillStyle = fade(ctx, -r, -r, r, r, ...ring); ctx.fill(); ctx.strokeStyle = ring[2]; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 90; i++) { ctx.save(); ctx.rotate(i / 90 * TAU); fill(ctx, '#00000040', r - 7, 0, 6, 2); fill(ctx, '#ffffff80', r - 7, 2, 6, 2); ctx.restore(); }
  ctx.lineWidth = 3; ctx.strokeStyle = '#00000038'; disc(ctx, 0, 0, r - 9); ctx.stroke(); ctx.strokeStyle = '#ffffff8c'; ctx.lineWidth = 1.5; disc(ctx, .8, .8, r - 11); ctx.stroke();
  disc(ctx, 0, 0, core); ctx.fillStyle = fade(ctx, -core, -core, core, core, ...middle); ctx.fill(); ctx.strokeStyle = '#00000059'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.save(); ctx.clip();
  if (kit.cat) ctx.drawImage(redrawn(kit, struck, 220, 220), -core * .72, -core * .98, core * 1.44, core * 1.44); else { ctx.translate(0, -core * .3); ctx.strokeStyle = '#00000070'; eye(ctx, core * .44, 4); }
  ctx.restore();
  const cut = (draw) => [['#ffffffd9', 1.6], ['#231c1c', 0]].forEach(([color, by]) => { ctx.save(); ctx.translate(by, by); ctx.fillStyle = color; draw(); ctx.restore(); });
  ctx.fillStyle = middle[3]; ctx.globalAlpha = .82; round(ctx, -core * .84, core * .2, core * 1.68, core * .52, 12); ctx.fill(); ctx.globalAlpha = 1;
  cut(() => { put(ctx, unit ? `${big}h` : big, 0, core * .62, show, 66, core * 1.62); around(ctx, label.toUpperCase(), r * .785, sans(Math.min(21, 300 / label.length))); around(ctx, 'HEADS OR HEADS', r * .895, sans(14), true); });
});
const chips = [C.hot, C.lime, C.sky, C.yellow, C.lilac, C.orange];
/** A paint card from the hardware shop, in a colour named after one of the figures. */
const chip = (kit, item, n) => make(236, 286, (ctx, w, h) => {
  const color = chips[n % 6], [big, unit, label] = spell(item); round(ctx, 0, 0, w, h, 9); ctx.clip(); fill(ctx, '#fbfaf6', 0, 0, w, h); fill(ctx, color, 0, 0, w, 186); ctx.fillStyle = fade(ctx, 0, 0, w, 186, '#ffffff38', '#ffffff00', '#0000001a'); ctx.fillRect(0, 0, w, 186);
  ctx.fillStyle = P.inkOn(color); put(ctx, unit ? `${big}h` : big, w / 2, 128, show, 96, w - 34); ctx.fillStyle = INK; put(ctx, label, 16, 224, sans, 29, w - 32, 'left'); put(ctx, `One coat. No undo. CSC-${n + 1}`, 16, 256, P.thin, 16, w - 32, 'left'); crumple(ctx, w, h, n + 21, 2, .4); grain(ctx, w, h, .04);
});

// ---------- the rest of the pocket ----------
const minutes = (time) => [...time.matchAll(/([\d,.]+)\s*([dhm])/g)].reduce((sum, [, n, unit]) => sum + n.replace(',', '') * { d: 1440, h: 60, m: 1 }[unit], 0);
const INKS = { red: 'Sore Thumb Red', hot: 'Hot Take Pink', blue: 'Blue Light Blue', green: 'Left on Green', purple: 'Purple 3 AM', orange: 'Low Battery Orange' };
/** An ink test strip where each strength is how much of their time an app got. */
function swatches(kit, print) {
  const color = C[print];
  const apps = kit.apps.slice(0, 4), each = apps.map((app) => minutes(app.time)), sum = each.reduce((a, b) => a + b, 0);
  if (!sum) return null;
  return make(226, 64 + apps.length * 108, (ctx, w, h) => {
    fill(ctx, '#fdfcfa', 0, 0, w, h); ctx.fillStyle = color; ctx.save(); ctx.translate(42, h - 24); ctx.rotate(-Math.PI / 2); put(ctx, INKS[print], 0, 0, show, 50, h - 190, 'left'); put(ctx, '1 THUMB, 4 INKS', h - 48, -2, sans, 14, 110, 'right'); ctx.restore();
    apps.map((app, i) => [app.name, each[i] / sum, each[i] / Math.max(...each)]).reverse().forEach(([name, share, strength], i) => {
      const x = 62, y = 22 + i * 108; ctx.globalAlpha = .1 + strength * .9; fill(ctx, color, x, y, w - x - 18, 72); ctx.globalAlpha = 1; const roll = dice(i + 2); for (let k = 0; k < 420; k++) fill(ctx, k % 2 ? '#ffffff5c' : `${color}40`, x + roll() * (w - x - 20), y + roll() * 70, 2, 2);
      ctx.fillStyle = color; put(ctx, `${Math.round(share * 100)}%`, w - 18, y + 94, sans, 21, 60, 'right'); put(ctx, name, x, y + 94, sans, 20, w - x - 72, 'left');
    });
    grain(ctx, w, h, .03);
  });
}
const plaster = (color) => make(196, 470, (ctx, w, h) => {
  ctx.beginPath(); for (let x = 0; x <= w; x += 7) ctx.lineTo(x, x / 7 % 2 ? 0 : 5); for (let x = w; x >= 0; x -= 7) ctx.lineTo(x, h - (x / 7 % 2 ? 0 : 5)); ctx.closePath(); ctx.clip(); fill(ctx, '#f4f4f8', 0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-.42); ctx.fillStyle = color; for (let y = -7; y < 8; y++) for (let x = -2; x < 3; x++) { ctx.save(); ctx.translate(x * 142 + y % 2 * 68, y * 54); ctx.transform(1, 0, -.2, 1, 0, 0); put(ctx, 'Sore', 0, 0, show, 34, 90); put(ctx, 'Thumb', 8, 22, show, 34, 90); ctx.restore(); } ctx.restore();
  round(ctx, w * .2, h * .2, w * .6, h * .6, 60); ctx.fillStyle = '#e8c7b82e'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#5a5a7826'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffffb8'; ctx.stroke(); crumple(ctx, w, h, 31, 16, .8);
});
function till(kit) {
  const rows = (kit.apps.length ? kit.apps.map((a) => [a.name, a.time]) : kit.items.map((i) => [i.label, i.value])).slice(0, 3);
  return make(420, 400 + rows.length * 38, (ctx, w, h) => {
    sheet(ctx, w, h, 6, 9); fill(ctx, '#f6f6fa', 0, 0, w, h); crumple(ctx, w, h, 9, 46); ctx.fillStyle = '#4c4a58'; ctx.save(); ctx.translate(4, 0); ctx.rotate(-.008);
    put(ctx, 'CORNER OF THE BED', w / 2, 60, mono, 36, w - 70); put(ctx, 'Open all night', w / 2, 92, mono, 23, w - 80); let y = 146;
    rows.forEach(([name, amount]) => { put(ctx, amount, w - 40, y, mono, 27, 130, 'right'); put(ctx, name.toUpperCase(), 34, y, mono, 27, w - 210, 'left'); y += 38; });
    put(ctx, '-'.repeat(40), w / 2, y - 4, mono, 24, w - 70); put(ctx, 'TOTAL DUE', 34, y + 34, mono, 32, 170, 'left'); put(ctx, kit.amount.toUpperCase(), w - 40, y + 34, mono, 32, 180, 'right');
    lines(ctx, 34, y + 76, 32, mono, 25, w - 74, 'SLEEP          DECLINED', 'CHANGE             NONE'); put(ctx, 'Please keep for your mum.', w / 2, y + 156, mono, 24, w - 80); put(ctx, 'See you in 4 minutes', w / 2, y + 188, mono, 24, w - 80); ctx.restore();
  });
}

/** The glass of a scanner: nearly white, a bit dusty. */
function scanner(ctx) {
  const roll = dice(12); ctx.fillStyle = fade(ctx, 0, 0, W, H, '#fff', '#f8f9fb', '#fff', '#f7f8fa'); ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { const x = roll() * W, wide = 20 + roll() * 90; ctx.fillStyle = fade(ctx, x, 0, x + wide, 0, '#fff0', '#c9cedd14', '#fff0'); ctx.fillRect(x, 0, wide, H); }
  for (let i = 0; i < 150; i++) { ctx.fillStyle = `rgba(70,72,92,${roll() * .32})`; disc(ctx, roll() * W, roll() * H, .5 + roll() * 1.5); ctx.fill(); }
  ctx.strokeStyle = '#4648604d'; ctx.lineWidth = 1.3; for (let i = 0; i < 5; i++) { const x = roll() * W, y = roll() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + roll() * 40, y - 30, x + 30, y + roll() * 40, x + 50 * roll(), y + 34); ctx.stroke(); }
}

const SHAPES = { note: money, ticket: stub, coin, chip }, MIX = ['note', 'ticket', 'coin', 'chip', 'coin', 'chip'];
/** How big each one is when they're all the same. */
const SIZE = { note: .58, ticket: .7, coin: .95, chip: .88 };
/** Where everything goes for each way the card can sit. The first two figures slide under the card. `long` is for six notes or six tickets. */
const PLACES = {
  wide: { cards: [[540, 862, 0]], plaster: [500, 440, 5, .9], left: [236, 1392, -7, .92], middle: [566, 1384, 2, .96],
    mix: [[806, 402, 10, .96], [228, 420, -8, .92], [862, 1290, 14, 1], [884, 1546, 6, .94], [396, 1690, -10, .9], [650, 1714, -7, .84]],
    long: [[806, 410, 8], [240, 414, -8], [872, 1286, 9], [880, 1496, -6], [250, 1736, -6], [664, 1754, 5]] },
  tall: { cards: [[356, 802, -2]], plaster: [780, 1130, 8, .9], left: [226, 1580, -7, .9], middle: [560, 1570, 2, .9],
    mix: [[882, 372, 7, .6], [896, 590, -6, .74], [896, 838, 14, .95], [906, 1108, 6, .92], [850, 1390, -10, .9], [866, 1660, -7, .86]] },
  both: { cards: [[514, 600, -2], [566, 1140, 3]], plaster: [880, 420, 8], left: [540, 1600, -4, .9], middle: [940, 1560, 2, .9],
    mix: [[262, 1580, -6, .8], [796, 1580, 5, .84], [150, 1786, 14, .82], [396, 1790, 6, .74], [650, 1786, -10, .82], [900, 1790, -7, .74]],
    long: [[190, 1578, -5], [544, 1592, 4], [890, 1574, -4], [194, 1782, 5], [548, 1796, -5], [892, 1778, 4]] },
};

export const id = {
  name: 'ID card', lettering: 'cutout', words: 'amount',
  options: {
    back: pick('Background', { scan: 'White scanner', ...BACKS }), card: CARD, shape: pick('Card shape', { wide: 'Sideways', tall: 'Upright on a cord', both: 'Front and back' }), finish: pick('Plastic', { clear: 'Clear', holo: 'Holographic', none: 'None' }),
    stamp: paint('Stamp', 'green red blue purple hot black'), pen: { ...paint('Pen', 'navy black red green purple'), when: (o) => !dark(o) }, pocket: pick('Also in the pocket', { mix: 'A bit of everything', receipt: 'Receipt', swatch: 'Ink swatches', photos: 'Photo strip', none: 'Nothing' }), print: { ...paint('Printed bits', 'red hot blue green purple orange'), when: (o) => o.shape === 'tall' || !['receipt', 'none'].includes(o.pocket) },
    stats: pick('Stats as', { mix: 'A mix', note: 'Play money', ticket: 'Train tickets', coin: 'Coins', chip: 'Paint cards' }),
  },
  backing(ctx, kit, o) { if (o.back === 'scan') scanner(ctx); else spread(ctx, kit, o.back); },
  build(kit, o, seed) {
    const b = board(kit, seed), at = PLACES[o.shape], has = (...names) => names.includes(o.pocket), loose = o.shape !== 'both' && o.pocket === 'mix', spots = (['note', 'ticket'].includes(o.stats) && at.long) || at.mix, color = C[o.print];
    // With little to show underneath, the card sits nearer the middle.
    const sink = o.shape === 'wide' && kit.stats.length < 3 ? 150 : 0, place = (id, label, part, [x, y, ...rest]) => b.add(id, label, part, x, y + sink, ...rest);
    const figure = (item, n) => { const [x, y, r, s] = spots[n], as = o.stats === 'mix' ? MIX[n] : o.stats; place(`stat-${item.label}`, `${item.value} ${item.label}`, SHAPES[as](kit, item, n), [x, y, r, as === o.stats ? SIZE[as] : s]); };
    const items = mixOf(seed, kit.stats);
    place('plaster', 'Plaster', has('mix', 'swatch', 'photos') && plaster(color === C.red ? C.blue : color), at.plaster);
    place('receipt', 'Receipt', (loose || has('receipt')) && till(kit), at.left); place('strip', 'Photo strip', has('photos') && P.strip(kit, { shots: 2, from: 1, w: 270 }), at.left);
    place('swatches', 'Ink swatches', (loose || has('swatch')) && swatches(kit, o.print), at.middle);
    items.slice(0, 2).forEach(figure);
    // Shuffle only nudges the card, so it never slides over the figures above it or off its cord.
    const nudge = (much) => (seed ? (b.roll() - .5) * much : 0), steady = (id, label, part, x, y, r) => b.layers.push({ id, label, part, x: x + nudge(24), y: y + sink + nudge(24), r: r + nudge(4), s: 1 });
    if (at.cards[1]) steady('card-back', 'Back of the card', card(kit, o, BACK), ...at.cards[1]);
    steady('card', 'ID card', card(kit, o, FRONT[o.shape] ?? FRONT.wide), ...at.cards[0]);
    if (o.shape === 'tall') steady('cord', 'Neck cord', cord(color), 341, 176, 0);
    items.slice(2).forEach((item, n) => figure(item, n + 2));
    b.words(540, 122, { ...(kit.words.length > 32 ? { most: 22, size: 62 } : { most: 16, size: 82 }), r: -1, wide: 1000 });
    return b.layers;
  },
};
