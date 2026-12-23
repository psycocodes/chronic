import * as P from '../keepsake-parts.js';
import { H, W, canvas } from '../keepsake.js';
import { C, board, mixOf, paint, pick } from '../keepsake-common.js';

const { dice, fill, make, put, shade } = P;
const INK = '#2c0f1d', type = (s) => `${s}px ChronicTypewriter14`;

// ---------- ink and paper ----------
let tiles;
/** Two small tiles, repeated over everything that was printed: specks for the paper, and gaps for ink that didn't take. */
const speckles = () => tiles ??= [
  (v) => (v < 0 ? [70, 8, 32, (-v) ** 1.4 * 300] : [255, 246, 234, v ** 1.4 * 220]),
  (v) => [0, 0, 0, (v - .2) * 420],
].map((speck, big) => {
  const size = 384, tile = canvas(size, size), ctx = tile.getContext('2d'), image = ctx.createImageData(size, size), step = 2 + big;
  const clump = Array.from({ length: (size / step) ** 2 }, Math.random);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) image.data.set(speck(Math.random() * 1.1 + clump[(y / step | 0) * (size / step) + (x / step | 0)] * .9 - 1), i);
  ctx.putImageData(image, 0, 0);
  return tile;
});
function speck(ctx, tile, mode, alpha) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
const grain = (ctx, much = .4) => speck(ctx, speckles()[0], 'source-atop', much);
/** Draws in ink that didn't quite take. */
function inked(ctx, w, h, draw, worn = .8) {
  const { img } = make(w, h, (c) => { c.save(); draw(c); c.restore(); speck(c, speckles()[1], 'destination-out', worn); });
  ctx.drawImage(img, 0, 0, w, h);
}
/** One line from a tired typewriter: no two letters sit level, and a second colour shows behind them. */
function typed(ctx, text, x, y, size, { wide = 999, align = 'left', color = INK, seed = 1 } = {}) {
  ctx.font = type(size); ctx.textAlign = 'left';
  const s = Math.min(size, size * wide / ctx.measureText(text).width); ctx.font = type(s);
  const start = align === 'center' ? x - ctx.measureText(text).width / 2 : x;
  for (const [tint, off, alpha] of [['#d8506f', s * .05, .4], [color, 0, 1]]) {
    const roll = dice(seed + text.length); let at = start + off; ctx.fillStyle = ctx.strokeStyle = tint; ctx.globalAlpha = alpha;
    for (const c of text) {
      ctx.save(); ctx.translate(at, y + off * .6 + (roll() - .5) * s * .09); ctx.rotate((roll() - .5) * .05); ctx.lineWidth = s * (.01 + roll() ** 2 * .06);
      ctx.fillText(c, 0, 0); ctx.strokeText(c, 0, 0); ctx.restore(); at += ctx.measureText(c).width;
    }
  }
  ctx.globalAlpha = 1;
}
const wrap = (ctx, text, wide) => text.split(' ').reduce((lines, word) => { const next = `${lines.at(-1)} ${word}`.trim(); if (lines.at(-1) && ctx.measureText(next).width > wide) lines.push(word); else lines[lines.length - 1] = next; return lines; }, ['']);

// ---------- pictures ----------
/** A small print with a paper edge. The two-ink one is a grey picture printed over a flat colour that slipped. */
const print = (draw, w, h, o, tint) => make(w, h, (ctx) => {
  const e = 11, pw = w - e * 2, ph = h - e * 2; fill(ctx, '#ece6d9', 0, 0, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(e, e, pw, ph); ctx.clip(); ctx.translate(e, e);
  if (o.finish === 'duo') {
    fill(ctx, shade(tint, .3), 7, 5, pw, ph);
    const { img } = make(pw, ph, (c) => { draw(c, pw, ph); c.globalCompositeOperation = 'saturation'; fill(c, '#888', 0, 0, pw, ph); c.globalCompositeOperation = 'screen'; fill(c, shade(C[o.stampInk], -.45), 0, 0, pw, ph); });
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(img, 0, 0, pw, ph);
  } else {
    draw(ctx, pw, ph);
    if (o.finish === 'grainy') { ctx.globalCompositeOperation = 'multiply'; fill(ctx, '#ffeed2', 0, 0, pw, ph); ctx.globalCompositeOperation = 'screen'; fill(ctx, '#2b1020', 0, 0, pw, ph); }
  }
  ctx.restore();
  if (o.finish !== 'plain') grain(ctx, .34);
});
const photo = (kit, n, w, h, o, tint) => print((ctx, pw, ph) => ctx.drawImage(kit.photo(n, pw, ph), 0, 0, pw, ph), w, h, o, tint);
/** Head and shoulders on a plain wall. A photo nobody was cut out of fills the whole print. */
const passport = (kit, w, h, o, tint) => print((ctx, pw, ph) => {
  const { img, w: iw, h: ih } = kit.person(pw * 4, ph * 4), cut = img.getContext ? img.getContext('2d').getImageData(1, 1, 1, 1).data[3] < 200 : true;
  const s = cut ? Math.max(pw * .92 / iw, ph * .9 / ih) : Math.max(pw / iw, ph / ih);
  ctx.fillStyle = P.fade(ctx, 0, 0, pw, ph, shade(tint, .1), shade(tint, -.2)); ctx.fillRect(0, 0, pw, ph);
  ctx.drawImage(img, (pw - iw * s) / 2, cut ? ph * .1 : 0, iw * s, ih * s);
}, w, h, o, tint);
const catPrint = (kit, w, h, o, tint) => print((ctx, pw, ph) => {
  fill(ctx, tint, 0, 0, pw, ph); ctx.fillStyle = shade(tint, -.16);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(pw / 2, ph * .5); ctx.arc(pw / 2, ph * .5, ph, a, a + .17); ctx.fill(); }
  const s = Math.min(pw * .92 / kit.cat.width, ph * .74 / kit.cat.height), cw = kit.cat.width * s, ch = kit.cat.height * s; ctx.drawImage(kit.cat, (pw - cw) / 2, ph * .8 - ch, cw, ch);
  fill(ctx, INK, 0, ph * .8, pw, ph * .2); ctx.fillStyle = '#fff3dc'; put(ctx, `The ${kit.type}`, pw / 2, ph * .93, P.show, 50, pw - 24);
}, w, h, o, tint);

// ---------- the card ----------
const habits = { Checker: 'Checks the phone, puts it down, checks that it is down.', 'Night Owl': 'Says good night, then does not have one.', Pacer: 'Can put the phone down. There are witnesses.' };
const reports = {
  strict: ({ name, spent, app, habit, unlocks }) => `${name} spent ${spent}. ${app && `Last seen on ${app}. `}${habit} Asked to stop, the subject said "one second".${unlocks && ` That was ${unlocks} unlocks ago.`}`,
  worried: ({ name, spent, app, habit }) => `${name} spent ${spent} and did not call once. ${app && `${app} hears more from ${name} than we do. `}${habit} We are not angry. There is soup in the fridge.`,
  proud: ({ name, spent, app, habit }) => `Outstanding work. ${name} spent ${spent} and barely blinked. ${app && `Shows real loyalty to ${app}. `}${habit} Ready for promotion to a bigger phone.`,
};
const card = (kit, o) => make(780, 1290, (ctx, w, h) => {
  const line = C[o.lines], app = kit.apps[0]?.name ?? '', unlocks = kit.items.find((i) => i.label === 'unlocks')?.value ?? '';
  fill(ctx, CARDS[o.card], 0, 0, w, h); P.crease(ctx, w, h, kit.art, .07); grain(ctx, .2);
  inked(ctx, w, h, (c) => {
    c.strokeStyle = c.fillStyle = shade(line, -.1); c.lineWidth = 1.8;
    const rule = (y, x0 = 40, x1 = w - 40) => { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };
    [44, 110, 338, 346, 398, 735, 787, 1242].forEach((y) => rule(y)); for (let y = 444; y < 715; y += 46) rule(y);
    c.beginPath(); c.moveTo(426, 735); c.lineTo(426, 1242); c.stroke();
    put(c, 'PHONE USE RECORD', 300, 89, P.mono, 33, 420);
    for (const [text, x, y] of [['SUBJECT', 42, 142], ['REPORT', 42, 380], [o.rows === 'apps' ? 'KNOWN APPS' : 'EVIDENCE', 42, 771], ['TYPE', 446, 771]]) put(c, text, x, y, P.thin, 22, 300, 'left');
    put(c, kit.period, 42, 322, P.thin, 19, 440, 'left');
  }, .5);
  inked(ctx, w, h, (c) => {
    // A long name is signed on two lines.
    c.font = P.hand(92); const [one, ...more] = wrap(c, kit.name, 430), names = more.length ? [one, more.join(' ')] : [one], tall = more.length ? 70 : 118;
    c.save(); c.translate(62, more.length ? 219 : 262); c.rotate(-.045); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 3.5;
    names.forEach((n, i) => put(c, n, i * 26, i * tall * .84, P.hand, tall, 420 - i * 26, 'left'));
    const long = c.measureText(names.at(-1)).width, y = (names.length - 1) * tall * .84 + 24; c.beginPath(); c.moveTo(-6, y + 6); c.quadraticCurveTo(long * .6, y - 8, long + 40, y - 3); c.stroke(); c.restore();
    const text = reports[o.report]({ name: kit.name, spent: `${kit.amount} ${kit.line}`, app, habit: habits[kit.type] ?? '', unlocks });
    let s = 37, lines; do { s -= 1; c.font = type(s); lines = wrap(c, text, 670); } while (lines.length > 6);
    lines.forEach((l, i) => typed(c, l, w / 2 + 4, 439 + ((6 - lines.length >> 1) + i) * 46, s, { align: 'center', wide: 690, seed: i }));
    const rows = (o.rows === 'apps' ? kit.apps.map((a) => [a.name, a.time]) : kit.items.map((i) => [i.label[0].toUpperCase() + i.label.slice(1), i.value])).slice(0, 4);
    (rows.length ? rows : [['None found.', ''], ['We looked.', '']]).forEach(([name, value], i) => {
      c.font = type(28); const right = Math.min(150, c.measureText(value).width); typed(c, name, 44, 828 + i * 40, 28, { wide: 350 - right, seed: i }); typed(c, value, 410 - right, 828 + i * 40, 28, { wide: 150, seed: i + 9 });
    });
  }, .55);
  // Their type goes on last, with a rubber stamp.
  ctx.save(); ctx.translate(446, 800); ctx.globalCompositeOperation = 'multiply';
  inked(ctx, 310, 170, (c) => { c.translate(155, 85); c.rotate(-.09); boxed(c, 284, 116, C[o.stampInk]); put(c, kit.type.toUpperCase(), 0, 10, P.show, 74, 250); put(c, 'CONFIRMED', 0, 40, P.sans, 20, 240); }, 1);
  ctx.restore();
  ctx.fillStyle = P.fade(ctx, 0, 0, w, h, '#ffffff2b', '#ffffff00', '#5a30301f'); ctx.fillRect(0, 0, w, h);
});
/** The double edge of a rubber stamp, centred. Leaves the ink ready for what goes inside. */
function boxed(ctx, w, h, color) { ctx.strokeStyle = ctx.fillStyle = shade(color, -.12); ctx.lineWidth = 6; P.round(ctx, -w / 2, -h / 2, w, h, 12); ctx.stroke(); ctx.lineWidth = 2; P.round(ctx, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 7); ctx.stroke(); }

// ---------- figures ----------
const tints = ['#f0c24b', '#8fc3b4', '#f2a3b3', '#a9bfe6', '#f08c5a', '#cfd98a'];
const paperBit = (w, h, color, shape, draw) => make(w, h, (ctx) => { shape(ctx); ctx.fillStyle = color; ctx.fill(); grain(ctx, .26); inked(ctx, w, h, draw, .5); });
const FIGURES = {
  tab: (item, n) => paperBit(236, 112, tints[n % 6], (ctx) => P.round(ctx, 0, 0, 236, 112, [22, 22, 3, 3]), (ctx) => { typed(ctx, item.value, 118, 64, 56, { align: 'center', wide: 204 }); ctx.fillStyle = INK; put(ctx, item.label.toUpperCase(), 118, 94, P.sans, 20, 200); }),
  stamp: (item, n, o) => paperBit(240, 134, '#ece5d6', (ctx) => { ctx.beginPath(); for (const [x, y] of [[3, 5], [90, 0], [237, 4], [240, 70], [235, 131], [120, 134], [0, 129]]) ctx.lineTo(x, y); ctx.closePath(); }, (ctx) => { ctx.translate(120, 67); ctx.rotate(n % 2 ? .035 : -.045); boxed(ctx, 212, 102, C[o.stampInk]); put(ctx, item.value, 0, 12, P.show, 68, 184); put(ctx, item.label.toUpperCase(), 0, 37, P.sans, 18, 184); }),
  // Punched into plastic tape: the letters turn white where it stretches.
  punch: (item, n) => make(236, 112, (ctx) => [[item.value, 0, 0, 62, 46], [item.label.toUpperCase(), 10, 66, 46, 29]].forEach(([text, x, y, h, size]) => {
    ctx.font = P.mono(size); const w = Math.min(226, ctx.measureText(text).width * 1.12 + 34), color = ['#b3242e', '#22304f', '#1f6b4a', '#2a2730'][n % 4];
    fill(ctx, P.fade(ctx, 0, y, 0, y + h, shade(color, .3), color, color, shade(color, -.3)), x, y, w, h);
    ctx.save(); ctx.translate(x + w / 2, y + h / 2 + size * .33); ctx.scale(1.12, 1); for (const [dx, tint] of [[1.8, shade(color, -.5)], [0, '#f7f3ea']]) { ctx.fillStyle = tint; put(ctx, text, dx, dx, P.mono, size, (w - 28) / 1.12); } ctx.restore();
    fill(ctx, '#ffffff30', x, y + 4, w, h * .1);
  })),
  tag: (item, n) => paperBit(240, 118, ['#dcb782', '#e9dfc8'][n % 2], (ctx) => { ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(240, 0); ctx.lineTo(240, 118); ctx.lineTo(34, 118); ctx.lineTo(0, 86); ctx.lineTo(0, 32); ctx.closePath(); ctx.moveTo(40, 59); ctx.arc(29, 59, 11, 0, 7, true); }, (ctx) => { ctx.strokeStyle = '#a34a35'; ctx.lineWidth = 7; P.disc(ctx, 29, 59, 14); ctx.stroke(); typed(ctx, item.value, 141, 66, 54, { align: 'center', wide: 172 }); ctx.fillStyle = INK; put(ctx, item.label.toUpperCase(), 141, 97, P.sans, 20, 172); }),
};
const mixed = ['tab', 'punch', 'tag', 'stamp'];

// ---------- the drawing ----------
/** A hand-inked line, thick where the pen was pressed. */
function pen(ctx, points, thick, roll) {
  let press = 1;
  for (let i = 1; i < points.length; i++) { press = press * .7 + (.45 + roll() * 1.1) * .3; ctx.lineWidth = thick * press; ctx.beginPath(); ctx.moveTo(...points[i - 1]); ctx.lineTo(...points[i]); ctx.stroke(); }
}
const along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), ring = (x, y, rx, ry = rx, from = 0, to = 6.4) => along(26, (t) => [x + Math.cos(from + t * (to - from)) * rx, y + Math.sin(from + t * (to - from)) * ry]);
function leaf(ctx, from, long, wide, roll) {
  for (const side of [-1, 1]) pen(ctx, along(44, (t) => [from + t * long, side * (Math.sin(Math.PI * t ** .8) * wide + (t > .08 && t < .94 ? (t * 11 % 1) * 9 : 0))]), 7, roll);
  pen(ctx, along(12, (t) => [from + t * long * .8, Math.sin(t * 5) * 4]), 4, roll);
}
const turn = (ctx, a, draw) => { ctx.save(); ctx.rotate(a); draw(); ctx.restore(); };
const DRAWN = {
  flower(ctx, roll) {
    [[-.2, 215, 40], [.75, 190, 44], [1.75, 235, 48], [3.05, 210, 38], [4.1, 205, 44]].forEach(([a, long, wide]) => turn(ctx, a, () => leaf(ctx, 84, long - 84 + 20, wide, roll)));
    [[.32, 190], [2.4, 200], [5.05, 205], [3.6, 180]].forEach(([a, long]) => turn(ctx, a, () => { pen(ctx, [[96, 0], [130, 5], [long - 20, 0]], 9, roll); pen(ctx, ring(long, 0, 21), 6, roll); pen(ctx, ring(long + 4, 3, 12, 15, 1, 4), 4, roll); }));
    for (let i = 0; i < 5; i++) turn(ctx, i * 1.257 - 1.5, () => {
      const petal = along(30, (t) => { const a = (t - .5) * 5.3; return [80 + Math.cos(a) * 52, Math.sin(a) * 49 + Math.sin(a * 5) * 3]; });
      // Clears what's behind the petal, so it sits in front.
      ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); petal.forEach((p) => ctx.lineTo(...p)); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; pen(ctx, [[22, -9], ...petal, [22, 9]], 8, roll);
      for (const [y, long] of [[-13, 74], [0, 92], [13, 70]]) pen(ctx, along(6, (t) => [22 + t * (long - 22), y * (.5 + t)]), 6 - Math.abs(y) * .15, roll);
    });
    ctx.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? 20 : 33 + roll() * 9; ctx.lineTo(Math.cos(i / 18 * Math.PI) * r, Math.sin(i / 18 * Math.PI) * r); } ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; P.disc(ctx, 0, 0, 12); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; P.disc(ctx, 0, 0, 6); ctx.fill();
  },
  paw(ctx, roll) {
    const rub = (draw) => { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; draw(); ctx.restore(); }, oval = (x, y, rx, ry, a = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, 7); ctx.fill(); };
    const toes = [[-112, -42, 54, 60], [-42, -104, 54, 64], [42, -104, 54, 64], [112, -42, 54, 60]], arm = [[0, 40, 146, 112], [0, 160, 98, 110]];
    // Each part is drawn whole, then its inside is wiped, which leaves one outline round them all.
    [...arm, ...toes].forEach((s) => pen(ctx, ring(...s), 17, roll)); rub(() => [...arm, ...toes].forEach(([x, y, rx, ry]) => oval(x, y, rx - 3, ry - 3)));
    rub(() => ctx.fillRect(-200, 206, 400, 90)); for (let i = 0; i < 13; i++) pen(ctx, [[-88 + i * 14.6, 184 + roll() * 16], [-85 + i * 14.6, 206], [-90 + i * 14.6, 222 + roll() * 16]], 7, roll);
    toes.forEach(([x, y], i) => { oval(x * .97, y + 2, 23, 32, (i - 1.5) * .22); rub(() => pen(ctx, ring(x * .97 - 5, y - 2, 13, 20, 3, 4.6), 5, roll)); });
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(52, 0, 50, 46, 76, 66); ctx.bezierCurveTo(106, 94, 74, 134, 40, 116); ctx.bezierCurveTo(20, 106, -20, 106, -40, 116); ctx.bezierCurveTo(-74, 134, -106, 94, -76, 66); ctx.bezierCurveTo(-50, 46, -52, 0, 0, 0); ctx.fill();
    rub(() => { pen(ctx, along(10, (t) => [-30 - t * 26, 28 + t * 44]), 7, roll); pen(ctx, [[-20, 15], [-13, 13]], 7, roll); });
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) pen(ctx, along(4, (t) => [side * (128 - i * 6 - t * 16), 48 + i * 20 + t * 14]), 5, roll);
  },
  heart(ctx, roll) {
    const at = (k) => along(64, (t) => { const a = t * Math.PI * 2; return [k * 9.4 * 16 * Math.sin(a) ** 3 * .85, -k * 8.2 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
    pen(ctx, at(1.08), 13, roll); ctx.beginPath(); at(.86).forEach((p) => ctx.lineTo(...p)); ctx.fill();
    // Cut away like a lino print, so the light falls on one side.
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) pen(ctx, along(14, (t) => { const a = 3.5 + t * 1.5; return [-52 + Math.cos(a) * (56 - i * 7), -34 + Math.sin(a) * (48 - i * 6) + i * 9]; }), 5.5 - i * .4, roll); ctx.restore();
    for (let i = 0; i < 22; i++) turn(ctx, i / 22 * Math.PI * 2, () => pen(ctx, [[176, 0], [190, 2], [i % 2 ? 208 : 228, 0]], 8, roll));
  },
  star(ctx, roll) {
    const tip = (i, r) => [Math.sin(i * Math.PI / 5) * r, -Math.cos(i * Math.PI / 5) * r], edge = (a, b) => along(12, (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    for (let i = 0; i < 10; i++) { pen(ctx, edge(tip(i, i % 2 ? 84 : 208), tip(i + 1, i % 2 ? 208 : 84)), 12, roll); pen(ctx, edge([0, 0], tip(i, i % 2 ? 84 : 208)), 5, roll); if (i % 2) for (let k = 1; k < 7; k++) { const a = tip(i, 84), b = tip(i + 1, 208), q = tip(i + 1, 208 * k / 7), t = k / 7; pen(ctx, [[a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t], q], 4, roll); } }
    [[-172, -150, 34], [182, -150, 26], [176, 176, 34], [-190, 150, 22]].forEach(([x, y, r]) => { for (const a of [0, .785, 1.571, 2.356]) { const s = a % 1.571 ? r * .5 : r; pen(ctx, [[x - Math.cos(a) * s, y - Math.sin(a) * s], [x, y], [x + Math.cos(a) * s, y + Math.sin(a) * s]], 6, roll); } });
  },
};
const drawing = (o) => make(480, 500, (ctx, w, h) => inked(ctx, w, h, (c) => { c.translate(w / 2, h / 2 - 8); c.strokeStyle = c.fillStyle = shade(C[o.stampInk], -.3); DRAWN[o.drawing](c, dice(4)); }, .5));

// ---------- what holds the photo ----------
const wire = () => make(92, 270, (ctx) => {
  const path = () => { ctx.beginPath(); ctx.moveTo(24, 84); ctx.lineTo(24, 214); ctx.arc(45, 214, 21, Math.PI, 0, true); ctx.lineTo(66, 46); ctx.arc(39, 46, 27, 0, Math.PI, true); ctx.lineTo(12, 224); ctx.arc(46, 224, 34, Math.PI, 0, true); ctx.lineTo(80, 92); };
  for (const [size, tint] of [[9, '#3c3438'], [6.5, '#8d8587'], [2.4, '#f4eee9']]) { ctx.lineWidth = size; ctx.strokeStyle = tint; path(); ctx.stroke(); }
});
const tape = () => make(210, 66, (ctx, w, h) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); for (let y = 0; y <= h; y += 6) ctx.lineTo(w - y / 6 % 2 * 5, y); for (let y = h; y >= 0; y -= 6) ctx.lineTo(y / 6 % 2 * 5, y); ctx.fillStyle = '#efdca6d6'; ctx.fill(); ctx.fillStyle = '#ffffff3d'; for (const x of [22, 70, 81, 150]) ctx.fillRect(x, 0, 5, h); grain(ctx, .14); });
const HOLDS = {
  clip: () => [wire(), 640, 430, -14], heart: (kit) => [P.cutout(kit.art('clip-heart'), 190), 640, 420, 12], tape: () => [tape(), 850, 318, 9],
  pin: (kit) => [P.cutout(kit.art('clip-red-pin'), 120), 870, 330, 4], bulldog: (kit) => [P.cutout(kit.art('clip-red'), 190), 850, 312, 22],
};

const PAPERS = { rose: '#c9677d', coral: '#e8745c', sun: '#e6b13c', moss: '#7f9a5c', teal: '#3f8c8a', sky: '#7fa6d8', plum: '#6d4668', night: '#2d3048' };
const CARDS = { cream: '#f2ecdf', butter: '#eedca0', pink: '#efc3c6', mint: '#c3dccb', sky: '#c0d3e6' };
export const file = {
  name: 'File', lettering: 'cutout', words: 'amount',
  options: {
    paper: { label: 'Paper', colors: PAPERS, start: 'rose' }, card: { label: 'Card', colors: CARDS, start: 'cream' }, lines: paint('Lines on the card', 'green red blue purple brown black'),
    report: pick('Report', { strict: 'Strict', worried: 'Worried', proud: 'Proud' }), rows: pick('Listed on the card', { apps: 'Top apps', stats: 'Stats' }),
    finish: pick('Prints', { grainy: 'Grainy', duo: 'Two inks', plain: 'As they are' }), small: pick('Small picture', { next: 'Second photo', last: 'Third photo', person: 'Passport photo' }),
    hold: pick('Held by', { clip: 'Paperclip', heart: 'Heart clip', tape: 'Tape', pin: 'Pin', bulldog: 'Bulldog clip' }),
    drawing: pick('Stamped drawing', { flower: 'Flower', paw: 'Paw', heart: 'Heart', star: 'Star', none: 'None' }), stampInk: paint('Stamp ink', 'red blue green purple hot navy black'),
    stats: pick('Stats as', { mix: 'A mix', tab: 'Index tabs', punch: 'Punched labels', tag: 'Tags', stamp: 'Rubber stamps' }),
  },
  backing(ctx, kit, o) {
    fill(ctx, PAPERS[o.paper], 0, 0, W, H);
    // The roller leaves broad bands, some with more ink.
    const roll = dice(8); for (let x = 0; x < W;) { const w = 70 + roll() * 190; ctx.fillStyle = P.fade(ctx, x, 0, x + w, 0, '#3a001000', roll() > .5 ? '#3a001014' : '#ffffff12', '#3a001000'); ctx.fillRect(x, 0, w, H); x += w * .8; }
    grain(ctx, .3);
    ctx.strokeStyle = '#2a101a8c'; ctx.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const x = roll() * W, y = roll() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (roll() - .5) * 50, y + roll() * 30, x + (roll() - .5) * 40, y + (roll() - .5) * 50); ctx.stroke(); }
  },
  build(kit, o, seed) {
    const b = board(kit, seed), [first, second, third] = mixOf(seed, ['#f0c24b', '#7fa8dc', '#ef8f7a']), [held, x, y, r] = HOLDS[o.hold](kit);
    // Shuffle only nudges things here, or they would cover the writing.
    const lay = (id, label, part, px, py, pr, s) => { if (!part) return; b.add(id, label, part, px, py, pr, s); const l = b.layers.at(-1); l.x = px + (l.x - px) * .2; l.y = py + (l.y - py) * .2; l.r = pr + (l.r - pr) * .5; };
    b.fix('card', card(kit, o), 450, 1114); b.layers[0].r = -3.5;
    const [left, right] = mixOf(seed, [[206, 1682, 10], [474, 1668, 5]]);
    lay('drawing', 'Stamped drawing', DRAWN[o.drawing] && { ...drawing(o), printed: true }, 838, 1590, 4, .86);
    lay('print', 'Big print', photo(kit, 0, 372, 482, o, first), 820, 560, 13);
    lay('hold', 'Holder', held, x, y, r);
    lay(...(kit.cat ? ['cat', 'Cat', catPrint(kit, 292, 372, o, third)] : ['print-3', 'Third print', photo(kit, 2, 292, 372, o, third)]), ...left);
    lay('small', 'Small picture', o.small === 'person' ? passport(kit, 270, 344, o, second) : photo(kit, o.small === 'last' ? 2 : 1, 270, 344, o, second), ...right);
    const spots = mixOf(seed, [[935, 885, 5], [940, 1015, -4], [932, 1145, 4], [940, 1275, -5], [712, 1846, -3], [950, 1838, 4]]);
    kit.stats.forEach((item, n) => lay(`stat-${item.label}`, `${item.value} ${item.label}`, FIGURES[o.stats === 'mix' ? mixed[n % 4] : o.stats](item, n, o), ...spots[n]));
    const long = kit.words.length > 30; b.words(long ? 530 : 440, 172, { most: long ? 18 : 12, size: 104, r: long ? -1 : -3, wide: long ? 960 : 800 });
    const top = b.layers.at(-1); if (top.id === 'words') top.s = Math.min(top.s, 310 / top.part.h);
    return b.layers;
  },
};
