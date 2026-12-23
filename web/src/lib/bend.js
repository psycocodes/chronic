// Chromium can bend the live page through an SVG filter. Firefox can't, but it can paint a live copy of an element,
// and that copy can be bent. Safari can do neither.
export const canBend = /Chrome\//.test(navigator.userAgent);
export const canCopy = !canBend && CSS.supports('background', '-moz-element(#page)');

/** A picture whose red and green say where each point looks. `at(x, y)` gets -1…1 across and down, and answers in the same range. */
export function bendMap(at) {
  const n = 256, canvas = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const [dx, dy] = at((i % n + .5) / n * 2 - 1, (Math.floor(i / n) + .5) / n * 2 - 1);
    image.data.set([127.5 + dx * 127.5, 127.5 + dy * 127.5, 128, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
