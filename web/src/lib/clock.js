/** Where the three hands stand, in degrees from twelve. */
export function handAngles(date) {
  const second = date.getSeconds() * 6, minute = date.getMinutes() * 6 + second / 60;
  return { hour: (date.getHours() % 12) * 30 + minute / 12, minute, second };
}

/** The cells a hand covers on a pixel clock, from the middle outwards, as an SVG path. */
export function handCells(degrees, length) {
  const turn = degrees * Math.PI / 180, x = Math.sin(turn) * length, y = -Math.cos(turn) * length, steps = Math.max(Math.abs(x), Math.abs(y), 1);
  return Array.from({ length: Math.round(steps) + 1 }, (_, i) => `M${Math.round(x * i / steps)} ${Math.round(y * i / steps)}h1v1h-1z`).join('');
}
