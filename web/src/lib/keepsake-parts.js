// The pieces a keepsake board is made of. Each function draws one piece on its own canvas, so it can be moved around.
import { canvas, develop } from './keepsake.js';
import { short } from './fit-name.js';
import { pillowSpec } from './pillow.js';

const INK = '#251b4b', K = 1.4;
export const sans = (s) => `700 ${s}px 'DM Sans'`, thin = (s) => `400 ${s}px 'DM Sans'`, mono = (s) => `${s}px 'Share Tech Mono'`;
export const show = (s) => `${s}px Pixelta`, hand = (s) => `${s}px Marker`;
export const serif = (s) => `${s}px 'DM Serif Display'`;
export const FONTS = [show(40), sans(40), thin(40), mono(40), hand(40), serif(40), '40px ChronicTypewriter14'];
const TAU = Math.PI * 2;

/** The same shuffle every time for the same number, so a board stays put until someone asks for another. */
export function dice(seed) {
  let n = seed * 7919 + 1;
  return () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}

export function make(w, h, draw) {
  const img = canvas(w * K, h * K), ctx = img.getContext('2d');
  ctx.scale(K, K); ctx.lineJoin = ctx.lineCap = 'round';
  draw(ctx, w, h);
  return { img, w, h };
}
export const cutout = (img, w) => ({ img, w, h: w * img.height / img.width });

/** Writes one line, shrunk to fit `wide`, and returns the size it used. */
export function put(ctx, text, x, y, font, size, wide, align = 'center') {
  ctx.textAlign = align; ctx.font = font(size);
  const s = Math.min(size, size * wide / ctx.measureText(text).width);
  ctx.font = font(s); ctx.fillText(text, x, y);
  return s;
}
export const fill = (ctx, color, ...box) => { ctx.fillStyle = color; ctx.fillRect(...box); };
export const round = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
export const disc = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
export const fade = (ctx, x0, y0, x1, y1, ...stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Lighter above zero, darker below. */
export const shade = (hex, t) => `rgb(${rgb(hex).map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t)).join()})`;
/** The same colour, washed out. */
export const lift = (hex) => shade(hex, .58);
export const inkOn = (hex) => { const [r, g, b] = rgb(hex); return r * .3 + g * .59 + b * .11 > 150 ? INK : '#fff'; };

/** Creases, borrowed from crumpled foil. */
export function crease(ctx, w, h, art, strength = .2, mode = 'multiply') {
  ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = strength;
  const img = art('crease'), k = Math.min(1, img.height / img.width / (h / w)), tall = img.width * k * h / w;
  ctx.drawImage(img, 0, (img.height - tall) * .4, img.width * k, tall, 0, 0, w, h);
  ctx.restore();
}
let tooth;
/** The fine tooth of paper and cheap print. `atop` keeps it inside what is already drawn. */
export function grain(ctx, w, h, much = .1, atop = false) {
  if (!tooth) {
    const roll = dice(4), c = (tooth = canvas(256, 256)).getContext('2d'), image = c.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) { const v = roll() > .5 ? 255 : 0; image.data.set([v, v, v, roll() * roll() * 255], i); }
    c.putImageData(image, 0, 0);
  }
  ctx.save(); if (atop) ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = much; ctx.fillStyle = ctx.createPattern(tooth, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
}
/** Letters round a circle, over the top of it or along the bottom. */
export function around(ctx, text, r, font, under) {
  ctx.save(); ctx.font = font; ctx.textAlign = 'center'; const turn = under ? -1 : 1; let a = -turn * ctx.measureText(text).width / r / 2;
  for (const c of text) { const step = ctx.measureText(c).width / r; a += turn * step / 2; ctx.save(); ctx.rotate(a); ctx.translate(0, under ? r : -r); ctx.fillText(c, 0, 0); ctx.restore(); a += turn * step / 2; }
  ctx.restore();
}
export function bars(ctx, x, y, w, h, seed = 1, color = '#1b1720') {
  const roll = dice(seed); ctx.fillStyle = color;
  for (let at = x; at < x + w;) { const bar = 1.5 + roll() * 4.5; ctx.fillRect(at, y, Math.min(bar, x + w - at), h); at += bar + 1.5 + roll() * 4; }
}

/** Repaints a cut-out in another colour and keeps its light and shade. Grey metal and stitching stay as they are. */
export function dye(img, color, { all = false, mid = 175 } = {}) {
  const out = canvas(img.width, img.height), ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  if (!color) return out;
  const image = ctx.getImageData(0, 0, out.width, out.height), d = image.data, [r, g, b] = rgb(color);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const top = Math.max(d[i], d[i + 1], d[i + 2]), low = Math.min(d[i], d[i + 1], d[i + 2]), thread = d[i] > d[i + 2] + 22;
    const much = all ? (thread ? 0 : 1) : Math.min(1, Math.max(0, ((top - low) / (top || 1) - .16) * 5));
    const light = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / mid, shine = Math.max(0, light - 1);
    [r, g, b].forEach((c, k) => { const to = c * Math.min(1, light) + (255 - c) * Math.min(1, shine * 1.5); d[i + k] += (to - d[i + k]) * much; });
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

/** A die-cut sticker: the picture with an even border round it. */
export function dieCut(img, w, border = 10, color = '#fff') {
  const h = w * img.height / img.width, b = border;
  const flat = canvas(w * K, h * K), f = flat.getContext('2d');
  f.drawImage(img, 0, 0, flat.width, flat.height); f.globalCompositeOperation = 'source-in'; fill(f, color, 0, 0, flat.width, flat.height);
  return make(w + b * 2, h + b * 2, (ctx) => {
    for (let a = 0; a < 28; a++) ctx.drawImage(flat, b + Math.cos(a / 28 * TAU) * b, b + Math.sin(a / 28 * TAU) * b, w, h);
    ctx.drawImage(img, b, b, w, h);
  });
}

// ---------- photos ----------
const booths = ['#f7b5cf', '#bcd0ff', '#ffe08a', '#bfe9d0'];
/** One picture, cropped to size with its filter on. Until there is a photo, the cat sits for the portrait. Answers with the person alone too, when `lift` asks for them. */
export function shoot({ photo, mask, crop = {}, cat, scale = K, lift }, n, w, h, { look = 'none', tint, flash } = {}) {
  const out = canvas(w * scale, h * scale), ctx = out.getContext('2d', { willReadFrequently: true });
  let place, who = mask;
  if (photo) {
    const s = Math.max(out.width / photo.width, out.height / photo.height) * (crop.zoom ?? 1), pw = photo.width * s, ph = photo.height * s;
    place = [(out.width - pw) * (crop.x ?? .5), (out.height - ph) * (crop.y ?? .35), pw, ph];
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(photo, ...place);
  } else {
    ctx.fillStyle = fade(ctx, 0, 0, 0, out.height, booths[n % 4], shade(booths[n % 4], -.18)); ctx.fillRect(0, 0, out.width, out.height);
    const tall = Math.min(1.45, Math.max(1, h / w * .95)), s = Math.min(out.width * .95 * tall / cat.width, out.height * .95 / cat.height) * (lift ? .78 : [1, 1.5, 1.2, 1.8][n % 4]);
    const sit = (c) => { c.save(); c.translate(out.width * [.5, .46, .56, .5][n % 4], out.height * 1.04); c.rotate([0, .09, -.11, 0][n % 4]); c.drawImage(cat, -cat.width * s / 2, [-1, -1, -1, -.92][n % 4] * cat.height * s * [1, .84, .95, .8][n % 4], cat.width * s, cat.height * s); c.restore(); };
    sit(ctx); who = canvas(out.width, out.height); sit(who.getContext('2d')); place = [0, 0, out.width, out.height];
  }
  let sheet;
  if (who && (lift || (look === 'digicam' && flash))) { sheet = canvas(out.width, out.height); const c = sheet.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(who, ...place); }
  develop(ctx, look, { tint, flash, mask: sheet });
  if (!lift) return out;
  if (sheet) { const c = sheet.getContext('2d'); c.globalCompositeOperation = 'source-in'; c.drawImage(out, 0, 0); }
  return { full: out, cut: sheet };
}

export const strip = (kit, { shots = 3, w = 250, from = 0, paper = '#fbfafc' } = {}) => {
  const each = (w - 36) * 1.02, tall = 22 + shots * (each + 14) + 34;
  return make(w, tall, (ctx) => {
    fill(ctx, paper, 0, 0, w, tall);
    for (let i = 0; i < shots; i++) ctx.drawImage(kit.photo(from + i, w - 36, each), 18, 20 + i * (each + 14), w - 36, each);
    ctx.fillStyle = inkOn(paper); put(ctx, kit.name, w / 2, tall - 16, mono, 24, w - 40);
    ctx.fillStyle = fade(ctx, 0, 0, w, tall, '#ffffff33', '#ffffff00', '#ffffff22'); ctx.fillRect(0, 0, w, tall);
  });
};
export const polaroid = (kit, n, caption, w = 330) => make(w, w * 1.18, (ctx, _, h) => {
  fill(ctx, '#fdfcf8', 0, 0, w, h);
  const p = w - 44; ctx.drawImage(kit.photo(n, p, p), 22, 22, p, p);
  ctx.strokeStyle = '#0000001f'; ctx.lineWidth = 1.5; ctx.strokeRect(22, 22, p, p);
  ctx.fillStyle = INK; put(ctx, caption, w / 2, h - 17, hand, 42, p);
});

// ---------- paper ----------
/** A till receipt. Rows are [name, amount]. */
export const receipt = (kit, { title, rows, w = 380, art }) => {
  const step = 40, h = 268 + rows.length * step + 236;
  return make(w, h, (ctx) => {
    ctx.beginPath(); ctx.moveTo(0, 8);
    for (let x = 0; x <= w; x += 12) ctx.lineTo(x, x / 12 % 2 ? 0 : 8);
    ctx.lineTo(w, h - 8); for (let x = w; x >= 0; x -= 12) ctx.lineTo(x, x / 12 % 2 ? h : h - 8);
    ctx.closePath(); ctx.clip(); fill(ctx, '#f7f6fa', 0, 0, w, h); crease(ctx, w, h, art);
    ctx.fillStyle = '#1b1720';
    put(ctx, title.toUpperCase(), w / 2, 78, sans, 44, w - 60); put(ctx, kit.period, w / 2, 112, mono, 21, w - 60);
    put(ctx, `ORDER #0001 FOR ${kit.name.toUpperCase()}`, 26, 162, mono, 22, w - 52, 'left');
    const rule = (y) => { ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1720'; ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(w - 24, y); ctx.stroke(); ctx.setLineDash([]); };
    rule(180); put(ctx, 'ITEM', 26, 208, mono, 21, 100, 'left'); put(ctx, 'AMT', w - 26, 208, mono, 21, 80, 'right'); rule(220);
    rows.forEach(([name, amount], i) => {
      const y = 254 + i * step; ctx.font = mono(25); const right = ctx.measureText(amount).width;
      put(ctx, amount, w - 26, y, mono, 25, 200, 'right'); put(ctx, name.toUpperCase(), 26, y, mono, 25, w - 72 - right, 'left');
    });
    const y = 238 + rows.length * step; rule(y);
    put(ctx, 'TOTAL', 26, y + 40, sans, 31, 130, 'left'); put(ctx, kit.amount.toUpperCase(), w - 26, y + 40, sans, 31, w - 190, 'right'); rule(y + 58);
    put(ctx, `CARDHOLDER: THE ${kit.type.toUpperCase()}`, 26, y + 92, mono, 21, w - 52, 'left');
    bars(ctx, 52, y + 112, w - 104, 70, 5); put(ctx, 'THANK YOU FOR SCROLLING', w / 2, y + 212, mono, 20, w - 60);
  });
};
export const guestCheck = (kit, items, w = 350) => {
  const h = 260 + Math.max(4, items.length) * 58;
  return make(w, h, (ctx) => {
    fill(ctx, '#f4f8fb', 0, 0, w, h); crease(ctx, w, h, kit.art, .1); ctx.strokeStyle = ctx.fillStyle = '#3f6fae'; ctx.lineWidth = 2;
    put(ctx, 'Guest Check', w / 2, 72, show, 66, w - 40);
    ctx.strokeRect(20, 98, w - 40, 62); for (const x of [.34, .62]) { ctx.beginPath(); ctx.moveTo(w * x, 98); ctx.lineTo(w * x, 160); ctx.stroke(); }
    put(ctx, 'GUEST', 28, 116, sans, 14, 90, 'left'); put(ctx, 'TABLE', w * .34 + 8, 116, sans, 14, 80, 'left'); put(ctx, 'SERVER', w * .62 + 8, 116, sans, 14, 90, 'left');
    ctx.fillStyle = '#c43b46'; put(ctx, '24/7', w * .48, 150, mono, 28, 80);
    ctx.fillStyle = '#26315c'; put(ctx, short(kit.name.split(' ')[0], 12), w * .18 + 4, 150, hand, 30, w * .26); put(ctx, 'my phone', w * .8, 150, hand, 28, w * .3);
    for (let i = 0; i < Math.max(4, items.length); i++) {
      const y = 212 + i * 58; ctx.strokeStyle = '#7fa3d0'; ctx.beginPath(); ctx.moveTo(20, y + 12); ctx.lineTo(w - 20, y + 12); ctx.stroke();
      if (items[i]) { ctx.fillStyle = '#26315c'; ctx.font = hand(40); const right = ctx.measureText(items[i].value).width; put(ctx, items[i].value, w - 28, y, hand, 40, w * .5, 'right'); put(ctx, items[i].label, 30, y, hand, 38, w - 76 - Math.min(right, w * .5), 'left'); }
    }
  });
};
/** Card stock torn off a roll: tiny teeth on the short ends, soft corners from being carried about. */
const torn = (ctx, w, h, step = 9, deep = 3.2) => { ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(w - 4, 0); for (let y = 0; y < h; y += step) { ctx.lineTo(w, y + step * .2); ctx.quadraticCurveTo(w - deep * 1.8, y + step / 2, w, Math.min(h, y + step * .8)); } ctx.lineTo(w - 4, h); ctx.lineTo(4, h); for (let y = h; y > 0; y -= step) { ctx.lineTo(0, y - step * .2); ctx.quadraticCurveTo(deep * 1.8, y - step / 2, 0, Math.max(0, y - step * .8)); } ctx.closePath(); };
/** What handling does to a piece of card: creases, fluff, one soft fold and darker edges. */
export function worn(ctx, w, h, art, fold = .32) {
  crease(ctx, w, h, art, .22); grain(ctx, w, h, .11, true);
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = fade(ctx, w * fold - 9, 0, w * fold + 9, 0, '#0000', '#00000021', '#ffffff85', '#0000'); ctx.fillRect(w * fold - 9, 0, 18, h);
  ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff2e', '#ffffff00', '#ffffff14', '#2b160f21'); ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#3a221433'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, w, h); ctx.restore();
}
/** Printed fast and a little out of line, so a pale edge shows beside the ink. */
const press = (ctx, ink, draw) => { ctx.save(); ctx.fillStyle = ctx.strokeStyle = '#ffffff80'; ctx.translate(1.4, 1.2); draw(); ctx.restore(); ctx.fillStyle = ctx.strokeStyle = ink; ctx.globalAlpha = .92; draw(); ctx.globalAlpha = 1; };
const serial = (text) => String([...text].reduce((n, c) => n * 31 + c.codePointAt(0), 7) % 9e5 + 1e5);
/** One off a roll of tickets, with a figure on it. */
export const ticket = (kit, item, color = '#e8b21c', w = 350, h = 168) => make(w, h, (ctx) => {
  torn(ctx, w, h); ctx.clip(); fill(ctx, color, 0, 0, w, h);
  const ink = inkOn(color) === '#fff' ? '#fff' : '#3a1420', no = serial(item.label + item.value), side = h * .27;
  press(ctx, ink, () => {
    ctx.lineWidth = 3.4; ctx.strokeRect(side, 13, w - side * 2, h - 26); ctx.lineWidth = 1.3; ctx.strokeRect(side + 6, 19, w - side * 2 - 12, h - 38);
    put(ctx, 'ADMIT ONE', w / 2, h * .26, sans, h * .1, w - side * 2 - 40);
    put(ctx, item.value, w / 2, h * .64, serif, h * .44, w - side * 2 - 30); put(ctx, item.label.toUpperCase(), w / 2, h * .81, sans, h * .115, w - side * 2 - 26);
  });
  for (const [x, a] of [[side * .62, -1], [w - side * .62, 1]]) { ctx.save(); ctx.translate(x, h / 2); ctx.rotate(a * Math.PI / 2); ctx.fillStyle = inkOn(color) === '#fff' ? '#ffe9b0' : '#c21f2c'; put(ctx, no, 0, h * .05, mono, h * .19, h - 24); ctx.restore(); }
  worn(ctx, w, h, kit.art, .7);
});
/** An airline pass, upright, with its figure at the top, where a pocket won't hide it. */
export const pass = (kit, item, color = '#f1df7a', w = 200, h = 470) => make(w, h, (ctx) => {
  round(ctx, 0, 0, w, h, 9); ctx.clip(); fill(ctx, '#fbf9f2', 0, 0, w, h);
  fill(ctx, color, 0, 0, w, 50); fill(ctx, color, 0, h - 26, w, 26); ctx.globalAlpha = .22; for (let y = 58; y < h - 26; y += 5) fill(ctx, color, 0, y, w, 1.4); ctx.globalAlpha = 1;
  ctx.fillStyle = inkOn(color); put(ctx, 'BOARDING PASS', w / 2, 33, sans, 20, w - 30); ctx.fillStyle = '#2a2630';
  put(ctx, item.value, w / 2, 132, serif, 82, w - 26); put(ctx, item.label.toUpperCase(), w / 2, 166, sans, 21, w - 26);
  ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = '#2a263080'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(w, 190); ctx.stroke(); ctx.restore();
  [['FROM', 'BED'], ['TO', 'PHONE'], ['GATE', '4B'], ['SEAT', 'SAME']].forEach(([a, b], i) => { const x = 18 + i % 2 * 88, y = 216 + (i >> 1) * 50; ctx.fillStyle = '#77717e'; put(ctx, a, x, y, sans, 13, 80, 'left'); ctx.fillStyle = '#2a2630'; put(ctx, b, x, y + 24, mono, 25, 82, 'left'); });
  bars(ctx, 20, 318, w - 40, h - 366, 9, '#1b1720'); worn(ctx, w, h, kit.art, .52);
});

// ---------- small things that carry a figure ----------
/** What makes a printed disc look like a button badge: a rim that rolls away, a soft window of light and a hard glint. */
function tin(ctx, r) {
  const rim = ctx.createRadialGradient(0, 0, r * .8, 0, 0, r); [[0, '#0000'], [.45, '#1a0a1e2b'], [.68, '#ffffff4a'], [.8, '#1a0a1e4d'], [1, '#1a0a1eb8']].forEach((s) => rim.addColorStop(...s)); ctx.fillStyle = rim; disc(ctx, 0, 0, r); ctx.fill();
  const glow = ctx.createRadialGradient(-r * .34, -r * .46, 0, -r * .34, -r * .46, r * 1.05); [[0, '#ffffff8f'], [.35, '#ffffff3d'], [1, '#ffffff00']].forEach((s) => glow.addColorStop(...s)); ctx.fillStyle = glow; disc(ctx, 0, 0, r); ctx.fill();
  const low = ctx.createRadialGradient(-r * .2, -r * .25, r * .5, 0, 0, r * 1.05); low.addColorStop(0, '#1a0a1e00'); low.addColorStop(1, '#1a0a1e52'); ctx.fillStyle = low; disc(ctx, 0, 0, r); ctx.fill();
  ctx.save(); ctx.lineCap = 'round'; for (const [a, b, s, wide, c] of [[3.75, 4.5, .87, .045, '#ffffffd9'], [3.6, 4.66, .85, .1, '#ffffff47'], [.75, 1.25, .89, .035, '#ffffff66']]) { ctx.strokeStyle = c; ctx.lineWidth = r * wide; ctx.beginPath(); ctx.arc(0, 0, r * s, a, b); ctx.stroke(); } ctx.restore();
}
/** A button badge. `n` picks one of the ways these used to be printed. */
export const badge = (item, color, d = 178, n = 0) => make(d, d, (ctx) => {
  const r = d / 2, kind = n % 5, pale = '#fbf6e9', ink = inkOn(color) === INK ? '#1d1626' : pale, bold = inkOn(color) === INK ? shade(color, -.45) : color, words = item.label.toUpperCase();
  ctx.translate(r, r); ctx.save(); disc(ctx, 0, 0, r - 1); ctx.clip(); fill(ctx, kind === 1 || kind === 3 ? pale : color, -r, -r, d, d);
  const arc = (text, at, size, under) => { ctx.font = sans(size); const s = Math.min(size, size * at * 2.7 / ctx.measureText(text).width); around(ctx, text, at - (under ? -s * .34 : s * .36), sans(s), under); };
  if (kind === 0) { ctx.fillStyle = ctx.strokeStyle = ink; arc(words, r * .82, d * .125); put(ctx, item.value, 0, r * .26, serif, d * .4, d * .74); ctx.lineWidth = d * .014; ctx.beginPath(); ctx.moveTo(-r * .42, r * .46); ctx.lineTo(r * .42, r * .46); ctx.stroke(); disc(ctx, 0, r * .64, d * .026); ctx.fill(); }
  else if (kind === 1) { ctx.lineWidth = r * .32; ctx.strokeStyle = color; disc(ctx, 0, 0, r * .84); ctx.stroke(); ctx.fillStyle = ink; arc(words, r * .9, d * .1); arc(words, r * .77, d * .1, true); ctx.fillStyle = bold; put(ctx, item.value, 0, r * .2, show, d * .42, d * .58); }
  else if (kind === 2) { ctx.save(); ctx.rotate(-.09); fill(ctx, pale, -r * 1.2, -r * .4, d * 1.2, r * .78); ctx.fillStyle = '#1d1626'; put(ctx, item.value, 0, r * .25, sans, d * .33, d * .8); ctx.restore(); ctx.fillStyle = ink; arc(words, r * .84, d * .12); disc(ctx, 0, r * .66, d * .045); ctx.fill(); }
  else if (kind === 3) { ctx.fillStyle = bold; put(ctx, item.value, 0, r * .12, serif, d * .44, d * .78); ctx.fillStyle = '#1d1626'; put(ctx, item.label, 0, r * .46, hand, d * .19, d * .68); ctx.strokeStyle = bold; ctx.lineWidth = d * .022; disc(ctx, 0, 0, r * .85); ctx.stroke(); }
  else { for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * TAU / 12, (i + .5) * TAU / 12); ctx.fillStyle = shade(color, .3); ctx.fill(); } disc(ctx, 0, 0, r * .66); ctx.fillStyle = pale; ctx.fill(); ctx.fillStyle = bold; put(ctx, item.value, 0, r * .16, show, d * .36, d * .56); ctx.fillStyle = '#1d1626'; put(ctx, item.label, 0, r * .38, sans, d * .085, d * .5); }
  ctx.translate(-r, -r); grain(ctx, d, d, .09); ctx.translate(r, r); ctx.restore(); tin(ctx, r - 1);
});
export const nameTag = (text, color = '#cf2f35', w = 300) => make(w, w * .62, (ctx, _, h) => {
  round(ctx, 0, 0, w, h, 14); ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = inkOn(color); put(ctx, 'HELLO, I’M', w / 2, h * .25, sans, h * .2, w - 30);
  fill(ctx, '#fffdf8', 0, h * .34, w, h * .52); ctx.fillStyle = '#201a35'; put(ctx, text, w / 2, h * .72, hand, h * .42, w - 34);
  ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff38', '#ffffff00', '#ffffff1f', '#00000012'); round(ctx, 0, 0, w, h, 14); ctx.fill(); grain(ctx, w, h, .08, true);
});
/** A little enamel charm on a jump ring. */
export const charm = (item, color, metal, d = 176) => make(d, d + 34, (ctx) => {
  const r = d / 2; ctx.lineWidth = 7; ctx.strokeStyle = metal[1]; disc(ctx, r, 17, 13); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = metal[0]; ctx.stroke();
  ctx.translate(0, 34); disc(ctx, r, r, r - 2); ctx.fillStyle = metalFill(ctx, metal, d, d); ctx.fill(); disc(ctx, r, r, r - 13); ctx.fillStyle = enamelFill(ctx, color, d, d); ctx.fill();
  ctx.fillStyle = inkOn(color); put(ctx, item.value, r, r * 1.15, show, d * .38, d * .7); put(ctx, item.label, r, r * 1.42, sans, d * .115, d * .62);
});
export const burst = (item, color = '#fff02a', w = 330, points = 20) => make(w, w, (ctx) => {
  const r = w / 2; ctx.beginPath(); for (let i = 0; i < points * 2; i++) { const a = i / points * Math.PI, s = i % 2 ? r * .74 : r - 2; ctx.lineTo(r + Math.cos(a) * s, r + Math.sin(a) * s); } ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.translate(r, r); ctx.rotate(-.13); ctx.fillStyle = inkOn(color) === INK ? '#17131f' : '#fff'; put(ctx, item.value, 0, r * .2, show, w * .36, w * .64); put(ctx, item.label.toUpperCase(), 0, r * .42, sans, w * .075, w * .5);
});
export const reduced = (item, w = 300) => make(w, w * .62, (ctx, _, h) => {
  round(ctx, 0, 0, w, h, 8); ctx.fillStyle = '#ffe81c'; ctx.fill(); ctx.fillStyle = '#17131f'; put(ctx, 'NOT REDUCED', w / 2, h * .22, sans, h * .19, w - 30);
  fill(ctx, '#fff', 14, h * .3, w - 28, h * .3); bars(ctx, 28, h * .33, w - 56, h * .24, 3); ctx.fillStyle = '#17131f'; put(ctx, `${item.value} ${item.label}`, w / 2, h * .85, sans, h * .22, w - 30);
});
const roundel = (item, color, w = 210) => make(w, w, (ctx) => {
  const r = w / 2; disc(ctx, r, r, r - 1); ctx.fillStyle = '#f6efdc'; ctx.fill(); ctx.translate(r, r); ctx.rotate(-.12); ctx.fillStyle = color;
  put(ctx, 'SPECIAL', 0, -r * .5, sans, w * .1, w * .6); put(ctx, item.value, 0, r * .22, show, w * .36, w * .82); put(ctx, item.label, 0, r * .52, sans, w * .1, w * .66);
});
/** The label off the edge of a shop shelf. */
export const priceTag = (text, name = '', w = 196) => make(w, 96, (ctx) => {
  round(ctx, 0, 0, w, 96, 5); ctx.clip(); fill(ctx, '#fdfcf6', 0, 0, w, 96); fill(ctx, '#ffd400', 0, 0, w, 27); fill(ctx, '#d8232a', 0, 27, w, 3);
  ctx.fillStyle = '#1b1720'; put(ctx, name.toUpperCase(), 9, 20, sans, 17, w - 74, 'left'); put(ctx, 'PER YEAR', w - 8, 19, sans, 11, 58, 'right');
  put(ctx, text, w - 10, 73, sans, 43, w - 74, 'right'); bars(ctx, 9, 42, 46, 30, text.length + name.length); put(ctx, `0${text.length} 73194`, 9, 86, mono, 13, 60, 'left'); put(ctx, 'no refunds', w - 10, 88, thin, 12, 80, 'right');
  grain(ctx, w, 96, .07); ctx.fillStyle = fade(ctx, 0, 0, w, 96, '#ffffff66', '#ffffff00', '#ffffff40', '#00000014'); ctx.fillRect(0, 0, w, 96); ctx.strokeStyle = '#00000026'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, 96);
});
const inkedOn = (part) => { const c = part.img.getContext('2d'); grain(c, part.w, part.h, .1, true); c.globalCompositeOperation = 'source-atop'; c.fillStyle = fade(c, 0, 0, part.w, part.h, '#ffffff4d', '#ffffff00', '#ffffff2b', '#00000024'); c.fillRect(0, 0, part.w, part.h); return part; };
export const sticker = (item, n) => inkedOn([() => burst(item, '#fff02a'), () => roundel(item, '#b3282d'), () => reduced(item), () => burst(item, '#ff5a3c', 280, 14), () => roundel(item, '#1d6b3c')][n % 5]());
/** A white word bead, long enough for a whole stat. */
export const wordBead = (item, dark) => {
  const text = `${item.value} ${item.label}`, w = Math.min(330, 62 + text.length * 14.5);
  return make(w, 62, (ctx) => {
    round(ctx, 0, 0, w, 62, 16); ctx.fillStyle = dark ? fade(ctx, 0, 0, 0, 62, '#4a4458', '#1a1622', '#0b0910') : fade(ctx, 0, 0, 0, 62, '#fff', '#f6f3ef', '#cfc8c4'); ctx.fill();
    for (const x of [7, w - 7]) { ctx.beginPath(); ctx.ellipse(x, 31, 4, 10, 0, 0, TAU); ctx.fillStyle = '#00000059'; ctx.fill(); }
    ctx.fillStyle = dark ? '#fff' : '#17131f'; put(ctx, text, w / 2, 41, sans, 29, w - 40);
  });
};

/** The front of a phone, with their picture as the wallpaper. */
export const phone = (kit, color = '#f7c9d4', w = 330) => make(w, w * 2.04, (ctx, _, h) => {
  round(ctx, 0, 0, w, h, 54); ctx.fillStyle = fade(ctx, 0, 0, w, 0, shade(color, -.15), shade(color, .45), color, shade(color, -.25)); ctx.fill();
  round(ctx, 8, 8, w - 16, h - 16, 47); ctx.fillStyle = '#0d0b12'; ctx.fill(); ctx.save(); round(ctx, 17, 17, w - 34, h - 34, 39); ctx.clip();
  ctx.drawImage(kit.photo(0, w - 34, h - 34), 17, 17, w - 34, h - 34); ctx.fillStyle = fade(ctx, 0, 0, 0, h, '#0d0b1fb8', '#0d0b1f3d', '#0d0b1f00', '#0d0b1f8c'); ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff'; put(ctx, kit.line, w / 2, h * .155, sans, 24, w - 70); put(ctx, kit.amount, w / 2, h * .275, show, 104, w - 60);
  kit.stats.slice(0, 2).forEach((item, i) => { const y = h * .7 + i * 82; ctx.fillStyle = '#ffffffd1'; round(ctx, 30, y, w - 60, 70, 20); ctx.fill(); ctx.fillStyle = INK; put(ctx, item.value, 46, y + 33, sans, 28, w - 92, 'left'); put(ctx, item.label, 46, y + 56, thin, 20, w - 92, 'left'); });
  ctx.restore(); round(ctx, w / 2 - 44, 30, 88, 24, 12); ctx.fillStyle = '#0d0b12'; ctx.fill();
});

// ---------- the cat ----------
const hoop = (ctx, x, y, r, metal = ['#fff', '#8d93a8']) => { ctx.lineWidth = 9; ctx.strokeStyle = metal[1]; disc(ctx, x, y, r); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = metal[0]; ctx.beginPath(); ctx.arc(x, y, r + 1, 2.6, 5.4); ctx.stroke(); };
export const keychain = (cat, { w = 210, metal } = {}) => {
  const body = dieCut(cat, w - 20, 10), h = body.h + 190;
  return make(w, h, (ctx) => {
    const x = w / 2; hoop(ctx, x, 44, 36, metal);
    for (let i = 0; i < 5; i++) { ctx.lineWidth = 5; ctx.strokeStyle = i % 2 ? '#c9cede' : '#7f869e'; ctx.beginPath(); ctx.ellipse(x, 94 + i * 19, i % 2 ? 4 : 9, 13, 0, 0, TAU); ctx.stroke(); }
    ctx.drawImage(body.img, 0, 184, body.w, body.h); disc(ctx, x, 192, 8); ctx.fillStyle = '#8d93a8'; ctx.fill();
    ctx.globalAlpha = .3; ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(0, 184); ctx.beginPath(); ctx.moveTo(w * .3, 26); ctx.lineTo(w * .42, 26); ctx.lineTo(w * .22, body.h - 40); ctx.lineTo(w * .13, body.h - 40); ctx.fill(); ctx.restore();
  });
};

// ---------- lettering ----------
export const LETTERS = { cutout: 'Magazine', beads: 'White beads', dark: 'Black beads', colour: 'Candy beads', chrome: 'Chrome', serif: 'Serif', marker: 'Marker' };
const STRUNG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789♥★';
function splitLines(text, most) {
  const lines = [''];
  for (const word of text.split(/\s+/)) { const next = `${lines.at(-1)} ${word}`.trim(); if (next.length > most && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
  return lines;
}
/** Words in any of the lettering sets. `most` is how many letters fit on a line. */
export function words(kit, text, style, { most = 14, size = 92, color } = {}) {
  const lines = splitLines(text.trim() || ' ', most), bead = style === 'beads' || style === 'dark' || style === 'colour';
  if (bead || style === 'cutout') {
    const step = bead ? size * .99 : size * .9, long = Math.max(...lines.map((l) => [...l].length)), tall = size * 1.16;
    return make(long * step + size * .3, lines.length * tall + 8, (ctx, w) => lines.forEach((line, row) => {
      const chars = [...line.toUpperCase()], x0 = (w - chars.length * step) / 2 + step / 2, y = row * tall + tall / 2 + 2, roll = dice(text.length + row);
      if (bead && chars.length > 1) { ctx.strokeStyle = style === 'dark' ? '#d9d5ea' : '#6d6782'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 - step * .6, y); ctx.lineTo(x0 + step * (chars.length - .4), y); ctx.stroke(); }
      chars.forEach((c, i) => {
        if (c === ' ') return;
        ctx.save(); ctx.translate(x0 + i * step, y + (roll() - .5) * (bead ? 5 : 12)); ctx.rotate((roll() - .5) * (bead ? .16 : .22));
        if (bead) letterBead(ctx, c, size * .52, style, kit.art); else magazine(ctx, c, size, kit.art, i + row);
        ctx.restore();
      });
    }));
  }
  const font = { chrome: show, serif }[style] ?? hand, s = style === 'chrome' ? size * 1.5 : size * 1.25, probe = canvas(1, 1).getContext('2d'); probe.font = font(s);
  const w = Math.max(...lines.map((l) => probe.measureText(l).width)) + 44, tall = s * .84;
  return make(w, lines.length * tall + (style === 'chrome' ? 34 : s * .3), (ctx) => lines.forEach((line, row) => {
    const y = (row + 1) * tall; ctx.font = font(s); ctx.textAlign = 'center';
    if (style === 'chrome') {
      for (let d = 10; d > 0; d -= 1) { ctx.fillStyle = d > 7 ? '#fff' : '#c81d78'; ctx.fillText(line, w / 2 + d * .8, y + d); }
      ctx.fillStyle = fade(ctx, 0, y - s * .7, 0, y, '#fff', '#ffb5dc', '#ff3d9f', '#ffd3ec'); ctx.fillText(line, w / 2, y);
    } else if (style === 'serif') { ctx.fillStyle = color ?? '#ffdf2b'; ctx.fillText(line, w / 2, y); }
    else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.strokeText(line, w / 2, y); ctx.fillStyle = color ?? '#c2185b'; ctx.fillText(line, w / 2, y); }
  }));
}
/** A real bead, photographed. Anything it has no letter for becomes a heart. */
function letterBead(ctx, c, r, style, art) {
  const at = STRUNG.indexOf(c), row = ['beads', 'dark', 'colour'].indexOf(style);
  ctx.save(); ctx.shadowColor = '#1b102480'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3; ctx.drawImage(art('beads'), (at < 0 ? 36 : at) * 78, row * 78, 78, 78, -r, -r, r * 2, r * 2); ctx.restore();
}
const scraps = [['#f6d34a', '#251b4b'], ['#d23c72', '#fff3d8'], ['#2f6fb0', '#fff'], ['#f3efe6', '#1b1720'], ['#1f8a6b', '#ffe9a8']];
function magazine(ctx, c, size, art, n) {
  const at = c.charCodeAt(0) - 65;
  if (at >= 0 && at < 26) { ctx.drawImage(art('letters'), at * 112, n % 2 * 112, 112, 112, -size * .56, -size * .56, size * 1.12, size * 1.12); return; }
  const [paper, ink] = scraps[n % scraps.length], s = size * .43;
  ctx.fillStyle = paper; ctx.beginPath(); [[-.86, -1], [.8, -.92], [.92, .95], [-.95, .88]].forEach(([x, y]) => ctx.lineTo(x * s, y * s)); ctx.fill();
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = n % 2 ? show(size) : sans(size * .72); ctx.fillText(c, 0, size * .27);
}

// ---------- groceries ----------
function logo(ctx, app, x, y, s) {
  const { path, letter, color } = pillowSpec(app); ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.fillStyle = inkOn(color) === INK ? INK : '#fff';
  if (path) { ctx.scale(s / 24, s / 24); ctx.fill(new Path2D(path), 'evenodd'); } else { ctx.font = show(s * 1.25); ctx.textAlign = 'center'; ctx.fillText(letter, s / 2, s * .88); }
  ctx.restore();
}
const CALLED = [['Crinkle cut', 'FAMILY SIZE'], ['Zero chill', '330 ml'], ['Full fat', 'BEST BEFORE: BED'], ['Crunchy bits', 'PART OF A WHOLE DAY']];
/** Light on something round, from the left. */
const roundLight = (ctx, w, y, h) => { ctx.fillStyle = fade(ctx, 0, 0, w, 0, '#000000a6', '#00000038', '#ffffff14', '#ffffff9e', '#ffffff26', '#00000000', '#0000001f', '#0000005c', '#ffffff1a', '#00000094'); ctx.fillRect(0, y, w, h); };
/** An app as something off a shelf: a bag of crisps, a can, a carton or a box. */
export function grocery({ name, app = name }, n, art) {
  const spec = pillowSpec(app).color, color = rgb(spec).every((v) => v < 40) ? '#34303f' : spec, light = inkOn(color) === INK ? '#1d1626' : '#fff', [flavour, small] = CALLED[n % 4];
  const mark = (ctx, x, y, r) => { disc(ctx, x, y, r); ctx.fillStyle = shade(color, light === '#fff' ? -.28 : .42); ctx.fill(); ctx.lineWidth = r * .09; ctx.strokeStyle = '#ffffffb8'; ctx.stroke(); logo(ctx, app, x, y, r * 1.08); };
  if (n % 4 === 0) return make(256, 340, (ctx, w, h) => {
    const teeth = 7, side = (x, bow) => ctx.bezierCurveTo(x + bow, h * .3, x + bow, h * .68, x, bow > 0 ? h : 0);
    ctx.beginPath(); for (let x = 12; x < w - 12; x += teeth) { ctx.lineTo(x, 5); ctx.lineTo(x + teeth / 2, 0); } ctx.lineTo(w - 12, 3); side(w - 12, 15); for (let x = w - 12; x > 12; x -= teeth) { ctx.lineTo(x, h - 5); ctx.lineTo(x - teeth / 2, h); } ctx.lineTo(12, h - 3); ctx.bezierCurveTo(-3, h * .68, -3, h * .3, 12, 3); ctx.closePath(); ctx.clip();
    fill(ctx, color, 0, 0, w, h); ctx.fillStyle = shade(color, -.3); ctx.beginPath(); ctx.moveTo(0, h * .6); ctx.quadraticCurveTo(w * .5, h * .5, w, h * .62); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    mark(ctx, w / 2, h * .31, 58); ctx.save(); ctx.translate(w / 2, h * .62); ctx.rotate(-.06); ctx.fillStyle = '#00000059'; put(ctx, name, 2, 3, serif, 62, w - 56); ctx.fillStyle = '#fff'; put(ctx, name, 0, 0, serif, 62, w - 56); put(ctx, flavour, 0, 34, hand, 34, w - 80); ctx.restore();
    ctx.fillStyle = '#ffffffd9'; put(ctx, small, w / 2, h * .84, sans, 14, w - 80);
    crease(ctx, w, h, art, .9, 'soft-light'); crease(ctx, w, h, art, .5, 'overlay');
    const puff = ctx.createRadialGradient(w * .36, h * .36, 10, w * .5, h * .5, h * .56); [[0, '#ffffff6b'], [.4, '#ffffff14'], [.75, '#00000021'], [1, '#0000007a']].forEach((s) => puff.addColorStop(...s)); ctx.fillStyle = puff; ctx.fillRect(0, 0, w, h);
    for (const y of [0, h - 26]) { ctx.fillStyle = '#0000001f'; ctx.fillRect(0, y, w, 26); for (let k = 0; k < 6; k++) { fill(ctx, '#ffffff57', 0, y + 2 + k * 4.2, w, 1.4); fill(ctx, '#0000003d', 0, y + 3.6 + k * 4.2, w, 1.2); } }
  });
  if (n % 4 === 1) return make(172, 318, (ctx, w, h) => {
    const lid = 17, body = () => { ctx.beginPath(); ctx.moveTo(18, 20); ctx.bezierCurveTo(4, 34, 0, 40, 0, 54); ctx.lineTo(0, h - 40); ctx.bezierCurveTo(0, h - 22, 10, h - 14, 20, h - 8); ctx.quadraticCurveTo(w / 2, h + 6, w - 20, h - 8); ctx.bezierCurveTo(w - 10, h - 14, w, h - 22, w, h - 40); ctx.lineTo(w, 54); ctx.bezierCurveTo(w, 40, w - 4, 34, w - 18, 20); ctx.closePath(); };
    ctx.save(); body(); ctx.clip(); fill(ctx, '#c9ccd6', 0, 0, w, h); ctx.save(); ctx.beginPath(); ctx.moveTo(0, 46); ctx.quadraticCurveTo(w / 2, 66, w, 46); ctx.lineTo(w, h - 34); ctx.quadraticCurveTo(w / 2, h - 12, 0, h - 34); ctx.closePath(); ctx.clip(); fill(ctx, color, 0, 0, w, h);
    ctx.fillStyle = shade(color, light === '#fff' ? .3 : -.18); ctx.beginPath(); ctx.moveTo(0, h * .66); ctx.bezierCurveTo(w * .4, h * .54, w * .6, h * .78, w, h * .6); ctx.lineTo(w, h * .7); ctx.bezierCurveTo(w * .6, h * .88, w * .4, h * .64, 0, h * .76); ctx.fill();
    mark(ctx, w / 2, h * .36, 46); ctx.fillStyle = light; put(ctx, name, w / 2, h * .62, sans, 42, w - 34); ctx.fillStyle = light; put(ctx, flavour, w / 2, h * .85, hand, 30, w - 50); put(ctx, small, w / 2, h * .895, sans, 12, w - 60); ctx.restore();
    roundLight(ctx, w, 0, h); const roll = dice(n + app.length); // Cold drops.
    for (let i = 0; i < 60; i++) { const x = roll() * w, y = 60 + roll() * (h - 110), r = .8 + roll() ** 3 * 4; disc(ctx, x, y, r); ctx.fillStyle = '#ffffff2b'; ctx.fill(); disc(ctx, x + r * .2, y + r * .25, r * .8); ctx.fillStyle = '#00000026'; ctx.fill(); disc(ctx, x - r * .3, y - r * .35, r * .3); ctx.fillStyle = '#ffffffd9'; ctx.fill(); } ctx.restore();
    const oval = (y, rx, ry) => { ctx.beginPath(); ctx.ellipse(w / 2, y, rx, ry, 0, 0, TAU); }; oval(20, w / 2 - 17, lid); ctx.fillStyle = fade(ctx, 0, 0, w, 40, '#8d92a3', '#fff', '#a5aabb', '#f3f4f8', '#7d8293'); ctx.fill(); oval(20, w / 2 - 24, lid - 4); ctx.fillStyle = fade(ctx, 0, 0, w, 36, '#6f7486', '#d8dbe4', '#8d92a3'); ctx.fill(); ctx.strokeStyle = '#ffffffb3'; ctx.lineWidth = 1.2; ctx.stroke();
    oval(22, 21, 5); ctx.fillStyle = '#eceef4'; ctx.fill(); ctx.strokeStyle = '#5c6070'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.beginPath(); ctx.ellipse(w / 2 + 8, 22, 7, 2.6, 0, 0, TAU); ctx.fillStyle = '#5c6070'; ctx.fill();
  });
  // Both boxes are seen a little from the left: a lit front and a shaded side.
  const carton = n % 4 === 2, W = carton ? 226 : 268, Ht = 352, deep = carton ? 52 : 44, rise = 16;
  return make(W, Ht, (ctx, w, h) => {
    const front = w - deep, top = carton ? 78 : 14, face = shade(color, .06);
    const wall = (points, paint) => { ctx.save(); ctx.beginPath(); points.forEach((q) => ctx.lineTo(...q)); ctx.closePath(); ctx.clip(); paint(); ctx.restore(); };
    wall([[front, top], [w, top - (carton ? 8 : 12) + 4], [w, h - rise], [front, h]], () => { fill(ctx, shade(color, -.36), front, 0, deep, h); ctx.fillStyle = '#ffffffb8'; for (let i = 0; i < 9; i++) ctx.fillRect(front + 9, top + 74 + i * 13, deep - 18 - i % 3 * 7, 2.6); bars(ctx, front + 9, h - 92, deep - 18, 34, 6, '#fffc'); ctx.fillStyle = fade(ctx, front, 0, w, 0, '#0000004d', '#00000014'); ctx.fillRect(front, 0, deep, h); });
    if (carton) {
      wall([[10, 26], [front - 6, 26], [front, top], [0, top]], () => { fill(ctx, shade(color, -.1), 0, 0, front, top); ctx.fillStyle = fade(ctx, 0, 26, 0, top, '#0000002e', '#ffffff2b'); ctx.fillRect(0, 0, front, top); ctx.fillStyle = light; put(ctx, small, front / 2, 60, sans, 13, front - 40); });
      wall([[front - 6, 26], [w - 24, 24], [w, top - 4], [front, top]], () => fill(ctx, shade(color, -.46), front - 8, 0, deep + 10, top));
      wall([[10, 2], [front + 14, 0], [front + 14, 27], [10, 28]], () => { ctx.fillStyle = fade(ctx, 0, 0, 0, 28, shade(color, .42), color, shade(color, -.2)); ctx.fillRect(0, 0, w, 30); for (let x = 12; x < w; x += 5) fill(ctx, '#0000001c', x, 0, 1.6, 28); });
      disc(ctx, front * .74, 54, 15); ctx.fillStyle = fade(ctx, front * .74 - 15, 40, front * .74 + 15, 70, '#fff', '#dfe3ea', '#a5aabb'); ctx.fill(); ctx.strokeStyle = '#0000002e'; ctx.stroke();
    } else wall([[0, 14], [deep, 2], [w, 2], [front, 14]], () => fill(ctx, shade(color, .4), 0, 0, w, 16));
    wall([[0, top], [front, top], [front, h], [0, h]], () => {
      fill(ctx, face, 0, top, front, h);
      if (carton) { fill(ctx, '#fffdf6', 0, h * .56, front, h); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h * .55); for (let x = 0; x <= front; x += front / 4) ctx.quadraticCurveTo(x + front / 8, h * .55 + (x / (front / 4) % 2 ? -16 : 22), x + front / 4, h * .56); ctx.lineTo(front, h * .5); ctx.lineTo(0, h * .5); ctx.fill(); mark(ctx, front / 2, h * .4, 48); ctx.fillStyle = '#1d1626'; put(ctx, name, front / 2, h * .74, serif, 52, front - 28); ctx.fillStyle = shade(color, light === '#fff' ? -.1 : -.5); put(ctx, flavour, front / 2, h * .84, hand, 34, front - 40); }
      else { ctx.save(); ctx.translate(front / 2, h * .54); for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, h, i * TAU / 16, (i + .5) * TAU / 16); ctx.fillStyle = shade(color, .2); ctx.fill(); } ctx.restore(); ctx.save(); ctx.translate(front / 2, 74); ctx.rotate(-.05); ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d1626'; ctx.font = serif(58); const s = Math.min(58, 58 * (front - 34) / ctx.measureText(name).width); ctx.font = serif(s); ctx.textAlign = 'center'; ctx.strokeText(name, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(name, 0, 0); ctx.restore(); mark(ctx, front / 2, h * .53, 66); fill(ctx, '#1d1626', 0, h - 66, front, 38); ctx.fillStyle = '#fff'; put(ctx, flavour, front / 2, h - 39, hand, 34, front - 30); put(ctx, small, front / 2, h - 11, sans, 11, front - 40); }
      crease(ctx, w, h, art, .12); ctx.fillStyle = fade(ctx, 0, 0, front, h, '#ffffff42', '#ffffff0d', '#00000000', '#0000002b'); ctx.fillRect(0, 0, front, h);
    });
    fill(ctx, '#ffffff80', front - 1, top + 2, 1.6, h - top - 4); grain(ctx, w, h, .06, true);
  });
}
/** Their picture, wrapped up like something from the chilled aisle. */
export const tray = (kit, n, w = 400, h = 520) => make(w, h, (ctx) => {
  round(ctx, 0, 0, w, h, 52); ctx.fillStyle = fade(ctx, 0, 0, w, h, '#fff', '#dfe3ea', '#fafbfd'); ctx.fill(); ctx.save(); round(ctx, 30, 30, w - 60, h - 60, 32); ctx.clip(); ctx.drawImage(kit.photo(n, w - 60, h - 60), 30, 30, w - 60, h - 60);
  ctx.shadowColor = '#0000008c'; ctx.shadowBlur = 24; ctx.lineWidth = 12; ctx.strokeStyle = '#d5dae4'; round(ctx, 26, 26, w - 52, h - 52, 34); ctx.stroke(); ctx.restore();
  ctx.save(); round(ctx, 4, 4, w - 8, h - 8, 48); ctx.clip(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = .85; ctx.drawImage(kit.art('crease'), 0, 0, w, h); ctx.restore();
  ctx.fillStyle = '#ffffff52'; ctx.beginPath(); ctx.moveTo(w * .1, h * .1); ctx.lineTo(w * .34, h * .06); ctx.lineTo(w * .16, h * .72); ctx.lineTo(w * .08, h * .7); ctx.fill();
  ctx.translate(w - 118, h - 96); ctx.rotate(-.08); round(ctx, -92, -52, 186, 116, 10); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#c4212f'; put(ctx, 'LOCALLY SOURCED', 0, -28, sans, 17, 168); ctx.fillStyle = '#17131f'; put(ctx, `The ${kit.type}`, 0, 8, show, 38, 168); bars(ctx, -76, 20, 152, 32, 7);
});
/** A shopping basket, seen from above. */
export const basket = (color, w = 960, h = 1220) => make(w, h, (ctx) => {
  const dark = shade(color, -.38), deep = shade(color, -.55), lit = shade(color, .34), inx = w * .215, iny = h * .17;
  for (const [y, up] of [[56, 1], [h - 56, -1]]) { // Wire handles, folded flat.
    ctx.lineWidth = 12; ctx.strokeStyle = '#8b90a0'; const wire = () => { ctx.beginPath(); ctx.moveTo(62, y + up * 180); ctx.lineTo(62, y + up * 26); ctx.quadraticCurveTo(62, y - up * 24, 122, y - up * 24); ctx.lineTo(w - 122, y - up * 24); ctx.quadraticCurveTo(w - 62, y - up * 24, w - 62, y + up * 26); ctx.lineTo(w - 62, y + up * 180); ctx.stroke(); };
    wire(); ctx.lineWidth = 4; ctx.strokeStyle = '#eef0f6'; wire(); round(ctx, w * .28, y - up * 24 - 21, w * .44, 42, 21); ctx.fillStyle = fade(ctx, 0, y - 48, 0, y + 4, lit, color, dark); ctx.fill();
  }
  const o = { x: 40, y: 78, w: w - 80, h: h - 156 }, f = { x: inx, y: iny, w: w - inx * 2, h: h - iny * 2 };
  round(ctx, o.x, o.y, o.w, o.h, 74); ctx.fillStyle = color; ctx.fill();
  const holes = new Path2D(), quad = (a, b, c, d) => { holes.moveTo(...a); holes.lineTo(...b); holes.lineTo(...c); holes.lineTo(...d); holes.closePath(); };
  const rim = 40, wall = (at, count, rows, tint) => { // Each wall narrows from the rim to the floor; its holes narrow with it.
    ctx.beginPath(); [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].forEach((p) => ctx.lineTo(...p)); ctx.closePath(); ctx.fillStyle = tint; ctx.fill();
    for (let r = 0; r < rows; r++) for (let c = 0; c < count; c++) { const u0 = (c + .2) / count, u1 = (c + .8) / count, v0 = .13 + r * .8 / rows, v1 = v0 + .8 / rows * .7; quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)); }
  };
  const L = o.x + rim, T = o.y + rim, Rr = o.x + o.w - rim, B = o.y + o.h - rim, mix = (a, b, t) => a + (b - a) * t;
  wall((u, v) => [mix(mix(L, f.x, v), mix(Rr, f.x + f.w, v), u), mix(T, f.y, v)], 13, 4, dark); wall((u, v) => [mix(mix(L, f.x, v), mix(Rr, f.x + f.w, v), u), mix(B, f.y + f.h, v)], 13, 4, shade(color, .06));
  wall((u, v) => [mix(L, f.x, v), mix(mix(T, f.y, v), mix(B, f.y + f.h, v), u)], 18, 4, shade(color, -.2)); wall((u, v) => [mix(Rr, f.x + f.w, v), mix(mix(T, f.y, v), mix(B, f.y + f.h, v), u)], 18, 4, shade(color, -.12));
  ctx.fillStyle = fade(ctx, f.x, f.y, f.x + f.w, f.y + f.h, deep, shade(color, -.3), deep); ctx.fillRect(f.x, f.y, f.w, f.h);
  for (let y = f.y + 20; y < f.y + f.h - 30; y += 44) for (let x = f.x + 18; x < f.x + f.w - 40; x += 62) quad([x, y], [x + 42, y], [x + 42, y + 26], [x, y + 26]);
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = .82; ctx.fill(holes); ctx.restore(); ctx.strokeStyle = '#ffffff3d'; ctx.lineWidth = 2; ctx.stroke(holes);
  round(ctx, o.x + 6, o.y + 6, o.w - 12, o.h - 12, 68); ctx.strokeStyle = lit; ctx.lineWidth = 7; ctx.stroke(); round(ctx, o.x + rim, o.y + rim, o.w - rim * 2, o.h - rim * 2, 40); ctx.strokeStyle = deep; ctx.lineWidth = 5; ctx.stroke();
});

// ---------- metal and cars ----------
export const METALS = { silver: ['#ffffff', '#8c93a6', '#dfe3ec'], gold: ['#fff6c9', '#a8781f', '#f0cf6e'] };
const metalFill = (ctx, m, w, h) => fade(ctx, 0, 0, w, h, m[2], m[0], m[1], m[2], m[0], m[1]);
/** Enamel isn't flat: it pools and swirls. */
function enamelFill(ctx, color, w, h) {
  const tile = canvas(420, 420), t = tile.getContext('2d'), roll = dice(11); fill(t, color, 0, 0, 420, 420); t.filter = 'blur(3px)';
  for (let i = 0; i < 90; i++) { t.strokeStyle = i % 2 ? `${shade(color, .5).replace('rgb', 'rgba').replace(')', ',.32)')}` : `${shade(color, -.3).replace('rgb', 'rgba').replace(')', ',.2)')}`; t.lineWidth = 2 + roll() * 7; const x = roll() * 420, y = roll() * 420; t.beginPath(); t.moveTo(x, y); t.bezierCurveTo(x + roll() * 90, y - 40, x + 60, y + roll() * 80, x + 130, y + (roll() - .5) * 90); t.stroke(); }
  t.filter = 'none'; void w; void h;
  return ctx.createPattern(tile, 'repeat');
}
/** One of the toy cars, nose to the right. */
export const car = (kit, n, w = 190) => { const img = canvas(304, 136); img.getContext('2d').drawImage(kit.art('cars'), 0, -136 * (n % 13)); return { img, w, h: w * 136 / 304 }; };

// ---------- the old desktop ----------
export const SKINS = { classic: ['Classic', '#c0c0c0', '#000080', '#1084d0'], lilac: ['Lilac', '#a99bcb', '#54417f', '#8a76bd'], pink: ['Hot pink', '#f6c4dc', '#d62c83', '#ff86c0'], mint: ['Mint', '#b9dccb', '#1c7a5c', '#63c39c'] };
function bevel(ctx, x, y, w, h, face, sunk) {
  fill(ctx, face, x, y, w, h); const a = sunk ? shade(face, -.5) : '#ffffffd9', b = sunk ? '#ffffffd9' : shade(face, -.55);
  fill(ctx, a, x, y, w, 3); fill(ctx, a, x, y, 3, h); fill(ctx, b, x, y + h - 3, w, 3); fill(ctx, b, x + w - 3, y, 3, h);
}
const hexOf = (skin) => SKINS[skin][1];
/** An old window. `inside(ctx, x, y, w, h)` draws what's in it. */
export const oldWindow = (skin, title, w, h, inside) => make(w, h, (ctx) => {
  const [, face, from, to] = SKINS[skin]; bevel(ctx, 0, 0, w, h, face); ctx.fillStyle = fade(ctx, 6, 0, w, 0, from, to); ctx.fillRect(7, 7, w - 14, 42); ctx.fillStyle = '#fff'; put(ctx, title, 18, 37, sans, 25, w - 160, 'left');
  ['_', '□', '×'].forEach((mark, i) => { const x = w - 118 + i * 36; bevel(ctx, x, 12, 33, 31, face); ctx.fillStyle = '#17131f'; put(ctx, mark, x + 16, 36, sans, 26, 26); });
  inside(ctx, 7, 52, w - 14, h - 59, face);
});
const tools = ['M4 4h4M12 4h4M4 4v5M4 14v5M16 4v5M16 14v5M4 19h4M12 19h4', 'M5 16l9-10 5 5-7 8H8z', 'M5 19l2-6L16 4l4 4-9 9z', 'M10 4a6 6 0 1 0 .1 0M14 15l5 5', 'M4 20L15 9l-3-3 3-3 5 5-3 3-3-2', 'M14 3l6 6-6 5-5-5zM9 9l-5 11 9-6', 'M12 4l6 16M12 4L6 20M8 14h8', 'M4 5l16 14', 'M4 16C8 2 14 22 20 8', 'M4 7h16v11H4z', 'M5 5h10v6h5v8H5z', 'M12 6a8 6 0 1 0 .1 0'];
export const PALETTE = ['#000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#c71585', '#ff6ab8', '#fff', '#c0c0c0', '#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#ff8a1c', '#d9ff58'];
export const paintWindow = (kit, skin, page, w = 830, h = 1010) => oldWindow(skin, `${kit.name.toLowerCase()} - Paint`, w, h, (ctx, x, y, iw, ih, face) => {
  ctx.fillStyle = '#17131f'; ['File', 'Edit', 'View', 'Image', 'Colours', 'Help'].forEach((m, i) => put(ctx, m, x + 14 + i * 92, y + 27, thin, 23, 90, 'left'));
  const top = y + 40, low = 150, tw = 104; tools.forEach((d, i) => { const bx = x + 6 + i % 2 * 48, by = top + 6 + Math.floor(i / 2) * 48; bevel(ctx, bx, by, 46, 46, face, i === 2); ctx.save(); ctx.translate(bx + 7, by + 6); ctx.scale(1.35, 1.35); ctx.lineWidth = 1.8; ctx.strokeStyle = '#17131f'; ctx.stroke(new Path2D(d)); ctx.restore(); });
  const c = { x: x + tw, y: top + 2, w: iw - tw - 4, h: ih - 40 - low }; bevel(ctx, c.x, c.y, c.w, c.h, '#ffffff', true); ctx.save(); ctx.beginPath(); ctx.rect(c.x + 4, c.y + 4, c.w - 8, c.h - 8); ctx.clip(); page(ctx, c.x + 4, c.y + 4, c.w - 8, c.h - 8); ctx.restore();
  bevel(ctx, x + 8, y + ih - low + 14, 66, 72, face, true); fill(ctx, '#d62c83', x + 28, y + ih - low + 38, 34, 34); fill(ctx, '#17131f', x + 18, y + ih - low + 24, 34, 34);
  PALETTE.forEach((p, i) => bevel(ctx, x + 86 + i % 10 * 44, y + ih - low + 14 + Math.floor(i / 10) * 37, 40, 35, toSix(p), true));
  bevel(ctx, x + 4, y + ih - 50, iw - 8, 44, face, true); ctx.fillStyle = '#17131f'; put(ctx, `For help, put the phone down.`, x + 18, y + ih - 20, thin, 24, iw - 60, 'left');
});
const toSix = (c) => (c.length === 4 ? `#${[...c.slice(1)].map((v) => v + v).join('')}` : c);
export const errorBox = (skin, item, w = 480) => oldWindow(skin, 'Error', w, 232, (ctx, x, y, iw, ih, face) => {
  ctx.beginPath(); ctx.moveTo(x + 66, y + 26); ctx.lineTo(x + 112, y + 104); ctx.lineTo(x + 20, y + 104); ctx.closePath(); ctx.fillStyle = '#ffd91a'; ctx.fill(); ctx.strokeStyle = '#17131f'; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#17131f'; put(ctx, '!', x + 66, y + 96, sans, 58, 40);
  put(ctx, item.value, x + 136, y + 72, show, 80, iw - 160, 'left'); put(ctx, item.label, x + 138, y + 102, sans, 25, iw - 160, 'left'); bevel(ctx, x + iw / 2 - 62, y + ih - 56, 124, 46, face); ctx.fillStyle = '#17131f'; put(ctx, 'OK', x + iw / 2, y + ih - 24, sans, 25, 90);
});
export const notepad = (skin, kit, items, w = 420) => oldWindow(skin, 'stats.txt - Notepad', w, 128 + items.length * 44, (ctx, x, y, iw, ih) => {
  bevel(ctx, x, y, iw, ih, '#ffffff', true); ctx.fillStyle = '#17131f'; items.forEach((item, i) => { put(ctx, item.value, x + 18, y + 46 + i * 44, sans, 29, iw * .42, 'left'); put(ctx, item.label, x + iw - 18, y + 46 + i * 44, mono, 25, iw * .46, 'right'); });
});
export const player = (skin, app, kit, w = 450) => oldWindow(skin, 'Now playing', w, 236, (ctx, x, y, iw, ih, face) => {
  ctx.drawImage(kit.photo(1, 140, 140), x + 14, y + 16, 140, 140); ctx.fillStyle = '#17131f'; put(ctx, app.name, x + 170, y + 52, show, 54, iw - 190, 'left'); put(ctx, `${app.time} on repeat`, x + 170, y + 84, sans, 24, iw - 190, 'left');
  bevel(ctx, x + 170, y + 104, iw - 188, 14, '#ffffff', true); bevel(ctx, x + iw - 96, y + 97, 16, 28, face); ['M9 3v18M20 3L10 12l10 9z', 'M5 3l15 9-15 9z', 'M15 3v18M4 3l10 9-10 9z'].forEach((d, i) => { bevel(ctx, x + 170 + i * 52, y + 128, 46, 38, face); ctx.save(); ctx.translate(x + 182 + i * 52, y + 136); ctx.fillStyle = ctx.strokeStyle = '#17131f'; ctx.lineWidth = 3; const p = new Path2D(d); ctx.fill(p); ctx.stroke(p); ctx.restore(); }); void ih;
});
export const photoWindow = (skin, kit, n, w = 380) => oldWindow(skin, `${short(kit.name.split(' ')[0], 12).toLowerCase()}_${n + 1}.jpg`, w, w * 1.05 + 62, (ctx, x, y, iw, ih) => ctx.drawImage(kit.photo(n, iw, ih), x, y, iw, ih));
export const shortcut = (app, w = 150) => make(w, 164, (ctx) => {
  const known = app.app ?? app.name, { color } = pillowSpec(known); round(ctx, w / 2 - 46, 0, 92, 92, 12); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#ffffffa6'; ctx.lineWidth = 3; ctx.stroke(); logo(ctx, known, w / 2, 46, 58); bevel(ctx, w / 2 - 50, 66, 30, 30, '#ffffff'); ctx.strokeStyle = '#17131f'; ctx.lineWidth = 3.5; ctx.stroke(new Path2D(`M${w / 2 - 42} 88v-8q0-6 14-6m-6-5 6 5-6 5`));
  ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fff'; put(ctx, app.name, w / 2, 122, sans, 22, w - 14); put(ctx, app.time, w / 2, 148, sans, 22, w - 14);
});
export const pointer = () => make(74, 108, (ctx) => { const p = new Path2D('M4 4v84l20-19 14 33 15-6-14-32h29z'); ctx.fillStyle = '#fff'; ctx.fill(p); ctx.strokeStyle = '#17131f'; ctx.lineWidth = 5; ctx.stroke(p); });
export const taskbar = (skin, kit, w = 1080) => make(w, 88, (ctx) => {
  const face = hexOf(skin); bevel(ctx, 0, 0, w, 88, face); bevel(ctx, 10, 13, 176, 62, face); [['#f0513c', 0, 0], ['#8cc63f', 1, 0], ['#29a8e0', 0, 1], ['#ffc20e', 1, 1]].forEach(([c, i, j]) => fill(ctx, c, 26 + i * 19, 25 + j * 19, 17, 17)); ctx.fillStyle = '#17131f'; put(ctx, 'Start', 74, 57, sans, 36, 100, 'left');
  bevel(ctx, 204, 13, 400, 62, face, true); ctx.fillStyle = '#17131f'; put(ctx, `${kit.name.toLowerCase()} - Paint`, 222, 54, sans, 27, 360, 'left'); bevel(ctx, w - 250, 13, 240, 62, face, true); ctx.fillStyle = '#17131f'; put(ctx, kit.amount, w - 130, 55, mono, 34, 216);
});
