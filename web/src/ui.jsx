import { useEffect, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';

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

// ---------- local state (never leaves the browser unless you join a room) ----------
const KEY = 'chronic.me';
export const store = {
  me: () => JSON.parse(localStorage.getItem(KEY) || 'null'),
  setMe: (p) => localStorage.setItem(KEY, JSON.stringify(p)),
  clearMe: () => localStorage.removeItem(KEY),
  rooms: () => JSON.parse(localStorage.getItem('chronic.rooms') || '{}'),
  setRoom: (code, memberId, publicId) => localStorage.setItem('chronic.rooms', JSON.stringify({ ...store.rooms(), [code]: { memberId, publicId } })),
  pending: () => sessionStorage.getItem('chronic.pending') || localStorage.getItem('chronic.pending'),
  setPending: (c) => { if (c) { sessionStorage.setItem('chronic.pending', c); localStorage.setItem('chronic.pending', c); } else { sessionStorage.removeItem('chronic.pending'); localStorage.removeItem('chronic.pending'); } },
};

// ---------- links ----------
export const SHORTCUT_NAME = 'Chronic Wrap';
export const SHORTCUT_ICLOUD = import.meta.env.VITE_SHORTCUT_URL || '';
export const APK = { app: '/downloads/chronic.apk' };
export const androidConnect = (room) => {
  const q = room ? `?room=${room}` : '';
  const fallback = encodeURIComponent(`${location.origin}/connect/android?missing=1${room ? `&room=${room}` : ''}`);
  return `intent://connect${q}#Intent;scheme=chronic;package=dev.chronic.app;S.browser_fallback_url=${fallback};end`;
};
export const iosRun = (room) => `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${room || 'none'}`;
export const platform = () => (/android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'desktop');

// ---------- QR ----------
export function QR({ text, label, dark = '#0d0a14' }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#0000' } }).then(setSvg); }, [text, dark]);
  return (
    <div className="qrbox" role="img" aria-label={`QR code for ${text}`}>
      <div dangerouslySetInnerHTML={{ __html: svg }} />
      {label && <small>{label}</small>}
    </div>
  );
}

export function Nav() {
  const me = store.me();
  return (
    <nav className="nav">
      <Link to="/" className="logo"><b>chronic</b><span className="hide-sm">ally online</span></Link>
      <div className="navlinks">
        {me && <Link to="/wrap" className="chip">my wrap ▶</Link>}
        <Link to="/downloads" className="chip">get the app</Link>
      </div>
    </nav>
  );
}

export const EMOJIS = ['🫠', '💀', '🤡', '😈', '🧃', '🐸', '👽', '🦋', '🍓', '🔥', '🧠', '🛸', '🐈', '🪩', '🥀', '🫧'];
