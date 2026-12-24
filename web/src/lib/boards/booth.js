// A photo booth strip on linen, with a bit of patchwork behind it and ink cats that won't get off.
import { canvas } from '../keepsake.js';
import { TYPES } from '../cats.js';
import * as P from '../keepsake-parts.js';
import { C, board, mixOf, paint, pick, range } from '../keepsake-common.js';

const { dice, disc, fade, inkOn, make, put, shade } = P;
const INK = '#1a171d', PAPER = '#fffdf7', TAU = Math.PI * 2, T = 146;
const own = (label, colors) => ({ ...paint(label, 'white'), colors, start: Object.keys(colors)[0] });
const CLOTH = { linen: '#ebe8e3', blush: '#f2dcdb', sky: '#d3e2ee', butter: '#faefcd', sage: '#d2ddcb', black: '#2b2830' };
const CARD = { cobalt: '#1b7fc6', red: '#cf3a2d', orange: '#ee7d2d', yellow: '#f3c634', green: C.green, pink: '#f391b8', lilac: '#ab98e2', black: '#242128' };
// The quilt: five colours of cloth, then the thread.
const QUILTS = { sorbet: ['Pink and butter', '#f49abb', '#fbe08c', '#fdf6ea', '#9fcbe8', '#e25b7f'], denim: ['Blues', '#5f87b5', '#dfe7ee', '#2f4a73', '#a9c4df', '#f3eee2'], orchard: ['Red and green', '#cf3e3b', '#f6e9cf', '#5e8a4e', '#f0b7a8', '#e9b13c'], grape: ['Lilac and lime', '#b79ae0', '#d7e58a', '#fbf4ff', '#7d5bb5', '#ffc6dd'] };

// ---------- drawn by hand ----------
let threads;
/** Short crossing threads, which also do for the grain of a cheap print. */
function grain() {
  if (threads) return threads;
  const s = 400, roll = dice(6), ctx = (threads = canvas(s, s)).getContext('2d');
  for (let i = 0; i < 9000; i++) { const long = 3 + roll() * 17, across = roll() > .5; ctx.fillStyle = roll() > .5 ? `rgba(255,255,255,${roll() * .55})` : `rgba(50,40,34,${roll() * .16})`; ctx.fillRect(roll() * s, roll() * s, across ? long : 1.5, across ? 1.5 : long); }
  return threads;
}
const rub = (ctx, alpha, w, h) => { ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore(); };
/** A curve through points that shakes a little. A third number on a point makes it a sharp corner. */
function trace(points, roll, shake = 0, open) {
  const p = points.flatMap(([x, y, sharp]) => { const q = [x + (roll() - .5) * shake, y + (roll() - .5) * shake]; return sharp ? [q, q] : [q]; });
  const path = new Path2D(), n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  path.moveTo(...(open ? p[0] : mid(p[n - 1], p[0])));
  for (let i = open ? 1 : 0; i < (open ? n - 1 : n); i++) path.quadraticCurveTo(...p[i], ...(open && i === n - 2 ? p[n - 1] : mid(p[i], p[(i + 1) % n])));
  if (!open) path.closePath();
  return path;
}
/** Two passes of the pen, so the line is thicker in places. */
function pen(ctx, points, roll, width, color = INK, open = false) {
  ctx.strokeStyle = color;
  for (const w of [width, width * .6]) { ctx.lineWidth = w; ctx.stroke(trace(points, roll, width * .7, open)); }
}
/** Ink never covers evenly. */
function blot(ctx, points, roll, color = INK) {
  const path = trace(points, roll, 2); ctx.fillStyle = color; ctx.fill(path);
  if (color !== INK) return path;
  ctx.save(); ctx.clip(path); ctx.strokeStyle = '#77707f'; const [x, y] = points[0];
  for (let i = 0; i < 26; i++) { ctx.globalAlpha = .12 + roll() * .3; ctx.lineWidth = .8 + roll() * 1.8; const u = x + (roll() - .5) * 170, v = y + (roll() - .6) * 200; ctx.beginPath(); ctx.moveTo(u, v); ctx.lineTo(u + 8 + roll() * 26, v - 10 - roll() * 30); ctx.stroke(); }
  ctx.restore(); return path;
}
const ring = (x, y, rx, ry = rx, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);

// ---------- patchwork ----------
const PRINTS = { mix: ['ditsy', 'denim', 'gingham', 'plain', 'linen', 'stripe', 'ditsy', 'dots', 'plain'], flowers: ['ditsy', 'plain', 'ditsy', 'linen'], checks: ['gingham', 'plain', 'gingham', 'denim'], denim: ['denim', 'denim', 'plain'] };
/** One square of cloth, sewn down along its edge. Every one is a real piece of fabric or a print on it. */
function patch(ctx, kit, x, y, w, h, kind, color, second, roll) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y);
  const cloth = (name, zoom) => { const img = kit.art(name), sw = w / zoom, sh = h / zoom; ctx.drawImage(img, roll() * Math.max(0, img.width - sw), roll() * Math.max(0, img.height - sh), sw, sh, 0, 0, w, h); };
  if (kind === 'denim' || kind === 'linen') { cloth(`fabric-${kind}`, .8); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'soft-light'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
  else {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    if (kind === 'gingham') { ctx.fillStyle = second; ctx.globalAlpha = .55; for (let i = 0; i < w; i += 36) { ctx.fillRect(i, 0, 18, h); ctx.fillRect(0, i, w, 18); } ctx.globalAlpha = 1; }
    if (kind === 'stripe') { ctx.fillStyle = second; for (let i = 6; i < w; i += 30) { ctx.fillRect(i, 0, 13, h); ctx.fillRect(i + 19, 0, 2.5, h); } }
    if (kind === 'dots') { ctx.fillStyle = second; for (let r = 0; r * 21 < h + 20; r++) for (let i = 0; i < w + 20; i += 42) { disc(ctx, i + r % 2 * 21, r * 21 + 6, 6.5); ctx.fill(); } }
    if (kind === 'ditsy') for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const img = kit.art(['flower-violet', 'flower-daisy', 'flower-poppy', 'flower-leaf', 'flower-pink'][Math.floor(roll() * 5)]), s = 36 / Math.max(img.width, img.height); ctx.save(); ctx.translate((i + r % 2 * .5) * w / 3.5 + roll() * 8, (r + .35) * h / 3.4); ctx.rotate(roll() * 7); ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s); ctx.restore(); }
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .8; cloth('weave', 1); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // Wadding pushes the middle up and the seam pulls the edge down.
  const g = ctx.createRadialGradient(w * .42, h * .38, 0, w / 2, h / 2, Math.max(w, h) * .72); g.addColorStop(0, '#ffffff3d'); g.addColorStop(.6, '#ffffff00'); g.addColorStop(1, '#1b102466'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 3; ctx.lineCap = 'round'; for (const [tone, d] of [['#1b10244d', 1.6], ['#fffaf0', 0]]) { ctx.strokeStyle = tone; ctx.setLineDash([11, 9]); ctx.strokeRect(10 + d, 10 + d, w - 20, h - 20); }
  ctx.restore();
}
const quilt = (kit, o, cols, rows, seed) => make(cols * T, rows * T, (ctx) => {
  const roll = dice(seed), list = PRINTS[o.quilt], [, ...colors] = QUILTS[o.colours];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const n = r * Math.ceil(cols) + c + seed, color = colors[(n + r) % 5]; patch(ctx, kit, c * T, r * T, T, T, list[n % list.length], color, colors[(n + r + 2) % 5], roll); }
});

// ---------- figures ----------
const inTwo = (text, most) => { const words = text.split(' '), half = Math.ceil(words.length / 2); return text.length > most && words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [text]; };
const type = (ctx, text, x, y, size, wide, font = P.sans, align = 'left') => put(ctx, text, x, y, font, size, wide, align);
/** A cotton label sewn onto a scrap of cloth. */
const plaque = (kit, o, item, n) => make(n < 2 ? T * 2 : 200, n < 2 ? T : 138, (ctx, w, h) => {
  const [, ...colors] = QUILTS[o.colours], list = PRINTS[o.quilt], e = 23; patch(ctx, kit, 0, 0, w, h, list[(n + 1) % list.length], colors[n % 5], colors[(n + 2) % 5], dice(n + 40));
  ctx.save(); ctx.shadowColor = '#1b102466'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fdf9ef'; ctx.fillRect(e, e, w - e * 2, h - e * 2); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(e, e, w - e * 2, h - e * 2); ctx.clip(); ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(kit.art('weave'), 0, 0, w, h, 0, 0, w, h); ctx.restore();
  ctx.fillStyle = INK; put(ctx, item.value, w / 2, h * .6, P.show, n < 2 ? 76 : 62, w - e * 2 - 22); put(ctx, item.label, w / 2, h * .765, P.sans, 23, w - e * 2 - 20);
});
const caption = (item, ink) => { const lines = inTwo(item.label, 12); return make(176, 82 + lines.length * 30, (ctx, w) => { ctx.fillStyle = ink; type(ctx, item.value, 2, 68, 88, w - 4, P.show); lines.forEach((l, i) => type(ctx, l, 3, 98 + i * 29, 29, w - 6)); }); };
const slip = (kit, item, n) => make(n === 4 ? 222 : 196, 122, (ctx, w, h) => { ctx.fillStyle = '#fdfcfa'; ctx.fillRect(0, 0, w, h); P.crease(ctx, w, h, kit.art, .1); ctx.fillStyle = INK; type(ctx, item.value, 18, 72, 82, w - 36, P.show); type(ctx, item.label, 19, 103, 28, w - 38); });
const SHAPES = { mix: 'A mix', tile: 'Sewn labels', slip: 'Paper labels', type: 'Just type' };
const MIXED = ['tile', 'tile', 'type', 'type', 'slip', 'type'];

// ---------- the strip ----------
const FRAMES = { oval: 'Oval', circle: 'Circle', square: 'Rounded square', heart: 'Heart' };
const ratio = { oval: 1.36, circle: 1, square: 1.3, heart: 1.14 };
function cut(ctx, shape, x, y, w, h) {
  ctx.beginPath();
  if (shape === 'square') ctx.roundRect(x - w / 2, y - h / 2, w, h, 44);
  else if (shape === 'heart') { ctx.moveTo(x, y + h / 2); ctx.bezierCurveTo(x - w * .72, y + h * .06, x - w * .56, y - h * .62, x - w * .2, y - h * .49); ctx.bezierCurveTo(x - w * .09, y - h * .45, x - w * .02, y - h * .38, x, y - h * .29); ctx.bezierCurveTo(x + w * .02, y - h * .38, x + w * .09, y - h * .45, x + w * .2, y - h * .49); ctx.bezierCurveTo(x + w * .56, y - h * .62, x + w * .72, y + h * .06, x, y + h / 2); }
  else ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU);
}
const cover = (ctx, mode, color, alpha, w, h) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };
/** A booth print: the colour goes, the contrast comes up. Blend modes rather than ctx.filter, which Safari ignores. */
function developed(kit, n, w, h, tone, tint) {
  const near = [1, 1.12, 1.05, 1.1, 1.18][n % 5], img = kit.photo(n, w * near, h * near), out = canvas(w * 1.4, h * 1.4), ctx = out.getContext('2d'), W = out.width, H = out.height;
  const lay = () => ctx.drawImage(img, (W - img.width) / 2, (H - img.height) * .4); lay();
  if (tone === 'colour') return out;
  cover(ctx, 'saturation', '#808080', 1, W, H);
  const flat = canvas(W, H); flat.getContext('2d').drawImage(out, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = .85; ctx.drawImage(flat, 0, 0);
  if (tone === 'tint') { cover(ctx, 'multiply', shade(tint, .5), 1, W, H); cover(ctx, 'screen', shade(tint, -.55), .7, W, H); }
  return out;
}
const strip = (kit, o, from) => {
  const color = CARD[o.card], pitch = Math.min(320, 1048 / o.shots), h = 38 + o.shots * pitch + 208, ph = pitch - 20, pw = Math.min(332, ph * ratio[o.shape]), w = Math.max(364, pw + 92);
  return make(w, h, (ctx) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .13; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(kit.art('crease'), 0, 0, w, h); ctx.globalAlpha = .08; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(kit.art('weave'), 0, 0, w, h, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (let i = 0; i < o.shots; i++) {
      const x = w / 2 + (i % 2 ? 7 : -5), y = 34 + pitch * (i + .5);
      ctx.save(); cut(ctx, o.shape, x, y, pw, ph); ctx.clip(); ctx.drawImage(developed(kit, i + from, pw, ph, o.tone, color), x - pw / 2, y - ph / 2, pw, ph);
      ctx.strokeStyle = '#00000038'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = inkOn(color) === '#fff' ? '#fff' : INK; const top = h - 208;
    put(ctx, kit.amount, w / 2, top + 94, P.show, 128, w - 64); put(ctx, kit.line, w / 2, top + 145, P.sans, 34, w - 64); put(ctx, kit.period.split(' · ').at(-1), w / 2, top + 181, P.thin, 27, w - 48);
    rub(ctx, .1, w, h); ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff26', '#ffffff00', '#ffffff14', '#0000001a'); ctx.fillRect(0, 0, w, h);
  });
};
const print = (kit, o, whole) => make(516, 464, (ctx, w, h) => {
  if (whole) ctx.drawImage(kit.photo(0, w, h), 0, 0, w, h);
  else { const [, a, b, c] = QUILTS[o.colours]; ctx.fillStyle = b; ctx.fillRect(0, 0, w, h); ctx.fillStyle = c; ctx.globalAlpha = .75; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.moveTo(w / 2, h * .62); ctx.arc(w / 2, h * .62, 520, i / 16 * TAU, (i + .5) / 16 * TAU); ctx.fill(); } ctx.globalAlpha = 1; disc(ctx, w / 2, h * .62, 176); ctx.fillStyle = a; ctx.fill(); P.grain(ctx, w, h, .14); }
  ctx.fillStyle = fade(ctx, 0, 0, w, h, '#ffffff33', '#ffffff00', '#ffffff00', '#ffffff1f'); ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#00000040'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
});

// ---------- ink ----------
/** Same tired eyes on all of them. */
function head(ctx, roll, x, y, s, dark, back) {
  const at = (points) => points.map(([u, v, sharp]) => [x + u * s, y + v * s, sharp]), skull = at([[-1.02, .16], [-.98, -.36], [-.84, -1.2, 1], [-.36, -.74], [0, -.68], [.36, -.74], [.88, -1.14, 1], [.98, -.32], [1.02, .18], [.7, .68], [0, .8], [-.7, .68]]);
  const mark = dark ? PAPER : INK, shape = blot(ctx, skull, roll, dark ? INK : PAPER);
  if (!dark) { ctx.save(); ctx.clip(shape); blot(ctx, at([[.02, -1.4], [.06, -.3], [.14, .32], [.5, .48], [1, .36], [1.3, .1], [1.2, -1.4]]), roll); ctx.restore(); }
  pen(ctx, skull, roll, s * .1);
  if (back) return;
  for (const f of [-1, 1]) {
    const ex = x + f * s * .43, ey = y - s * .06, r = s * .25;
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(ex, ey, r, -.1, Math.PI + .1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = !dark && f < 0 ? INK : PAPER; ctx.lineWidth = s * .05; ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex - s * .05, ey + r * .06, r * .58, 0, Math.PI); ctx.fill();
    pen(ctx, [[ex - r * 1.3, ey - f * r * .22], [ex, ey - r * .3], [ex + r * 1.3, ey + f * r * .22]], roll, s * .1, !dark && f > 0 ? PAPER : mark, true);
    for (const v of [.3, .46]) pen(ctx, at([[f * .72, v], [f * 1.02, v - .02], [f * 1.34, v + (v - .4) * .7]]), roll, s * .035, INK, true);
  }
  pen(ctx, at([[-.2, .42], [-.1, .52], [0, .38], [.1, .52], [.2, .42]]), roll, s * .055, mark, true);
  ctx.fillStyle = dark ? PAPER : INK; ctx.fill(trace(at([[-.09, .26], [.09, .26], [0, .38]]), roll));
}
/** A tail, an arm or a leg: an ink line with fur down the middle. */
const limb = (ctx, roll, points, width, fur) => { pen(ctx, points, roll, width, INK, true); if (fur !== INK) { ctx.strokeStyle = fur; ctx.lineWidth = width - 8; ctx.stroke(trace(points, roll, 0, true)); } };
const CRITTERS = {
  scroller: () => make(330, 190, (ctx) => {
    const roll = dice(3), body = [[86, 176, 1], [84, 132], [128, 96], [196, 84], [262, 100], [288, 142], [286, 176, 1]];
    limb(ctx, roll, [[270, 150], [318, 140], [306, 92], [318, 60]], 22, INK);
    ctx.save(); ctx.clip(blot(ctx, body, roll, PAPER)); blot(ctx, [[190, 60], [186, 120], [236, 142], [300, 128], [320, 60]], roll); ctx.restore(); pen(ctx, body, roll, 6);
    pen(ctx, [[226, 162], [216, 140], [250, 132], [272, 154]], roll, 5, PAPER, true); limb(ctx, roll, [[244, 172], [270, 173], [292, 172]], 20, PAPER);
    head(ctx, roll, 102, 98, 58);
    ctx.save(); ctx.translate(24, 148); ctx.rotate(-.42); ctx.beginPath(); ctx.roundRect(-12, -27, 24, 54, 6); ctx.fillStyle = '#ffb52e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
    for (const y of [160, 175]) limb(ctx, roll, [[104, y], [66, y + 2], [34, y - 3]], 19, PAPER);
  }),
  sitter: () => make(170, 290, (ctx) => {
    const roll = dice(9), body = [[24, 190, 1], [20, 138], [48, 92], [96, 92], [126, 138], [122, 190, 1]];
    limb(ctx, roll, [[104, 176], [148, 196], [122, 236], [152, 276]], 17, INK);
    blot(ctx, body, roll); pen(ctx, body, roll, 5); for (const f of [-1, 1]) for (const v of [74, 84]) pen(ctx, [[72 + f * 38, v], [72 + f * 54, v - 1], [72 + f * 68, v + (v - 77) * .8]], roll, 2.4, INK, true); head(ctx, roll, 72, 66, 46, true, true);
    pen(ctx, [[40, 182], [36, 154], [56, 144]], roll, 3.5, PAPER, true); pen(ctx, [[106, 182], [110, 154], [90, 144]], roll, 3.5, PAPER, true);
  }),
  hanger: () => make(170, 330, (ctx) => {
    const roll = dice(5), body = [[46, 120], [116, 120], [122, 200], [118, 262], [80, 276], [42, 262], [40, 200]];
    limb(ctx, roll, [[108, 246], [146, 262], [150, 306], [128, 316]], 17, INK); for (const [x, f] of [[60, -1], [100, 1]]) limb(ctx, roll, [[x, 250], [x + f * 4, 290], [x + f * 10, 312]], 24, INK);
    blot(ctx, body, roll); blot(ctx, ring(81, 214, 23, 40), roll, PAPER); for (const [x, f] of [[44, -1], [118, 1]]) limb(ctx, roll, [[x - f * 6, 140], [x + f * 10, 80], [x, 16]], 23, INK);
    for (const x of [44, 118]) { limb(ctx, roll, [[x - 7, 18], [x + 7, 18]], 25, PAPER); for (const d of [-4, 4]) pen(ctx, [[x + d, 17], [x + d, 26]], roll, 3, INK, true); }
    head(ctx, roll, 81, 112, 50, true);
  }),
};
const flower = (s) => make(s, s, (ctx) => { const roll = dice(s); ctx.translate(s / 2, s / 2); ctx.fillStyle = INK; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; ctx.fill(trace(ring(Math.cos(a) * s * .27, Math.sin(a) * s * .27, s * .175), roll, s * .03)); } ctx.fillStyle = PAPER; ctx.fill(trace(ring(0, 0, s * .12), roll, s * .03)); });
const star = (s) => make(s, s, (ctx) => { const roll = dice(s), points = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, r = s * (i % 2 ? .2 : .46); return [s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 1]; }); ctx.fillStyle = s % 4 ? PAPER : INK; ctx.fill(trace(points, roll, s * .04)); pen(ctx, points, roll, Math.max(3, s * .05)); });
const dot = (s) => make(s, s, (ctx) => { disc(ctx, s / 2, s / 2, s / 2); ctx.fillStyle = '#f7941e'; ctx.fill(); });

export const booth = {
  name: 'Photo booth', lettering: 'marker', words: 'name',
  options: {
    card: own('Strip', CARD), shape: pick('Photo shape', FRAMES), main: pick('Big photo', { person: 'Just you', photo: 'Whole photo' }), shots: range('Photos on the strip', 3, 5, 4), tone: pick('Strip photos', { bw: 'Black and white', tint: 'Tinted', colour: 'Colour' }),
    quilt: pick('Patchwork', { mix: 'A mix', flowers: 'Flowers', checks: 'Checks', denim: 'Denim' }), colours: pick('Patchwork colours', Object.fromEntries(Object.entries(QUILTS).map(([key, [name]]) => [key, name]))),
    ink: pick('Ink drawings', { cats: 'Cats', flowers: 'Flowers', stars: 'Stars', none: 'None' }), cloth: own('Background', CLOTH), stats: pick('Stats as', SHAPES),
  },
  /** Linen with a few squares of a see-through picture showing. */
  backing(ctx, _, o) {
    const color = CLOTH[o.cloth], { width: w, height: h } = ctx.canvas, roll = dice(6);
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = roll() * w, y = roll() * h, r = 120 + roll() * 260, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? '#ffffff1f' : '#0000000a'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    rub(ctx, o.cloth === 'black' ? .14 : .5, w, h);
    for (const [x, y, cols, rows] of [[14, 520, 3, 9], [954, 950, 3, 7], [430, 1590, 5, 4]]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (roll() > .35) { ctx.fillStyle = (r + c) % 2 ? '#7a748030' : '#ffffff5c'; ctx.fillRect(x + c * 42, y + r * 42, 42, 42); }
  },
  build(kit, o, seed) {
    // Half of the shuffles swap left and right. Pieces drift less than on other boards: this one is about straight edges.
    const b = board(kit, seed), flip = seed && dice(seed + 3)() > .5, side = (x) => (flip ? 1080 - x : x), dark = o.cloth === 'black', ink = dark ? '#fff' : INK;
    const lay = (id, label, part, x, y, r = 0, s = 1, loose = .3) => {
      const at = { x: side(x), y, r: flip ? -r : r }; b.add(id, label, part, at.x, y, at.r, s);
      const p = b.layers.at(-1); for (const k of ['x', 'y', 'r']) p[k] = at[k] + (p[k] - at[k]) * loose;
    };
    const card = strip(kit, o, seed % 5), top = 950 - card.h / 2, low = 950 + card.h / 2, plain = o.stats === 'type' && kit.stats.length;
    lay('tiles-1', 'Patchwork', quilt(kit, o, 2.35, 2, 1 + seed % 5), 677, 662);
    lay('tiles-2', 'More patchwork', quilt(kit, o, 2, plain ? 1 : 3, 3 + seed % 5), 702, plain ? 1323 : 1469);
    lay('strip', 'Photo strip', card, 518 - card.w / 2, 950, -3);
    const you = o.main === 'person' && kit.person(500, 560), alone = you && !you.whole; lay('photo', 'Photo', print(kit, o, !alone), 764, 1034);
    if (alone) { const big = b.layers.at(-1); b.add('person', 'You, cut out', you, big.x, big.y + 228 - you.h / 2, 0, 1, { on: big }); Object.assign(b.layers.at(-1), { x: big.x, y: big.y + 228 - you.h / 2, r: 0 }); }
    b.words(side(794), kit.words.length > 12 ? 272 : 312, { most: kit.words.length > 24 ? 18 : 12, size: 104, r: flip ? 4 : -4, wide: 480, color: INK });
    // Bare type needs bare linen, so then the lower patches make room for it.
    const spots = plain ? [[656, 1474], [656, 1606], [956, 584], [956, 722], [656, 1738], [956, 1408]] : [[702, 1469], [702, 1615], [956, 584], [956, 722], [590, 1236, -2], [956, 1408]];
    mixOf(seed, kit.stats).forEach((item, n) => { const [x, y, r] = spots[n], as = o.stats === 'mix' ? MIXED[n] : o.stats; lay(`stat-${item.label}`, `${item.value} ${item.label}`, { tile: () => plaque(kit, o, item, n), slip: () => slip(kit, item, n), type: () => ({ ...caption(item, ink), printed: true }) }[as](), x, y, r, 1, as === 'type' ? .1 : .3); });
    b.cat(side(966), 1212, flip ? -5 : 5, () => P.dieCut(kit.cat, 176, 8));
    lay('type', kit.type, { printed: true, ...make(184, 150, (ctx, w) => { ctx.fillStyle = ink; type(ctx, `The ${kit.type}`, 2, 28, 32, w - 4); TYPES[kit.type].says.flatMap((l) => inTwo(l, 12)).forEach((l, i) => type(ctx, l, 2, 62 + i * 28, 26, w - 4, P.thin)); }) }, 960, 1610);
    if (o.ink === 'none') return b.layers;
    // Black ink on black cloth gets a pale edge.
    const drawn = (part) => (dark ? P.dieCut(part.img, part.w, 5, PAPER) : part), cats = o.ink === 'cats', [mark, name] = o.ink === 'stars' ? [star, 'Star'] : [flower, 'Flower'];
    if (cats) { lay('ink-1', 'Cat on its phone', drawn(CRITTERS.scroller()), 624 - card.w, top - 54, -3, .9); lay('ink-2', 'Cat looking away', drawn(CRITTERS.sitter()), 628, 500, 0, .8); lay('ink-3', 'Cat hanging on', drawn(CRITTERS.hanger()), 582 - card.w, low + 108, 2, .74); }
    [[52, 1130, 44], [1004, 452, 60], ...(cats ? [] : [[538 - card.w, top + 6, 142], [600, 512, 98], [546 - card.w, low + 56, 118]])].forEach(([x, y, s], i) => lay(`mark-${i}`, `${name} ${i + 1}`, drawn(mark(s)), x, y, i * 17 - 12));
    [[420, 170, 22], [1052, 862, 18], [438, 1716, 24]].forEach(([x, y, s], i) => lay(`dot-${i}`, `Orange dot ${i + 1}`, dot(s), x, y));
    return b.layers;
  },
};
