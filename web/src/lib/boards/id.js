// A club card for people who are always online, scanned with whatever was in their pocket.
import { H, W, canvas } from '../keepsake.js';
import { TYPES } from '../cats.js';
import * as P from '../keepsake-parts.js';
import { BACKS, C, board, mixOf, paint, pick, spread } from '../keepsake-common.js';

const { make, put, fill, round, disc, fade, shade, dice, show, sans, mono, hand, serif, grain, around, crease } = P;
const type = (s) => `${s}px ChronicTypewriter14`, INK = '#1d1a24', CLUB = 'Chronic Scrollers Club', TAU = Math.PI * 2;
const lines = (ctx, x, y, step, font, size, wide, ...rows) => rows.forEach((row, i) => put(ctx, row, x, y + i * step, font, size, wide, 'left'));
/** Typed hard enough to leave a dent. */
const typed = (ctx, text, x, y, size, wide = 900, align = 'left') => { put(ctx, text, x, y, type, size, wide, align); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = size * .035; ctx.strokeText(text, x, y); };

// ---------- paper, ink and metal ----------
const kept = {};
const once = (name, draw) => (kept[name] ??= draw());
/** A cat only has to be redrawn once in each ink; a photo can change at any time. */
const redrawn = (kit, how, w, h, color = '') => { const draw = () => how(portrait(kit, w, h), color); return kit.cat ? once(`${w} ${color} ${kit.cat.src}`, draw) : draw(); };
/** Paper with an edge that isn't quite straight. */
function sheet(ctx, w, h, seed, rough = 5) {
  const roll = dice(seed), n = 9, j = () => roll() * rough; ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(i / n * w + j(), j()); for (let i = 0; i < n; i++) ctx.lineTo(w - j(), i / n * h + j());
  for (let i = 0; i < n; i++) ctx.lineTo(w - i / n * w - j(), h - j()); for (let i = 0; i < n; i++) ctx.lineTo(j(), h - i / n * h - j());
  ctx.closePath(); ctx.clip();
}
function portrait(kit, w, h) {
  if (!kit.cat) return kit.photo(0, w / 1.4, h / 1.4);
  const out = canvas(w, h), [l, r, , , a, b] = TYPES[kit.type].face, mid = (l[0] + r[0]) / 2, s = w / (kit.cat.width * Math.max((r[0] - l[0]) * 2.7, (b[0] - a[0]) * .9)), top = Math.min(a[1], b[1]) * kit.cat.height * s;
  out.getContext('2d', { willReadFrequently: true }).drawImage(kit.cat, w / 2 - kit.cat.width * mid * s, h * .05 - top, kit.cat.width * s, kit.cat.height * s);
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
  ctx.globalCompositeOperation = 'destination-out'; ctx.translate(-d / 2, -d / 2); grain(ctx, d, d, .9); ctx.fillStyle = fade(ctx, 0, 0, d, d, '#0000', '#0000', '#0006'); ctx.fillRect(0, 0, d, d);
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

/** The fine wavy lines printed under a card so it can't be photocopied, with the club's name in tiny letters. */
const security = (w, h, color) => once(`security ${w} ${color}`, () => make(w, h, (ctx) => {
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = .9; ctx.globalAlpha = .2;
  for (let k = -6; k < h / 9 + 6; k++) { ctx.beginPath(); for (let x = 0; x <= w; x += 9) ctx.lineTo(x, k * 9 + Math.sin(x / 82 + k * .09) * 22 + Math.sin(x / 31 - k * .05) * 5); ctx.stroke(); }
  ctx.globalAlpha = .26; for (const [x, y, r] of [[w * .8, h * .28, Math.min(w, h) * .3], [w * .3, h * .86, Math.min(w, h) * .2]]) for (let k = 0; k < 13; k++) { ctx.beginPath(); for (let a = 0; a <= 200; a++) { const t = a / 200 * TAU, s = r * (.5 + k * .04) * (1 + .13 * Math.sin(12 * t + k * .5)); ctx.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s); } ctx.stroke(); }
  ctx.globalAlpha = .42; ctx.font = sans(7.5); const row = `${CLUB.toUpperCase()} · `.repeat(12); for (const y of [12, h - 7]) ctx.fillText(row, 20, y);
}).img);
/** The printed card, in its plastic or without. */
function card(kit, o, [w, h, print]) {
  const base = CARD.colors[o.card], ink = dark(o) ? '#fff' : INK, pad = o.finish === 'none' ? 0 : 30, all = [w + pad * 2, h + pad * 2];
  return make(...all, (ctx) => {
    if (pad) { round(ctx, 1, 1, all[0] - 2, all[1] - 2, 38); ctx.fillStyle = fade(ctx, 0, 0, ...all, '#ffffff6b', '#e9eef624', '#ffffff52', '#dfe6f01f', '#ffffff66'); ctx.fill(); ctx.strokeStyle = '#8f98a866'; ctx.lineWidth = 1.5; ctx.stroke(); round(ctx, 4, 4, all[0] - 8, all[1] - 8, 35); ctx.strokeStyle = '#ffffffd9'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.save(); ctx.translate(pad, pad); round(ctx, 0, 0, w, h, 26); ctx.save(); ctx.clip();
    fill(ctx, base, 0, 0, w, h); grain(ctx, w, h, .09); if (o.finish === 'holo') rainbow(ctx, w, h, dark(o) ? .34 : .6); ctx.drawImage(security(w, h, dark(o) ? '#ffffff' : shade(base, -.45)), 0, 0);
    ctx.fillStyle = ink; print(ctx, kit, o, ink);
    if (h > w) { round(ctx, w / 2 - 46, 26, 92, 20, 10); ctx.fillStyle = '#17131f'; ctx.fill(); }
    ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff4d', '#ffffff00', '#ffffff14', '#ffffff00', '#ffffff2e', '#00000012'); ctx.fillRect(0, 0, w, h);
    if (o.finish === 'holo') foil(ctx, w, h);
    ctx.restore(); ctx.strokeStyle = shade(base, -.22); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    if (pad) for (const [x, wide] of [[.13, 34], [.18, 8], [.78, 46]]) { ctx.save(); round(ctx, 4, 4, all[0] - 8, all[1] - 8, 35); ctx.clip(); ctx.fillStyle = '#ffffff1f'; ctx.beginPath(); const at = all[0] * x; ctx.moveTo(at + 130, 0); ctx.lineTo(at + 130 + wide, 0); ctx.lineTo(at - 130 + wide, all[1]); ctx.lineTo(at - 130, all[1]); ctx.fill(); ctx.restore(); }
  });
}
function rainbow(ctx, w, h, much) {
  ctx.save(); ctx.globalAlpha = much; ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ff9ae2', '#fff0a0', '#9affd6', '#9ad0ff', '#d79aff', '#ff9abc', '#fff0a0', '#9afff0', '#a8b4ff', '#ff9ae2'); ctx.fillRect(0, 0, w, h); ctx.restore();
}
/** A hologram foil: its pattern shows where the light catches it. */
function foil(ctx, w, h) {
  ctx.save(); ctx.globalAlpha = .34; ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.rotate(-.3); ctx.font = show(30); ctx.lineWidth = 1.2;
  for (let y = -40, n = 0; y < h * 1.5; y += 46, n++) for (let x = -h * .4 - n % 2 * 60; x < w; x += 120) { ctx.fillText('CSC', x, y + 9); disc(ctx, x + 82, y, 11); ctx.stroke(); disc(ctx, x + 82, y, 5); ctx.fill(); }
  ctx.restore();
}
/** The cord, from `long` above its clip. */
const cord = (color, long = 460) => { const mid = Math.max(150, long * .2 + 30), more = long - 460; return make(mid * 2, long + 10, (ctx) => {
  ctx.translate(mid - 150, more);
  for (const turn of [-.2, .2]) { ctx.save(); ctx.translate(150, 400); ctx.rotate(turn); ctx.fillStyle = fade(ctx, -21, 0, 21, 0, shade(color, -.3), color, shade(color, .15), color, shade(color, -.25)); ctx.fillRect(-21, -long, 42, long + 10); ctx.save(); ctx.rotate(-Math.PI / 2); ctx.fillStyle = P.inkOn(color); ctx.globalAlpha = .9; for (let at = 230; at < long; at += 440) put(ctx, `${CLUB}   ${CLUB}`, at, 10, show, 32, 420); ctx.restore(); ctx.restore(); }
  const metal = P.METALS.silver; round(ctx, 118, 372, 64, 34, 6); ctx.fillStyle = fade(ctx, 0, 372, 0, 406, ...metal, metal[1]); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = fade(ctx, 134, 0, 166, 0, metal[1], '#fff', metal[1]); round(ctx, 135, 404, 30, 60, 14); ctx.stroke();
}); };

// ---------- pocket things that carry a figure ----------
/** '612h' reads better as hours. */
const spell = ({ value, label }) => { const hours = value.match(/^([\d,.]+)h$/); return hours ? [hours[1], 'HOURS', label] : [value, '', label]; };
const NOTES = [['#e4f0e2', '#1d4a3b'], ['#fbe6ee', '#6d1f4b'], ['#fdf0d2', '#64380f'], ['#e4e9fb', '#262d6e']];
/** A real old banknote with its words cleared, paid out in hours. */
const money = (kit, item, n) => make(640, 272, (ctx, w, h) => {
  const [paper, ink] = NOTES[n % 4], [big, unit, label] = spell(item), k = w / 1400, note = kit.art('note'), x = 699 * k, y = 332 * k, clear = (...box) => fill(ctx, '#f3f3f5', ...box);
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 140 * k, 174 * k, 0, 0, TAU); ctx.clip(); fill(ctx, '#f6f5f2', 0, 0, w, h);
  const wide = 292 * k; ctx.drawImage(redrawn(kit, engraved, 300, 372, '#14181b'), x - wide / 2, y - 176 * k, wide, wide * 1.24); ctx.restore();
  ctx.drawImage(note, 0, 0, w, h); clear(98, 206, 34, 12); clear(546, 192, 18, 16);
  // One ink on tinted paper, like any other country's money.
  ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = .35; fill(ctx, ink, 0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; fill(ctx, paper, 0, 0, w, h); ctx.globalCompositeOperation = 'lighten'; ctx.globalAlpha = .75; fill(ctx, ink, 0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = paper; put(ctx, 'THE BANK OF CHRONIC', w / 2, 24, serif, 14, 180); put(ctx, 'ALREADY SPENT', w / 2, 251, serif, 17, 180);
  ctx.fillStyle = ink; put(ctx, big, 172, unit ? 128 : 136, serif, unit ? 92 : 84, 152); if (unit) put(ctx, unit, 172, 164, serif, 28, 150);
  put(ctx, label, 467, 118, serif, 38, 150); put(ctx, 'this note is legal tender for', 172, 192, P.thin, 11, 150); put(ctx, 'all hours, public and private', 172, 205, P.thin, 11, 150);
  ctx.fillStyle = '#b3262d'; put(ctx, `ZZ 0000${n + 1} AM`, 467, 154, mono, 22, 150); put(ctx, `ZZ 0000${n + 1} AM`, 172, 54, mono, 18, 140);
  crease(ctx, w, h, kit.art, .28, 'hard-light'); ctx.fillStyle = fade(ctx, 196, 0, 236, 0, '#fff0', '#0000001f', '#ffffff59', '#fff0'); ctx.fillRect(196, 0, 40, h);
});
/** The orange card ticket from a railway counter. */
const stub = (kit, item, n) => make(470, 300, (ctx, w, h) => {
  const [big, unit, label] = spell(item), ink = '#3a2c2a', field = (name, value, x, y, wide, size = 25) => { ctx.fillStyle = '#b4532a'; put(ctx, name, x, y, sans, 13.5, wide, 'left'); ctx.fillStyle = ink; put(ctx, value, x, y + size, mono, size, wide, 'left'); };
  round(ctx, 0, 0, w, h, 17); ctx.clip(); fill(ctx, ['#f8e9d3', '#f6ead9', '#f9e6d2'][n % 3], 0, 0, w, h);
  // The pale railway pattern under the print.
  ctx.save(); ctx.globalAlpha = .3; ctx.strokeStyle = '#e59a62'; ctx.lineWidth = 1; for (let k = -30; k < 60; k++) { ctx.beginPath(); ctx.moveTo(k * 13, 44); ctx.lineTo(k * 13 + 90, 150); ctx.lineTo(k * 13, 256); ctx.stroke(); } ctx.restore();
  for (const [y, tall] of [[0, 40], [h - 36, 36]]) { ctx.fillStyle = fade(ctx, 0, y, w, y + tall, '#f0823c', '#ee7429', '#f28c4a'); ctx.fillRect(0, y, w, tall); }
  ctx.fillStyle = '#fff6ea'; put(ctx, 'Last Train Home', 22, 28, sans, 22, 210, 'left'); put(ctx, 'NOT TRANSFERABLE', w - 22, 27, sans, 14, 160, 'right');
  field('Class', 'STD', 22, 62, 60); field('Ticket type', ['ANYTIME', 'NO RETURN', 'OFF-PEAK'][n % 3], 100, 62, 150); field('Adult', 'ONE', 268, 62, 60); field('Sleep', 'NIL', 340, 62, 60); field('Coach', String.fromCharCode(65 + n), 410, 62, 40);
  field('From', 'BED', 22, 118, 150, 28); field('To', ['KITCHEN', 'CHARGER', 'BED'][n % 3], 22, 168, 150, 28); field('Route', 'THE LONG WAY', 22, 218, 170, 23);
  ctx.fillStyle = ink; const s = put(ctx, unit ? `${big}h` : big, w - 24, 206, show, 104, 230, 'right'); void s; put(ctx, label.toUpperCase(), w - 24, 238, mono, 27, 230, 'right');
  ctx.fillStyle = '#fff6ea'; put(ctx, `${String(71094 + n * 3117)}  0${n + 1}:4${n}`, 22, h - 12, mono, 20, 200, 'left'); put(ctx, 'KEEP THIS TICKET', w - 22, h - 13, sans, 13, 160, 'right');
  crease(ctx, w, h, kit.art, .26, 'hard-light'); grain(ctx, w, h, .09);
});
/** A real two-metal coin with a new face struck into it. */
const coin = (kit, item, n) => make(250, 250, (ctx, d) => {
  const r = d / 2, [big, unit, label] = spell(item), core = r * .69; ctx.drawImage(kit.art(n >> 1 & 1 ? 'coin-2' : 'coin'), 0, 0, d, d); ctx.translate(r, r);
  // Brightened, since the pictures were taken indoors.
  ctx.globalCompositeOperation = 'soft-light'; disc(ctx, 0, 0, r - 1); ctx.fillStyle = fade(ctx, -r, -r, r, r, '#fff', '#ffffffb3', '#ffffff40', '#ffffffa6'); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  ctx.save(); disc(ctx, 0, 0, core); ctx.clip();
  if (kit.cat) ctx.drawImage(redrawn(kit, struck, 220, 220), -core * .74, -core * 1.02, core * 1.48, core * 1.48); else { ctx.translate(0, -core * .3); ctx.strokeStyle = '#00000070'; eye(ctx, core * .44, 4); }
  ctx.fillStyle = fade(ctx, 0, core * .05, 0, core * .5, '#8b7d5200', n >> 1 & 1 ? '#a9abb0e6' : '#b79a4be6'); ctx.fillRect(-core, core * .05, core * 2, core); ctx.restore();
  const cut = (draw) => [['#fffbe6d9', 1.7], ['#1d150ce0', 0]].forEach(([color, by]) => { ctx.save(); ctx.translate(by, by); ctx.fillStyle = color; draw(); ctx.restore(); });
  cut(() => { put(ctx, unit ? `${big}h` : big, 0, core * .7, serif, 62, core * 1.5); around(ctx, label.toUpperCase(), r * .79, sans(Math.min(20, 280 / label.length))); around(ctx, 'HEADS OR HEADS', r * .9, sans(13), true); });
});
const chips = [['#ee3f8c', 'Just One More'], ['#a9cf3a', 'Left on Read'], ['#58aee8', 'Blue Light'], ['#f7c52b', 'Low Battery'], ['#a07fe0', 'Purple 3 AM'], ['#f4813a', 'Snooze']];
/** A strip of shades from the hardware shop. The strongest one is the figure. */
const chip = (kit, item, n) => make(206, 372, (ctx, w, h) => {
  const [color, name] = chips[n % 6], [big, unit, label] = spell(item); round(ctx, 0, 0, w, h, 7); ctx.clip(); fill(ctx, '#faf8f3', 0, 0, w, h);
  [[.62, 58], [.36, 58], [0, 146]].reduce((y, [pale, tall], i) => {
    fill(ctx, color, 0, y, w, tall); ctx.fillStyle = `rgba(255,255,255,${pale})`; ctx.fillRect(0, y, w, tall);
    ctx.fillStyle = i < 2 ? '#2a2730b8' : P.inkOn(color); if (i < 2) { put(ctx, ['Barely', 'A Bit'][i], 14, y + tall - 12, P.thin, 17, 110, 'left'); put(ctx, `CSC-${n + 1}0${i + 1}`, w - 12, y + tall - 12, P.thin, 13, 70, 'right'); }
    else { put(ctx, unit ? `${big}h` : big, w / 2, y + 96, show, 88, w - 26); put(ctx, `CSC-${n + 1}03`, w - 12, y + tall - 10, P.thin, 13, 70, 'right'); }
    return y + tall + 5;
  }, 0);
  ctx.fillStyle = INK; put(ctx, label, 14, 304, sans, 25, w - 28, 'left'); ctx.fillStyle = '#5d5966'; put(ctx, name, 14, 327, P.thin, 17, w - 28, 'left'); put(ctx, 'Matt. Two coats a night.', 14, 350, P.thin, 13.5, w - 28, 'left');
  crease(ctx, w, h, kit.art, .16, 'hard-light'); grain(ctx, w, h, .12); ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff3d', '#ffffff00', '#00000014'); ctx.fillRect(0, 0, w, h);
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
const plaster = (kit, color) => make(196, 470, (ctx, w, h) => {
  ctx.beginPath(); for (let x = 0; x <= w; x += 7) ctx.lineTo(x, x / 7 % 2 ? 0 : 5); for (let x = w; x >= 0; x -= 7) ctx.lineTo(x, h - (x / 7 % 2 ? 0 : 5)); ctx.closePath(); ctx.clip(); fill(ctx, '#f4f4f8', 0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-.42); ctx.fillStyle = color; for (let y = -7; y < 8; y++) for (let x = -2; x < 3; x++) { ctx.save(); ctx.translate(x * 142 + y % 2 * 68, y * 54); ctx.transform(1, 0, -.2, 1, 0, 0); put(ctx, 'Sore', 0, 0, show, 34, 90); put(ctx, 'Thumb', 8, 22, show, 34, 90); ctx.restore(); } ctx.restore();
  round(ctx, w * .2, h * .2, w * .6, h * .6, 60); ctx.fillStyle = '#e8c7b82e'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#5a5a7826'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffffb8'; ctx.stroke(); crease(ctx, w, h, kit.art, .26, 'hard-light');
});
function till(kit) {
  const rows = (kit.apps.length ? kit.apps.map((a) => [a.name, a.time]) : kit.items.map((i) => [i.label, i.value])).slice(0, 3);
  return make(420, 400 + rows.length * 38, (ctx, w, h) => {
    sheet(ctx, w, h, 6, 9); fill(ctx, '#f6f6fa', 0, 0, w, h); crease(ctx, w, h, kit.art, .42, 'hard-light'); ctx.fillStyle = '#4c4a58'; ctx.save(); ctx.translate(4, 0); ctx.rotate(-.008);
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
const SIZE = { note: .56, ticket: .7, coin: .95, chip: .74 };
/** Where everything goes for each way the card can sit. The first two figures slide under the card. `long` is for six notes or six tickets. */
const PLACES = {
  wide: { cards: [[540, 862, 0]], plaster: [500, 440, 5, .9], left: [236, 1392, -7, .92], middle: [566, 1384, 2, .96],
    mix: [[806, 402, 10, .96], [228, 420, -8, .92], [884, 1262, 14, 1], [900, 1560, 6, .9], [398, 1700, -10, .9], [668, 1690, -7, .86]],
    long: [[806, 410, 8], [240, 414, -8], [872, 1286, 9], [880, 1496, -6], [250, 1736, -6], [664, 1754, 5]] },
  tall: { cards: [[356, 802, -2]], plaster: [780, 1130, 8, .9], left: [226, 1580, -7, .9], middle: [560, 1570, 2, .9],
    mix: [[882, 372, 7, .6], [896, 590, -6, .74], [896, 838, 14, .95], [906, 1108, 6, .92], [850, 1390, -10, .9], [866, 1660, -7, .86]] },
  both: { cards: [[514, 600, -2], [566, 1140, 3]], plaster: [880, 420, 8], left: [540, 1600, -4, .9], middle: [940, 1560, 2, .9],
    mix: [[262, 1580, -6, .8], [796, 1580, 5, .84], [150, 1786, 14, .82], [396, 1790, 6, .74], [650, 1786, -10, .82], [900, 1790, -7, .74]],
    long: [[190, 1578, -5], [544, 1592, 4], [890, 1574, -4], [194, 1782, 5], [548, 1796, -5], [892, 1778, 4]] },
};

const ground = (start) => pick('Background', { scan: 'White scanner', ...BACKS }, start), backing = (ctx, kit, o) => { if (o.back === 'scan') scanner(ctx); else spread(ctx, kit, o.back); };
const FINISH = pick('Plastic', { clear: 'Clear', holo: 'Holographic', none: 'None' }), STAMP = paint('Stamp', 'green red blue purple hot black'), PEN = { ...paint('Pen', 'navy black red green purple'), when: (o) => !dark(o) };

/** Just the card on its cord. */
export const hang = {
  name: 'Hanging ID', lettering: 'cutout', words: 'none',
  options: { back: ground('sky'), card: { ...CARD, start: 'pink' }, cord: paint('Cord', 'hot blue purple green red orange black'), finish: FINISH, stamp: STAMP, pen: PEN },
  backing,
  build(kit, o, seed) {
    const b = board(kit, seed), s = kit.h < 1200 ? 1.2 : 1.36, y = 1060, turn = seed ? (b.roll() - .5) * 9 : -2, x = 540 + (seed ? (b.roll() - .5) * 90 : 0);
    b.layers.push({ id: 'card', label: 'ID card', part: card(kit, o, FRONT.tall), x, y, r: turn, s });
    // It hangs from the hole at the top of the card, wherever the tilt has put it.
    const on = b.layers[0], a = turn * Math.PI / 180, up = 428 * s;
    b.layers.push({ id: 'cord', label: 'Neck cord', part: cord(C[o.cord], 760), x: x + Math.sin(a) * up, y: y - Math.cos(a) * up - 348 * s, r: 0, s, on });
    b.words(540, 1790, { most: 16, size: 82, r: -1, wide: 1000 });
    return b.layers;
  },
};

export const id = {
  name: 'ID card', lettering: 'cutout', words: 'amount',
  options: {
    back: ground('scan'), card: CARD, shape: pick('Card shape', { wide: 'Sideways', tall: 'Upright on a cord', both: 'Front and back' }), finish: FINISH,
    stamp: STAMP, pen: PEN, pocket: pick('Also in the pocket', { mix: 'A bit of everything', receipt: 'Receipt', swatch: 'Ink swatches', photos: 'Photo strip', none: 'Nothing' }), print: { ...paint('Printed bits', 'red hot blue green purple orange'), when: (o) => o.shape === 'tall' || !['receipt', 'none'].includes(o.pocket) },
    stats: pick('Stats as', { mix: 'A mix', note: 'Play money', ticket: 'Train tickets', coin: 'Coins', chip: 'Paint cards' }),
  },
  backing,
  build(kit, o, seed) {
    const b = board(kit, seed), at = PLACES[o.shape], has = (...names) => names.includes(o.pocket), loose = o.shape !== 'both' && o.pocket === 'mix', spots = (['note', 'ticket'].includes(o.stats) && at.long) || at.mix, color = C[o.print];
    // With little to show underneath, the card sits nearer the middle.
    const sink = o.shape === 'wide' && kit.stats.length < 3 ? 150 : 0, place = (id, label, part, [x, y, ...rest]) => b.add(id, label, part, x, y + sink, ...rest);
    const figure = (item, n) => { const [x, y, r, s] = spots[n], as = o.stats === 'mix' ? MIX[n] : o.stats; place(`stat-${item.label}`, `${item.value} ${item.label}`, SHAPES[as](kit, item, n), [x, y, r, as === o.stats ? SIZE[as] : s]); };
    const items = mixOf(seed, kit.stats);
    place('plaster', 'Plaster', has('mix', 'swatch', 'photos') && plaster(kit, color === C.red ? C.blue : color), at.plaster);
    place('receipt', 'Receipt', (loose || has('receipt')) && till(kit), at.left); place('strip', 'Photo strip', has('photos') && P.strip(kit, { shots: 2, from: 1, w: 270 }), at.left);
    place('swatches', 'Ink swatches', (loose || has('swatch')) && swatches(kit, o.print), at.middle);
    items.slice(0, 2).forEach(figure);
    // Shuffle only nudges the card, so it never slides over the figures above it or off its cord.
    const nudge = (much) => (seed ? (b.roll() - .5) * much : 0), steady = (id, label, part, x, y, r, on) => { b.layers.push({ id, label, part, x: x + nudge(24), y: y + sink + nudge(24), r: r + nudge(4), s: 1, on }); return b.layers.at(-1); };
    if (at.cards[1]) steady('card-back', 'Back of the card', card(kit, o, BACK), ...at.cards[1]);
    const front = steady('card', 'ID card', card(kit, o, FRONT[o.shape] ?? FRONT.wide), ...at.cards[0]);
    if (o.shape === 'tall') steady('cord', 'Neck cord', cord(color), 341, 176, 0, front);
    items.slice(2).forEach((item, n) => figure(item, n + 2));
    b.words(540, 122, { ...(kit.words.length > 32 ? { most: 22, size: 62 } : { most: 16, size: 82 }), r: -1, wide: 1000 });
    return b.layers;
  },
};
