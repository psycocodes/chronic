// Slide 13: glossy pieces click together from the bottom up, and the last one hangs over its gap like a magnet that won't quite reach.
const W = 942, H = 1670;
// Place in the sheet, size, place on the card. Cut from the slide artwork.
const PIECES = [[0,376,325,349,133,407],[327,376,233,342,0,574],[243,0,244,371,698,575],[334,727,387,293,400,629],[870,376,286,301,0,841],[0,727,332,299,195,843],[1051,727,297,287,645,859],[729,0,341,365,153,1047],[0,0,241,374,0,1049],[489,0,238,369,704,1052],[0,1028,374,280,414,1103],[1072,0,296,352,455,1304],[562,376,306,318,0,1312],[723,727,326,288,221,1323],[376,1028,287,280,655,1335],[665,1028,241,149,701,1521],[908,1028,252,141,239,1529],[0,1310,244,112,0,1558],[246,1310,256,106,471,1564]];
const FREE = 0, DAILY = 10;
const order = PIECES.map((_, i) => i).filter((i) => i !== FREE).sort((a, b) => PIECES[b][5] + PIECES[b][3] - PIECES[a][5] - PIECES[a][3]);
export const puzzleFiles = ['/assets/deck/puzzle.webp'];
const STEP = 105, FLY = 520, HANG = order.length * STEP + FLY;
export const snaps = order.map((_, n) => n * STEP + FLY * .8);

const hash = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const spring = (t) => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 9) * (1 - t));

function sky() {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = c.getContext('2d');
  ctx.fillStyle = '#050406'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 620; i++) {
    const y = hash(i + 900) ** 1.25 * H * .85;
    ctx.fillStyle = `rgba(255,255,255,${.25 + hash(i + 2) * .7})`;
    const s = .7 + hash(i + 5) ** 5 * 2.4;
    ctx.fillRect(hash(i) * W, y, s, s);
  }
  return c;
}
function star(ctx, x, y, r, a) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) { const q = k % 2 ? r * .2 : r, t = k * Math.PI / 4; ctx.lineTo(x + Math.sin(t) * q, y - Math.cos(t) * q); }
  ctx.fill();
}
/** Lines on an endless floor above our heads, rolling towards the vanishing point behind the pieces. */
function grid(ctx, ms) {
  const vx = 600, vy = 1092, across = .24, deep = 5600;
  // Both sets of lines fade by the same rule: how far they are above the horizon.
  const strength = (d) => .5 * smooth((d - 120) / 460);
  const fade = ctx.createLinearGradient(0, 0, 0, vy);
  for (let i = 0; i <= 12; i++) fade.addColorStop(i / 12, `rgba(255,255,255,${strength(vy * (1 - i / 12))})`);
  ctx.lineWidth = 1.6; ctx.strokeStyle = fade; ctx.beginPath();
  for (let k = -36; k <= 36; k++) { ctx.moveTo(vx, vy); ctx.lineTo(vx + (k - .3) * across * vy, 0); }
  ctx.stroke();
  const roll = (ms / 2600) % 1;
  for (let n = 5; n < 46; n++) {
    const d = deep / (n + roll), y = vy - d;
    if (y < 0) continue;
    ctx.strokeStyle = `rgba(255,255,255,${strength(d)})`;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
}

export function puzzleScene({ total, daily, words }, [sheet]) {
  const back = sky();
  const letter = (ctx, value, caption, x, y, most) => {
    ctx.fillStyle = '#10212b'; ctx.textAlign = 'center';
    ctx.font = '78px Pixelta'; const w = ctx.measureText(value).width;
    ctx.font = `${Math.min(78, 78 * most / w)}px Pixelta`; ctx.fillText(value, x, y);
    ctx.font = "700 25px 'DM Sans'"; caption.forEach((line, i) => ctx.fillText(line, x, y + 34 + i * 27));
  };
  // The loose piece keeps one soft shadow, drawn once.
  const [fx, fy, fw, fh] = PIECES[FREE], shade = Object.assign(document.createElement('canvas'), { width: fw + 120, height: fh + 120 }), sc = shade.getContext('2d');
  sc.shadowColor = '#000'; sc.shadowBlur = 34; sc.shadowOffsetX = 2000; sc.drawImage(sheet, fx, fy, fw, fh, 60 - 2000, 60, fw, fh);
  const piece = (ctx, i, dx, dy, turn, size, glow) => {
    const [sx, sy, w, h, x, y] = PIECES[i];
    ctx.save(); ctx.translate(x + w / 2 + dx, y + h / 2 + dy); ctx.rotate(turn); ctx.scale(size, size);
    if (i === FREE) { ctx.globalAlpha = .75; ctx.drawImage(shade, -w / 2 - 60 + 14, -h / 2 - 60 + 24); ctx.globalAlpha = 1; }
    ctx.drawImage(sheet, sx, sy, w, h, -w / 2, -h / 2, w, h);
    if (glow > .01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = glow * .34; ctx.drawImage(sheet, sx, sy, w, h, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (i === DAILY) letter(ctx, daily, ['a day'], -1, 26, 200);
    if (i === FREE) letter(ctx, total, [words], -8, 22, 178);
    ctx.restore();
  };
  return (ctx, ms) => {
    const still = !Number.isFinite(ms), now = still ? 0 : ms;
    ctx.drawImage(back, 0, 0);
    grid(ctx, now);
    for (let i = 0; i < 26; i++) star(ctx, hash(i * 7 + 1) * W, hash(i * 7 + 2) * 900, 4 + hash(i * 7 + 3) * 9, .35 + .6 * Math.abs(Math.sin(now / (900 + hash(i) * 1400) + i)));
    order.forEach((i, n) => {
      const t = still ? 1 : (ms - n * STEP) / FLY;
      if (t <= 0) return;
      const e = 1 - (1 - Math.min(1, t)) ** 3, side = PIECES[i][4] + PIECES[i][2] / 2 < W / 2 ? -1 : 1;
      // A ping runs through one piece at a time.
      const ping = still || ms < HANG ? 0 : Math.max(0, Math.sin(((ms - HANG) % 760) / 760 * Math.PI)) * (order[Math.floor(hash(Math.floor((ms - HANG) / 760)) * order.length)] === i);
      const hit = t > .8 && t < 1.7 ? Math.sin((t - .8) / .9 * Math.PI) : 0;
      piece(ctx, i, (1 - e) * side * (320 + hash(i) * 260), (1 - e) * (300 + hash(i + 3) * 260), (1 - e) * side * (.7 + hash(i + 9)), 1 + ping * .018, Math.max(ping, hit * .8));
    });
    if (total == null) return;
    const t = still ? 1 : (ms - HANG + 500) / 1100;
    if (t <= 0) return;
    // Drops in, is pulled at the gap, and is pushed away again.
    const s = spring(Math.min(1, t)), tug = still ? 0 : smooth(((ms - HANG) % 4600 - 2300) / 900) * (1 - smooth(((ms - HANG) % 4600 - 3300) / 260));
    piece(ctx, FREE, tug * 26, (s - 1) * 760 + tug * 118 + Math.sin(now / 900) * 7, (1 - s) * -.9 + Math.sin(now / 1300) * .028 - tug * .05, 1, tug * .5);
  };
}
