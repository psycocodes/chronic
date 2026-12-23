// Gathers what a board needs to know about one person: their figures, words, cat and photos.
import { canvas } from './keepsake.js';
import { shoot } from './keepsake-parts.js';
import { BOARDS } from './keepsake-boards.js';

const START = 6;
export const CATS = { checker: 'Checker', 'night-owl': 'Night Owl', pacer: 'Pacer' };

/** The person cut out of their photo and trimmed to size, or the whole picture when nobody was found. */
function cutOut({ photo, mask }, look) {
  const full = canvas(photo.width, photo.height), ctx = full.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(shoot({ photo, look }, 0, photo.width / 1.4, photo.height / 1.4), 0, 0, photo.width, photo.height);
  if (!mask) return full;
  ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0, photo.width, photo.height);
  const { data } = ctx.getImageData(0, 0, photo.width, photo.height);
  let left = photo.width, right = 0, top = photo.height, bottom = 0;
  for (let y = 0; y < photo.height; y += 3) for (let x = 0; x < photo.width; x += 3) if (data[(y * photo.width + x) * 4 + 3] > 90) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  const out = canvas(Math.max(1, right - left), Math.max(1, bottom - top));
  out.getContext('2d').drawImage(full, -left, -top);
  return out;
}

/** Everything a board needs to know about this person, ready to draw. */
export function makeKit({ data, apps, name, art, cats, photos, design, off }) {
  const { options } = design, mine = data.type.toLowerCase().replace(' ', '-'), sitter = cats[mine], made = new Map();
  const items = data.items.filter((_, i) => !off.includes(i));
  const presets = { amount: `${data.amount} ${data.line}`, name };
  return {
    data, items, apps, name, art: (id) => art.get(id), type: data.type, period: data.period, amount: data.amount, line: data.line,
    stats: items.slice(0, START), words: design.words ?? presets[BOARDS[design.id].words], lettering: options.lettering,
    cat: options.cat === 'none' ? null : cats[options.cat] ?? sitter,
    photo(n, w, h) {
      const key = [n, Math.round(w), Math.round(h)].join(), shot = photos.length ? photos[n % photos.length] : {};
      if (!made.has(key)) made.set(key, shoot({ ...shot, look: options.look, cat: sitter }, n, w, h));
      return made.get(key);
    },
    person(w, h) {
      if (!made.has('person')) made.set('person', photos.length ? cutOut(photos[0], options.look) : sitter);
      const img = made.get('person'), s = Math.min(w / img.width, h / img.height);
      return { img, w: img.width * s, h: img.height * s };
    },
  };
}
