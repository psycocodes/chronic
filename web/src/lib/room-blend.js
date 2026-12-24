// Two inks poured into one glass of water until they mix. The glass is a photograph, taken apart; the water and the ink in it really move.
export const blendFiles = ['glass', 'rim', 'foot', 'ink'].map((name) => `/assets/room/blend-${name}.webp`);

// Where the pictures lie on the 1080 by 1920 card, and the inside of the bowl: left, right, height.
const LEFT = 171, TOP = 690, FULL = 1008, FLOOR = 1575, BAND = 46, WATER = 1062;
const bowl = [[216, 868, 747], [197, 886, 819], [182, 900, 891], [174, 907, 963], [171, 909, 1008], [171, 909, 1035], [174, 905, 1107], [183, 896, 1179], [199, 879, 1251], [223, 855, 1323], [256, 822, 1395], [299, 777, 1467], [357, 719, 1539], [390, 685, 1575]];
const inks = [['#4d8fe2', '#1b55b4'], ['#ea4a63', '#b01230']];
// How much red, green and blue light each ink keeps back.
const dyes = [[2.5, 1.05, .16], [.16, 2.5, 1.75]];
// Where they meet they turn violet, not brown.
const violet = [.9, .2, 1.35];
const SMALL = .42, LIP = 640, TURN = Math.PI / 180, FALL = [.13, .62];

const part = (ms, from, to) => Math.min(1, Math.max(0, (ms - from) / (to - from)));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/** The bowl's left and right side at a height. */
export function sides(y) {
  const i = Math.max(1, bowl.findIndex(([, , at]) => at >= y)), [l0, r0, y0] = bowl[i - 1], [l1, r1, y1] = bowl[i], t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  return [l0 + (l1 - l0) * t, r0 + (r1 - r0) * t];
}

/** How far each part of the pour is after `ms`. */
export const blendAt = (ms) => ({
  arrive: ease(part(ms, 0, 560)), head: part(ms, 520, 860) ** 2, filled: part(ms, 840, 2760) ** .85,
  stop: part(ms, 2560, 2860) ** 2, leave: ease(part(ms, 2700, 3300)), mixed: ease(part(ms, 2600, 7000)),
});

// ---------- the water ----------
// A small fluid simulation of the bowl: ink goes in at the top with the speed it fell at, sinks because it is a little heavier, and curls.
// Once the pouring stops, the water goes on turning until the two inks are one. Speeds live on a coarse grid of GAP pixels, the inks on one twice as fine.
// It never uses the clock or chance, so it ends the same way every time: tools/blend/ink.mjs saves that end for the still picture.
const GAP = 6, W = 124, H = 96, FW = W * 2, FH = H * 2, STEP = 1000 / 60;
export const START = 850, STEPS = 500;
const POUR = 120;
// The thickest ink the saved picture can hold.
export const MOST = .25;
const ROUNDS = [[1, 1, 1.1, 1.1], [2, 1, 1.4, 1.9], [2, 2, 1.7, 2.7], [3, 2, 1.7, 3.3]];

export function water() {
  const grid = (n = W * H) => new Float32Array(n), inside = new Uint8Array(W * H);
  let u = grid(), v = grid(), u1 = grid(), v1 = grid(), ink = [grid(FW * FH), grid(FW * FH)], ink1 = [grid(FW * FH), grid(FW * FH)], count = 0;
  const p = grid(), div = grid(), curl = grid(), held = [0, 0];
  const wet = [], wetter = [];
  for (let y = 1; y < H - 1; y++) { const [l, r] = sides(FULL + y * GAP); for (let x = 1; x < W - 1; x++) if (LEFT + x * GAP > l + 3 && LEFT + (x + 1) * GAP < r - 3) { inside[y * W + x] = 1; wet.push(y * W + x); } }
  for (let y = 2; y < FH - 2; y++) for (let x = 2; x < FW - 2; x++) if (inside[(y >> 1) * W + (x >> 1)]) wetter.push(y * FW + x);
  const cells = Int32Array.from(wet), fine = Int32Array.from(wetter);
  // The four neighbours of a cell; at the glass, the cell itself.
  const near = Int32Array.from(wet.flatMap((k) => [k - 1, k + 1, k - W, k + W].map((n) => (inside[n] ? n : k))));
  // What stirs the bowl after the pour: rounds side by side and above each other, each stronger and weaker in its own time.
  const rounds = ROUNDS.map(([across, down, push, speed]) => { const du = grid(), dv = grid(), a = across * Math.PI, d = down * Math.PI; for (const k of cells) { const x = (k % W + .5) / W, y = ((k / W | 0) + .5) / H; du[k] = push * Math.sin(a * x) * Math.cos(d * y); dv[k] = -push * across / down * Math.cos(a * x) * Math.sin(d * y); } return { du, dv, speed }; });

  const sample = (f, x, y) => {
    x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y));
    const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * W + i;
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + W] * (1 - a) + f[k + W + 1] * a) * b;
  };

  /** One sixtieth of a second. */
  function step() {
    const dt = 1 / 60, now = ++count, t = now * dt, flow = Math.min(1, now / 5) * (1 - part(now, POUR - 13, POUR)), stir = ease(part(now, POUR - 30, POUR + 60)) * (1 - .6 * part(now, STEPS - 130, STEPS));
    // The two jets, never quite steady.
    for (const i of [0, 1]) {
      if (!flow) continue;
      const aim = (jetX(i) - LEFT) / GAP + Math.sin(t * 9 + i * 2) * .7 + Math.sin(t * 23 + i) * .5, lean = (i ? -1 : 1) * 26 + Math.sin(t * 6.1 + i * 3) * 62 + Math.sin(t * 17 + i) * 44;
      for (let y = 1; y < 5; y++) for (let x = Math.floor(aim) - 4; x <= aim + 4; x++) {
        const close = Math.exp(-((x - aim) ** 2) / 2.4) * flow, k = y * W + x;
        v[k] += (330 - v[k]) * close * .8; u[k] += (lean - u[k]) * close * .5;
      }
      for (let y = 2; y < 9; y++) for (let x = Math.floor(aim * 2) - 7; x <= aim * 2 + 7; x++) { const k = y * FW + x; ink[i][k] = Math.min(1.5, ink[i][k] + Math.exp(-((x - aim * 2) ** 2) / 7) * flow * .7); }
    }
    // Curls keep turning, ink sinks, and the bowl is stirred.
    for (const k of cells) curl[k] = (v[k + 1] - v[k - 1] - u[k + W] + u[k - W]) * .5;
    const sink = 1.5 - 1.1 * part(now, 180, 300), slow = 1 - .012 * stir;
    for (const k of cells) {
      const gx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]), gy = Math.abs(curl[k + W]) - Math.abs(curl[k - W]), far = Math.hypot(gx, gy) + 1e-3, f = (k / W | 0) * 2 * FW + k % W * 2;
      u[k] = (u[k] + gy / far * curl[k] * .2) * slow; v[k] = (v[k] - gx / far * curl[k] * .2 + (ink[0][f] + ink[1][f]) * sink) * slow;
    }
    if (stir) rounds.forEach(({ du, dv, speed }, n) => { const push = stir * Math.cos(t * speed + n * 2); for (const k of cells) { u[k] += du[k] * push; v[k] += dv[k] * push; } });
    // Everything the water carries moves along with it, speed included.
    for (const k of cells) { const bx = k % W - u[k] * dt, by = (k / W | 0) - v[k] * dt; u1[k] = sample(u, bx, by) * .996; v1[k] = sample(v, bx, by) * .996; }
    [u, u1, v, v1] = [u1, u, v1, v];
    // Water cannot be squeezed: push it around whatever comes in.
    for (const k of cells) div[k] = (u[k + 1] - u[k - 1] + v[k + W] - v[k - W]) * .5;
    for (let turn = 0; turn < 7; turn++) for (let n = 0, j = 0; n < cells.length; n++, j += 4) { const k = cells[n]; p[k] += ((p[near[j]] + p[near[j + 1]] + p[near[j + 2]] + p[near[j + 3]] - div[k]) * .25 - p[k]) * 1.6; }
    for (let n = 0, j = 0; n < cells.length; n++, j += 4) {
      const k = cells[n]; u[k] -= (p[near[j + 1]] - p[near[j]]) * .5; v[k] -= (p[near[j + 3]] - p[near[j + 2]]) * .5;
      if (near[j + 1] === k) u[k] = Math.min(0, u[k]); if (near[j] === k) u[k] = Math.max(0, u[k]); if (near[j + 3] === k) v[k] = Math.min(0, v[k]); if (near[j + 2] === k) v[k] = Math.max(0, v[k]);
    }
    const [a, b] = ink, [a1, b1] = ink1, far = dt * 2 / 16; let suma = 0, sumb = 0;
    for (const k of fine) {
      // The speed between four coarse cells, then the ink that was there a moment ago.
      const x = k % FW, y = k / FW | 0, c = (y >> 1) * W + (x >> 1), e = x & 1 ? 1 : -1, f = y & 1 ? W : -W;
      const px = Math.min(FW - 1.001, Math.max(0, x - (9 * u[c] + 3 * u[c + e] + 3 * u[c + f] + u[c + e + f]) * far)), py = Math.min(FH - 1.001, Math.max(0, y - (9 * v[c] + 3 * v[c + e] + 3 * v[c + f] + v[c + e + f]) * far));
      const m = px | 0, n = py | 0, s = px - m, q = py - n, g = n * FW + m, w0 = (1 - s) * (1 - q), w1 = s * (1 - q), w2 = (1 - s) * q, w3 = s * q;
      suma += a1[k] = a[g] * w0 + a[g + 1] * w1 + a[g + FW] * w2 + a[g + FW + 1] * w3;
      sumb += b1[k] = b[g] * w0 + b[g + 1] * w1 + b[g + FW] * w2 + b[g + FW + 1] * w3;
    }
    [ink, ink1] = [ink1, ink];
    // No ink gets lost at the glass.
    if (now <= POUR) { held[0] = suma; held[1] = sumb; } else { const ga = held[0] / suma, gb = held[1] / sumb; for (const k of fine) { a1[k] *= ga; b1[k] *= gb; } }
  }
  return { step, ink: () => ink, size: [FW, FH] };
}
// Where an ink lands: it leaves the lip sideways and falls.
const jetX = (i) => (i ? 742 : 338) + (i ? -1 : 1) * (FALL[0] * 330 + 4);

/** `end` is the ink after the last step, one picture above the other: the blue, then the red. */
export function blendScene(_, [glass, rim, foot, end]) {
  const outline = new Path2D();
  bowl.forEach(([x, , y]) => outline.lineTo(x, y));
  bowl.toReversed().forEach(([, x, y]) => outline.lineTo(x, y));
  outline.closePath();
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  const cloud = sheet(FW, FH), cloudCtx = cloud.getContext('2d'), pixels = cloudCtx.createImageData(FW, FH);
  const sea = water();
  let steps = 0, lag = 0, shown = -1, before = 0;
  const paintInk = ([a, b], done) => {
    const out = pixels.data, strong = 1.7 * (1 + 1.5 * done);
    for (let i = 0; i < a.length; i++) {
      // Thin ink still shows, more and more as it spreads; thick ink never gets quite opaque.
      const x = 1.25 * (1 - Math.exp(-strong * a[i])), y = 1.25 * (1 - Math.exp(-strong * b[i])), both = Math.min(x, y);
      for (let c = 0; c < 3; c++) out[i * 4 + c] = 255 * Math.exp(-x * dyes[0][c] - y * dyes[1][c] + both * violet[c]);
      out[i * 4 + 3] = 255;
    }
    cloudCtx.putImageData(pixels, 0, 0);
  };
  const lastInk = () => {
    const page = sheet(FW, FH * 2), pageCtx = page.getContext('2d'); pageCtx.drawImage(end, 0, 0);
    return [0, FH].map((y) => { const { data } = pageCtx.getImageData(0, y, FW, FH); return Float32Array.from({ length: FW * FH }, (_, i) => data[i * 4] / 255 * MOST); });
  };

  // Rings running out from where the inks go in.
  const ripple = (x, ms, stop) => [0, 1].reduce((sum, i) => { const far = Math.abs(x - jetX(i)), since = ms - 840; return since > 0 && stop < 1 ? sum + Math.sin(far * .075 - since * .019) * 3.4 * Math.exp(-far / 190) * Math.min(1, since / 160) * (1 - stop) : sum; }, 0);

  const drawWater = (ctx, level, ms, stop) => {
    const [l, r] = sides(level), wide = r - l, tall = BAND * wide / 738;
    ctx.save(); ctx.clip(outline);
    ctx.globalCompositeOperation = 'multiply';
    const depth = ctx.createLinearGradient(0, level, 0, FLOOR); depth.addColorStop(0, '#dfe9ec'); depth.addColorStop(.6, '#e9f0f1'); depth.addColorStop(1, '#bccbd1');
    ctx.fillStyle = depth; ctx.fillRect(l, level + tall * .5, wide, FLOOR - level);
    const round = ctx.createLinearGradient(l, 0, r, 0); round.addColorStop(0, '#8fa1a9'); round.addColorStop(.09, '#dbe5e8'); round.addColorStop(.3, '#fff'); round.addColorStop(.72, '#fff'); round.addColorStop(.92, '#d3dfe3'); round.addColorStop(1, '#879aa3');
    ctx.fillStyle = round; ctx.fillRect(l, level + tall * .5, wide, FLOOR - level);
    if (shown >= 0) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cloud, 2, 2, FW - 4, FH - 4, LEFT + GAP, level + tall * .45, GAP * (W - 2), FLOOR - level - tall * .45 + 8); }
    ctx.restore();
    ctx.save(); ctx.clip(outline);
    for (let x = 0; x < rim.width; x += 5) ctx.drawImage(rim, x, 0, 5, BAND, l + (x + LEFT - 171) * wide / 738, level + ripple(l + x * wide / 738, ms, stop), 5 * wide / 738 + .6, tall);
    ctx.restore();
  };

  const pourer = (ctx, i, { arrive, leave, filled }) => {
    const side = i ? -1 : 1, away = (1 - arrive) + leave, tilt = (38 + 34 * arrive + 28 * filled - 30 * leave) * TURN;
    const x = (i ? 742 : 338) - side * away * 520, y = LIP - away * 90, lip = i ? bowl[0][0] : bowl[0][1];
    if (away >= 1) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(side * tilt); ctx.scale(SMALL, SMALL); ctx.translate(-lip, -bowl[0][2]);
    ctx.drawImage(glass, LEFT, TOP);
    ctx.clip(outline); ctx.setTransform(1, 0, 0, 1, 0, 0);
    // What is left in it lies level with the lip it runs over.
    const top = y + (1 - arrive) * 60 + leave * 200, fill = ctx.createLinearGradient(0, top, 0, top + 190);
    fill.addColorStop(0, inks[i][1]); fill.addColorStop(.05, inks[i][0]); fill.addColorStop(1, inks[i][1]);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = fill; ctx.fillRect(x - 700, top, 1400, 700);
    ctx.restore();
  };

  // A falling thread: it leaves the lip sideways, speeds up, and gets thinner as it does. Small swellings run down it.
  const stream = (ctx, i, level, { head, stop }, ms) => {
    if (!head || stop >= 1) return;
    const side = i ? -1 : 1, x0 = i ? 742 : 338, end = level + 16, tall = end - LIP, from = stop, to = head;
    const at = (t) => { const y = LIP - 3 + tall * t, time = Math.sqrt(t); return [x0 + side * (4 + FALL[0] * 330 * time) + Math.sin(t * 9 - ms * .011 + i * 2) * 2.6 * t, y, (12.5 / Math.sqrt(1 + 3.2 * t) + Math.sin(t * 26 - ms * .034 + i) * .9 * t) * (1 - .55 * stop) * Math.min(1, (to - t) * 9 + .25) * (stop ? Math.min(1, (t - from) * 7 + .1) : 1)]; };
    const left = [], right = [];
    for (let n = 0; n <= 44; n++) { const [x, y, r] = at(mix(from, to, n / 44)); left.push([x - r, y]); right.push([x + r, y]); }
    const body = new Path2D(); [...left, ...right.toReversed()].forEach(([x, y]) => body.lineTo(x, y)); body.closePath();
    const [dx] = at(1), g = ctx.createLinearGradient(Math.min(x0, dx) - 8, 0, Math.max(x0, dx) + 8, 0); g.addColorStop(0, inks[i][1]); g.addColorStop(.5, inks[i][0]); g.addColorStop(1, inks[i][1]);
    ctx.save(); ctx.globalAlpha = .93; ctx.fillStyle = inks[i][0]; ctx.fill(body); ctx.clip(body); ctx.globalAlpha = 1; ctx.lineJoin = 'round';
    const line = (pts, shift, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x + shift, y)); ctx.stroke(); };
    line(left, 0, inks[i][1], 7); line(right, 0, inks[i][1], 9);
    line(left.map(([x, y], n) => [mix(x, right[n][0], .36), y]), 0, '#ffffffb8', 2.4); line(left.map(([x, y], n) => [mix(x, right[n][0], .7), y]), 0, '#ffffff40', 1.6);
    ctx.restore();
    if (to < 1 || stop > .6) return;
    // Where it goes in: a dimple, a bright ring and a few drops thrown up.
    const [x] = at(1), y = level + 13;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .26); ctx.lineWidth = 3;
    for (let n = 0; n < 3; n++) { const grow = (ms * .0016 + n / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${(.62 * (1 - grow)).toFixed(3)})`; ctx.beginPath(); ctx.arc(0, 0, 12 + 74 * grow, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = inks[i][1]; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = inks[i][0];
    for (let n = 0; n < 5; n++) { const life = (ms / 420 + n * .37) % 1, throwX = Math.sin(Math.floor(ms / 420 + n * .37) * 5.3 + n * 2.1) * 46; ctx.beginPath(); ctx.arc(x + throwX * life, y - 4 - 118 * life * (1 - life) * (.6 + .1 * n), 3.4 * (1 - .5 * life), 0, Math.PI * 2); ctx.fill(); }
  };

  return (ctx, time) => {
    let ms = time - lag;
    if (time === Infinity) paintInk(lastInk(), shown = 1);
    else {
      // On a slow phone, or in a tab that was away, everything runs late together, so the ink still ends where it always does.
      const until = performance.now() + Math.min(120, Math.max(9, (time - before) * .6)); before = time;
      while (steps < STEPS && START + (steps + 1) * STEP <= ms) {
        if (performance.now() > until) { lag += ms - START - steps * STEP; ms = START + steps * STEP; break; }
        steps++; sea.step();
      }
      if (steps && steps > shown) paintInk(sea.ink(), blendAt(START + (shown = steps) * STEP).mixed);
    }
    const at = blendAt(ms), level = mix(WATER, FULL, at.filled);
    ctx.clearRect(0, 0, 1080, 1920);
    ctx.drawImage(glass, LEFT, TOP);
    drawWater(ctx, level, ms, at.stop);
    // The foot of the bowl takes its colour as the ink gets down there.
    ctx.globalAlpha = ease(part(ms, 4000, 6400)); ctx.drawImage(foot, LEFT, FLOOR); ctx.globalAlpha = 1;
    for (const i of [0, 1]) { stream(ctx, i, level, at, ms); pourer(ctx, i, at); }
  };
}
