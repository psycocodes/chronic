// Draws the shareable keepsake: a photo, a Y2K look, and the player's stats as 3D tiles. Everything happens on this device.

export const W = 1080, H = 1920;
// The photo is worked on at two-thirds size. A little softness suits every look here.
const PW = 720, PH = 1280;
const INK = '#251b4b';

export const LOOKS = { digicam: 'Digicam', camcorder: 'Camcorder', halftone: 'Halftone', flip: 'Flip phone', night: 'Night shot', none: 'No filter' };

export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
export const loadImage = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
export const asFile = (source, name) => new Promise((resolve, reject) => source.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/png' })) : reject(new Error('empty'))), 'image/png'));

// ---------- photo looks ----------
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const curve = (v) => { const t = v / 255; return 255 * (t * t * (3 - 2 * t) * .7 + t * .3); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const pixels = {
  none() {},
  digicam(d, w, h) {
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const far = Math.hypot((x - w / 2) / w, (y - h * .42) / h);
      const flash = Math.max(0, .5 - far) * 74, corner = Math.max(0, far - .42) * 150, grain = (Math.random() - .5) * 26;
      d[i] = clamp(curve(d[i]) * 1.05 + flash - corner + grain + 6);
      d[i + 1] = clamp(curve(d[i + 1]) * 1.03 + flash - corner + grain + 5);
      d[i + 2] = clamp(curve(d[i + 2]) * .95 + flash * .8 - corner + grain + 16);
    }
  },
  camcorder(d, w, h) {
    const from = d.slice();
    for (let y = 0, i = 0; y < h; y++) {
      const slip = y % 211 < 5 ? 10 : 0, line = y % 4 < 2 ? .84 : 1.05;
      for (let x = 0; x < w; x++, i += 4) {
        const grain = (Math.random() - .5) * 34;
        const at = (dx) => i + 4 * (Math.max(0, Math.min(w - 1, x + dx + slip)) - x);
        const r = from[at(-5)], g = from[at(0) + 1], b = from[at(5) + 2], grey = (r + g + b) / 3;
        d[i] = clamp((r * .82 + grey * .18) * line + grain + 8);
        d[i + 1] = clamp((g * .82 + grey * .18) * line + grain + 8);
        d[i + 2] = clamp((b * .85 + grey * .15) * line * 1.08 + grain + 20);
      }
    }
  },
  halftone(d, w, h) {
    const k = Math.PI / 4.6, ink = [38, 45, 150], paper = [246, 240, 216];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const light = curve(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
      const dots = (Math.cos((x + y) * k * .707) + Math.cos((x - y) * k * .707)) / 4 + .5;
      const t = Math.max(0, Math.min(1, (light * 1.1 - dots) * 5 + .5));
      for (let c = 0; c < 3; c++) d[i + c] = ink[c] + (paper[c] - ink[c]) * t;
    }
  },
  flip(d, w, h) {
    const size = 4, levels = 5;
    for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
      const from = (y * w + x) * 4, nudge = (BAYER[(y / size % 4) * 4 + x / size % 4] / 16 - .47) * 255 / levels;
      const rgb = [0, 1, 2].map((c) => clamp(Math.round((curve(d[from + c]) * 1.08 + nudge) / 255 * levels) / levels * 255));
      for (let yy = y; yy < Math.min(h, y + size); yy++) for (let xx = x; xx < Math.min(w, x + size); xx++) d.set(rgb, (yy * w + xx) * 4);
    }
  },
  night(d, w, h) {
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const far = Math.hypot((x - w / 2) / w, (y - h / 2) / h * 1.3), line = y % 3 ? 1 : .82;
      const v = (curve(d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) * 1.15 + (Math.random() - .5) * 58 + 16) * line * Math.max(.12, 1.18 - far * 1.35);
      d[i] = clamp(v * .42 + Math.max(0, v - 170)); d[i + 1] = clamp(v * 1.12 + 12); d[i + 2] = clamp(v * .38 + Math.max(0, v - 190));
    }
  },
};

/** The photo with its look applied, and the person cut out of it when there is a mask. */
export function develop({ photo, mask, look, zoom = 1, pan = [0, 0], backdrop }) {
  const full = canvas(PW, PH), ctx = full.getContext('2d', { willReadFrequently: true });
  if (backdrop) {
    const s = Math.max(PW / backdrop.width, PH / backdrop.height);
    ctx.drawImage(backdrop, (PW - backdrop.width * s) / 2, (PH - backdrop.height * s) / 2, backdrop.width * s, backdrop.height * s);
  }
  // A cut-out subject stands on the bottom edge; a photo covers the frame.
  const s = (backdrop ? PW * .94 / photo.width : Math.max(PW / photo.width, PH / photo.height)) * zoom;
  const x = (PW - photo.width * s) / 2 + pan[0] * PW, y = (backdrop ? PH * .97 - photo.height * s : (PH - photo.height * s) / 2) + pan[1] * PH;
  ctx.drawImage(photo, x, y, photo.width * s, photo.height * s);
  const image = ctx.getImageData(0, 0, PW, PH);
  pixels[look](image.data, PW, PH);
  ctx.putImageData(image, 0, 0);
  if (!mask) return { full };
  const cut = canvas(PW, PH), c = cut.getContext('2d');
  c.drawImage(mask, x, y, photo.width * s, photo.height * s);
  c.globalCompositeOperation = 'source-in';
  c.drawImage(full, 0, 0);
  const small = canvas(W / 15, H / 15), mini = small.getContext('2d', { willReadFrequently: true });
  mini.drawImage(cut, 0, 0, small.width, small.height);
  const seen = mini.getImageData(0, 0, small.width, small.height).data;
  /** How much of an area (in picture units) the person covers, from 0 to 1. */
  const cover = (left, top, right, bottom) => {
    let sum = 0, count = 0;
    for (let v = Math.max(0, top / 15 | 0); v < Math.min(small.height, bottom / 15); v++)
      for (let u = Math.max(0, left / 15 | 0); u < Math.min(small.width, right / 15); u++) { sum += seen[(v * small.width + u) * 4 + 3]; count++; }
    return count ? sum / count / 255 : 0;
  };
  return { full, cut, cover };
}

let segmenter;
/** Finds the person in a photo. Returns null when there is nobody to find. */
export async function findPerson(photo) {
  // The package doesn't export its wasm files, hence the paths. Keep it on 0.10.21: later versions report usage to Google.
  segmenter ??= Promise.all([
    import('@mediapipe/tasks-vision'),
    import('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'),
    import('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'),
  ]).then(([{ ImageSegmenter }, loader, wasm]) => ImageSegmenter.createFromOptions(
    { wasmLoaderPath: loader.default, wasmBinaryPath: wasm.default },
    { baseOptions: { modelAssetPath: '/assets/keepsake/selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true },
  )).catch((error) => { segmenter = undefined; throw error; });
  const result = (await segmenter).segment(photo);
  const found = result.confidenceMasks.at(-1);
  const { width, height } = found;
  const sure = found.getAsFloat32Array();
  const mask = canvas(width, height), ctx = mask.getContext('2d'), image = ctx.createImageData(width, height);
  let seen = 0;
  for (let i = 0; i < sure.length; i++) {
    const a = Math.max(0, Math.min(1, (sure[i] - .4) / .35));
    seen += a;
    image.data[i * 4 + 3] = a * 255;
  }
  result.close();
  ctx.putImageData(image, 0, 0);
  return seen / sure.length > .04 ? mask : null;
}

// ---------- tiles ----------
// Candy light, candy deep, lettering, pattern.
const paints = [
  ['#ff8cc6', '#ff1f86', '#fff', 'dots'], ['#f1ffb0', '#c3f326', INK, 'grid'], ['#7f9bff', '#2438d6', '#fff', 'rays'], ['#ffd08a', '#ff8a1c', INK, 'checks'],
  ['#b9fff0', '#25cfae', INK, 'dots'], ['#e3ccff', '#9a63ff', INK, 'rings'], ['#ff9a8a', '#ee2b2b', '#fff', 'grid'], ['#fff6a8', '#ffd81f', INK, 'rays'],
  ['#ffffff', '#a9b4d4', INK, 'checks'], ['#5b4a9c', '#251b4b', '#d9ff58', 'dots'],
];
// Long figures get wide tiles and short ones get squares and towers, each a different shape from the last.
const wide = [[470, 210], [410, 260], [520, 172]], compact = [[300, 310], [236, 372], [360, 226], [262, 262], [250, 330]];

const patterns = {
  dots(ctx, w, h) { for (let y = 12; y < h; y += 22) for (let x = 12; x < w; x += 22) { ctx.beginPath(); ctx.arc(x, y, 7.5 * (x / w + y / h) / 2, 0, 7); ctx.fill(); } },
  grid(ctx, w, h) { for (let x = 26; x < w; x += 32) ctx.fillRect(x, 0, 3, h); for (let y = 26; y < h; y += 32) ctx.fillRect(0, y, w, 3); },
  checks(ctx, w, h) { for (let y = 0; y < h; y += 34) for (let x = (y / 34 % 2) * 34; x < w; x += 68) ctx.fillRect(x, y, 34, 34); },
  rays(ctx, w, h) { for (let a = 0; a < 24; a += 2) { ctx.beginPath(); ctx.moveTo(w, h); ctx.arc(w, h, w + h, Math.PI + a * Math.PI / 48, Math.PI + (a + 1) * Math.PI / 48); ctx.fill(); } },
  rings(ctx, w, h) { ctx.lineWidth = 9; for (let r = 26; r < w + h; r += 30) { ctx.beginPath(); ctx.arc(w * .85, h * .1, r, 0, 7); ctx.stroke(); } },
};

function printFace({ value, label }, [pale, deep, letters, pattern], w, h) {
  const face = canvas(w * 1.5, h * 1.5), ctx = face.getContext('2d'), pad = 30;
  ctx.scale(1.5, 1.5);
  const rim = ctx.createLinearGradient(0, 0, w, h);
  [[0, '#fff'], [.3, '#b9c3dc'], [.48, '#fff'], [.62, '#8f9bbd'], [1, '#f5f7ff']].forEach((stop) => rim.addColorStop(...stop));
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, R); ctx.fillStyle = rim; ctx.fill();
  ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, R - 7); ctx.clip();
  const body = ctx.createLinearGradient(0, 0, w * .3, h);
  body.addColorStop(0, pale); body.addColorStop(.75, deep);
  ctx.fillStyle = body; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = letters === INK ? '#ffffff52' : '#ffffff24';
  patterns[pattern](ctx, w, h);
  const gloss = ctx.createLinearGradient(0, 8, 0, h * .42);
  gloss.addColorStop(0, '#ffffffb8'); gloss.addColorStop(1, '#ffffff0a');
  ctx.fillStyle = gloss; ctx.beginPath(); ctx.roundRect(18, 14, w - 36, h * .3, [R - 12, R - 12, 80, 80]); ctx.fill();
  // The label takes two lines when one would shrink it too far.
  ctx.fillStyle = letters; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = "700 36px 'DM Sans'";
  const words = label.split(' '), half = Math.ceil(words.length / 2);
  const lines = words.length > 1 && ctx.measureText(label).width > w - pad * 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [label];
  const size = Math.min(36, ...lines.map((line) => 36 * (w - pad * 2) / ctx.measureText(line).width));
  ctx.font = `700 ${size}px 'DM Sans'`;
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h - pad - 4 - (lines.length - 1 - i) * size * 1.02));
  // The figure stretches to fill what is left of the tile.
  ctx.font = '200px Pixelta';
  const box = ctx.measureText(value), tall = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  const room = h - pad * 1.7 - 14 - lines.length * size * 1.05;
  const sx = Math.min((w - pad * 2) / box.width, room / tall * 1.25), sy = Math.min(room / tall, sx * 1.9);
  ctx.translate(w / 2, pad + (room - tall * sy) / 2 + box.actualBoundingBoxAscent * sy); ctx.scale(sx, sy);
  ctx.fillText(value, 0, 0);
  return face;
}

const R = 34;
/** Prints every stat on its own colour and shape. */
export function makeTiles(items) {
  const next = { wide: 0, compact: 0 };
  return items.map((item, i) => {
    const paint = paints[i % paints.length];
    const [w, h] = item.value.length > 4 ? wide[next.wide++ % wide.length] : compact[next.compact++ % compact.length];
    return { ...item, id: i, w, h, deep: paint[1], face: printFace(item, paint, w, h) };
  });
}

const corners = ({ w, h }, place) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => project(place, u / 2, v / 2));
/** Slides a tile in from the side edges until its whole face shows. */
function inside(place, tile) {
  let at = place;
  for (let i = 0; i < 4; i++) {
    const across = corners(tile, at).map(([x]) => x);
    at = { ...at, x: at.x + Math.max(0, 12 - Math.min(...across)) - Math.max(0, Math.max(...across) - (W - 12)) };
  }
  return at;
}

const spins = [-13, 9, 6, -8, -5, 14, 11, -15, -9, 7], reach = [18, 60, -8, 44, 6], sizes = [.92, 1.02, .9, 1.08, .96];
/** Two loose columns around the middle of the picture. `turn` picks a different arrangement. */
export function arrange(tiles, turn = 0) {
  const places = [], order = tiles.map((_, i) => (i + turn) % tiles.length);
  for (const side of [0, 1]) {
    const column = order.filter((_, n) => n % 2 === side);
    const size = (row) => sizes[(row + side * 2 + turn) % sizes.length];
    const total = column.reduce((sum, i, row) => sum + tiles[i].h * size(row), 0);
    const fit = Math.min(1, 1225 / total), gap = (1225 - total * fit) / column.length;
    let y = 545 + side * 25;
    column.forEach((i, row) => {
      const s = size(row) * fit, tall = tiles[i].h * s;
      const x = tiles[i].w * s * .41 + reach[(row + side + turn) % reach.length];
      places[i] = { x: side ? W - x : x, y: y + gap / 2 + tall / 2, roll: spins[(i + turn * 3) % spins.length], size: s, behind: row === 0 };
      y += tall + gap;
    });
  }
  return places.map((place, i) => inside(place, tiles[i]));
}

/** Brings a tile to the front when the person would hide most of it. */
export const uncover = (places, tiles, cover) => (cover ? places.map((place, i) => {
  const w = tiles[i].w * place.size * .4, h = tiles[i].h * place.size * .45;
  return place.behind && cover(place.x - w, place.y - h, place.x + w, place.y + h) > .4 ? { ...place, behind: false } : place;
}) : places);

const rad = Math.PI / 180;
/** Every tile leans toward the middle of the picture, wherever it is dragged. */
export const lean = ({ x, y }) => ({ yaw: Math.max(-1, Math.min(1, (x - W / 2) / 400)) * 44, pitch: Math.max(-1, Math.min(1, (y - 1080) / 800)) * 30 });

/** Projects a point on a tile (u across, v down, d into the tile) onto the picture. */
export function project(place, u, v, d = 0) {
  const { x, y, roll, size } = place, { yaw, pitch } = lean(place);
  const x1 = u * Math.cos(roll * rad) - v * Math.sin(roll * rad), y1 = u * Math.sin(roll * rad) + v * Math.cos(roll * rad);
  const x2 = x1 * Math.cos(yaw * rad) - d * Math.sin(yaw * rad), z2 = x1 * Math.sin(yaw * rad) - d * Math.cos(yaw * rad);
  const y3 = y1 * Math.cos(pitch * rad) - z2 * Math.sin(pitch * rad), z3 = y1 * Math.sin(pitch * rad) + z2 * Math.cos(pitch * rad);
  const s = size * 640 / (640 - z3);
  return [x + x2 * s, y + y3 * s];
}

function triangle(ctx, img, [ax, ay], [bx, by], [cx, cy], [au, av], [bu, bv], [cu, cv]) {
  const det = (bu - au) * (cv - av) - (cu - au) * (bv - av);
  const a = ((bx - ax) * (cv - av) - (cx - ax) * (bv - av)) / det, c = ((cx - ax) * (bu - au) - (bx - ax) * (cu - au)) / det;
  const b = ((by - ay) * (cv - av) - (cy - ay) * (bv - av)) / det, d = ((cy - ay) * (bu - au) - (by - ay) * (cu - au)) / det;
  const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3;
  const grow = (px, py) => { const l = Math.hypot(px - mx, py - my) || 1; return [px + (px - mx) / l, py + (py - my) / l]; };
  ctx.save();
  ctx.beginPath(); ctx.moveTo(...grow(ax, ay)); ctx.lineTo(...grow(bx, by)); ctx.lineTo(...grow(cx, cy)); ctx.clip();
  ctx.transform(a, b, c, d, ax - a * au - c * av, ay - b * au - d * av);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function drawTile(ctx, tile, place) {
  const { w, h, face: img } = tile, thick = 44;
  const outline = (d) => {
    const path = new Path2D();
    for (const [cx, cy, from] of [[w / 2 - R, -h / 2 + R, -90], [w / 2 - R, h / 2 - R, 0], [-w / 2 + R, h / 2 - R, 90], [-w / 2 + R, -h / 2 + R, 180]])
      for (let k = 0; k <= 6; k++) path.lineTo(...project(place, cx + R * Math.cos((from + k * 15) * rad), cy + R * Math.sin((from + k * 15) * rad), d));
    path.closePath();
    return path;
  };
  ctx.save();
  ctx.shadowColor = '#0e082c8c'; ctx.shadowBlur = 38; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 26;
  ctx.fillStyle = tile.deep; ctx.fill(outline(thick));
  ctx.restore();
  for (let d = thick; d > 0; d -= 2) {
    const t = d / thick, path = outline(d), edge = t > .82 || t < .14;
    ctx.fillStyle = edge ? '#eef1ff' : tile.deep; ctx.fill(path);
    if (!edge) { ctx.fillStyle = `rgba(37,27,75,${.12 + .3 * t})`; ctx.fill(path); }
  }
  const nx = 6, ny = 4;
  const at = (i, j) => project(place, (i / nx - .5) * w, (j / ny - .5) * h), uv = (i, j) => [i / nx * img.width, j / ny * img.height];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    triangle(ctx, img, at(i, j), at(i + 1, j), at(i, j + 1), uv(i, j), uv(i + 1, j), uv(i, j + 1));
    triangle(ctx, img, at(i + 1, j + 1), at(i, j + 1), at(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1), uv(i + 1, j));
  }
}

const HALF = 420;
/** The finished tile as a flat picture. Redrawn only when the tile has moved, so drifting stays cheap on a phone. */
function sprite(tile, place) {
  const key = [place.x, place.y, place.roll, place.size].join();
  if (tile.key !== key) {
    tile.key = key;
    tile.sprite ??= canvas(HALF * 2, HALF * 2);
    const ctx = tile.sprite.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, HALF * 2, HALF * 2);
    ctx.translate(HALF - place.x, HALF - place.y);
    drawTile(ctx, tile, place);
  }
  return tile.sprite;
}

/** The topmost tile under a point, or -1. */
export function hit(places, tiles, x, y) {
  const order = places.map((_, i) => i).sort((a, b) => places[a].behind - places[b].behind || b - a);
  return order.find((i) => {
    const four = corners(tiles[i], places[i]);
    return four.every(([ax, ay], n) => { const [bx, by] = four[(n + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
  }) ?? -1;
}

// ---------- the whole picture ----------
function stamp(ctx, look, when) {
  const two = (n) => String(n).padStart(2, '0');
  ctx.save(); ctx.textBaseline = 'alphabetic';
  if (look === 'digicam') {
    ctx.font = "46px 'Share Tech Mono'"; ctx.textAlign = 'right'; ctx.fillStyle = '#ffb03a'; ctx.shadowColor = '#ff5a00'; ctx.shadowBlur = 16;
    ctx.fillText(`${two(when.getMonth() + 1)} ${two(when.getDate())} '${two(when.getFullYear() % 100)}`, W - 54, H - 56);
  } else if (look === 'camcorder' || look === 'night') {
    ctx.font = "44px 'Share Tech Mono'"; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8;
    ctx.fillText('REC', 102, 92); ctx.textAlign = 'right';
    ctx.fillText(`${two(when.getHours())}:${two(when.getMinutes())}`, W - 54, 92);
    ctx.fillStyle = '#ff2b3d'; ctx.beginPath(); ctx.arc(72, 77, 15, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function headline(ctx, text, y, width) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = '300px Pixelta';
  const size = Math.min(330, 300 * width / ctx.measureText(text).width);
  ctx.font = `${size}px Pixelta`;
  for (let d = 16; d > 0; d -= 2) { ctx.fillStyle = d > 12 ? '#ffffff' : '#c81d78'; ctx.fillText(text, W / 2 + d, y + d); }
  const fill = ctx.createLinearGradient(0, y - size * .75, 0, y);
  [[0, '#fff'], [.45, '#ffb5dc'], [.52, '#ff3d9f'], [1, '#ffd3ec']].forEach((stop) => fill.addColorStop(...stop));
  ctx.fillStyle = fill; ctx.fillText(text, W / 2, y);
  ctx.restore();
  return size;
}

/** White lettering keeps a dark edge, so it reads on any photo. */
function outlined(ctx, text, x, y) {
  if (ctx.fillStyle === '#ffffff') { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); }
  ctx.fillText(text, x, y);
}

function brand(ctx) {
  const x = 54, y = H - 56;
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff';
  ctx.font = '50px Pixelta'; outlined(ctx, 'Chronic', x, y);
  const wide = ctx.measureText('Chronic').width;
  ctx.font = "400 34px 'DM Sans'"; outlined(ctx, '✳', x + wide + 6, y - 14);
  ctx.restore();
}

/** Paints one picture. `time` makes the tiles drift; leave it out for a still. */
export function paint(ctx, { look, shot, tiles, places, title, line, when, time }) {
  const tilesAt = (behind) => places.forEach((place, i) => {
    if (place.behind !== behind) return;
    const move = (speed, much) => (time == null ? 0 : Math.sin(time / speed + i * 1.9) * much);
    ctx.save();
    ctx.transform(1 + move(1500, .035), move(1700, .035), 0, 1, place.x, place.y + move(1100, 10));
    ctx.drawImage(sprite(tiles[i], place), -HALF, -HALF);
    ctx.restore();
  });
  // A big subject would hide the number, so then it goes on top.
  const over = shot.cover?.(60, 200, 1020, 420) > .22;
  const letter = () => {
    const size = headline(ctx, title, 420, 1000);
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = "700 46px 'DM Sans'"; outlined(ctx, line, W / 2, 420 - size * .82); ctx.restore();
  };
  ctx.drawImage(shot.full, 0, 0, W, H);
  if (!over) letter();
  tilesAt(true);
  if (shot.cut) ctx.drawImage(shot.cut, 0, 0, W, H);
  tilesAt(false);
  if (over) letter();
  stamp(ctx, look, when);
  brand(ctx);
}

/** All the tiles on a clear background, to hand to an image model with the prompt. */
export function tileSheet(tiles) {
  const cell = 460, cols = 2, sheet = canvas(W, Math.ceil(tiles.length / cols) * cell), ctx = sheet.getContext('2d');
  tiles.forEach((tile, i) => {
    ctx.save(); ctx.translate((i % cols ? 800 : 280) - (i % cols ? 760 : 320), (Math.floor(i / cols) + .5) * cell - 1080);
    drawTile(ctx, tile, { x: i % cols ? 760 : 320, y: 1080, roll: spins[i % spins.length], size: .9 });
    ctx.restore();
  });
  return sheet;
}

export const aiPrompt = ({ title, line, items }) => `Edit the photo I attached into a vertical 9:16 poster (1080 x 1920).

Keep me exactly as I am: same face, body, pose, skin tone, hair and clothes. Only change the light and what is around me.

Around my body, float ${items.length} thick, glossy 3D tiles. Every tile leans toward me, as if they were stuck to the inside of a tunnel I am standing in, in strong wide-lens perspective. Spin each one to a different angle. Give each its own shape (long bars, squares, tall towers) and its own candy colour. Some pass behind my shoulders, some come close to the camera. They have rounded corners and chrome edges, and they cast soft shadows and coloured light on me. The second image shows how the tiles look.

Print exactly this on the tiles, one per tile, and check every character:
${items.map((item, i) => `${i + 1}. "${item.value}" with "${item.label}" in small letters underneath`).join('\n')}

Behind my head, in huge pixel-serif letters: "${title}". Above it, small: "${line}".

Style: an early-2000s digital camera photo. Hard flash, slight blur, a little noise, an orange date stamp in the bottom corner, glossy web graphics from 2003.

Do not add any other words, logos, people or numbers.`;
