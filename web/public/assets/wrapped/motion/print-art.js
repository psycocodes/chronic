let plateId = 0;

// Cover the source proof marks with adjacent pixels from the same photographic plate.
export function cleanPlate(image, width, height, patches) {
  const doc = image.ownerDocument;
  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs) => {
    const el = doc.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const layer = make('svg', { viewBox: `0 0 ${width} ${height}`, x: 0, y: 0, width, height, 'aria-hidden': 'true' });
  const href = image.getAttribute('href') || image.src;
  for (const [x, y, w, h, dx, dy] of patches) {
    const id = 'proof-trim-' + (++plateId);
    const clip = make('clipPath', { id });
    clip.append(make('rect', { x, y, width: w, height: h }));
    const patch = make('g', { 'clip-path': `url(#${id})` });
    patch.append(make('image', { href, x: dx, y: dy, width, height }));
    layer.append(clip, patch);
  }
  return layer;
}
