// Draws a stuffed felt pillow for any app: a height field for the stuffing, lit per pixel, matted fibres, a felt patch for the logo and a sewn edge.
import { APP_ICONS } from './app-icons.js';

const ALIAS = {
  chrome: 'googlechrome', maps: 'googlemaps', photos: 'googlephotos', messages: 'googlemessages', firefox: 'firefoxbrowser', twitter: 'x', xtwitter: 'x',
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

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

function emblem({ path, letter }, size, blur) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (blur) ctx.filter = `blur(${blur}px)`;
  if (path) {
    const scale = size * .43 / 24;
    ctx.setTransform(scale, 0, 0, scale, size * .285, size * .285);
    ctx.fill(new Path2D(path), 'evenodd');
  } else {
    ctx.font = `${size * .62}px Pixelta, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(letter, size / 2, size * .7);
  }
  const { data } = ctx.getImageData(0, 0, size, size);
  return Float32Array.from({ length: size * size }, (_, i) => data[i * 4 + 3] / 255);
}


// One tile of matted wool: thousands of short, curled fibres, some lighter and some darker than the cloth.
let wool;
function feltTile() {
  if (wool) return wool;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const r = (n) => hash(i, n);
    const x = r(1) * size, y = r(2) * size, angle = r(3) * 6.283, length = 5 + r(4) * 13, bend = (r(5) - .5) * 9;
    ctx.strokeStyle = r(6) > .5 ? `rgba(255,255,255,${.07 + r(7) * .17})` : `rgba(0,0,0,${.06 + r(7) * .15})`;
    ctx.lineWidth = .5 + r(8) * .8;
    for (const ox of [0, x < 20 ? size : -size]) for (const oy of [0, y < 20 ? size : -size]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(x + ox + Math.cos(angle) * length / 2 - Math.sin(angle) * bend, y + oy + Math.sin(angle) * length / 2 + Math.cos(angle) * bend, x + ox + Math.cos(angle) * length, y + oy + Math.sin(angle) * length);
      ctx.stroke();
    }
  }
  const { data } = ctx.getImageData(0, 0, size, size);
  wool = Float32Array.from({ length: size * size }, (_, i) => (data[i * 4] - 128) / 128);
  return wool;
}

/** `turn` is how far the pillow will be rotated on screen (degrees), so the light keeps coming from the top left. */
export function drawPillow(name, { size = 260, turn = 0, seed = 1 } = {}) {
  const spec = pillowSpec(name);
  const raw = rgb(spec.color);
  const grey = raw.reduce((a, b) => a + b) / 3;
  const base = raw.map((c, k) => mix(mix(c, grey, .24), [196, 168, 140][k], .13) * .96 + 8);
  const pale = Math.min(...raw) > 190;
  const patch = pale ? [70, 58, 92] : [250, 240, 219];
  const felt = feltTile();
  const mark = emblem(spec, size, size / 420);
  const soft = emblem(spec, size, size / 90);
  const wide = emblem(spec, size, size / 34);
  const height = new Float32Array(size * size);
  const edge = new Float32Array(size * size);
  const wooly = (x, y, off) => felt[((y / size * 260 * .98 + off) & 255) * 256 + ((x / size * 260 * .98 + off * 3) & 255)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2.14 - 1.07, v = (y + .5) / size * 2.14 - 1.07, i = y * size + x;
    const a = Math.abs(u) / (1 - .13 * Math.max(0, 1 - v * v)), b = Math.abs(v) / (1 - .13 * Math.max(0, 1 - u * u));
    const d = (a ** 14 + b ** 14) ** (1 / 14) + wooly(x, y, seed * 31) * .012;
    edge[i] = d;
    if (d >= 1) continue;
    const gather = (along, side, near) => Math.sin(along * 15 + noise(along * 4 + seed, side) * 8) * Math.exp((near - .95) * 7) * .017 * (1 - along ** 4);
    const pucker = gather(v, u > 0 ? 3 : 8, a) + gather(u, v > 0 ? 13 : 18, b);
    const dent = (noise(u * 1.7 + seed * 7, v * 1.7) - .5) * .12;
    height[i] = (Math.max(0, 1 - a ** 2.5) * Math.max(0, 1 - b ** 2.5)) ** .5 * (.56 + dent) + pucker + soft[i] * .03;
  }
  const angle = -turn * Math.PI / 180;
  const [lx, ly, lz] = [-.45 * Math.cos(angle) + .6 * Math.sin(angle), -.45 * Math.sin(angle) - .6 * Math.cos(angle), .66];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const at = (grid, x, y) => grid[Math.max(0, Math.min(size - 1, y)) * size + Math.max(0, Math.min(size - 1, x))];
  const drop = Math.round(size / 65);
  const [sx, sy] = [Math.round(-lx * drop * 1.4), Math.round(-ly * drop * 1.4)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, d = edge[i];
    if (d >= 1) continue;
    const m = mark[i];
    const fuzz = m > .5 ? wooly(x, y, seed * 17 + 90) : wooly(x, y, seed * 31);
    const nx = (at(height, x - 2, y) - at(height, x + 2, y)) * size / 6.6 + fuzz * .16;
    const ny = (at(height, x, y - 2) - at(height, x, y + 2)) * size / 6.6 + fuzz * .16;
    const n = 1 / Math.hypot(nx, ny, 1);
    const light = Math.max(0, (nx * lx + ny * ly + lz) * n * .74 + .26);
    // Shadows fall towards a deeper version of the wool, never towards black.
    const depth = Math.min(1, (.34 + light * .84) * (.8 + .2 * step(1, .82, d)));
    const under = Math.min(1, at(wide, x - sx, y - sy) * 1.5) * (1 - m) * .34;
    const lift = 1 + fuzz * .5;
    for (let k = 0; k < 3; k++) {
      const shade = [.5, .36, .52][k];
      const cloth = base[k] * mix(shade, 1.1, depth) * (1 - under) * lift + 9 * light;
      const top = patch[k] * mix(.6, 1.04, depth) * (1 + fuzz * .26);
      image.data[i * 4 + k] = mix(cloth, top, m);
    }
    image.data[i * 4 + 3] = 255 * Math.min(1, (1 - d) * size * .36);
  }
  ctx.putImageData(image, 0, 0);
  sew(ctx, size, seed, base);
  return canvas;
}

// Blanket stitch around the seam.
function sew(ctx, size, seed, base) {
  const light = base[0] * .3 + base[1] * .59 + base[2] * .11 < 175;
  const place = (side, t, inset) => {
    const reach = (1 - .13 * (1 - t * t)) * (1 - inset);
    const [u, v] = [[t, -reach], [reach, t], [-t, reach], [-reach, -t]][side];
    return [(u + 1.07) / 2.14 * size, (v + 1.07) / 2.14 * size];
  };
  ctx.lineCap = 'round';
  for (const [offset, style, width] of [[size / 190, '#1c122638', size / 74], [0, light ? '#fbeed2' : '#54406b', size / 92]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let side = 0; side < 4; side++) for (let k = 0; k < 13; k++) {
      const wobble = (hash(side * 40 + k, seed) - .5) * .022;
      const t = -.9 + k * .15 + wobble;
      const [x0, y0] = place(side, t, .025), [x1, y1] = place(side, t + wobble, .105 + wobble);
      const [x2, y2] = place(side, Math.min(.93, t + .15), .025);
      ctx.moveTo(x1 + offset, y1 + offset);
      ctx.lineTo(x0 + offset, y0 + offset);
      if (k < 12) ctx.lineTo(x2 + offset, y2 + offset);
    }
    ctx.stroke();
  }
}
