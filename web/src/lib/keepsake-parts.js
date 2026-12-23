// The pieces a keepsake board is made of. Each function draws one piece on its own canvas, so it can be moved around.
import { canvas, pixels } from './keepsake.js';
import { pillowSpec } from './pillow.js';

const INK = '#251b4b', K = 1.4;
export const sans = (s) => `700 ${s}px 'DM Sans'`, thin = (s) => `400 ${s}px 'DM Sans'`, mono = (s) => `${s}px 'Share Tech Mono'`;
export const show = (s) => `${s}px Pixelta`, hand = (s) => `${s}px Marker`;
export const FONTS = [show(40), sans(40), thin(40), mono(40), hand(40), '40px ChronicTypewriter14'];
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

/** Creases, borrowed from the crumpled foil. */
export function crease(ctx, w, h, art, strength = .2) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = strength;
  ctx.drawImage(art('fabric-foil'), 0, 200, 1080, 1080 * h / w, 0, 0, w, h);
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
/** One picture, cropped to size with its filter on. Until there is a photo, the cat sits for the portrait. */
export function shoot({ photo, crop = {}, look = 'none', cat }, n, w, h) {
  const out = canvas(w * K, h * K), ctx = out.getContext('2d', { willReadFrequently: true });
  if (photo) {
    const s = Math.max(out.width / photo.width, out.height / photo.height) * (crop.zoom ?? 1), pw = photo.width * s, ph = photo.height * s;
    ctx.drawImage(photo, (out.width - pw) * (crop.x ?? .5), (out.height - ph) * (crop.y ?? .35), pw, ph);
  } else {
    ctx.fillStyle = fade(ctx, 0, 0, 0, out.height, booths[n % 4], shade(booths[n % 4], -.18)); ctx.fillRect(0, 0, out.width, out.height);
    const tall = Math.min(1.45, Math.max(1, h / w * .95)), s = Math.min(out.width * .95 * tall / cat.width, out.height * .95 / cat.height) * [1, 1.5, 1.2, 1.8][n % 4];
    ctx.translate(out.width * [.5, .46, .56, .5][n % 4], out.height * 1.04); ctx.rotate([0, .09, -.11, 0][n % 4]);
    ctx.drawImage(cat, -cat.width * s / 2, [-1, -1, -1, -.92][n % 4] * cat.height * s * [1, .84, .95, .8][n % 4], cat.width * s, cat.height * s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const image = ctx.getImageData(0, 0, out.width, out.height);
  pixels[look](image.data, out.width, out.height);
  ctx.putImageData(image, 0, 0);
  return out;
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
    ctx.fillStyle = '#26315c'; put(ctx, kit.name, w * .18 + 4, 150, hand, 30, w * .26); put(ctx, 'my phone', w * .8, 150, hand, 28, w * .3);
    for (let i = 0; i < Math.max(4, items.length); i++) {
      const y = 212 + i * 58; ctx.strokeStyle = '#7fa3d0'; ctx.beginPath(); ctx.moveTo(20, y + 12); ctx.lineTo(w - 20, y + 12); ctx.stroke();
      if (items[i]) { ctx.fillStyle = '#26315c'; ctx.font = hand(40); const right = ctx.measureText(items[i].value).width; put(ctx, items[i].value, w - 28, y, hand, 40, w * .5, 'right'); put(ctx, items[i].label, 30, y, hand, 38, w - 76 - Math.min(right, w * .5), 'left'); }
    }
  });
};
const notch = (ctx, w, h, r) => { ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.arc(w, 0, r, Math.PI, Math.PI / 2, true); ctx.lineTo(w, h - r); ctx.arc(w, h, r, -Math.PI / 2, Math.PI, true); ctx.lineTo(r, h); ctx.arc(0, h, r, 0, -Math.PI / 2, true); ctx.lineTo(0, r); ctx.arc(0, 0, r, Math.PI / 2, 0, true); ctx.closePath(); };
/** A cinema ticket with one figure on it. */
export const ticket = (kit, item, color = '#e8b21c', w = 350, h = 168) => make(w, h, (ctx) => {
  notch(ctx, w, h, 20); ctx.clip(); fill(ctx, color, 0, 0, w, h); crease(ctx, w, h, kit.art, .16);
  const ink = inkOn(color); ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineWidth = 3; ctx.globalAlpha = .75; ctx.strokeRect(26, 14, w - 52, h - 28); ctx.globalAlpha = 1;
  ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(w - 84, 14); ctx.lineTo(w - 84, h - 14); ctx.stroke(); ctx.setLineDash([]);
  put(ctx, item.value, 30 + (w - 118) / 2, h * .6, show, 92, w - 140); put(ctx, item.label.toUpperCase(), 30 + (w - 118) / 2, h * .8, sans, 23, w - 140);
  ctx.save(); ctx.translate(w - 46, h / 2); ctx.rotate(-Math.PI / 2); put(ctx, 'ADMIT ONE', 0, 6, mono, 24, h - 46); ctx.restore();
});
/** Stands upright, with its figure at the top, where a pocket won't hide it. */
export const pass = (kit, item, color = '#f1df7a', w = 200, h = 470) => make(w, h, (ctx) => {
  notch(ctx, w, h, 14); ctx.clip(); fill(ctx, color, 0, 0, w, h); crease(ctx, w, h, kit.art, .16); ctx.strokeStyle = ctx.fillStyle = inkOn(color); ctx.lineWidth = 2.5;
  put(ctx, 'BOARDING PASS', w / 2, 38, mono, 22, w - 34); ctx.setLineDash([5, 6]); for (const y of [54, 186]) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(w - 14, y); ctx.stroke(); } ctx.setLineDash([]);
  put(ctx, item.value, w / 2, 130, show, 84, w - 30); put(ctx, item.label.toUpperCase(), w / 2, 168, sans, 22, w - 30);
  put(ctx, 'BED → PHONE', w / 2, 222, mono, 24, w - 34); bars(ctx, 26, 250, w - 52, h - 280, 9, ctx.fillStyle);
});

// ---------- small things that carry a figure ----------
/** A tin pin badge. */
export const badge = (item, color, d = 178) => make(d, d, (ctx) => {
  const r = d / 2, g = ctx.createRadialGradient(r * .72, r * .6, r * .1, r, r, r);
  g.addColorStop(0, shade(color, .28)); g.addColorStop(.72, color); g.addColorStop(.93, shade(color, -.22)); g.addColorStop(1, shade(color, -.45));
  disc(ctx, r, r, r - 1); ctx.fillStyle = g; ctx.fill(); ctx.fillStyle = inkOn(color);
  put(ctx, item.value, r, r * 1.14, show, d * .42, d * .78);
  const words = item.label.split(' '), half = Math.ceil(words.length / 2), two = item.label.length > 11 && words.length > 1;
  (two ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [item.label]).forEach((line, i) => put(ctx, line, r, r * (1.4 + i * .19), sans, d * .105, d * (.72 - i * .14)));
  ctx.save(); disc(ctx, r, r, r - 5); ctx.clip(); ctx.globalAlpha = .5; ctx.fillStyle = fade(ctx, 0, 0, 0, d * .5, '#fff', '#ffffff00'); ctx.beginPath(); ctx.ellipse(r * .92, r * .42, r * .72, r * .34, -.2, 0, TAU); ctx.fill(); ctx.restore();
});
export const nameTag = (text, color = '#cf2f35', w = 300) => make(w, w * .62, (ctx, _, h) => {
  round(ctx, 0, 0, w, h, 14); ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = inkOn(color); put(ctx, 'HELLO, I’M', w / 2, h * .25, sans, h * .2, w - 30);
  fill(ctx, '#fffdf8', 0, h * .34, w, h * .52); ctx.fillStyle = '#201a35'; put(ctx, text, w / 2, h * .72, hand, h * .42, w - 34);
  ctx.setLineDash([7, 6]); ctx.strokeStyle = '#ffffff9c'; ctx.lineWidth = 2; round(ctx, 6, 6, w - 12, h - 12, 9); ctx.stroke();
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
export const priceTag = (text, w = 160) => make(w, 52, (ctx) => { fill(ctx, '#ffd91a', 0, 0, w, 52); ctx.fillStyle = '#17131f'; put(ctx, text, w / 2, 38, sans, 34, w - 18); });
export const sticker = (item, n) => [() => burst(item, '#fff02a'), () => roundel(item, '#b3282d'), () => reduced(item), () => burst(item, '#ff5a3c', 280, 14), () => roundel(item, '#1d6b3c')][n % 5]();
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
export const LETTERS = { cutout: 'Magazine', beads: 'White beads', dark: 'Black beads', colour: 'Candy beads', chrome: 'Chrome', marker: 'Marker' };
const beadInks = ['#8c2fb8', '#1f86d6', '#c62828', '#f07f13', '#18a7cf', '#1d8a3b', '#ef2f9b'];
function splitLines(text, most) {
  const lines = [''];
  for (const word of text.split(/\s+/)) { const next = `${lines.at(-1)} ${word}`.trim(); if (next.length > most && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
  return lines;
}
/** Words in any of the lettering sets. `most` is how many letters fit on a line. */
export function words(kit, text, style, { most = 14, size = 92, color } = {}) {
  const lines = splitLines(text.trim() || ' ', most), bead = style === 'beads' || style === 'dark' || style === 'colour';
  if (bead || style === 'cutout') {
    const step = bead ? size * .94 : size * .9, long = Math.max(...lines.map((l) => [...l].length)), tall = size * 1.16;
    return make(long * step + size * .3, lines.length * tall + 8, (ctx, w) => lines.forEach((line, row) => {
      const chars = [...line.toUpperCase()], x0 = (w - chars.length * step) / 2 + step / 2, y = row * tall + tall / 2 + 2, roll = dice(text.length + row);
      if (bead && chars.length > 1) { ctx.strokeStyle = style === 'dark' ? '#d9d5ea' : '#6d6782'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 - step * .6, y); ctx.lineTo(x0 + step * (chars.length - .4), y); ctx.stroke(); }
      chars.forEach((c, i) => {
        if (c === ' ') return;
        ctx.save(); ctx.translate(x0 + i * step, y + (roll() - .5) * (bead ? 5 : 12)); ctx.rotate((roll() - .5) * (bead ? .16 : .22));
        if (bead) letterBead(ctx, c, size * .46, style, i + row * 3); else magazine(ctx, c, size, kit.art, i + row);
        ctx.restore();
      });
    }));
  }
  const font = style === 'chrome' ? show : hand, s = style === 'chrome' ? size * 1.5 : size * 1.25, probe = canvas(1, 1).getContext('2d'); probe.font = font(s);
  const w = Math.max(...lines.map((l) => probe.measureText(l).width)) + 44, tall = s * .84;
  return make(w, lines.length * tall + (style === 'chrome' ? 34 : s * .3), (ctx) => lines.forEach((line, row) => {
    const y = (row + 1) * tall; ctx.font = font(s); ctx.textAlign = 'center';
    if (style === 'chrome') {
      for (let d = 10; d > 0; d -= 1) { ctx.fillStyle = d > 7 ? '#fff' : '#c81d78'; ctx.fillText(line, w / 2 + d * .8, y + d); }
      ctx.fillStyle = fade(ctx, 0, y - s * .7, 0, y, '#fff', '#ffb5dc', '#ff3d9f', '#ffd3ec'); ctx.fillText(line, w / 2, y);
    } else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.strokeText(line, w / 2, y); ctx.fillStyle = color ?? '#c2185b'; ctx.fillText(line, w / 2, y); }
  }));
}
function letterBead(ctx, c, r, style, n) {
  const dark = style === 'dark', g = ctx.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r);
  (dark ? ['#5a5468', '#211c2b', '#07060a'] : ['#fff', '#f7f4f1', '#c9c1bf']).forEach((stop, i) => g.addColorStop([0, .72, 1][i], stop));
  disc(ctx, 0, 0, r); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#0000002e'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = dark ? '#fff' : style === 'colour' ? beadInks[n % beadInks.length] : '#17131f'; ctx.font = sans(r * 1.12); ctx.textAlign = 'center'; ctx.fillText(c, 0, r * .4);
  ctx.globalAlpha = dark ? .35 : .8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-r * .38, -r * .6, r * .24, r * .1, -.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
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
/** An app as something you'd find on a shelf: a bag of crisps, a can or a carton. */
export function grocery(app, n) {
  const spec = pillowSpec(app).color, color = rgb(spec).every((v) => v < 40) ? '#34303f' : spec, light = inkOn(color) === INK ? INK : '#fff';
  if (n % 3 === 0) return make(230, 310, (ctx, w, h) => {
    ctx.beginPath(); ctx.moveTo(10, 0); for (let x = 10; x <= w - 10; x += 10) ctx.lineTo(x, x / 10 % 2 ? 7 : 0); ctx.quadraticCurveTo(w - 24, h * .5, w - 6, h); for (let x = w - 10; x >= 10; x -= 10) ctx.lineTo(x, x / 10 % 2 ? h - 7 : h); ctx.quadraticCurveTo(24, h * .5, 10, 0); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.fillStyle = fade(ctx, 0, 0, w, 0, shade(color, -.3), shade(color, .1), shade(color, .38), color, shade(color, -.35)); ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff2e'; for (const y of [30, h - 38]) for (let x = 0; x < w; x += 8) ctx.fillRect(x, y - 26, 3, 32);
    ctx.fillStyle = '#ffffff38'; ctx.beginPath(); ctx.moveTo(44, 50); ctx.quadraticCurveTo(64, h / 2, 40, h - 60); ctx.quadraticCurveTo(52, h / 2, 44, 50); ctx.fill(); ctx.restore();
    logo(ctx, app, w / 2, h * .4, 92); ctx.fillStyle = light; put(ctx, app, w / 2, h * .68, show, 48, w - 66); put(ctx, 'FAMILY SIZE', w / 2, h * .77, sans, 15, w - 80);
  });
  if (n % 3 === 1) return make(176, 300, (ctx, w, h) => {
    ctx.fillStyle = fade(ctx, 0, 0, w, 0, '#8a90a3', '#fff', '#c1c6d6', '#7c8297'); ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(w - 20, 0); ctx.lineTo(w, 26); ctx.lineTo(w, h - 22); ctx.lineTo(w - 20, h); ctx.lineTo(20, h); ctx.lineTo(0, h - 22); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = fade(ctx, 0, 0, w, 0, shade(color, -.4), color, shade(color, .4), color, shade(color, -.45)); ctx.fillRect(0, 28, w, h - 52); logo(ctx, app, w / 2, h * .38, 88); ctx.fillStyle = light; put(ctx, app, w / 2, h * .67, show, 44, w - 30); put(ctx, 'ZERO CHILL', w / 2, h * .77, sans, 15, w - 40);
  });
  return make(200, 340, (ctx, w, h) => {
    fill(ctx, shade(color, .5), 22, 0, w - 44, 26); ctx.beginPath(); ctx.moveTo(22, 26); ctx.lineTo(w - 22, 26); ctx.lineTo(w, 92); ctx.lineTo(0, 92); ctx.closePath(); ctx.fillStyle = shade(color, -.16); ctx.fill();
    ctx.fillStyle = fade(ctx, 0, 0, w, 0, shade(color, .12), color, shade(color, -.2)); ctx.fillRect(0, 92, w, h - 92); fill(ctx, '#ffffffeb', 0, h * .7, w, h * .2); logo(ctx, app, w / 2, h * .47, 100);
    ctx.fillStyle = INK; put(ctx, app, w / 2, h * .82, show, 46, w - 28); ctx.fillStyle = light; put(ctx, 'BEST BEFORE: BED', w / 2, 72, sans, 15, w - 60);
  });
}
/** Their picture, wrapped up like something from the chilled aisle. */
export const tray = (kit, n, w = 400, h = 520) => make(w, h, (ctx) => {
  round(ctx, 0, 0, w, h, 52); ctx.fillStyle = fade(ctx, 0, 0, w, h, '#fff', '#dfe3ea', '#fafbfd'); ctx.fill(); ctx.save(); round(ctx, 30, 30, w - 60, h - 60, 32); ctx.clip(); ctx.drawImage(kit.photo(n, w - 60, h - 60), 30, 30, w - 60, h - 60);
  ctx.shadowColor = '#0000008c'; ctx.shadowBlur = 24; ctx.lineWidth = 12; ctx.strokeStyle = '#d5dae4'; round(ctx, 26, 26, w - 52, h - 52, 34); ctx.stroke(); ctx.restore();
  ctx.save(); round(ctx, 4, 4, w - 8, h - 8, 48); ctx.clip(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .26; ctx.drawImage(kit.art('fabric-foil'), 0, 0, 1080, 1400, 0, 0, w, h); ctx.restore();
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

// ---------- frames ----------
export const METALS = { silver: ['#ffffff', '#8c93a6', '#dfe3ec'], gold: ['#fff6c9', '#a8781f', '#f0cf6e'] };
const metalFill = (ctx, m, w, h) => fade(ctx, 0, 0, w, h, m[2], m[0], m[1], m[2], m[0], m[1]);
/** Enamel isn't flat: it pools and swirls. */
function enamelFill(ctx, color, w, h) {
  const tile = canvas(420, 420), t = tile.getContext('2d'), roll = dice(11); fill(t, color, 0, 0, 420, 420); t.filter = 'blur(3px)';
  for (let i = 0; i < 90; i++) { t.strokeStyle = i % 2 ? `${shade(color, .5).replace('rgb', 'rgba').replace(')', ',.32)')}` : `${shade(color, -.3).replace('rgb', 'rgba').replace(')', ',.2)')}`; t.lineWidth = 2 + roll() * 7; const x = roll() * 420, y = roll() * 420; t.beginPath(); t.moveTo(x, y); t.bezierCurveTo(x + roll() * 90, y - 40, x + 60, y + roll() * 80, x + 130, y + (roll() - .5) * 90); t.stroke(); }
  t.filter = 'none'; void w; void h;
  return ctx.createPattern(tile, 'repeat');
}
export const woodFrame = (color, { w, h, rail }) => make(w, h, (ctx) => {
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); const sides = [[[0, 0], [w, 0], [w - rail, rail], [rail, rail], .16], [[w, 0], [w, h], [w - rail, h - rail], [w - rail, rail], -.1], [[w, h], [0, h], [rail, h - rail], [w - rail, h - rail], -.2], [[0, h], [0, 0], [rail, rail], [rail, h - rail], .04]];
  for (const [a, b, c, d, t] of sides) { ctx.beginPath(); [a, b, c, d].forEach((p) => ctx.lineTo(...p)); ctx.closePath(); ctx.fillStyle = shade(color, t); ctx.fill(); ctx.strokeStyle = '#0000001f'; ctx.lineWidth = 1.5; ctx.stroke(); }
  for (const [i, t, s] of [[10, .35, 4], [22, -.3, 5], [rail - 24, .3, 4], [rail - 11, -.38, 9]]) { ctx.strokeStyle = shade(color, t); ctx.lineWidth = s; ctx.strokeRect(i, i, w - i * 2, h - i * 2); }
  ctx.clearRect(rail, rail, w - rail * 2, h - rail * 2);
});

const wavy = (ctx, w, h, inset, swing, waves) => {
  const p = [], add = (x, y) => p.push([x, y]), a = inset, n = 14;
  for (let i = 0; i <= n * waves; i++) { const t = i / n / waves; add(a + t * (w - a * 2), a + Math.sin(t * waves * TAU) * swing); }
  for (let i = 1; i <= n * waves; i++) { const t = i / n / waves; add(w - a + Math.sin(t * waves * TAU) * swing, a + t * (h - a * 2)); }
  for (let i = 1; i <= n * waves; i++) { const t = i / n / waves; add(w - a - t * (w - a * 2), h - a + Math.sin(t * waves * TAU) * swing); }
  for (let i = 1; i < n * waves; i++) { const t = i / n / waves; add(a + Math.sin(t * waves * TAU) * swing, h - a - t * (h - a * 2)); }
  ctx.beginPath(); p.forEach((q) => ctx.lineTo(...q)); ctx.closePath();
};
function vine(ctx, x, y, s, flip, turn, metal) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s * flip, s);
  for (const [c, l] of [[metal[1], 6], [metal[0], 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(-86, 26); ctx.bezierCurveTo(-40, 44, -8, 20, 4, -8); ctx.bezierCurveTo(14, -36, 52, -34, 50, -8); ctx.bezierCurveTo(48, 12, 20, 8, 28, -8); ctx.moveTo(-34, 31); ctx.bezierCurveTo(-52, 4, -78, 0, -76, -18); ctx.bezierCurveTo(-72, -32, -54, -26, -60, -14); ctx.stroke(); }
  for (const [lx, ly, a] of [[-14, 22, .6], [6, -14, -1.1], [-52, 22, 2.2]]) { ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(13, -13, 30, 0); ctx.quadraticCurveTo(13, 11, 0, 0); ctx.fillStyle = '#a9d3b4'; ctx.fill(); ctx.strokeStyle = metal[1]; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
function daisy(ctx, x, y, r, metal, gem) {
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; disc(ctx, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .36); ctx.fillStyle = metalFill(ctx, metal, x + r, y + r); ctx.fillStyle = metal[2]; ctx.fill(); ctx.strokeStyle = metal[1]; ctx.lineWidth = 2; ctx.stroke(); }
  disc(ctx, x, y, r * .36); ctx.fillStyle = gem; ctx.fill(); ctx.strokeStyle = metal[1]; ctx.stroke(); disc(ctx, x - r * .1, y - r * .12, r * .11); ctx.fillStyle = '#ffffffd9'; ctx.fill();
}
function ladybird(ctx, x, y, r, a, metal) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = metal[1]; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * .2, -r); ctx.quadraticCurveTo(s * r * .4, -r * 1.5, s * r * .75, -r * 1.45); ctx.stroke(); }
  disc(ctx, 0, -r * .72, r * .5); ctx.fillStyle = '#1b1720'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, r * .1, r * .9, r, 0, 0, TAU); const g = ctx.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r * 1.1); g.addColorStop(0, '#ff6a5a'); g.addColorStop(.5, '#d61f26'); g.addColorStop(1, '#8c0f16'); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r * .85); ctx.lineTo(0, r * 1.05); ctx.stroke(); ctx.fillStyle = '#17131f'; for (const [dx, dy] of [[-.45, -.25], [.45, -.25], [-.5, .3], [.5, .3], [-.25, .72], [.25, .72]]) { disc(ctx, dx * r, dy * r, r * .15); ctx.fill(); }
  ctx.fillStyle = '#ffffff8c'; ctx.beginPath(); ctx.ellipse(-r * .42, -r * .46, r * .2, r * .1, -.7, 0, TAU); ctx.fill(); ctx.restore();
}
/** A metal photo frame filled with enamel. */
export const enamelFrame = ({ color, second, metal, trim }, { w, h, rail }) => make(w, h, (ctx) => {
  const m = METALS[metal]; wavy(ctx, w, h, 14, 8, 3); ctx.fillStyle = metalFill(ctx, m, w, h); ctx.fill(); wavy(ctx, w, h, 24, 8, 3); ctx.fillStyle = enamelFill(ctx, color, w, h); ctx.fill();
  if (trim === 'swirls') { ctx.save(); wavy(ctx, w, h, 24, 8, 3); ctx.clip(); wavy(ctx, w, h, rail * .56, rail * .34, 2); ctx.fillStyle = enamelFill(ctx, second, w, h); ctx.fill(); ctx.strokeStyle = m[1]; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = m[0]; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  const mid = rail * .53, spots = [];
  for (let i = 0; i < 4; i++) { const x = w * (.17 + i * .22); spots.push([x, mid, 0, i], [w - x, h - mid, Math.PI, i + 1]); }
  for (let i = 0; i < 5; i++) { const y = h * (.18 + i * .16); spots.push([mid, y, -Math.PI / 2, i], [w - mid, y, Math.PI / 2, i + 1]); }
  spots.forEach(([x, y, a, i]) => vine(ctx, x, y, rail / 150, i % 2 ? -1 : 1, a, m));
  const between = [[w * .28, mid], [w * .72, mid], [mid, h * .26], [w - mid, h * .34], [mid, h * .58], [w - mid, h * .66], [w * .3, h - mid], [w * .74, h - mid]];
  between.forEach(([x, y], i) => (trim === 'ladybirds' && i % 2 === 0 ? ladybird(ctx, x, y, rail * .19, [.4, -.3, -1.2, 1][i / 2], m) : daisy(ctx, x, y, rail * .19, m, trim === 'swirls' ? '#f7e9ff' : trim === 'daisies' ? '#7ccf3a' : '#fff')));
  for (const [x, y] of [[mid * .8, mid * .8], [w - mid * .8, mid * .8], [mid * .8, h - mid * .8], [w - mid * .8, h - mid * .8]]) daisy(ctx, x, y, rail * .23, m, second);
  for (const [i, c, l] of [[rail - 10, m[1], 16], [rail - 12, m[0], 6], [rail - 5, m[1], 4]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.strokeRect(i, i, w - i * 2, h - i * 2); }
  ctx.save(); wavy(ctx, w, h, 24, 8, 3); ctx.clip(); ctx.globalAlpha = .28; ctx.fillStyle = fade(ctx, 0, 0, w, h, '#fff', '#ffffff00', '#ffffff00', '#fff', '#ffffff00'); ctx.fillRect(0, 0, w, h); ctx.restore(); ctx.clearRect(rail, rail, w - rail * 2, h - rail * 2);
});

/** A leaded window: their picture in the middle, one figure to a pane. */
export const leadedWindow = (kit, { glass, petal, lead = '#17131f' }, w = 1000, h = 1640) => make(w, h, (ctx) => {
  const [warm, edge] = glass, roll = dice(4), head = 330, foot = 430, side = 176;
  const pane = (color, path) => { ctx.save(); path(); ctx.clip(); ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = .5; for (let i = 0; i < 60; i++) { ctx.fillStyle = roll() > .5 ? '#ffffff2e' : '#0000000d'; const x = roll() * w, y = roll() * h, r = 40 + roll() * 150; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ctx.fillStyle); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); } ctx.restore(); ctx.strokeStyle = lead; ctx.lineWidth = 7; path(); ctx.stroke(); };
  const box = (x, y, bw, bh) => () => { ctx.beginPath(); ctx.rect(x, y, bw, bh); };
  const b = 40; pane(edge, box(8, 8, w - 16, h - 16)); pane(warm, box(b + 8, b + 8, w - b * 2 - 16, h - b * 2 - 16));
  ctx.strokeStyle = lead; ctx.lineWidth = 5; for (let x = b + 130; x < w - b; x += 145) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, head); ctx.stroke(); } for (let y = head + 150; y < h - foot; y += 190) for (const x of [8, w - side]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side - 8, y); ctx.stroke(); }
  const orchid = (x, y, s, a = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); const leaf = (turn, long, wide, c) => { ctx.save(); ctx.rotate(turn); ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-wide, -long * .4, -wide * .5, -long * .9, 0, -long); ctx.bezierCurveTo(wide * .5, -long * .9, wide, -long * .4, 0, 8); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = lead; ctx.lineWidth = 5 / s; ctx.stroke(); ctx.globalAlpha = .4; ctx.lineWidth = 2 / s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -long * .7); ctx.stroke(); ctx.restore(); };
    leaf(0, 84, 34, shade(petal, .2)); leaf(-2.2, 62, 28, shade(petal, -.2)); leaf(2.2, 62, 28, shade(petal, -.2)); leaf(-1.15, 96, 52, petal); leaf(1.15, 96, 52, petal); leaf(Math.PI, 40, 30, shade(petal, -.42)); ctx.restore(); };
  const stem = (pts) => { ctx.strokeStyle = lead; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 6) ctx.bezierCurveTo(...pts.slice(i, i + 6)); ctx.stroke(); };
  const bud = (x, y, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-26, 0, -12, -32, 0, -44); ctx.bezierCurveTo(12, -32, 26, 0, 0, 20); ctx.fillStyle = shade(petal, -.12); ctx.fill(); ctx.strokeStyle = lead; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); };
  const leafy = (x, y, s, f) => { ctx.save(); ctx.translate(x, y); ctx.scale(f * s, s); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-46, -60, -34, -150, 24, -178); ctx.bezierCurveTo(-4, -120, 0, -60, 0, 0); ctx.fillStyle = '#4c8a63'; ctx.fill(); ctx.strokeStyle = lead; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); };
  // The figure over the door, with a flower either side.
  stem([130, 300, 60, 200, 160, 120, 90, 70]); stem([w - 130, 300, w - 60, 200, w - 160, 120, w - 90, 70]); orchid(150, 205, 1.05, -.2); orchid(w - 150, 205, 1.05, .2); bud(88, 84, -.5); bud(w - 88, 84, .5);
  pane('#fff6dc', () => { ctx.beginPath(); ctx.ellipse(w / 2, 180, 246, 126, 0, 0, TAU); }); ctx.fillStyle = '#2b1c3d'; put(ctx, kit.amount, w / 2, 214, show, 138, 430); put(ctx, kit.line, w / 2, 262, sans, 30, 330);
  for (const [x, f] of [[side / 2 + 4, 1], [w - side / 2 - 4, -1]]) { stem([x, h - foot - 20, x - 62 * f, h - foot - 260, x + 70 * f, h - foot - 420, x, head + 250]); stem([x, h - foot - 20, x + 62 * f, h - foot - 200, x - 60 * f, h - foot - 330, x + 8 * f, head + 420]); leafy(x - 4 * f, h - foot - 60, .95, f); orchid(x, head + 240, .92); bud(x - 34 * f, head + 82, -.4 * f); bud(x + 34 * f, head + 500, .5 * f); }
  const p = { x: side, y: head, w: w - side * 2, h: h - head - foot }; ctx.drawImage(kit.painted(p.w, p.h), p.x, p.y, p.w, p.h); ctx.strokeStyle = lead; ctx.lineWidth = 14; ctx.strokeRect(p.x, p.y, p.w, p.h);
  // The bottom rows hold the stats: up to three across.
  const shown = kit.stats.slice(0, 6), rows = Math.max(1, Math.ceil(shown.length / 3)), top = h - foot + 20, tall = (foot - 86) / rows, tints = ['#f6c4d4', '#bfe0cf', '#ffe3a1', '#cfd4f7', '#f9cfae', '#d6e8a8'];
  shown.forEach((item, i) => { const row = Math.floor(i / 3), across = Math.min(3, shown.length - row * 3), cw = (w - 110) / across, x = 55 + i % 3 * cw, y = top + row * tall; pane(tints[i], box(x, y, cw, tall)); ctx.fillStyle = '#2b1c3d'; put(ctx, item.value, x + cw / 2, y + tall * .58, show, Math.min(96, tall * .56), cw - 36); put(ctx, item.label, x + cw / 2, y + tall * .82, sans, 25, cw - 30); });
  ctx.strokeStyle = lead; ctx.lineWidth = 18; ctx.strokeRect(9, 9, w - 18, h - 18); ctx.strokeStyle = '#ffffff33'; ctx.lineWidth = 3; ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.globalAlpha = .2; ctx.fillStyle = fade(ctx, 0, 0, w, h * .7, '#fff', '#ffffff00', '#fff', '#ffffff00'); ctx.fillRect(18, 18, w - 36, h - 36);
});
/** Glass paint: flat patches of colour with the edges drawn in. */
export function paintOnGlass(picture) {
  const w = 270, h = Math.round(w * picture.height / picture.width), small = canvas(w, h), s = small.getContext('2d', { willReadFrequently: true });
  s.filter = 'blur(1.2px)'; s.drawImage(picture, 0, 0, w, h); s.filter = 'none';
  const image = s.getImageData(0, 0, w, h), from = image.data.slice(), d = image.data, lum = (i) => from[i] * .3 + from[i + 1] * .59 + from[i + 2] * .11;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = Math.min(w - 1, x + 1), b = Math.min(h - 1, y + 1);
    const line = Math.min(1, Math.max(0, (Math.hypot(lum((y * w + r) * 4) - lum(i), lum((b * w + x) * 4) - lum(i)) - 9) / 20)), grey = lum(i), level = Math.round(grey / 36) * 36 + 14;
    for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, (level + (from[i + k] - grey) * 1.7) * (1 - line * .82)));
  }
  s.putImageData(image, 0, 0);
  const out = canvas(picture.width, picture.height), ctx = out.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(small, 0, 0, out.width, out.height);
  return out;
}

const carPaints = ['#e02b2b', '#ff9d1f', '#58c41e', '#2ea6e6', '#f5c518', '#e9ecf2', '#7a3ff2', '#ff5fa8'];
/** A die-cast car from above, nose to the right. */
export const car = (n) => make(214, 104, (ctx, w, h) => {
  const color = carPaints[n % carPaints.length]; ctx.fillStyle = '#15131c'; for (const [x, y] of [[34, 0], [146, 0], [34, h - 16], [146, h - 16]]) { round(ctx, x, y, 38, 16, 5); ctx.fill(); }
  round(ctx, 2, 7, w - 4, h - 14, [18, 34, 34, 18]); ctx.fillStyle = fade(ctx, 0, 0, 0, h, shade(color, -.2), shade(color, .5), color, color, shade(color, -.35)); ctx.fill(); ctx.strokeStyle = '#0000003d'; ctx.lineWidth = 2; ctx.stroke();
  const stripe = inkOn(color) === INK ? '#1b1720' : '#fff'; ctx.globalAlpha = .9; if (n % 3 === 0) { fill(ctx, stripe, 4, h / 2 - 13, w - 10, 8); fill(ctx, stripe, 4, h / 2 + 5, w - 10, 8); } ctx.globalAlpha = 1;
  ctx.fillStyle = fade(ctx, 40, 0, 150, 0, '#1a2136', '#5b6d96', '#141a2c'); ctx.beginPath(); ctx.moveTo(48, 20); ctx.lineTo(132, 17); ctx.quadraticCurveTo(152, h / 2, 132, h - 17); ctx.lineTo(48, h - 20); ctx.quadraticCurveTo(38, h / 2, 48, 20); ctx.fill();
  round(ctx, 62, 23, 54, h - 46, 8); ctx.fillStyle = fade(ctx, 0, 23, 0, h - 23, shade(color, .4), color); ctx.fill(); if (n % 3) { disc(ctx, 89, h / 2, 17); ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#17131f'; put(ctx, String(n * 7 % 90 + 3), 89, h / 2 + 9, sans, 25, 30); }
  ctx.fillStyle = '#fff7c2'; for (const y of [17, h - 29]) { round(ctx, w - 19, y, 12, 12, 4); ctx.fill(); } ctx.fillStyle = '#d3122b'; for (const y of [15, h - 28]) ctx.fillRect(3, y, 6, 13);
  ctx.fillStyle = '#ffffff5e'; ctx.beginPath(); ctx.ellipse(168, 27, 23, 6, .1, 0, TAU); ctx.fill();
});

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
export const photoWindow = (skin, kit, n, w = 380) => oldWindow(skin, `${kit.name.toLowerCase()}_${n + 1}.jpg`, w, w * 1.05 + 62, (ctx, x, y, iw, ih) => ctx.drawImage(kit.photo(n, iw, ih), x, y, iw, ih));
export const shortcut = (app, w = 150) => make(w, 164, (ctx) => {
  const { color } = pillowSpec(app.name); round(ctx, w / 2 - 46, 0, 92, 92, 12); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#ffffffa6'; ctx.lineWidth = 3; ctx.stroke(); logo(ctx, app.name, w / 2, 46, 58); bevel(ctx, w / 2 - 50, 66, 30, 30, '#ffffff'); ctx.strokeStyle = '#17131f'; ctx.lineWidth = 3.5; ctx.stroke(new Path2D(`M${w / 2 - 42} 88v-8q0-6 14-6m-6-5 6 5-6 5`));
  ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fff'; put(ctx, app.name, w / 2, 122, sans, 22, w); put(ctx, app.time, w / 2, 148, sans, 22, w);
});
export const pointer = () => make(74, 108, (ctx) => { const p = new Path2D('M4 4v84l20-19 14 33 15-6-14-32h29z'); ctx.fillStyle = '#fff'; ctx.fill(p); ctx.strokeStyle = '#17131f'; ctx.lineWidth = 5; ctx.stroke(p); });
export const taskbar = (skin, kit, w = 1080) => make(w, 88, (ctx) => {
  const face = hexOf(skin); bevel(ctx, 0, 0, w, 88, face); bevel(ctx, 10, 13, 176, 62, face); [['#f0513c', 0, 0], ['#8cc63f', 1, 0], ['#29a8e0', 0, 1], ['#ffc20e', 1, 1]].forEach(([c, i, j]) => fill(ctx, c, 26 + i * 19, 25 + j * 19, 17, 17)); ctx.fillStyle = '#17131f'; put(ctx, 'Start', 74, 57, sans, 36, 100, 'left');
  bevel(ctx, 204, 13, 400, 62, face, true); ctx.fillStyle = '#17131f'; put(ctx, `${kit.name.toLowerCase()} - Paint`, 222, 54, sans, 27, 360, 'left'); bevel(ctx, w - 250, 13, 240, 62, face, true); ctx.fillStyle = '#17131f'; put(ctx, kit.amount, w - 130, 55, mono, 34, 216);
});
