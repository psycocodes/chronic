// Slide 1: a wall of keys. The number of days types itself in cream keycaps, then stray keys keep getting pressed.
const X = 39, Y = 518, P = 78, FACE = 6;
const DIGITS = {
  0: '010101101101101101010', 1: '010110010010010010111', 2: '010101001010100100111', 3: '110001001010001001110', 4: '101101101111001001001',
  5: '111100100110001001110', 6: '010100100110101101010', 7: '111001001010010010010', 8: '010101101010101101010', 9: '010101101011001001010',
};
// Row, first and last column of the wide keys in the picture. They stay still.
const WIDE = [[-5, 1, 2], [-4, 0, 8], [-3, 6, 7], [-2, 3, 4], [-2, 7, 8], [-1, 4, 5], [-1, 8, 9], [7, 4, 5], [8, 5, 6], [9, 1, 9], [11, 8, 9], [12, 3, 4], [13, 1, 2], [14, 6, 7]];
const blocked = (c, r) => WIDE.some(([row, a, b]) => row === r && c >= a && c <= b);

const START = 750, EACH = 46;
export const keysFiles = ['/assets/deck/keys-wall.webp', '/assets/deck/keys-cream.webp'];

function cellsOf(value) {
  const text = String(value).slice(0, 3), left = [4, 2, 0][text.length - 1];
  return [...text].flatMap((digit, n) => [...DIGITS[digit]].flatMap((on, i) => (on === '1' ? [{ c: left + n * 4 + i % 3, r: Math.floor(i / 3), digit: n }] : [])))
    .map((cell, i) => ({ ...cell, at: START + i * EACH + cell.digit * 170 }));
}
export const typed = (value) => cellsOf(value).map(({ at }) => at);

export function keysScene({ value }, [wall, cream]) {
  const cells = cellsOf(value), end = cells.at(-1).at + 400;
  const lit = new Set(cells.map(({ c, r }) => c + ',' + r));
  const key = (ctx, c, r, press, tile) => {
    const x = X + c * P, y = Y + r * P, inset = press * 2.6, drop = press * 5;
    ctx.fillStyle = '#070706'; ctx.fillRect(x, y, P, P);
    const [img, sx, sy] = tile == null ? [wall, x, y] : [cream, tile * P, 0];
    ctx.drawImage(img, sx, sy, P, P, x + inset, y + inset * .6 + drop, P - inset * 2, P - inset * 1.6);
    if (press > .02) { ctx.fillStyle = `rgba(0,0,0,${press * (tile == null ? .3 : .2)})`; ctx.fillRect(x + inset, y + inset * .6 + drop, P - inset * 2, P - inset * 1.6 - drop); }
  };
  const tap = (t) => (t < 0 || t > 260 ? 0 : Math.sin(Math.min(1, t / 260) ** .55 * Math.PI));
  return (ctx, ms) => {
    ctx.clearRect(0, 0, 936, 1664);
    if (ms < end + 400) {
      // A hand is dragged across the board first.
      for (let r = -6; r < 14; r++) for (let c = 0; c < 11; c++) {
        const p = tap(ms - (c * 34 + (r + 6) * 22) + 40);
        if (p > .03 && !blocked(c, r)) key(ctx, c, r, p);
      }
    }
    const idle = Number.isFinite(ms) && ms > end;
    if (idle) for (const [lane, every] of [[0, 620], [1, 870], [2, 1430]]) {
      const n = Math.floor(ms / every), c = Math.abs(Math.imul(n + lane * 97, 2654435761) >> 7) % 11, r = Math.abs(Math.imul(n * 3 + lane * 31, 1597334677) >> 9) % 19 - 5;
      if (!blocked(c, r) && !lit.has(c + ',' + r)) key(ctx, c, r, tap(ms % every));
    }
    cells.forEach(({ c, r, at }, i) => {
      const t = ms - at;
      if (t < 0) return;
      const wave = idle ? tap((ms - end) % 4200 - (c + r) * 55) * .8 : 0;
      key(ctx, c, r, Math.max(t < 240 ? 1 - (t / 240) ** 2 : 0, wave), (i * 5 + c) % FACE);
    });
  };
}
