import { stageOf } from './lib/stage.js';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';
import { AVATARS } from './lib/avatars.js';
import { isPhoto } from './lib/photo.js';
import { newMemberId } from './lib/sanitize.js';
import { PATHS } from './lib/hand-paths.js';
import { ICONS } from './icons.js';

// ---------- tiny router ----------
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); window.addEventListener('popstate', fn); return () => { listeners.delete(fn); window.removeEventListener('popstate', fn); }; };
export const go = (to, replace = false) => {
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  listeners.forEach((listener) => listener());
  const fragment = location.hash.slice(1);
  if (fragment) requestAnimationFrame(() => document.getElementById(fragment)?.scrollIntoView());
  else window.scrollTo(0, 0);
};
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);
export function Link({ to, className, children, ...rest }) {
  return <a href={to} className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(to); }} {...rest}>{children}</a>;
}

// ---------- local state (only leaves the browser when you join a room or send a wrap to your computer) ----------
const KEY = 'chronic.me';
export const store = {
  me: () => JSON.parse(localStorage.getItem(KEY) || 'null'),
  setMe: (p) => localStorage.setItem(KEY, JSON.stringify(p)),
  // Name and avatar chosen before the phone's numbers arrive.
  draft: () => JSON.parse(localStorage.getItem('chronic.draft') || 'null'),
  setDraft: (d) => localStorage.setItem('chronic.draft', JSON.stringify(d)),
  // Who the wrap here belongs to, in any room. It travels with the wrap, so a phone and a computer are one person. Kept secret from the room.
  who: () => { if (!localStorage.getItem('chronic.who')) store.setWho(newMemberId()); return localStorage.getItem('chronic.who'); },
  setWho: (id) => localStorage.setItem('chronic.who', id),
  rooms: () => JSON.parse(localStorage.getItem('chronic.rooms') || '{}'),
  setRoom: (code, memberId, publicId) => localStorage.setItem('chronic.rooms', JSON.stringify({ ...store.rooms(), [code]: { memberId, publicId } })),
  // How far the wrap here has got: played to the end or not, the slide it was left on, and whether its keepsake has been saved or
  // shared. New numbers start over. A wrap from before this was kept counts as played.
  seen: () => store.stage() !== 'play',
  setSeen: (seen) => { localStorage.setItem('chronic.seen', seen ? '1' : '0'); localStorage.removeItem('chronic.at'); if (!seen) localStorage.removeItem('chronic.kept'); },
  at: () => Number(localStorage.getItem('chronic.at')) || 0,
  setAt: (slide) => localStorage.setItem('chronic.at', slide),
  setKept: () => localStorage.setItem('chronic.kept', '1'),
  stage: () => stageOf(localStorage.getItem('chronic.seen'), localStorage.getItem('chronic.kept')),
  // Blends this browser has played to the end: their cards stay face up.
  blends: () => JSON.parse(localStorage.getItem('chronic.blends') || '[]'),
  setBlend: (id) => localStorage.setItem('chronic.blends', JSON.stringify([...new Set([...store.blends(), id])].slice(-200))),
  forgetRoom: (code) => { const { [code]: _, ...rest } = store.rooms(); localStorage.setItem('chronic.rooms', JSON.stringify(rest)); },
  pending: () => sessionStorage.getItem('chronic.pending') || localStorage.getItem('chronic.pending'),
  // The computer whose QR code this phone scanned. Old scans are ignored: that page is long closed.
  computer: () => { const c = JSON.parse(localStorage.getItem('chronic.computer') || 'null'); return c && Date.now() - c.at < 3 * 3600e3 ? c.code : null; },
  setComputer: (code) => localStorage.setItem('chronic.computer', JSON.stringify({ code, at: Date.now() })),
  // This computer's own QR code, kept through a reload so a phone that already scanned it still gets through.
  pair: () => sessionStorage.getItem('chronic.pair'),
  setPair: (code) => { if (code) sessionStorage.setItem('chronic.pair', code); else sessionStorage.removeItem('chronic.pair'); },
  setPending: (c) => { if (c) { sessionStorage.setItem('chronic.pending', c); localStorage.setItem('chronic.pending', c); } else { sessionStorage.removeItem('chronic.pending'); localStorage.removeItem('chronic.pending'); } },
};

// ---------- saving ----------
/** Downloads the file. An iPhone only puts pictures in Photos through its share sheet, so it gets that. */
export async function saveFile(file, quiet = false) {
  if (!quiet && platform() === 'ios' && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  const href = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { download: file.name, href }).click();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}

// ---------- links ----------
export const SHORTCUT_NAME = 'Chronic Wrap';
export const SHORTCUT_ICLOUD = 'https://www.icloud.com/shortcuts/9ac03280aad3499f8c5c5b6f2b13a951';
export const APK = { app: '/downloads/chronic.apk' };
export const androidConnect = (room, computer) => {
  // The site's name goes along, so the app comes back to the address this browser keeps its name and rooms under.
  const q = `?${[`site=${location.host}`, room && `room=${room}`, computer && `pc=${computer}`].filter(Boolean).join('&')}`;
  const fallback = encodeURIComponent(`${location.origin}/connect/android?missing=1${room ? `&room=${room}` : ''}`);
  return `intent://connect${q}#Intent;scheme=chronic;package=dev.chronic.app;S.browser_fallback_url=${fallback};end`;
};
export const iosRun = (room) => `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${room || 'none'}`;
export const platform = () => (/android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'desktop');

// ---------- QR ----------
export function QR({ text, label, dark = '#251b4b' }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#0000' } }).then(setSvg); }, [text, dark]);
  return (
    <div className="qrbox" role="img" aria-label={`QR code for ${text}`}>
      <div dangerouslySetInnerHTML={{ __html: svg }} />
      {label && <small>{label}</small>}
    </div>
  );
}

// ---------- avatars ----------
const SHEET = '/assets/room/avatars-sheet.webp';
const discs = ['#f8ed9e', '#c7d3ff', '#efc0ec', '#ffcf9f', '#bfe6d0', '#ffb3b8', '#bfe9f5', '#dfe99a'];
/** A person's name in a headline. One long word shrinks to fit instead of breaking in the middle. */
export const Who = ({ name }) => <span className="who" style={{ '--n': Math.max(...name.split(' ').map((word) => word.length)) }}>{name}</span>;
export function Avatar({ name, size, sprite = false, preview = false }) {
  const photo = isPhoto(name);
  const index = photo ? -1 : AVATARS.indexOf(name);
  const sheet = sprite && index >= 0; // Only a piece of the sheet is on show, so the picture itself is just there to tell when it has loaded.
  const showSlice = sheet || (preview && index >= 0);
  const src = sheet ? SHEET : photo ? name : `/assets/room/avatar-${name}.webp`;
  const img = useRef(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  useLayoutEffect(() => {
    if (img.current.complete && img.current.naturalWidth) setLoadedSrc(src);
  }, [src]);
  const loading = (sheet || !showSlice) && loadedSrc !== src;
  const sliceStyle = showSlice ? { backgroundPosition: `${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%` } : undefined;
  return <span className={`avatar is-round${loading ? ' is-loading' : ''}`} style={{ '--avatar': discs[index % discs.length], ...(size ? { '--size': `${size}px` } : {}) }}>
    {showSlice && <span className="avatar-slice" aria-hidden="true" style={sliceStyle} />}
    <img ref={img} src={src} alt="" hidden={sheet} draggable="false" decoding="async" onLoad={() => setLoadedSrc(src)} onError={() => setLoadedSrc(src)} />
  </span>;
}

/** The "…" after a word like Loading, one dot after another. Don't put it in a button whose icon is already pixels. */
export const Dots = () => <span className="dots" aria-hidden="true">...</span>;

/** A button's words, and what they turn into while it's at work. Both lie in one place, so the button keeps its size. Goes with aria-busy on the button. */
export const Doing = ({ now, word, children }) => <span className="doing"><span>{children}</span>{now && <span>{word}</span>}</span>;

export const Icon = ({ name }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} fill="currentColor" /></svg>;

// The title bar of a Windows XP window. Maximise works (site.css sizes the window); the other two are for looks.
export function TitleBar({ children, onClose }) {
  const [max, setMax] = useState(false);
  return <header><img src="/assets/reference/folder-closed.png" alt="" /><span aria-hidden="true">{children}</span><i className="xp-min" />
    <button type="button" className="xp-max" aria-label="Maximise window" aria-pressed={max} title={max ? 'Restore' : 'Maximise'} onClick={() => setMax(!max)} />{onClose ? <button type="button" className="xp-close" aria-label="Close" onClick={onClose} /> : <i className="xp-close" />}</header>;
}

export function Hand({ id, className = '', style }) {
  const [width, height, base, line] = PATHS[id];
  // On a slide, the letters sit on the same line whatever sticks up above them.
  return <span className={`hand ${className}`} style={style && { ...style, marginTop: `${.72 - base / 100}em` }} aria-hidden="true"><svg viewBox={`0 0 ${width} ${height}`} style={{ width: `${width / 100}em` }}><path d={line} /></svg></span>;
}

/** The ragged edge every handwritten line shares. It's redrawn eight times a second, so the ink seems to move while the letters stay put. */
export function Boil() {
  const noise = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let seed = 1;
    const timer = setInterval(() => { if (!document.hidden) noise.current.setAttribute('seed', seed = seed % 30 + 1); }, 120);
    return () => clearInterval(timer);
  }, []);
  return <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}><filter id="boil" x="-5%" y="-10%" width="110%" height="120%">
    <feTurbulence ref={noise} type="fractalNoise" baseFrequency=".25" numOctaves="2" seed="1" result="n" />
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d" />
    <feComponentTransfer in="d"><feFuncA type="discrete" tableValues="0 0 1 1 1" /></feComponentTransfer></filter></svg>;
}

// The face-down side of a card, so nothing is given away early.
export const CardBack = ({ n = 0 }) => <img className="card-back" src={`/assets/backs/${n % 6}.webp`} alt="" draggable="false" />;

/** Back and forward through pages; nothing when there's only one. */
export const Pager = ({ page, count, onTurn, label, word = 'Page' }) => count > 1 && <nav className="pager" aria-label={label}>
  <button type="button" className="btn quiet" aria-label={`Previous ${word.toLowerCase()}`} disabled={!page} onClick={() => onTurn(page - 1)}><Icon name="back" /></button>
  <span aria-live="polite">{word} {page + 1} of {count}</span>
  <button type="button" className="btn quiet" aria-label={`Next ${word.toLowerCase()}`} disabled={page === count - 1} onClick={() => onTurn(page + 1)}><Icon name="next" /></button>
</nav>;
