// The strawberry cake two people share, drawn from photographed parts: each piece turns its cut side to you.
const room = (name) => `/assets/room/cake-${name}.webp`;
export const cakeFiles = ['side', 'cut-0', 'cut-1', 'swirl-0', 'swirl-1', 'swirl-2', 'berry-0', 'berry-1'].map(room);

const U = 10.8, R = 36 * U, TILT = .44, TALL = 25 * U, TURN = Math.PI * 2, DOWN = Math.PI / 2, UP = Math.PI * 1.5;
export const CAKE_MS = 2300;

/** Where the pieces end up on a card 100 wide: the bigger one behind, the smaller one served in front. `arc` is how much cake it is. */
export function cakePieces(shares) {
  if (shares.length < 2) return [{ x: 50, y: 100, arc: TURN, mid: UP }];
  // Even one percent of a cake is a slice you can see.
  const arc = Math.min(.96, Math.max(.5, shares[0])) * TURN;
  return [{ x: 45, y: 81, arc, mid: UP + .16 }, { x: 57 - 9 * (arc / TURN - .5), y: 121 + 12 * (arc / TURN - .5), arc: TURN - arc, mid: UP - .2 }];
}

const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const out = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

function plate(ctx, piece, x, y) {
  // The smallest round plate the piece fits on.
  const wide = piece.arc >= Math.PI ? 1 : piece.arc > DOWN ? Math.sin(piece.arc / 2) : 1 / (2 * Math.cos(piece.arc / 2));
  const off = piece.arc >= Math.PI ? 0 : piece.arc > DOWN ? Math.cos(piece.arc / 2) : wide, r = R * (wide * 1.1 + .08);
  ctx.save();
  ctx.translate(x + Math.cos(piece.mid) * off * R, y + TALL + Math.sin(piece.mid) * off * R * TILT); ctx.scale(1, TILT);
  const disc = (radius, dy, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, dy, radius, 0, TURN); ctx.fill(); };
  const ring = (radius, stops) => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius); stops.forEach(([at, color]) => g.addColorStop(at, color)); return g; };
  ctx.save(); ctx.translate(-r * .03, r * .16); disc(r * 1.16, 0, ring(r * 1.16, [[.6, '#141c3aa0'], [.86, '#141c3a55'], [1, '#141c3a00']])); ctx.restore();
  disc(r, 15, '#b9b4b0'); disc(r, 9, '#d9d5d0');
  disc(r, 0, ring(r, [[0, '#fbf9f6'], [.74, '#f6f3ef'], [.79, '#cfcac7'], [.83, '#ece8e4'], [.95, '#fffdfa'], [1, '#dcd7d2']]));
  const light = ctx.createLinearGradient(-r, -r, r, r); light.addColorStop(0, '#7a6f7a2e'); light.addColorStop(.5, '#fff0'); light.addColorStop(1, '#fff8'); disc(r, 0, light);
  ctx.restore();
}

export function cakeScene({ shares }, images) {
  const [side, cutA, cutB, ...rest] = images, swirls = rest.slice(0, 3), berries = rest.slice(3);
  const pieces = cakePieces(shares);
  const at = (angle, r) => [Math.cos(angle) * R * r, Math.sin(angle) * R * r * TILT];

  // A standing wall from one point of the cake to another, with its picture stretched along it.
  const wall = (ctx, img, sx, sw, [x0, y0], [x1, y1]) => {
    ctx.save(); ctx.transform((x1 - x0) / sw, (y1 - y0) / sw, 0, TALL / img.height, x0, y0);
    ctx.drawImage(img, sx, 0, sw, img.height, 0, 0, sw + .7 * sw / Math.max(1, Math.abs(x1 - x0)), img.height); ctx.restore();
  };
  const shadeWall = (ctx, [x0, y0], [x1, y1], fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 + TALL); ctx.lineTo(x0, y0 + TALL); ctx.fill(); };

  const drawPiece = (ctx, { arc, mid }, x, y, n) => {
    const from = mid - arc / 2, to = mid + arc / 2, whole = arc > TURN - .01;
    ctx.save(); ctx.translate(x, y);
    // Where it stands on the plate.
    const foot = new Path2D(); foot.moveTo(0, TALL); foot.ellipse(0, TALL, R, R * TILT, 0, from, to); foot.closePath();
    ctx.save(); ctx.shadowColor = '#4b2f38a0'; ctx.shadowBlur = 26; ctx.shadowOffsetX = -7; ctx.shadowOffsetY = 9; ctx.fill(foot); ctx.fill(foot); ctx.restore();
    // 1. The cut sides you can see.
    if (!whole) for (const [angle, toward, img] of [[from, -Math.cos(from), cutA], [to, Math.cos(to), cutB]]) {
      if (toward < .02) continue;
      const rim = at(angle, 1);
      wall(ctx, img, 0, img.width, [0, 0], rim);
      const dark = ctx.createLinearGradient(0, 0, rim[0], 0);
      const deep = arc > Math.PI ? .30 : .06;
      dark.addColorStop(0, `rgba(96,58,40,${deep})`); dark.addColorStop(.7, 'rgba(96,58,40,.04)'); dark.addColorStop(1, `rgba(96,58,40,${rim[0] < 0 ? .1 : .02})`);
      shadeWall(ctx, [0, 0], rim, dark);
    }
    // 2. The creamy outside, in narrow upright strips.
    const steps = Math.ceil(arc / .05), step = arc / steps, per = side.width / (TURN / 3);
    for (let i = 0; i < steps; i++) {
      const a = from + i * step, b = a + step, m = (a + b) / 2;
      if (Math.sin(m) < -.03) continue;
      const u = ((((TURN - b) * per) % side.width) + side.width) % side.width, sw = Math.min(step * per, side.width - u);
      wall(ctx, side, u, sw, at(b, 1), at(a, 1));
      const lit = Math.cos(m - .95);
      shadeWall(ctx, at(b, 1), [at(a, 1)[0] + .7, at(a, 1)[1]], `rgba(112,74,58,${(.34 * (1 - lit) / 2 + .16 * (1 - Math.sin(m)) ** 2).toFixed(3)})`);
    }
    // 3. The top.
    const top = new Path2D();
    if (whole) top.ellipse(0, 0, R, R * TILT, 0, 0, TURN); else { top.moveTo(0, 0); top.ellipse(0, 0, R, R * TILT, 0, from, to); top.closePath(); }
    const g = ctx.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, '#efe5d9'); g.addColorStop(.55, '#fbf6ee'); g.addColorStop(1, '#fffcf6');
    ctx.fillStyle = g; ctx.fill(top);
    // 4. Cream and strawberries, back to front, spread so that no cut runs through one.
    const ring = (count, r, pictures, size, lift) => Array.from({ length: count }, (_, i) => {
      const angle = from + (i + .5) * arc / count, [px, py] = at(angle, r), pick = (i * 2 + n) % pictures.length;
      return { px, py, img: pictures[pick], size: size * (1 + .06 * Math.sin(i * 7.3 + n)), lift, flip: (i + n) % 2 ? -1 : 1, turn: .1 * Math.sin(i * 4.1 + n) };
    });
    const swirlCount = Math.max(1, Math.round(arc / TURN * 15)), berryCount = Math.max(1, Math.round(arc / TURN * 8));
    const items = [...ring(swirlCount, .87, swirls, R * .36, .30), ...ring(berryCount, .57, berries, R * .33, .16)].sort((a, b) => a.py - b.py);
    ctx.save(); ctx.clip(top);
    for (const { px, py, size } of items) {
      ctx.save(); ctx.translate(px - size * .08, py + size * .05); ctx.scale(1, .5);
      const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .72); soft.addColorStop(.3, '#8d5a4778'); soft.addColorStop(1, '#8d5a4700');
      ctx.fillStyle = soft; ctx.beginPath(); ctx.arc(0, 0, size * .72, 0, TURN); ctx.fill(); ctx.restore();
    }
    ctx.restore();
    for (const { px, py, img, size, lift, flip, turn } of items) {
      const h = size * img.height / img.width;
      ctx.save(); ctx.translate(px, py); ctx.rotate(turn); ctx.scale(flip, 1); ctx.drawImage(img, -size / 2, -h * (1 - lift), size, h); ctx.restore();
    }
    ctx.restore();
  };

  let settled = false;
  return (ctx, ms) => {
    if (settled && ms > CAKE_MS) return;
    settled = ms > CAKE_MS;
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const land = out(ms / 620), open = ease((ms - 900) / 1200), spin = (1 - out(ms / 1000)) * -1.5;
    const centre = pieces.length > 1 ? 98 : pieces[0].y;
    ctx.globalAlpha = Math.min(1, ms / 180);
    const placed = pieces.map((piece, i) => ({
      ...piece, x: (50 + (piece.x - 50) * open) * U, y: (centre + (piece.y - centre) * open) * U - (1 - land) * 60 * U,
      // The front piece comes out of the gap and turns round to show its inside.
      mid: spin + (i ? DOWN + .16 + (piece.mid - DOWN - .16) * open : piece.mid),
    }));
    if (pieces.length > 1 && open < 1) { ctx.save(); ctx.globalAlpha *= 1 - open; plate(ctx, { arc: TURN, mid: UP }, 50 * U, centre * U - (1 - land) * 60 * U); ctx.restore(); }
    placed.forEach((piece) => { ctx.save(); if (pieces.length > 1) ctx.globalAlpha *= open; plate(ctx, piece, piece.x, piece.y); ctx.restore(); });
    placed.forEach((piece, i) => drawPiece(ctx, piece, piece.x, piece.y, i));
    ctx.globalAlpha = 1;
  };
}
