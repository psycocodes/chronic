// Gathers what a board needs to know about one person: their figures, words, cat, photos and pictures from the craft box.
import { FORMATS, canvas, loadImage } from './keepsake.js';
import { cutout, shoot } from './keepsake-parts.js';
import { CUT } from './keepsake-stickers.js';
import { BOARDS } from './keepsake-boards.js';

const START = 6;

// ---------- the craft box ----------
const box = new Map(), blank = canvas(1, 1);
const fileOf = (name) => (CUT[name] ? 'stickers' : name);
export const kitArt = (name) => `/assets/keepsake/kit/${name}.webp`;
/** Fetches pictures once. Boards ask for what they use, so nobody waits for the rest. */
export const fetchArt = (names) => Promise.all([...new Set(names.map(fileOf))].filter((name) => !box.has(name)).map(async (name) => { box.set(name, await loadImage(kitArt(name))); }));
function pull(name) {
  if (box.has(name)) return box.get(name);
  if (!CUT[name] || !box.has('stickers')) return null;
  const [x, y, w, h] = CUT[name], img = canvas(w, h); img.getContext('2d').drawImage(box.get('stickers'), x, y, w, h, 0, 0, w, h);
  box.set(name, img);
  return img;
}

// ---------- photos ----------
// The last few prints, so moving one slider doesn't develop every photo again.
const prints = new Map();
function printed(key, draw) {
  const had = prints.get(key); prints.delete(key);
  const now = had ?? draw(); prints.set(key, now);
  if (prints.size > 60) prints.delete(prints.keys().next().value);
  return now;
}
/** Trims a cut-out to what's in it. */
function trim(img) {
  const { width: w, height: h } = img, { data } = img.getContext('2d').getImageData(0, 0, w, h);
  let left = w, right = 0, top = h, bottom = 0;
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) if (data[(y * w + x) * 4 + 3] > 90) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  const out = canvas(right - left, bottom - top);
  out.getContext('2d').drawImage(img, -left, -top);
  return out;
}

/** Everything a board needs to know about this person, ready to draw. `missing` fills with pictures that still have to be fetched. */
export function makeKit({ data, apps, name, sitter, photos, design, off, draft, was }) {
  const { options, swaps = {} } = design, missing = new Set(), used = new Set(), items = data.items.filter((_, i) => !off.includes(i));
  const [count, unit, under] = data.headline, presets = { none: '', amount: `${data.amount} ${data.line}`, days: `${count} ${unit}`, name }, scale = draft ? .7 : 1.4;
  /** Which photo is in a place: the one put there by hand, or the next in the row. */
  const inPlace = (n) => { used.add(n); return photos.find((one) => one.id === swaps[n]) ?? (photos.length ? photos[n % photos.length] : { cat: sitter }); };
  const look = { look: options.look, tint: options.tint, flash: options.flash }, sign = (shot) => [shot.id ?? sitter.src, JSON.stringify(shot.crop ?? 0), Boolean(shot.mask), look.look, look.tint, look.flash].join();
  /** While a photo is being moved, its filter is put on once and the finished picture slides about under the frame. */
  const slid = (shot, w, h, k) => {
    const { photo, crop } = shot, less = Math.min(1, 900 / Math.max(photo.width, photo.height)), plain = { ...shot, crop: { zoom: 1 }, scale: less, lift: true };
    const all = printed(['whole', sign({ ...shot, crop: 0 })].join(), () => shoot(plain, 0, photo.width, photo.height, look)), s = Math.max(w / photo.width, h / photo.height) * crop.zoom, pw = photo.width * s, ph = photo.height * s;
    const lay = (img) => { if (!img) return undefined; const out = canvas(w * k, h * k), ctx = out.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, (w - pw) * crop.x * k, (h - ph) * crop.y * k, pw * k, ph * k); return out; };
    return { full: lay(all.full), cut: lay(all.cut) };
  };
  return {
    was, data, items, apps, name, type: data.type, period: data.period, amount: data.amount, line: data.line, under, missing, h: FORMATS[design.format][1], draft,
    stats: items.slice(0, START), words: design.words ?? presets[BOARDS[design.id].words], lettering: options.lettering,
    cat: options.cat === 'none' ? null : sitter,
    art(id) { const img = pull(id); if (!img) missing.add(id); return img ?? blank; },
    /** The places used since the last time this was asked. */
    took() { const all = [...used]; used.clear(); return all; },
    photo(n, w, h) {
      const shot = inPlace(n), key = (k) => ['photo', n % 4, Math.round(w), Math.round(h), k, sign(shot)].join();
      if (was && shot.photo) return prints.get(key(1.4)) ?? slid(shot, w, h, 1).full;
      return printed(key(scale), () => shoot({ ...shot, scale }, n, w, h, look));
    },
    /** A photo that fills the page, and the person in it on their own when there clearly is one. */
    scene(w, h) { const shot = inPlace(0), k = draft ? .5 : 1; if (was && shot.photo) return slid(shot, w, h, .6); return printed(['scene', w, h, k, sign(shot)].join(), () => shoot({ ...shot, scale: k, lift: true }, 0, w, h, look)); },
    /** The person cut out and trimmed, or the whole picture when nobody was found. */
    person(w, h) {
      const shot = inPlace(0), whole = { ...shot, crop: { zoom: 1 } };
      const img = !shot.photo ? sitter : printed(['person', was ? 1.4 : scale, sign(whole)].join(), () => { const k = draft && !was ? .5 : 1, made = shoot({ ...whole, scale: k, lift: true }, 0, shot.photo.width, shot.photo.height, look); return made.cut ? trim(made.cut) : made.full; });
      const s = Math.min(w / img.width, h / img.height);
      return { ...cutout(img, img.width * s), whole: Boolean(shot.photo && !shot.mask) };
    },
  };
}
