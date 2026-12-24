// Someone's own picture as their face: a small square, kept as a data: address right where a face's name would be.
export const PHOTO_SIDE = 160;
const MOST = 16_450; // 12 KB, once it's written as text
// Exactly what `savePhoto` writes, down to the first bytes of each kind of file. It ends up in other people's pages.
const PHOTO_RE = /^data:image\/(?:webp;base64,(?=UklGR)|jpeg;base64,(?=\/9j\/))(?:[A-Za-z0-9+/]{4})+(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
export const isPhoto = (face) => typeof face === 'string' && face.length <= MOST && PHOTO_RE.test(face);

/** The longer side, read from the file's header. A few bytes can claim to be a picture big enough to freeze everyone who opens the room. */
export function photoSide(photo) {
  const b = Uint8Array.from(atob(photo.slice(photo.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const u16 = (i) => b[i] | b[i + 1] << 8, u24 = (i) => u16(i) | b[i + 2] << 16;
  if (photo.startsWith('data:image/webp')) {
    const kind = String.fromCharCode(...b.subarray(12, 16));
    if (kind === 'VP8 ') return Math.max(u16(26) & 0x3fff, u16(28) & 0x3fff);
    if (kind === 'VP8L') return 1 + Math.max(u16(21) & 0x3fff, u24(22) >> 6 & 0x3fff);
    return kind === 'VP8X' ? 1 + Math.max(u24(24), u24(27)) : NaN;
  }
  for (let i = 2; b[i] === 0xff; i += 2 + (b[i + 2] << 8 | b[i + 3])) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return Math.max(b[i + 5] << 8 | b[i + 6], b[i + 7] << 8 | b[i + 8]);
  return NaN;
}

/** The square to cut out of a picture. x and y are its middle, from 0 to 1, held so that it never leaves the picture. */
export function cropBox(width, height, { x, y, zoom }) {
  const side = Math.min(width, height) / zoom, held = (at, long) => Math.min(long - side, Math.max(0, at * long - side / 2));
  return { side, left: held(x, width), top: held(y, height) };
}

/** Redraws the square small, which also leaves out where and when the picture was taken. */
export function savePhoto(img, crop) {
  const { side, left, top } = cropBox(img.naturalWidth, img.naturalHeight, crop), page = document.createElement('canvas');
  page.width = page.height = PHOTO_SIDE;
  const ctx = page.getContext('2d');
  // Paper behind it, for a picture with see-through parts.
  ctx.fillStyle = '#fffbea'; ctx.fillRect(0, 0, PHOTO_SIDE, PHOTO_SIDE);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, left, top, side, side, 0, 0, PHOTO_SIDE, PHOTO_SIDE);
  // Safari can't write WebP and hands back a PNG instead, which isPhoto turns down.
  for (const type of ['image/webp', 'image/jpeg']) for (const quality of [.82, .6, .4, .2]) { const photo = page.toDataURL(type, quality); if (isPhoto(photo)) return photo; }
  throw new Error('too big');
}
