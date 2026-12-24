// Sews a felt pillow for any app: pulled-in sides, soft pointed corners, matted wool, and the logo cut from cream felt and stitched on.
import { APP_ICONS } from './app-icons.js';

const ALIAS = {
  chrome: 'googlechrome', meet: 'googlemeet', chatgpt: 'openai', drive: 'googledrive', calendar: 'googlecalendar', translate: 'googletranslate', keep: 'googlekeep', keepnotes: 'googlekeep', amazonprimevideo: 'primevideo', valorantmobile: 'valorant', maps: 'googlemaps', photos: 'googlephotos', messages: 'googlemessages', firefox: 'firefoxbrowser', twitter: 'x', xtwitter: 'x',
  facebookmessenger: 'messenger', gemini: 'googlegemini', chess: 'chessdotcom', ytmusic: 'youtubemusic', playstore: 'googleplay', googleplaystore: 'googleplay',
  myjio: 'jio', gpay: 'googlepay', bgmi: 'pubg', pubgmobile: 'pubg', battlegroundsindia: 'pubg', instagramlite: 'instagram', facebooklite: 'facebook', whatsappbusiness: 'whatsapp', tiktoklite: 'tiktok',
};
const HEART = 'M12 21.6C5 15.9 1.5 12.300 1.500 7.900 1.500 4.700 3.900 2.500 6.800 2.500c2 0 4 1 5.200 3.100C13.200 3.500 15.200 2.500 17.200 2.500c2.900 0 5.300 2.200 5.300 5.400 0 4.400-3.500 8-10.500 13.700Z';
const FABRICS = ['#e0457b', '#3f5bd6', '#0e9f86', '#ee7b30', '#8a55d7', '#d8a916', '#2f9bd0', '#c23b3b'];

export function pillowSpec(name) {
  const key = String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  const icon = APP_ICONS[Object.hasOwn(ALIAS, key) ? ALIAS[key] : Object.hasOwn(APP_ICONS, key) ? key : ''];
  if (icon) return { color: icon[0], path: icon[1] };
  if (/dating/i.test(name)) return { color: '#ff5f93', path: HEART };
  const letter = [...String(name).trim()].find((c) => /[\p{L}\p{N}]/u.test(c))?.toUpperCase() ?? '?';
  return { color: FABRICS[[...key].reduce((sum, c) => sum * 31 + c.charCodeAt(0) >>> 0, 7) % FABRICS.length], letter };
}

const GOOGLE = /^(google|gmail)/;
const SIZE = 300;
const canvasOf = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
// These drawings are made once and reused. Phones wipe hidden canvases held in graphics memory when you switch apps; this keeps them in ordinary memory.
const KEPT = { willReadFrequently: true };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j);
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u, low = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u;
  return top * (1 - v) + low * v;
}

// Matted wool, as a tile that is laid over the dyed cloth. Drawn once.
let wool;
function felt() {
  if (wool) return wool;
  wool = canvasOf(256);
  const ctx = wool.getContext('2d', KEPT);
  for (let i = 0; i < 9000; i++) {
    const r = (n) => hash(i, n), x = r(1) * 256, y = r(2) * 256, a = r(3) * 6.283, l = 2 + r(4) * 5, bend = (r(5) - .5) * 4;
    ctx.strokeStyle = r(6) > .46 ? `rgba(255,255,255,${.04 + r(7) * .1})` : `rgba(40,16,24,${.05 + r(7) * .11})`;
    ctx.lineWidth = .8 + r(8) * .8;
    for (const ox of [0, x < 14 ? 256 : -256]) for (const oy of [0, y < 14 ? 256 : -256]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(x + ox + Math.cos(a) * l / 2 - Math.sin(a) * bend, y + oy + Math.sin(a) * l / 2 + Math.cos(a) * bend, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  return wool;
}

// The stuffing: where the pillow is, how much light each point catches and how much it loses. Shared by every pillow of the same cut.
const cuts = new Map();
function cut(kind) {
  if (cuts.has(kind)) return cuts.get(kind);
  const n = SIZE, height = new Float32Array(n * n), rim = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2.12 - 1.06, v = (y + .5) / n * 2.12 - 1.06, i = y * n + x;
    // Each side is pulled in by its own amount, which leaves the corners sticking out like ears.
    const pull = (side, along) => (.12 + .05 * hash(kind, side)) * (1 - Math.abs(along) ** 2.2);
    const a = Math.abs(u) / (1 - pull(u > 0 ? 1 : 2, v)), b = Math.abs(v) / (1 - pull(v > 0 ? 3 : 4, u));
    const d = (a ** 6 + b ** 6) ** (1 / 6) + (noise(x * .55, y * .55) - .5) * .011;
    rim[i] = d;
    if (d >= 1) continue;
    const corner = Math.min(1, a * b), fold = Math.sin(Math.atan2(1.1 - a, 1.1 - b) * 9 + kind * 2) * corner ** 3 * .035;
    height[i] = ((1 - a ** 2.6) * (1 - b ** 2.6)) ** .46 * (.62 + (noise(u * 1.6 + kind * 5, v * 1.6) - .5) * .14) + fold;
  }
  const dark = canvasOf(n), lit = canvasOf(n), shape = canvasOf(n);
  const [dc, lc, sc] = [dark, lit, shape].map((c) => c.getContext('2d', KEPT)), [di, li, si] = [dc, lc, sc].map((c) => c.createImageData(n, n));
  const at = (x, y) => height[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, d = rim[i];
    const nx = (at(x - 3, y) - at(x + 3, y)) * n / 9, ny = (at(x, y - 3) - at(x, y + 3)) * n / 9, l = Math.hypot(nx, ny, 1);
    const light = (nx * -.42 + ny * -.62 + .66) / l, sink = step(.8, 1, d);
    di.data.set([74, 34, 44, 255 * Math.min(.74, Math.max(0, .58 - light) * .9 + sink * .3)], i * 4);
    li.data.set([255, 246, 230, 255 * Math.min(.5, Math.max(0, light - .72) * .8)], i * 4);
    si.data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, 1 - d) * n * .3);
  }
  dc.putImageData(di, 0, 0); lc.putImageData(li, 0, 0); sc.putImageData(si, 0, 0);
  const made = { dark, lit, shape };
  cuts.set(kind, made);
  return made;
}

const cloth = (ctx, w, h, off, much = 1) => { ctx.save(); ctx.globalAlpha = much; ctx.fillStyle = ctx.createPattern(felt(), 'repeat'); ctx.translate(-off, -off * 2); ctx.fillRect(off, off * 2, w, h); ctx.restore(); };

/** `wide` stretches the pillow; `turn` is how far it will be rotated on screen (degrees), so its shaded side stays underneath. */
export function drawPillow(name, { size = 260, turn = 0, seed = 1, wide = 1 } = {}) {
  const spec = pillowSpec(name), key = String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  const google = GOOGLE.test(ALIAS[key] ?? key), base = rgb(spec.color);
  const level = base[0] * .3 + base[1] * .59 + base[2] * .11, pale = google || level > 225;
  const dye = pale ? [226, 210, 186] : base.map((c) => c * .84 + (level < 30 ? 26 : 0));
  const w = size * wide, h = size, out = canvasOf(w, h), ctx = out.getContext('2d'), { dark, lit, shape } = cut(seed % 3);
  ctx.fillStyle = `rgb(${dye})`; ctx.fillRect(0, 0, w, h);
  cloth(ctx, w, h, seed * 37 % 200, pale ? .55 : 1);

  // The logo is its own piece of felt, a little raised.
  const logo = canvasOf(w, h), lc = logo.getContext('2d'), box = h * (spec.path ? .5 : .6), scale = box / 24;
  const path = spec.path && new Path2D(spec.path);
  const place = (c) => c.setTransform(scale, 0, 0, scale, (w - box) / 2, (h - box) / 2);
  const draw = (c, how) => {
    if (path) { place(c); if (how === 'stroke') c.stroke(path); else c.fill(path, 'evenodd'); c.setTransform(1, 0, 0, 1, 0, 0); return; }
    c.font = `${h * .6}px Pixelta, serif`; c.textAlign = 'center';
    c[how === 'stroke' ? 'strokeText' : 'fillText'](spec.letter, w / 2, h * .7);
  };
  lc.fillStyle = pale && !google ? '#4b3f5e' : '#f4ead6';
  draw(lc, 'fill');
  lc.globalCompositeOperation = 'source-atop';
  if (google) for (const [i, color] of ['#d8261f', '#f7b509', '#1a56c9', '#1a7f3a'].entries()) { lc.fillStyle = color; lc.fillRect(i % 2 ? w / 2 : 0, i > 1 ? h / 2 : 0, w / 2, h / 2); }
  cloth(lc, w, h, seed * 61 % 180);
  // Whip stitches just inside the cut edge.
  lc.strokeStyle = 'rgba(58,38,24,.42)'; lc.lineWidth = path ? h * .014 / scale : h * .014; lc.setLineDash(path ? [h * .012 / scale, h * .016 / scale] : [h * .012, h * .016]);
  draw(lc, 'stroke');
  const lift = h / 90, angle = -turn * Math.PI / 180, dx = Math.sin(angle), dy = Math.cos(angle);
  ctx.save(); ctx.shadowColor = 'rgba(20,8,14,.5)'; ctx.shadowBlur = lift * 1.6; ctx.shadowOffsetX = lift * (.5 * dy + dx); ctx.shadowOffsetY = lift * (dy - .5 * dx); ctx.drawImage(logo, 0, 0); ctx.restore();

  for (const [layer, mode] of [[dark, 'multiply'], [lit, 'screen']]) {
    ctx.save(); ctx.globalCompositeOperation = mode; ctx.drawImage(layer, 0, 0, w, h); ctx.restore();
  }
  const fall = ctx.createLinearGradient(w / 2 - dx * w * .5, h / 2 - dy * h * .5, w / 2 + dx * w * .5, h / 2 + dy * h * .5);
  fall.addColorStop(.35, 'rgba(30,10,20,0)'); fall.addColorStop(1, 'rgba(30,10,20,.3)');
  ctx.fillStyle = fall; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(shape, 0, 0, w, h);
  return out;
}
