// Their own page from the web, blown up and cut together with everything else that was open.
import { H, W, canvas } from '../keepsake.js';
import * as P from '../keepsake-parts.js';
import { C, STAT_SHAPES, board, mixOf, paint, pick, statPiece } from '../keepsake-common.js';

const { dice, disc, fade, fill, inkOn, make, mono, put, round, sans, shade, thin } = P;
const INK = '#0d0c10', TAU = Math.PI * 2;
let ruler;
const wide = (text, size, gap) => { ruler ??= canvas(1, 1).getContext('2d'); ruler.font = sans(size); ruler.letterSpacing = gap; return ruler.measureText(text).width; };
const line = (ctx, ...points) => { ctx.beginPath(); points.forEach((p) => ctx.lineTo(...p)); ctx.stroke(); };
/** Bold and packed close, the way a magazine sets a headline. */
const tight = (ctx, text, x, y, size, wide, align = 'left') => {
  ctx.font = sans(size); ctx.letterSpacing = `${-size * .045}px`; const s = Math.min(size, size * wide / ctx.measureText(text).width);
  ctx.letterSpacing = `${-s * .045}px`; put(ctx, text, x, y, sans, s, wide * 1.02, align); ctx.letterSpacing = '0px';
};
/** Their name across the top of the post. Long ones take two lines in the same room. */
function title(ctx, name, x, y, size, wide) {
  const cut = name.length > 10 ? name.lastIndexOf(' ') : -1;
  if (cut < 1) tight(ctx, name, x, y, size, wide);
  else { tight(ctx, name.slice(0, cut), x, y - size * .48, size * .56, wide); tight(ctx, name.slice(cut + 1), x, y, size * .56, wide); }
}

// ---------- the page ----------
const LINKS = { blue: '#2a3fb0', red: '#d3202b', green: '#13794a', pink: '#e8327f', black: INK };
const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** The post. Every figure in it is theirs. */
function post(kit) {
  const whole = (text) => text.replace(/ /g, '\u00a0');
  const [first, second] = kit.apps, other = kit.stats.filter((s) => !kit.apps.some((a) => a.name === s.label)).slice(0, 3);
  return [`${capital(kit.amount)} ${kit.line}. Nobody made me do it.`, first && `${first.name} got ${whole(first.time)}.`, second && `${second.name} got ${whole(second.time)}.`, first && 'Sleep got what was left.',
    ...other.map((s) => `${capital(s.label)}: ${whole(s.value)}.`), 'I can stop whenever I want. I have not wanted to.'].filter(Boolean).join(' ');
}
/** Sets text in a column with both edges straight. Of the biggest few sizes that fit, it takes the one with the fewest holes. */
function justify(ctx, text, x, y, w, h, most) {
  const tries = [];
  for (let size = most; size > 13 && tries.length < 5; size -= 1) {
    ctx.font = sans(size); const rows = [[]], long = (row) => ctx.measureText(row.join(' ')).width;
    for (const word of text.split(' ')) { if (rows.at(-1).length && long([...rows.at(-1), word]) > w) rows.push([]); rows.at(-1).push(word); }
    if (rows.length * size * 1.26 <= h) tries.push({ size, rows, holes: Math.max(...rows.slice(0, -1).map((row) => (w - long(row)) / size / Math.max(1, row.length - 1))) + tries.length * .1 });
  }
  if (!tries.length) return;
  const { size, rows } = tries.sort((a, b) => a.holes - b.holes)[0];
  ctx.font = sans(size); ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    const gap = i === rows.length - 1 || row.length < 2 ? ctx.measureText(' ').width : (w - ctx.measureText(row.join('')).width) / (row.length - 1);
    let at = x; for (const word of row) { ctx.fillText(word, at, y + size + i * size * 1.26); at += ctx.measureText(word).width + gap; }
  });
}
const page = (kit, { layout, link }, w = 960, h = 610) => make(w, h, (ctx) => {
  const color = LINKS[link], who = kit.name.toUpperCase(), top = 104, pad = 34, slug = kit.name.toLowerCase().replace(/\s+/g, '-');
  round(ctx, 0, 0, w, h, [14, 14, 3, 3]); ctx.clip(); fill(ctx, '#fff', 0, 0, w, h);
  ctx.fillStyle = fade(ctx, 0, 0, 0, 52, '#c6c7cc', '#a9abb2'); ctx.fillRect(0, 0, w, 52); fill(ctx, '#ececef', 0, 50, w, 54); fill(ctx, '#b9bac0', 0, 102, w, 2);
  for (let i = 0; i < 3; i++) { disc(ctx, 26 + i * 25, 27, 8); ctx.fillStyle = '#74767e'; ctx.fill(); }
  ctx.fillStyle = '#ececef'; ctx.beginPath(); ctx.moveTo(98, 52); ctx.bezierCurveTo(116, 50, 112, 10, 134, 10); ctx.lineTo(366, 10); ctx.bezierCurveTo(388, 10, 384, 50, 402, 52); ctx.fill();
  ctx.fillStyle = '#2b2c31'; put(ctx, `${kit.name.split(' ')[0]}’s blog`, 138, 39, thin, 23, 200, 'left'); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5b5d65'; line(ctx, [352, 26], [362, 36]); line(ctx, [362, 26], [352, 36]);
  ctx.lineWidth = 3.5; line(ctx, [44, 66], [30, 77], [44, 88]); line(ctx, [30, 77], [54, 77]); ctx.globalAlpha = .4; line(ctx, [86, 66], [100, 77], [86, 88]); line(ctx, [100, 77], [76, 77]); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(136, 77, 11, .5, 5.4); ctx.stroke(); line(ctx, [147, 62], [146, 72], [136, 71]);
  round(ctx, 168, 58, w - 236, 38, 19); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#2b2c31'; put(ctx, `my.web/~${slug}`, 192, 85, sans, 24, w - 330, 'left');
  ctx.save(); ctx.translate(w - 94, 77); ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 5 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore();
  for (const y of [67, 77, 87]) { disc(ctx, w - 34, y, 3); ctx.fillStyle = '#5b5d65'; ctx.fill(); }

  const photo = (x, y, pw, ph, n = 0) => ctx.drawImage(kit.photo(n, pw, ph), x, y, pw, ph);
  const mast = (ink) => { ctx.fillStyle = ink; put(ctx, `THE ${kit.type.toUpperCase()}`, pad, top + 48, thin, 34, 400, 'left'); ['MORE', 'ABOUT ME', 'LOG OFF'].forEach((t, i) => put(ctx, t, w - pad, top + 36 + i * 24, thin, 20, 200, 'right')); };
  if (layout === 'big') {
    photo(0, top, w, h - top); ctx.fillStyle = fade(ctx, 0, top, 0, top + 170, '#ffffffe6', '#ffffff00'); ctx.fillRect(0, top, w, 170); mast(INK);
    fill(ctx, '#fff', 0, h - 324, 468, 276); ctx.fillStyle = color; title(ctx, who, pad - 3, h - 248, 84, 402); justify(ctx, post(kit), pad, h - 232, 402, 172, 28); return;
  }
  mast(INK); ctx.fillStyle = color;
  if (layout === 'top') { [0, 1, 2].forEach((n) => photo(pad + n * 300, top + 90, 292, 190, n)); title(ctx, who, pad - 3, h - 142, 86, 350); fill(ctx, color, pad, h - 122, 350, 5); put(ctx, kit.period.replace('Approx. · ', ''), pad, h - 88, sans, 24, 350, 'left'); justify(ctx, post(kit), 420, h - 212, w - pad - 420, 168, 28); return; }
  const at = 424; photo(at, top + 100, w - at, h - top - 100); ctx.fillStyle = color; title(ctx, who, pad - 4, top + 178, 104, at - pad - 26); justify(ctx, post(kit), pad, top + 200, at - pad - 32, h - top - 248, 30);
});

// ---------- the pictures round it ----------
/** Newsprint: the picture as dots, bigger where it's darker. */
const halftone = (picture, ink, w, h, cell = 9) => make(w, h, (ctx) => {
  const cols = Math.ceil(w / cell * 1.5), rows = Math.ceil(h / cell * 1.5), small = canvas(cols, rows), s = small.getContext('2d', { willReadFrequently: true });
  s.imageSmoothingQuality = 'high'; s.drawImage(picture, picture.width * .2, 0, picture.width * .8, picture.height * .8, 0, 0, cols, rows);
  const { data } = s.getImageData(0, 0, cols, rows), grey = (x, y) => { const i = (Math.min(rows - 1, Math.floor(y / h * rows)) * cols + Math.min(cols - 1, Math.floor(x / w * cols))) * 4; return (data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11) / 255; };
  const seen = []; for (let y = 5; y < h; y += 23) for (let x = 5; x < w; x += 23) seen.push(grey(x, y));
  seen.sort((a, b) => a - b); const low = seen[0], span = seen.at(-1) - low || 1, bend = Math.log(.6) / Math.log(Math.min(.95, Math.max(.05, (seen[seen.length >> 1] - low) / span))); // Evens out photos that are mostly dark or mostly bright.
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); fill(ctx, '#fafaf7', 0, 0, w, h); ctx.fillStyle = ink; ctx.beginPath();
  for (let row = 0, y = 0; y < h + cell; y += cell * .5, row++) for (let x = row % 2 * cell * .5; x < w + cell; x += cell) {
    const dark = 1 - Math.max(0, (grey(Math.min(w - 1, x), Math.min(h - 1, y)) - low) / span) ** bend, r = Math.sqrt(Math.max(0, dark - .04)) * cell * .53;
    if (r > .5) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  }
  ctx.fill();
});
/** House paint, put on with a wide dry brush and scratched into. */
const daub = (color, second, w, h, seed, stars) => make(w, h, (ctx) => {
  const roll = dice(seed), stroke = (y, thick, c, from, to, bow) => {
    let tone = 0; // Neighbouring bristles pick up nearly the same paint.
    for (let i = 0, n = Math.round(thick / 1.1); i < n; i++) {
      tone = tone * .86 + (roll() - .48) * .22;
      const v = y + i / n * thick, x0 = from + roll() * 60, x1 = to - roll() * roll() * 190;
      ctx.globalAlpha = .75 + roll() * .25; ctx.strokeStyle = shade(c, tone); ctx.lineWidth = 1 + roll() * 2.6;
      ctx.beginPath(); ctx.moveTo(x0, v + roll() * 2); ctx.bezierCurveTo(w * .35, v - bow + roll() * 3, w * .65, v + bow + roll() * 3, x1, v - bow * .5); ctx.stroke();
    }
  };
  const band = h / 3.4; stroke(band * 2.25, band * 1.05, second, 0, w - 4, 10); stroke(12, band * 1.15, color, 4, w - 6, 9); stroke(band, band * 1.2, color, 26, w - 20, -12); stroke(band * 1.8, band * .75, color, 60, w - 60, 8);
  ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  if (stars) for (const [x, y, r] of [[48, 74, 31], [40, 160, 25], [50, 238, 29]]) { ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * 2 / 5 * TAU - Math.PI / 2 + .1; ctx.lineTo(x + Math.cos(a) * r + roll() * 5, y + Math.sin(a) * r + roll() * 5); } ctx.stroke(); }
});
/** A slice of fruit: kiwi, or anything with segments. */
const slice = (kind, d = 300) => make(d, d, (ctx) => {
  const r = d / 2, roll = dice(kind.length); ctx.translate(r, r);
  const ring = (size, ...stops) => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size); stops.forEach(([at, c]) => g.addColorStop(at, c)); ctx.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, s = size * (1 + Math.sin(a * 3 + 1) * .012); ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); } ctx.closePath(); ctx.fillStyle = g; ctx.fill(); };
  if (kind === 'kiwi') {
    ring(r - 2, [0, '#6b5a26'], [1, '#5c6b1c']); ring(r - 7, [0, '#d3e88c'], [.3, '#a6d041'], [.55, '#7fb728'], [.9, '#8ecb2c'], [1, '#c2dd6a']);
    for (let i = 0; i < 170; i++) { const a = roll() * TAU, from = r * (.24 + roll() * .1), to = r * (.6 + roll() * .34); ctx.strokeStyle = i % 3 ? `rgba(222,241,150,${.12 + roll() * .3})` : `rgba(62,104,12,${.1 + roll() * .22})`; ctx.lineWidth = 1 + roll() * 4; line(ctx, [Math.cos(a) * from, Math.sin(a) * from], [Math.cos(a) * to, Math.sin(a) * to]); }
    ctx.save(); ctx.scale(1, .82); ring(r * .33, [0, '#fbfbe6'], [.72, '#f0f3c6'], [1, '#d9e893']); ctx.restore();
    for (let i = 0; i < 52; i++) { const a = i / 52 * TAU + roll() * .07; ctx.save(); ctx.rotate(a); ctx.translate(r * (.42 + (i % 3) * .075 + roll() * .03), 0); ctx.beginPath(); ctx.ellipse(0, 0, r * .046, r * .021, 0, 0, TAU); ctx.fillStyle = '#17150f'; ctx.fill(); ctx.beginPath(); ctx.ellipse(-r * .01, -r * .007, r * .014, r * .005, 0, 0, TAU); ctx.fillStyle = '#ffffffb3'; ctx.fill(); ctx.restore(); }
  } else {
    const [peel, flesh] = kind === 'orange' ? ['#ef7d0c', '#ff9a1f'] : ['#f2a03a', '#f2495c'];
    ring(r - 2, [0, peel], [.96, peel], [1, shade(peel, -.25)]); ring(r - 13, [0, '#fff3d6'], [.9, '#fff0cf'], [1, '#ffdf9e']);
    for (let i = 0; i < 10; i++) {
      ctx.save(); ctx.rotate(i / 10 * TAU + .1); const path = new Path2D(`M${r * .09} 0L${r * .72} ${-r * .225}Q${r * .87} ${-r * .25} ${r * .87} 0Q${r * .87} ${r * .25} ${r * .72} ${r * .225}Z`), g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * .9); g.addColorStop(0, shade(flesh, .35)); g.addColorStop(.6, flesh); g.addColorStop(1, shade(flesh, -.14)); ctx.fillStyle = g; ctx.fill(path); ctx.clip(path);
      for (let k = 0; k < 26; k++) { const a = (roll() - .5) * .5, s = r * (.2 + roll() * .55), e = s + r * (.1 + roll() * .16); ctx.strokeStyle = roll() > .5 ? '#ffffff52' : shade(flesh, -.2).replace('rgb', 'rgba').replace(')', ',.35)'); ctx.lineWidth = 2 + roll() * 4; line(ctx, [Math.cos(a) * s, Math.sin(a) * s], [Math.cos(a) * e, Math.sin(a) * e]); }
      ctx.restore();
    }
  }
  ctx.fillStyle = fade(ctx, -r, -r, r, r, '#ffffff4d', '#ffffff00', '#00000014'); disc(ctx, 0, 0, r - 3); ctx.fill();
});

// ---------- the widgets ----------
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec', LONG = 'JANUARY FEBRUARY MARCH APRIL MAY JUNE JULY AUGUST SEPTEMBER OCTOBER NOVEMBER DECEMBER'.split(' ');
/** The last month of their dates, and how many of its days went on the phone. Null when there are no dates to go by. */
function monthOf({ period, amount }) {
  const [from, to] = [...period.matchAll(/([A-Z][a-z]{2}) (\d+), (\d{4})/g)].map(([, m, d, y]) => new Date(Date.UTC(y, MONTHS.indexOf(m) / 3, d)));
  if (!to) return null;
  const year = to.getUTCFullYear(), month = to.getUTCMonth(), days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate(), online = parseFloat(amount.replace(/,/g, '')) / (amount.includes('hour') ? 24 : 1);
  return { title: `${LONG[month]} ${year}`, start: new Date(Date.UTC(year, month, 1)).getUTCDay(), days, gone: Math.min(days, Math.max(1, Math.round(online / ((to - from) / 864e5 + 1) * days))) };
}
const widget = (kit, color, w = 276, h = 350) => make(w, h, (ctx) => {
  const month = monthOf(kit), ink = inkOn(color) === '#fff' ? '#fff' : INK, red = ['red', 'hot'].some((n) => C[n] === color) ? '#ffe600' : '#dd1f1f';
  fill(ctx, color, 0, 0, w, h); ctx.fillStyle = ink;
  if (!month) { put(ctx, 'TIME ON MY PHONE', w / 2, 54, mono, 28, w - 40); tight(ctx, kit.amount, w / 2, 170, 120, w - 40, 'center'); put(ctx, kit.line.toUpperCase(), w / 2, 214, mono, 28, w - 40); fill(ctx, ink, 24, 250, w - 48, 3); put(ctx, kit.period.toUpperCase(), 24, 296, mono, 24, w - 48, 'left'); put(ctx, 'NO DAYS OFF', 24, 330, mono, 24, w - 48, 'left'); return; }
  put(ctx, month.title, w / 2, 46, mono, 34, w - 40);
  const at = (i) => [30 + i % 7 * 36, 116 + Math.floor(i / 7) * 31];
  [...'SMTWTFS'].forEach((d, i) => put(ctx, d, at(i)[0], 84, mono, 24, 30));
  for (let d = 1; d <= month.days; d++) { const i = d + month.start - 1, [x, y] = at(i); ctx.fillStyle = i % 7 ? ink : red; put(ctx, String(d), x, y, mono, 24, 30); }
  ctx.strokeStyle = red; ctx.lineWidth = 4; const roll = dice(9);
  for (let d = 0; d < month.gone; d++) { const [x, y] = at(d + month.start); line(ctx, [x - 13 + roll() * 4, y - 19 + roll() * 5], [x + 13 - roll() * 4, y + 3 - roll() * 5]); line(ctx, [x + 12 - roll() * 4, y - 19 + roll() * 5], [x - 12, y + 3 - roll() * 5]); }
  ctx.fillStyle = ink; put(ctx, `ABOUT ${month.gone} OF ${month.days} DAYS`, 20, h - 38, mono, 25, w - 40, 'left'); put(ctx, 'WENT ON MY PHONE', 20, h - 14, mono, 25, w - 40, 'left');
});
// Where each cat's face is: left eye, right eye, nose, chin, and the two ears, as shares of its picture.
const FACES = { checker: [[.483, .255], [.72, .255], [.61, .372], [.6, .465], [.4, .1], [.955, .04]], 'night-owl': [[.265, .285], [.525, .285], [.39, .37], [.39, .455], [.13, .08], [.655, .06]], pacer: [[.355, .253], [.69, .253], [.535, .375], [.54, .48], [.14, .07], [.9, .08]] };
/** A face, measured. What it's measured in is their stats. */
const scan = (kit, who, items, w = 420, h = 560) => make(w, h, (ctx) => {
  const box = { x: 24, y: 104, w: 322, h: 354 }, mid = box.x + box.w / 2, base = box.y + box.h; let face = [[.36, .42], [.64, .42], [.5, .55], [.5, .74], [.24, .2], [.76, .2]].map(([x, y]) => [box.x + x * box.w, box.y + y * box.h]);
  fill(ctx, '#fbfbfa', 0, 0, w, h); ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
  if (who) {
    const cat = kit.cat, f = FACES[who], s = 118 / ((f[1][0] - f[0][0]) * cat.width), x = mid - (f[0][0] + f[1][0]) / 2 * cat.width * s, y = box.y + 158 - f[0][1] * cat.height * s;
    ctx.fillStyle = fade(ctx, 0, box.y, 0, base, '#e4e6ea', '#aeb3bd'); ctx.fillRect(box.x, box.y, box.w, box.h); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cat, x, y, cat.width * s, cat.height * s);
    face = f.map(([u, v]) => [x + u * cat.width * s, y + v * cat.height * s]);
  } else ctx.drawImage(kit.photo(2, box.w, box.h), box.x, box.y, box.w, box.h);
  const [l, r, nose, chin, earL, earR] = face, wide = (r[0] - l[0]) * .98, brow = Math.max(box.y + 14, Math.min(earL[1], earR[1]) + 20);
  ctx.strokeStyle = '#e0262f'; ctx.lineWidth = 2.5; ctx.strokeRect(nose[0] - wide, brow, wide * 2, chin[1] - brow + 8); line(ctx, [nose[0] - wide, l[1]], [nose[0] + wide, r[1]]); line(ctx, [nose[0], brow], [nose[0], chin[1] + 8]);
  ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); line(ctx, l, nose, r, [chin[0], chin[1]], l); line(ctx, [nose[0] - wide, l[1]], chin, [nose[0] + wide, r[1]]); ctx.setLineDash([]);
  const dots = [l, r, nose, chin, [l[0] - 26, l[1]], [l[0] + 26, l[1]], [r[0] - 26, r[1]], [r[0] + 26, r[1]], [nose[0] - 24, nose[1] + 14], [nose[0] + 24, nose[1] + 14], [nose[0] - wide, l[1]], [nose[0] + wide, r[1]], [nose[0], brow]];
  for (const [x, y] of dots) { disc(ctx, x, y, 5.5); ctx.fillStyle = '#ffe600'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0d0c10b3'; ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; const span = (a, b, y) => { line(ctx, [a, y], [b, y]); for (const [x, d] of [[a, 9], [b, -9]]) { line(ctx, [x, y - 9], [x, y + 9]); line(ctx, [x + d, y - 6], [x, y], [x + d, y + 6]); } };
  const say = (item, y) => { ctx.fillStyle = INK; tight(ctx, `${item.value} ${item.label}`, mid, y, 36, box.w + 20, 'center'); };
  span(box.x, box.x + box.w, 84); span(nose[0] - wide, nose[0] + wide, 62 + 6); say(items[0] ?? { value: 'No', label: 'comment' }, 46);
  if (items[1]) { span(box.x, box.x + box.w, base + 20); say(items[1], base + 62); }
  ctx.save(); ctx.translate(box.x + box.w + 26, box.y); ctx.rotate(Math.PI / 2); span(0, box.h, 0); for (const y of [brow, l[1], nose[1], chin[1]]) line(ctx, [y - box.y, -8], [y - box.y, 8]); ctx.fillStyle = INK; put(ctx, `SUBJECT: ${who ? `THE ${who.replace('-', ' ').toUpperCase()}` : kit.name.toUpperCase()}`, box.h / 2, -20, mono, 24, box.h - 10); ctx.restore();
  if (items[2]) { const text = `${items[2].value} ${items[2].label}`; ctx.font = sans(30); const long = Math.min(box.w - 24, ctx.measureText(text).width + 26), y = base - 62; ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 3; line(ctx, chin, [box.x + 12 + long * .5, y]); fill(ctx, '#ffe600', box.x + 12, y, long, 46); ctx.fillStyle = INK; put(ctx, text, box.x + 12 + long / 2, y + 34, sans, 30, long - 20); }
  ctx.fillStyle = '#6d6f78'; put(ctx, 'fig. 1: says it’s fine', mid, h - 12, mono, 21, box.w);
});
/** Whatever they had on the most, with the controls. */
const player = (title, note, color, w = 420, h = 158) => make(w, h, (ctx) => {
  fill(ctx, '#fbfbfa', 0, 0, w, h); ctx.fillStyle = INK; tight(ctx, title, 24, 58, 44, w - 178); ctx.fillStyle = '#6d6f78'; put(ctx, note, 24, 92, sans, 25, w - 178, 'left');
  ctx.fillStyle = INK; for (const x of [w - 130, w - 113]) ctx.fillRect(x, 30, 9, 38); for (const x of [w - 78, w - 53]) { ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x + 26, 49); ctx.lineTo(x, 68); ctx.fill(); }
  fill(ctx, '#d9dadf', 24, 114, w - 48, 7); fill(ctx, color, 24, 114, (w - 48) * .86, 7); disc(ctx, 24 + (w - 48) * .86, 117, 11); ctx.fill(); ctx.fillStyle = '#6d6f78'; put(ctx, 'last night', 24, 147, thin, 20, 150, 'left'); put(ctx, 'still going', w - 24, 147, thin, 20, 150, 'right');
});

// ---------- lettering ----------
/** One figure as a headline: every line set to the same width. */
function headline(item, w = 280) {
  const rows = [item.value, ...(item.label.length > 13 && item.label.includes(' ') ? [item.label.slice(0, item.label.lastIndexOf(' ')), item.label.slice(item.label.lastIndexOf(' ') + 1)] : [item.label])].map((text, i) => {
    return { text: text.toUpperCase(), size: Math.min(i ? 90 : 140, w / wide(text.toUpperCase(), 100, '-4.5px') * 100) };
  });
  return make(w + 12, rows.reduce((sum, r) => sum + r.size * .8, 14), (ctx) => { let y = 4; ctx.fillStyle = ctx.strokeStyle = INK; for (const { text, size } of rows) { y += size * .8; tight(ctx, text, 4, y - size * .04, size, w); } });
}
const highlight = (item) => { const text = `${item.value} ${item.label}`, w = Math.min(310, wide(text, 46, '0px') + 36); return make(w, 68, (ctx) => { fill(ctx, '#ffe600', 0, 0, w, 68); ctx.fillStyle = INK; tight(ctx, text, w / 2, 50, 46, w - 24, 'center'); }); };
const SHAPES = { type: 'Headlines', marker: 'Highlighted', ...STAT_SHAPES };
/** Good intentions, crossed out. */
const crossed = (w = 440, h = 178) => make(w, h, (ctx) => {
  const roll = dice(12); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 6;
  ['5 more minutes', 'bed by 11'].forEach((text, i) => {
    const x = 14 + i * 30, y = 74 + i * 84; put(ctx, text, x, y, P.hand, 94, w - 50, 'left'); const long = ctx.measureText(text).width;
    if (i) line(ctx, ...Array.from({ length: 12 }, (_, k) => [x - 6 + long * k / 10.5 + roll() * 8, y - (k % 2 ? 58 : 2) + roll() * 12]));
    else for (const d of [36, 22]) line(ctx, [x - 10, y - d + roll() * 8], [x + long * .5, y - d - 6 + roll() * 8], [x + long + 10, y - d + roll() * 8]);
  });
});

const PAINTS = { green: '#3fb452', pink: '#ff6fb0', orange: '#ff9330', yellow: '#ffd83a', red: '#f0483e', lilac: '#b592f0', blue: '#3f7df0' };
const CUTS = { fruit: ['kiwi', 'orange', 'pink'], flowers: ['flower-violet', 'flower-poppy', 'flower-daisy'], shiny: ['shiny-ladybug', 'shiny-goldfish', 'shiny-butterfly'] };
const cut = (kit, name, w) => (CUTS.fruit.includes(name) ? { ...slice(name), w, h: w } : P.cutout(kit.art(name), w * .86));

export const blog = {
  name: 'Blog', lettering: 'marker', words: 'amount',
  options: {
    link: { label: 'Page colour', colors: LINKS, start: 'blue' }, layout: pick('The page', { right: 'Photo on the side', top: 'Photos on top', big: 'Big photo' }),
    ink: paint('Big picture', 'black blue hot red green purple'), scan: pick('Face scan', { cat: 'The cat', photo: 'You', off: 'None' }), widget: paint('Calendar', 'yellow hot lime sky orange red white'),
    cuts: pick('Cut-outs', { fruit: 'Fruit', flowers: 'Flowers', shiny: 'Shiny', none: 'None' }), daub: { label: 'Paint', colors: PAINTS, start: 'green' }, stats: pick('Stats as', SHAPES),
  },
  backing(ctx) {
    fill(ctx, '#fdfdfc', 0, 0, W, H); const roll = dice(2);
    for (let i = 0; i < 2600; i++) fill(ctx, i % 2 ? '#0000000d' : '#0000000a', roll() * W, roll() * H, 1 + roll() * 3, 1 + roll() * 2);
  },
  build(kit, o, seed) {
    const b = board(kit, seed), flip = seed % 2 === 1;
    // Shuffling mirrors the page, so each piece only has to drift a little from its place.
    const add = (id, label, part, x, y, r = 0, s = 1) => { const n = b.layers.length, to = { x: flip ? W - x : x, y, r: flip ? -r : r }; b.add(id, label, part, to.x, to.y, to.r, s); const layer = b.layers[n]; if (layer) for (const k in to) layer[k] = to[k] + (layer[k] - to[k]) * .35; };
    const who = o.scan === 'cat' && kit.cat ? (o.cat === 'mine' ? kit.type.toLowerCase().replace(' ', '-') : o.cat) : null, scanning = o.scan !== 'off', stats = mixOf(seed, kit.stats.length ? kit.stats : [{ value: kit.amount, label: kit.line }]), second = PAINTS[o.daub === 'blue' ? 'pink' : 'blue'];
    const loose = stats.filter((_, i) => !scanning || i % 2 === 0), measured = stats.filter((_, i) => scanning && i % 2), picks = mixOf(seed, CUTS[o.cuts] ?? []), standing = kit.cat && !who, cuts = standing ? [null, ...picks] : picks;
    add('big', 'Big picture', halftone(kit.photo(1, 520, 420), C[o.ink] === C.black ? INK : C[o.ink], 780, 610), 330, 240);
    add('daub-1', 'Paint', daub(PAINTS[o.daub], second, 520, 370, 3, true), 840, 180, -3);
    add('daub-2', 'More paint', daub(second, PAINTS[o.daub], 640, 380, 6), 750, 1720, 4);
    if (cuts[1]) add('cut-2', 'Second cut-out', cut(kit, cuts[1], 290), 1000, scanning ? 910 : 790, 12);
    if (cuts[2]) add('cut-3', 'Third cut-out', cut(kit, cuts[2], 230), 1000, 1820, 20);
    add('page', 'Your page', page(kit, o), 520, 635);
    if (scanning) add('scan', 'Face scan', scan(kit, who, measured), 836, 1180);
    add('player', 'Now playing', kit.apps[0] ? player(kit.apps[0].name, `${kit.apps[0].time} on repeat`, LINKS[o.link]) : player(kit.amount, kit.line, LINKS[o.link]), 836, scanning ? 1546 : 1565);
    if (cuts[0]) add('cut-1', 'Cut-out', cut(kit, cuts[0], 270), 482, 1330, -8);
    add('widget', 'Calendar', widget(kit, C[o.widget]), 176, 1070, -2);
    add('crossed', 'Crossed out', { ...crossed(), printed: true }, 290, 1572, -3);
    if (standing) add('cat', 'Cat', P.dieCut(kit.cat, 215, 9), 480, 1325, -5);
    const spots = scanning ? [[850, 175], [468, 1080], [176, 1380]] : [[850, 175], [468, 1080], [836, 1050], [836, 1220], [176, 1380], [836, 1385]];
    loose.forEach((item, i) => add(`stat-${item.label}`, `${item.value} ${item.label}`, o.stats === 'type' ? { ...headline(item), printed: true } : o.stats === 'marker' ? highlight(item) : statPiece(kit, item, i, o.stats), ...spots[i]));
    if (kit.words.trim()) { const part = P.words(kit, kit.words, kit.lettering, { most: Math.max(16, Math.ceil(kit.words.length / 2.2)), size: 130, color: INK }); add('words', 'Your words', part, 540, 1778, -2, Math.min(1, 1000 / part.w, 300 / part.h)); }
    return b.layers;
  },
};
