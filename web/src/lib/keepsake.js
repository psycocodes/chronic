// Everything a photo goes through before it lands on a keepsake. It all happens on this device.

export const W = 1080, H = 1920;
/** Shapes to post in: a name and how tall it is. */
export const FORMATS = { story: ['Story 9:16', 1920], tall: ['Tall 3:4', 1440], post: ['Post 4:5', 1350], square: ['Square 1:1', 1080] };
export const LOOKS = {
  none: 'No filter', digicam: 'Digicam', camcorder: 'Camcorder', film: 'Disposable', faded: 'Faded', glow: 'Soft glow', bw: 'Black and white',
  copy: 'Photocopy', halftone: 'Halftone', riso: 'Two inks', flip: 'Flip phone', night: 'Night shot', infrared: 'Infrared', heat: 'Heat',
};
/** Paper and ink for the printed looks. The third is the second ink. */
export const TINTS = {
  blue: ['#f6f0d8', '#262d96', '#ff7a59'], pink: ['#fff4f6', '#e5247c', '#3a66e0'], red: ['#fbeedd', '#cf2a22', '#1f7f8c'], green: ['#f3f3da', '#13694a', '#ff86ad'],
  purple: ['#f6eefb', '#5b2ca8', '#ffb21f'], orange: ['#fff3da', '#e8590c', '#4656d6'], black: ['#f7f4ec', '#17131a', '#ff4d4d'], yellow: ['#ffdf2b', '#1a1626', '#e5247c'], acid: ['#191522', '#c8f43a', '#ff5fb2'],
};

/** Drawn by the processor. Some phones' graphics chips lose pictures on the way: a photo stays empty, or another picture's pixels turn up in it. */
export const canvas = (w, h) => {
  const node = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  node.getContext('2d', { willReadFrequently: true }); // Whoever asks for the context later gets this one.
  return node;
};
export const loadImage = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
export const asFile = (source, name) => new Promise((resolve, reject) => source.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/png' })) : reject(new Error('empty'))), 'image/png'));

// ---------- photo looks ----------
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const curve = (v) => { const t = v / 255; return 255 * (t * t * (3 - 2 * t) * .7 + t * .3); };
const grey = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const each = (d, w, h, dot) => { for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) dot(i, x, y); };
/** How much paper shows between the dots of a screen turned to `angle`, for a given lightness. */
const screen = (angle, k) => { const c = Math.cos(angle) * k, s = Math.sin(angle) * k; return (light, x, y) => Math.max(0, Math.min(1, (light * 1.12 - ((Math.cos(x * c + y * s) + Math.cos(y * c - x * s)) / 4 + .5)) * 5 + .5)); };

// `fine` is how many pixels make one step of a printed pattern, so a small preview and the saved picture look alike.
const pixels = {
  none() {},
  /** A pop-up flash lights whoever is in front and drops the room behind them into the dark, with a hard shadow to one side. */
  digicam(d, w, h, { flash = 0, front, fine }) {
    const f = flash / 100, sx = Math.round(9 * fine), sy = Math.round(7 * fine);
    each(d, w, h, (i, x, y) => {
      const far = Math.hypot((x - w / 2) / w, (y - h * .42) / h), grain = (Math.random() - .5) * 26;
      const near = front ? front[i / 4] / 255 : Math.max(0, 1 - far * 1.9);
      const cast = front && x >= sx && y >= sy ? front[(y - sy) * w + x - sx] / 255 * (1 - near) : 0;
      const gain = 1 + f * (near * .62 - (1 - near) * (.34 + far * .5) - cast * .3), pop = near * f * 26, corner = Math.max(0, far - .42) * 150;
      d[i] = clamp(curve(d[i]) * 1.05 * gain + pop - corner + grain + 6);
      d[i + 1] = clamp(curve(d[i + 1]) * 1.03 * gain + pop - corner + grain + 5);
      d[i + 2] = clamp(curve(d[i + 2]) * .97 * gain + pop * 1.15 - corner + grain + 15);
    });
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
  film(d, w, h) {
    each(d, w, h, (i, x, y) => {
      const far = Math.hypot((x - w / 2) / w, (y - h / 2) / h), grain = (Math.random() - .5) * 30, dim = 1 - Math.max(0, far - .3) * .95;
      const leak = Math.max(0, 1 - (w - x) / w * 3.4 - Math.abs(y / h - .3) * 1.1) ** 1.5 * 190;
      d[i] = clamp((curve(d[i]) * 1.1 + 12) * dim + grain + leak); d[i + 1] = clamp((curve(d[i + 1]) * 1.02 + 9) * dim + grain + leak * .42); d[i + 2] = clamp((curve(d[i + 2]) * .8 + 20) * dim + grain + leak * .1);
    });
  },
  faded(d, w, h) {
    each(d, w, h, (i, x, y) => {
      const l = grey(d, i), fog = 1 + (y / h - .5) * .1;
      d[i] = clamp(((d[i] * .72 + l * .28) * .74 + 56) * fog); d[i + 1] = clamp(((d[i + 1] * .72 + l * .28) * .74 + 48) * fog); d[i + 2] = clamp(((d[i + 2] * .7 + l * .3) * .64 + 62) * fog);
    });
  },
  glow(d, w, h) { each(d, w, h, (i) => { d[i] = clamp(d[i] * 1.02 + 12); d[i + 1] = clamp(d[i + 1] * .98 + 8); d[i + 2] = clamp(d[i + 2] * 1.02 + 14); }); },
  bw(d, w, h) {
    each(d, w, h, (i, x, y) => {
      const far = Math.hypot((x - w / 2) / w, (y - h / 2) / h), l = curve(curve(d[i] * .4 + d[i + 1] * .5 + d[i + 2] * .1)), v = clamp((l * 1.06 + 4) * (1 - Math.max(0, far - .38) * .7) + (Math.random() - .5) * 24);
      d[i] = d[i + 1] = d[i + 2] = v;
    });
  },
  copy(d, w, h) {
    each(d, w, h, (i, x, y) => {
      const band = 1 + (Math.sin(x / w * 38) + Math.sin(x / w * 91)) * .025, l = grey(d, i) * band + (Math.random() - .5) * 74, v = clamp((l - 104) * 4.2 + 104);
      const fleck = Math.random() > .9992 ? 60 : 0; d[i] = clamp(20 + v * .88 - fleck); d[i + 1] = clamp(20 + v * .885 - fleck); d[i + 2] = clamp(24 + v * .87 - fleck); void y;
    });
  },
  halftone(d, w, h, { tint, fine }) {
    const [paper, ink] = TINTS[tint].map(hex), at = screen(Math.PI / 4, Math.PI / 4.6 / fine);
    each(d, w, h, (i, x, y) => { const t = at(curve(grey(d, i)) / 255, x, y); for (let c = 0; c < 3; c++) d[i + c] = ink[c] + (paper[c] - ink[c]) * t; });
  },
  /** The dark ink carries the drawing, the bright one fills the middle tones and never quite lines up. */
  riso(d, w, h, { tint, fine }) {
    const [paper, ink, second] = TINTS[tint].map(hex), light = new Float32Array(w * h), one = screen(Math.PI / 4, Math.PI / 4.2 / fine), two = screen(1.3, Math.PI / 4.2 / fine), off = Math.round(5 * fine);
    each(d, w, h, (i) => { light[i / 4] = curve(grey(d, i)) / 255; });
    each(d, w, h, (i, x, y) => {
      const a = one(Math.min(1, light[i / 4] * 1.5), x, y), b = two(light[y * w + Math.min(w - 1, x + off)] * .8, x, y), grit = Math.random() < .05 ? .5 : 1;
      for (let c = 0; c < 3; c++) { const under = paper[c] * (1 - (1 - b) * grit) + second[c] * (1 - b) * grit; d[i + c] = under * a + Math.min(under, ink[c] + 6) * (1 - a); }
    });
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
  /** Leaves and grass turn pink. Skin has little green to spare, so it stays itself. */
  infrared(d, w, h) {
    each(d, w, h, (i) => {
      const [r, g, b] = [curve(d[i]), curve(d[i + 1]), curve(d[i + 2])], leaf = Math.max(0, g - Math.max(b, r * .92)), grain = (Math.random() - .5) * 20;
      d[i] = clamp(r * 1.04 + leaf * 3.4 + grain + 8); d[i + 1] = clamp(g * .92 - leaf * .9 + grain); d[i + 2] = clamp(b * 1.06 + leaf * 1.7 + grain + 12);
    });
  },
  heat(d, w, h, { fine }) {
    const steps = ['#12063f', '#4a0f8f', '#b01b8a', '#ef4a3c', '#ff9d1f', '#ffe34a', '#ffffff'].map(hex), size = Math.max(1, Math.round(3 * fine)), from = d.slice();
    each(d, w, h, (i, x, y) => {
      const j = ((y - y % size) * w + x - x % size) * 4, t = Math.min(.999, curve(grey(from, j)) / 255) * 6, n = Math.floor(t);
      for (let c = 0; c < 3; c++) d[i + c] = steps[n][c] + (steps[n + 1][c] - steps[n][c]) * (t - n);
    });
  },
};
/** Puts a look on whatever is on the canvas. `mask` is the person, laid out the same way. */
export function develop(ctx, look, { tint = 'blue', flash = 0, mask } = {}) {
  const { width: w, height: h } = ctx.canvas;
  if (look === 'none') return;
  const front = look === 'digicam' && flash && mask ? mask.getContext('2d').getImageData(0, 0, w, h).data.filter((_, i) => i % 4 === 3) : null;
  const image = ctx.getImageData(0, 0, w, h);
  pixels[look](image.data, w, h, { tint, flash, front, fine: Math.max(.5, Math.min(1.6, w / 620)) });
  ctx.putImageData(image, 0, 0);
  if (look !== 'glow') return;
  // A tiny copy laid back over itself: the bright parts spill.
  const small = canvas(w / 22, h / 22); small.getContext('2d').drawImage(ctx.canvas, 0, 0, small.width, small.height);
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .5; ctx.drawImage(small, 0, 0, w, h); ctx.restore();
}

let segmenter;
/** Keeps the one big person in a mask and drops everyone else. Null when nobody stands out: a crowd, or someone far away. */
export function onePerson(alpha, w, h) {
  const group = new Int32Array(w * h), sizes = [0], line = [];
  let all = 0;
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < 128) continue;
    all++;
    if (group[i]) continue;
    const id = sizes.push(0) - 1; group[i] = id; line.push(i);
    while (line.length) {
      const at = line.pop(), x = at % w; sizes[id]++;
      for (const to of [x > 0 ? at - 1 : -1, x < w - 1 ? at + 1 : -1, at - w, at + w]) if (to >= 0 && to < alpha.length && alpha[to] >= 128 && !group[to]) { group[to] = id; line.push(to); }
    }
  }
  const main = sizes.indexOf(Math.max(...sizes));
  if (sizes[main] < w * h * .1 || sizes[main] < all * .8) return null;
  return alpha.map((v, i) => (v >= 128 && group[i] !== main ? 0 : v));
}
/** Finds the person in a photo. Returns null when nobody clearly has it to themselves. */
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
  const alone = onePerson(Uint8ClampedArray.from(sure, (v) => (v - .4) / .35 * 255), width, height);
  result.close();
  if (!alone) return null;
  const middle = centred(alone, width, height), mask = canvas(width, height), ctx = mask.getContext('2d'), image = ctx.createImageData(width, height);
  alone.forEach((v, i) => { image.data[i * 4 + 3] = v; });
  ctx.putImageData(image, 0, 0);
  return { mask: refine(mask, photo), middle };
}
/** Where to slide a wide photo so the person's head lands in the middle of a tall page, from 0 (left) to 1 (right). */
export function centred(alpha, w, h) {
  const r = w / h * 16 / 9, first = alpha.findIndex((v) => v > 128);
  if (r <= 1 || first < 0) return .5;
  let sum = 0, n = 0;
  for (let i = first, end = Math.min(alpha.length, first + Math.ceil(h * .25) * w); i < end; i++) if (alpha[i] > 128) { sum += i % w; n++; }
  return Math.min(1, Math.max(0, ((sum / n + .5) / w * r - .5) / (r - 1)));
}
/** The model's mask is small and soft. This pulls its edge onto the edges in the photo (a guided filter). */
function refine(mask, photo) {
  const k = Math.min(1, 720 / Math.max(photo.width, photo.height)), out = canvas(photo.width * k, photo.height * k), { width: w, height: h } = out, ctx = out.getContext('2d', { willReadFrequently: true }), n = w * h, r = Math.round(Math.max(w, h) / 90);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(photo, 0, 0, w, h); const seen = ctx.getImageData(0, 0, w, h).data;
  ctx.clearRect(0, 0, w, h); ctx.drawImage(mask, 0, 0, w, h); const image = ctx.getImageData(0, 0, w, h);
  const light = Float32Array.from({ length: n }, (_, i) => grey(seen, i * 4) / 255), alpha = Float32Array.from({ length: n }, (_, i) => image.data[i * 4 + 3] / 255);
  const mean = (from) => {
    const sum = new Float64Array((w + 1) * (h + 1)), to = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += from[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r) * (w + 1), y1 = Math.min(h, y + r + 1) * (w + 1);
      to[y * w + x] = (sum[y1 + x1] - sum[y0 + x1] - sum[y1 + x0] + sum[y0 + x0]) / ((x1 - x0) * (y1 - y0) / (w + 1));
    }
    return to;
  };
  const ml = mean(light), ma = mean(alpha), both = mean(light.map((v, i) => v * alpha[i])), square = mean(light.map((v) => v * v));
  const a = light.map((_, i) => (both[i] - ml[i] * ma[i]) / (square[i] - ml[i] ** 2 + 4e-4)), b = a.map((v, i) => ma[i] - v * ml[i]), aa = mean(a), bb = mean(b);
  for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(1, ((aa[i] * light[i] + bb[i]) - .5) * 1.9 + .5)); image.data[i * 4 + 3] = v * 255; }
  ctx.putImageData(image, 0, 0);
  return out;
}
