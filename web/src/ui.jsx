import { useEffect, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';
import { AVATARS, isCutout } from './lib/avatars.js';
import { NOTES } from './lib/hand.js';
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
  rooms: () => JSON.parse(localStorage.getItem('chronic.rooms') || '{}'),
  setRoom: (code, memberId, publicId) => localStorage.setItem('chronic.rooms', JSON.stringify({ ...store.rooms(), [code]: { memberId, publicId } })),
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
export const SHORTCUT_ICLOUD = import.meta.env.VITE_SHORTCUT_URL || '';
export const APK = { app: '/downloads/chronic.apk' };
export const androidConnect = (room, computer) => {
  const q = room || computer ? `?${[room && `room=${room}`, computer && `pc=${computer}`].filter(Boolean).join('&')}` : '';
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
const discs = ['#f8ed9e', '#c7d3ff', '#efc0ec', '#ffcf9f', '#bfe6d0', '#ffb3b8', '#bfe9f5', '#dfe99a'];
export function Avatar({ name, size }) {
  return <span className={isCutout(name) ? 'avatar' : 'avatar is-round'} style={{ '--avatar': discs[AVATARS.indexOf(name) % discs.length], ...(size ? { '--size': `${size}px` } : {}) }}>
    <img src={`/assets/room/avatar-${name}.webp`} alt="" draggable="false" />
  </span>;
}

export const Icon = ({ name }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} fill="currentColor" /></svg>;

// The title bar of a Windows XP window. Maximise works (site.css sizes the window); the other two are for looks.
export function TitleBar({ children, onClose }) {
  const [max, setMax] = useState(false);
  return <header><img src="/assets/reference/folder-closed.png" alt="" /><span aria-hidden="true">{children}</span><i className="xp-min" />
    <button type="button" className="xp-max" aria-label="Maximise window" aria-pressed={max} title={max ? 'Restore' : 'Maximise'} onClick={() => setMax(!max)} />{onClose ? <button type="button" className="xp-close" aria-label="Close" onClick={onClose} /> : <i className="xp-close" />}</header>;
}

export const Hand = ({ id, className = '', style }) => <span className={`hand ${className}`} style={style} aria-hidden="true">{NOTES[id]}</span>;

// The face-down side of a card, so nothing is given away early.
const backs = ['#ff9fd0', '#d9ff58', '#9db0ff', '#ffb873', '#a5e8d4', '#d3bcff'];
export const CardBack = ({ n = 0, children, className = '', style }) => <span className={`card-back ${className}`} style={{ '--c': backs[n % backs.length], ...style }}>
  <span>{children && <b>{children}</b>}<img src={`/assets/room/avatar-${n % 2 ? 'red-fish' : 'goldfish'}.webp`} alt="" /><small>Chronic✳</small></span>
</span>;
