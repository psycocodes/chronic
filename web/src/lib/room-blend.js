// Two drinks poured into one glass until they mix: the glass and the ink in it are one photograph, taken apart.
export const blendFiles = ['glass', 'mixed', 'raw', 'pour-0', 'pour-1'].map((name) => `/assets/room/blend-${name}.webp`);

// Where the pictures lie on the 1080 by 1920 card, and the inside of the bowl: left, right, height.
const LEFT = 171, TOP = 690, FULL = 1008, FLOOR = 1575, BAND = 46;
const bowl = [[216, 868, 747], [197, 886, 819], [182, 900, 891], [174, 907, 963], [171, 909, 1008], [171, 909, 1035], [174, 905, 1107], [183, 896, 1179], [199, 879, 1251], [223, 855, 1323], [256, 822, 1395], [299, 777, 1467], [357, 719, 1539], [390, 685, 1575]];
const inks = [['#4d8fe2', '#1b55b4'], ['#ea4a63', '#b01230']];
const SMALL = .42, LIP = 640, TURN = Math.PI / 180;

const part = (ms, from, to) => Math.min(1, Math.max(0, (ms - from) / (to - from)));
const ease = (t) => t * t * (3 - 2 * t);

/** The bowl's left and right side at a height. */
export function sides(y) {
  const i = Math.max(1, bowl.findIndex(([, , at]) => at >= y)), [l0, r0, y0] = bowl[i - 1], [l1, r1, y1] = bowl[i], t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  return [l0 + (l1 - l0) * t, r0 + (r1 - r0) * t];
}

/** How far each part of the pour is after `ms`. */
export const blendAt = (ms) => ({
  arrive: ease(part(ms, 0, 560)), head: part(ms, 520, 860) ** 2, filled: part(ms, 800, 2700) ** .72,
  stop: part(ms, 2560, 2860) ** 2, leave: ease(part(ms, 2700, 3300)), mixed: ease(part(ms, 2000, 4300)),
});

export function blendScene(_, [glass, mixed, raw, ...pours]) {
  const outline = new Path2D();
  bowl.forEach(([x, , y]) => outline.lineTo(x, y));
  bowl.toReversed().forEach(([, x, y]) => outline.lineTo(x, y));
  outline.closePath();

  // The drink's picture, squeezed row by row into as much of the bowl as is filled. `sway` moves the rows, `fade` thins them unevenly.
  const drink = (ctx, img, level, sway, fade) => {
    ctx.save(); ctx.clip(outline); // The rows sway, the glass does not.
    const [l0, r0] = sides(level), band = BAND * (r0 - l0) / 738, squeeze = (FLOOR - FULL - BAND) / Math.max(1, FLOOR - level - band);
    for (let y = level; y < FLOOR; y += 3) {
      const from = y < level + band ? FULL + (y - level) * BAND / band : FULL + BAND + (y - level - band) * squeeze;
      const [sl, sr] = sides(from), [l, r] = sides(y), scale = (r - l) / (sr - sl) * 1.03;
      ctx.globalAlpha = fade(y);
      if (ctx.globalAlpha > .01) ctx.drawImage(img, 0, from - FULL, img.width, Math.max(.5, 3 * squeeze), (l + r) / 2 - ((sl + sr) / 2 - LEFT) * scale + sway(y), y, img.width * scale, 3.6);
    }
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

  const stream = (ctx, i, level, { head, stop }, ms) => {
    if (!head || stop >= 1) return;
    const img = pours[i], x = i ? 742 : 338, from = LIP - 4 + (level - LIP) * stop, to = LIP + (level + 14 - LIP) * head, tall = level + 14 - LIP;
    for (let y = from; y < to; y += 4) {
      const t = (y - LIP + 4) / tall, wave = Math.sin(y * .012 - ms * .016 + i * 2) * 7 * t + Math.sin(y * .031 - ms * .023) * 3 * t, wide = 128 * (1 - .15 * t);
      // The thread in the photo starts at the right of its picture; it has to start at the lip.
      const sx = x + (i ? -1 : 1) * (14 * Math.sqrt(t) + 4) + wave;
      ctx.save(); ctx.translate(sx, y); if (i) ctx.scale(-1, 1);
      ctx.drawImage(img, 0, t * (img.height - 8), img.width, 6, -wide * .86, 0, wide, 4.6); ctx.restore();
    }
  };

  return (ctx, ms) => {
    ctx.clearRect(0, 0, 1080, 1920);
    const at = blendAt(ms), { filled, mixed: done } = at;
    ctx.drawImage(glass, LEFT, TOP);
    const splash = filled > 0 && at.stop < 1 ? Math.sin(ms * .021) * 4 * (1 - at.stop) : 0;
    const level = filled >= 1 && done >= 1 ? FULL : FLOOR - (FLOOR - FULL) * filled + splash;
    if (filled > 0) {
      // The foot of the bowl takes its colour first.
      const foot = FLOOR - FULL;
      ctx.globalAlpha = Math.min(1, filled * 6);
      ctx.drawImage(mixed, 0, foot, mixed.width, mixed.height - foot, LEFT, FLOOR, mixed.width, mixed.height - foot); ctx.globalAlpha = 1;
      if (done >= 1) ctx.drawImage(mixed, 0, 0, mixed.width, foot + 1, LEFT, FULL, mixed.width, foot + 1);
      else {
        const calm = 1 - done, swirl = (y, far, speed) => (Math.sin(y * .017 + ms * speed) + .6 * Math.sin(y * .041 - ms * speed * 1.7)) * far * calm * Math.min(1, (y - level) / 90);
        drink(ctx, mixed, level, (y) => swirl(y, 9, .0026), () => 1);
        drink(ctx, raw, level, (y) => swirl(y, 5 + 12 * done, -.0034), (y) => Math.min(1, Math.max(0, 1.5 - done * 2.6 + .5 * Math.sin(y * .021 + ms * .0012))));
      }
    }
    for (const i of [0, 1]) { stream(ctx, i, level, at, ms); pourer(ctx, i, at); }
  };
}
