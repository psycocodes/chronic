// A photo booth strip on linen, with painted tiles behind it and ink cats that won't get off.
import { canvas } from '../keepsake.js';
import * as P from '../keepsake-parts.js';
import { C, board, mixOf, paint, pick, range } from '../keepsake-common.js';

const { dice, disc, fade, inkOn, make, put, shade } = P;
const INK = '#1a171d', PAPER = '#fffdf7', TAU = Math.PI * 2, T = 146;
const own = (label, colors) => ({ ...paint(label, 'white'), colors, start: Object.keys(colors)[0] });
const CLOTH = { linen: '#ebe8e3', blush: '#f2dcdb', sky: '#d3e2ee', butter: '#faefcd', sage: '#d2ddcb', black: '#2b2830' };
const CARD = { cobalt: '#1b7fc6', red: '#cf3a2d', orange: '#ee7d2d', yellow: '#f3c634', green: C.green, pink: '#f391b8', lilac: '#ab98e2', black: '#242128' };
// Ground, second, deep, dark, pale, accent.
const GLAZES = { citrus: ['#f08a1c', '#f8c437', '#0f6b72', '#1d1b22', '#fbf3df', '#e04b1d'], delft: ['#3a6fd0', '#a8c8ec', '#1d3f97', '#14214a', '#f8f5ec', '#2752b8'], berry: ['#ef6a9b', '#ffc6d2', '#8d2050', '#3a1128', '#fff3ec', '#d8283f'], garden: ['#79b04a', '#f4d255', '#1f6549', '#14301f', '#fbf6e3', '#e9683b'] };
const SAYS = { Checker: ['Just checking the time.', 'Still no idea of the time.'], 'Night Owl': ['One more video.', 'That was four videos ago.'], Pacer: ['Can put the phone down.', 'Tells everyone about it.'] };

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
/** Glaze goes on in strokes and gathers at the edges. */
function daub(ctx, points, color, roll, s) {
  const path = trace(points, roll, s * .022);
  ctx.save(); ctx.fillStyle = color; ctx.fill(path); ctx.clip(path);
  const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  for (let i = 0; i < 7; i++) { ctx.globalAlpha = .1 + roll() * .16; ctx.strokeStyle = shade(color, i % 2 ? -.32 : .4); ctx.lineWidth = s * (.02 + roll() * .06); const at = y + roll() * h, tilt = (roll() - .5) * h * .5; ctx.beginPath(); ctx.moveTo(x, at); ctx.quadraticCurveTo(x + w / 2, at + tilt, x + w, at - tilt * .4); ctx.stroke(); }
  ctx.globalAlpha = .5; ctx.strokeStyle = shade(color, -.35); ctx.lineWidth = s * .016; ctx.stroke(path); ctx.restore();
}
const ring = (x, y, rx, ry = rx, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);
/** A leaf that points away from the middle. */
const leaf = (a, from, to, fat) => [[from, 0, 1], [from + (to - from) * .35, -fat], [from + (to - from) * .75, -fat * .8], [to, 0, 1], [from + (to - from) * .75, fat * .8], [from + (to - from) * .35, fat]].map(([x, y, sharp]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), sharp]);
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

// ---------- tiles ----------
// Each one paints in a square that runs from -1 to 1.
const MOTIFS = {
  rose(on, [a, b, c, d, w, e]) {
    on(b); corners.forEach(([x, y]) => { on(c, ring(x, y, .5)); on(a, ring(x, y, .24)); });
    for (let i = 0; i < 8; i++) on(i % 2 ? c : e, leaf(i / 8 * TAU, .16, i % 2 ? .66 : .84, i % 2 ? .13 : .2));
    on(w, ring(0, 0, .23)); on(d, ring(0, 0, .1));
  },
  eye(on, [a, b, c, d, w, e]) {
    on(w); corners.forEach(([x, y]) => { on(a, ring(x, y, .36)); });
    for (let i = 0; i < 5; i++) { const t = (i - 2) * .42; on(i % 2 ? b : e, leaf(t - Math.PI / 2, .5, .9, .11)); on(i % 2 ? e : b, leaf(t + Math.PI / 2, .5, .9, .11)); }
    on(c, [[-.92, 0, 1], [-.4, -.5], [.4, -.5], [.92, 0, 1], [.4, .5], [-.4, .5]]); on(w, [[-.7, 0, 1], [-.32, -.33], [.32, -.33], [.7, 0, 1], [.32, .33], [-.32, .33]]);
    on(a, ring(0, 0, .28)); on(d, ring(0, 0, .15)); on(w, ring(.07, -.08, .05));
  },
  tulip(on, [a, b, c, d, w, e]) {
    on(a); corners.forEach(([x, y]) => on(w, ring(x, y, .3)));
    on(c, [[-.05, 1], [-.04, .1], [.05, .1], [.05, 1]]); for (const f of [-1, 1]) on(c, [[0, .95, 1], [f * .5, .7], [f * .74, .12, 1], [f * .3, .36]]);
    on(e, [[0, .22], [-.44, .08], [-.5, -.62, 1], [-.2, -.34], [0, -.8, 1], [.2, -.34], [.5, -.62, 1], [.44, .08]]); on(b, [[0, .1], [-.18, -.1], [0, -.52, 1], [.18, -.1]]);
    for (const f of [-1, 1]) on(d, ring(f * .72, -.22, .09)); on(d, ring(0, -.06, .06));
  },
  arcs(on, [, b, c, d, w, e]) { on(c); [[b, 1.62], [e, 1.24], [w, .9], [d, .58], [b, .28]].forEach(([color, r]) => on(color, ring(-1, 1, r, r, 22))); },
  moon(on, [a, b, c, d, w]) {
    on(d); corners.forEach(([x, y]) => { on(c, ring(x, y, .42)); on(a, ring(x, y, .2)); });
    on(b, ring(-.04, 0, .56)); on(d, ring(.2, -.1, .45)); for (const [x, y, r] of [[.24, -.12, .2], [.62, .3, .12], [.5, -.56, .1]]) on(w, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i / 8 * TAU) * (i % 2 ? r * .4 : r), y + Math.sin(i / 8 * TAU) * (i % 2 ? r * .4 : r), 1]));
  },
};
const PATTERNS = { mix: ['rose', 'moon', 'eye', 'tulip', 'arcs', 'rose'], flowers: ['rose', 'tulip', 'tulip', 'rose'], eyes: ['eye', 'arcs', 'arcs', 'eye'], arcs: ['arcs'], nights: ['moon', 'eye'] };
const square = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
/** One glazed tile, or two in a row for a figure. `paintIt` gets a brush that works from -1 to 1. */
function tile(ctx, x, y, w, h, roll, turn, paintIt) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 5); ctx.clip(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(turn * Math.PI / 2);
  paintIt((color, shape = square) => daub(ctx, shape.map(([u, v, sharp]) => [u * w / 2, v * h / 2, sharp]), color, roll, h));
  ctx.rotate(-turn * Math.PI / 2);
  ctx.fillStyle = fade(ctx, -w / 2, -h / 2, w / 2, h / 2, '#ffffff5c', '#ffffff0d', '#ffffff00', '#ffffff24', '#0000001f'); ctx.fillRect(-w / 2, -h / 2, w, h);
  const u = w / 2 - 4, v = h / 2 - 4; ctx.lineWidth = 2.5; for (const [c, d] of [['#ffffff99', 1], ['#0000004d', -1]]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-d * u, d * v); ctx.lineTo(-d * u, -d * v); ctx.lineTo(d * u, -d * v); ctx.stroke(); }
  ctx.restore();
}
/** Tiles still in their cement, broken off wherever the piece ended. */
const wall = (o, cols, rows, seed) => make(cols * T, rows * T, (ctx, w, h) => {
  const roll = dice(seed), list = PATTERNS[o.tiles], glaze = GLAZES[o.glaze];
  ctx.fillStyle = '#d9d0c0'; ctx.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const name = list[(r * Math.ceil(cols) + c + seed) % list.length]; tile(ctx, c * T, r * T, T, T, roll, name === 'arcs' ? r % 2 * 2 + (r + c) % 2 : 0, (on) => MOTIFS[name](on, glaze)); }
});

// ---------- figures ----------
const inTwo = (text, most) => { const words = text.split(' '), half = Math.ceil(words.length / 2); return text.length > most && words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [text]; };
const type = (ctx, text, x, y, size, wide, font = P.sans, align = 'left') => put(ctx, text, x, y, font, size, wide, align);
/** House number tiles, with a figure for the number. */
const plaque = (o, item, n) => make(n < 2 ? T * 2 : 190, n < 2 ? T : 134, (ctx, w, h) => {
  const big = n < 2, room = w - (big ? 84 : 42);
  const [a, b, c, d, pale, e] = GLAZES[o.glaze], edge = n % 2 ? e : c, roll = dice(n + 40);
  tile(ctx, 0, 0, w, h, roll, 0, (on) => {
    on(edge); on(pale, [[-.92, -.62], [-.84, -.82], [.84, -.82], [.92, -.62], [.92, .62], [.84, .82], [-.84, .82], [-.92, .62]]);
    corners.forEach(([x, y]) => { on(n % 2 ? c : a, ring(x * .93, y * .88, .13, .26)); on(b, ring(x * .93, y * .88, .06, .12)); });
  });
  ctx.fillStyle = d; put(ctx, item.value, w / 2, h * .6, P.show, big ? 88 : 72, room); put(ctx, item.label, w / 2, h * .8, P.sans, 27, room);
});
const caption = (item, ink) => { const lines = inTwo(item.label, 12); return make(176, 82 + lines.length * 30, (ctx, w) => { ctx.fillStyle = ink; type(ctx, item.value, 2, 68, 88, w - 4, P.show); lines.forEach((l, i) => type(ctx, l, 3, 98 + i * 29, 29, w - 6)); }); };
const slip = (kit, item, n) => make(n === 4 ? 222 : 196, 122, (ctx, w, h) => { ctx.fillStyle = '#fdfcfa'; ctx.fillRect(0, 0, w, h); P.crease(ctx, w, h, kit.art, .1); ctx.fillStyle = INK; type(ctx, item.value, 18, 72, 82, w - 36, P.show); type(ctx, item.label, 19, 103, 28, w - 38); });
const SHAPES = { mix: 'A mix', tile: 'Painted tiles', slip: 'Paper labels', type: 'Just type' };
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
    ctx.globalAlpha = .13; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(kit.art('fabric-foil'), 0, 0, w, h); ctx.globalAlpha = .08; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(kit.art('weave'), 0, 0, w, h, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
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
const print = (kit, o) => make(516, 464, (ctx, w, h) => {
  if (o.main === 'photo') ctx.drawImage(kit.photo(0, w, h), 0, 0, w, h);
  else {
    const [, b, , , pale, e] = GLAZES[o.glaze], roll = dice(12), { img, w: pw, h: ph } = kit.person(w * .9, h * .93); ctx.save(); ctx.translate(w / 2, h / 2);
    daub(ctx, square.map(([x, y]) => [x * w / 2, y * h / 2, 1]), b, roll, h); for (let i = 0; i < 16; i++) daub(ctx, leaf(i / 16 * TAU, 120, 330, 34), i % 2 ? pale : e, roll, h);
    ctx.restore(); ctx.drawImage(img, (w - pw) / 2, h - ph, pw, ph);
  }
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
    card: own('Strip', CARD), shape: pick('Photo shape', FRAMES), main: pick('Big photo', { photo: 'Whole photo', person: 'Just you' }), shots: range('Photos on the strip', 3, 5, 4), tone: pick('Strip photos', { bw: 'Black and white', tint: 'Tinted', colour: 'Colour' }),
    tiles: pick('Tiles', { mix: 'A mix', flowers: 'Flowers', eyes: 'Eyes', arcs: 'Arches', nights: 'Late nights' }), glaze: pick('Tile colours', { citrus: 'Orange and teal', delft: 'Blue and white', berry: 'Pink and red', garden: 'Green and yellow' }),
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
    lay('tiles-1', 'Tiles', wall(o, 2.35, 2, 1 + seed % 5), 677, 662);
    lay('tiles-2', 'More tiles', wall(o, 2, plain ? 1 : 3, 3 + seed % 5), 702, plain ? 1323 : 1469);
    lay('strip', 'Photo strip', card, 518 - card.w / 2, 950, -3);
    lay('photo', 'Photo', print(kit, o), 764, 1034);
    b.words(side(794), kit.words.length > 12 ? 272 : 312, { most: kit.words.length > 24 ? 18 : 12, size: 104, r: flip ? 4 : -4, wide: 480, color: INK });
    // Bare type needs bare linen, so then the lower tiles make room for it.
    const spots = plain ? [[656, 1474], [656, 1606], [956, 584], [956, 722], [656, 1738], [956, 1408]] : [[702, 1469], [702, 1615], [956, 584], [956, 722], [590, 1236, -2], [956, 1408]];
    mixOf(seed, kit.stats).forEach((item, n) => { const [x, y, r] = spots[n], as = o.stats === 'mix' ? MIXED[n] : o.stats; lay(`stat-${item.label}`, `${item.value} ${item.label}`, { tile: () => plaque(o, item, n), slip: () => slip(kit, item, n), type: () => ({ ...caption(item, ink), printed: true }) }[as](), x, y, r, 1, as === 'type' ? .1 : .3); });
    b.cat(side(966), 1212, flip ? -5 : 5, () => P.dieCut(kit.cat, 176, 8));
    lay('type', kit.type, { printed: true, ...make(184, 150, (ctx, w) => { ctx.fillStyle = ink; type(ctx, `The ${kit.type}`, 2, 28, 32, w - 4); SAYS[kit.type]?.flatMap((l) => inTwo(l, 12)).forEach((l, i) => type(ctx, l, 2, 62 + i * 28, 26, w - 4, P.thin)); }) }, 960, 1610);
    if (o.ink === 'none') return b.layers;
    // Black ink on black cloth gets a pale edge.
    const drawn = (part) => (dark ? P.dieCut(part.img, part.w, 5, PAPER) : part), cats = o.ink === 'cats', [mark, name] = o.ink === 'stars' ? [star, 'Star'] : [flower, 'Flower'];
    if (cats) { lay('ink-1', 'Cat on its phone', drawn(CRITTERS.scroller()), 624 - card.w, top - 54, -3, .9); lay('ink-2', 'Cat looking away', drawn(CRITTERS.sitter()), 628, 500, 0, .8); lay('ink-3', 'Cat hanging on', drawn(CRITTERS.hanger()), 582 - card.w, low + 108, 2, .74); }
    [[52, 1130, 44], [1004, 452, 60], ...(cats ? [] : [[538 - card.w, top + 6, 142], [600, 512, 98], [546 - card.w, low + 56, 118]])].forEach(([x, y, s], i) => lay(`mark-${i}`, `${name} ${i + 1}`, drawn(mark(s)), x, y, i * 17 - 12));
    [[420, 170, 22], [1052, 862, 18], [438, 1716, 24]].forEach(([x, y, s], i) => lay(`dot-${i}`, `Orange dot ${i + 1}`, dot(s), x, y));
    return b.layers;
  },
};
