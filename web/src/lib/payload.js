import { categorize, CATS, SENSITIVE } from './categories.js';

const DAY = 86400;

// ---------- decoding the handoff URL (#d=… from Android, #ios=… from the Shortcut) ----------

// Manual split on purpose: URLSearchParams turns "+" into " " and corrupts standard base64.
export function parseHash(hash) {
  const out = {};
  for (const part of hash.replace(/^#/, '').split('&')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i)] = part.slice(i + 1);
  }
  return out;
}

export function b64ToText(s) {
  let b = s.replace(/%2B/gi, '+').replace(/%2F/gi, '/').replace(/%3D/gi, '=').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  const bin = atob(b);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function textToB64url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const x of bytes) bin += String.fromCharCode(x);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const safeURIDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// iPhones write numbers the local way: "3,226.479 sec", "3.226,479 Sek.", "3 226,479 s", "1,23,456 sec".
const plainNumbers = (s, decimal) => s
  .replace(decimal === ',' ? /(\d)[.'’ \u00a0\u202f](?=\d{3}(?!\d))/g : /(\d)[,'’ \u00a0\u202f](?=(?:\d{2},)*\d{3}(?!\d))/g, '$1')
  .replace(/(\d),(?=\d)/g, '$1.');

// "5400", "3,226.479 sec", "1:30:00", "1h30m", "1 hr, 30 min", "45m", "2 hours 3 minutes", "30s"
export function parseDuration(raw, decimal = '.') {
  const s = plainNumbers(String(raw).trim().toLowerCase(), decimal);
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s));
  const colon = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colon) return colon[3] != null ? +colon[1] * 3600 + +colon[2] * 60 + +colon[3] : +colon[1] * 3600 + +colon[2] * 60;
  let secs = 0, hit = false;
  for (const [, n, unit] of s.matchAll(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)(?![a-z])/g)) {
    const v = parseFloat(n);
    secs += unit.startsWith('h') ? v * 3600 : unit.startsWith('m') ? v * 60 : v;
    hit = true;
  }
  // A lone number with a unit in another language ("3226.479秒"): Shortcuts gives seconds unless told otherwise.
  if (!hit && /^\d+(\.\d+)?\D*$/.test(s)) return Math.round(parseFloat(s));
  return hit ? Math.round(secs) : NaN;
}

// One app per line: "Instagram::5400". Also tolerates tab or "|" separators.
export function parseIosText(text) {
  const apps = [];
  // Any time over 1,000 seconds shows which mark this iPhone uses for decimals.
  const decimal = text.match(/\d[.,'’ \u00a0\u202f]\d{3}([.,])\d/)?.[1];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || /^chronic/i.test(t)) continue;
    const sep = t.includes('::') ? t.lastIndexOf('::') : Math.max(t.lastIndexOf('\t'), t.lastIndexOf('|'));
    if (sep <= 0) continue;
    const n = t.slice(0, sep).trim();
    const s = parseDuration(t.slice(sep + (t.includes('::') ? 2 : 1)), decimal);
    if (n && Number.isFinite(s) && s > 0) apps.push({ n, s });
  }
  return apps;
}

export function rawFromHash(hash) {
  const h = parseHash(hash);
  const meta = { room: h.room ? safeURIDecode(h.room).toUpperCase() : null };
  if (h.d) return { raw: JSON.parse(b64ToText(h.d)), ...meta };
  if (h.ios64 || h.ios) {
    const text = h.ios64 ? b64ToText(safeURIDecode(h.ios64)) : safeURIDecode(h.ios);
    const days = Math.max(1, Math.min(31, parseInt(h.days, 10) || 7));
    return { raw: { v: 1, src: 'ios', days, apps: parseIosText(text) }, ...meta };
  }
  return null;
}

// ---------- normalizing every source into one profile ----------

const clampNum = (v, lo, hi) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : null);

export function normalize(raw, name = 'you') {
  if (!raw || !Array.isArray(raw.apps)) throw new Error('No app list in this data');
  const days = clampNum(raw.days, 1, 400) || 1;
  const merged = new Map();
  for (const a of raw.apps) {
    const n = String(a?.n ?? a?.name ?? '').slice(0, 60).trim();
    if (!n) continue;
    const s = clampNum(a.s ?? a.secs, 0, days * DAY);
    if (!n || !s) continue;
    const key = n.toLowerCase();
    const prev = merged.get(key);
    if (prev) prev.secs += s;
    else merged.set(key, { name: n, secs: s, cat: Object.hasOwn(CATS, a.cat) ? a.cat : categorize({ name: n, pkg: typeof a.p === 'string' ? a.p : '', acat: a.c }) });
  }
  const apps = [...merged.values()]
    .map((a) => ({ ...a, daily: Math.round(a.secs / days), mode: SENSITIVE.has(a.cat) ? 'cat' : 'show' }))
    .filter((a) => a.daily >= 30)
    .sort((x, y) => y.daily - x.daily);
  const appSum = apps.reduce((t, a) => t + a.daily, 0);
  const dailyArr = Array.isArray(raw.daily) ? raw.daily.map((x) => clampNum(x, 0, DAY)).filter((x) => x != null) : null;
  // Android sends union device time per day (no double counting split-screen); otherwise sum apps.
  const totalSecs = (raw.totalSecs == null ? null : clampNum(raw.totalSecs, 0, days * DAY))
    ?? (dailyArr?.length ? dailyArr.reduce((t, x) => t + x, 0) : appSum * days);
  const dailySecs = Math.round(totalSecs / (dailyArr?.length || days));
  const categorySeconds = new Map();
  for (const a of merged.values()) categorySeconds.set(a.cat, (categorySeconds.get(a.cat) || 0) + a.secs);
  const cats = Object.fromEntries([...categorySeconds].map(([cat, seconds]) => [cat, Math.round(seconds / days)]).filter(([, seconds]) => seconds > 0));
  const p = {
    name: String(name).slice(0, 24) || 'you',
    src: ['android', 'ios', 'manual', 'demo'].includes(raw.src) ? raw.src : 'manual',
    days,
    dailySecs,
    totalSecs,
    apps: apps.slice(0, 40),
    cats,
  };
  if (dailyArr?.length) p.daily = dailyArr.slice(-31);
  if (Array.isArray(raw.hourly) && raw.hourly.length === 24) p.hourly = raw.hourly.map((x) => Math.round((clampNum(x, 0, days * 3600) || 0) / days));
  for (const [key, max] of [['unlocks', 1e6], ['notifs', 1e7], ['checks', 1e7], ['shares', 1e7]]) {
    const count = raw[key] == null ? null : clampNum(raw[key], 0, max);
    if (count != null) {
      p[key] = Math.round(count / days);
      p[key + 'Total'] = Math.round(count);
    }
  }
  for (const key of ['from', 'to', 'peakDate', 'networkFrom', 'networkTo']) {
    const date = isoDate(raw[key]);
    if (date) p[key] = date;
  }
  for (const key of ['mobileMB', 'wifiMB', 'downloadMB', 'uploadMB']) {
    const amount = raw[key] == null ? null : clampNum(raw[key], 0, 1e12);
    if (amount != null) p[key] = amount;
  }
  for (const [key, field] of [['topDataApp', 'mb'], ['oldestApp', 'date']]) {
    const entry = raw[key];
    const name = typeof entry?.name === 'string' && entry.name.trim().slice(0, 60);
    const value = field === 'date' ? isoDate(entry?.date) : entry?.mb == null ? null : clampNum(entry.mb, 0, 1e12);
    if (name && value) p[key] = { name, [field]: value, cat: categorize({ name }) };
  }
  if (raw.longest?.n) p.longest = { name: String(raw.longest.n).slice(0, 60), secs: clampNum(raw.longest.s, 0, DAY) || 0 };
  if (raw.year?.s) p.year = normalizeYear(raw.year);
  if (raw.device) p.device = String(raw.device).slice(0, 40);
  return p;
}

export const isoDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const parsed = new Date(s + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === s ? s : null;
};
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Android's rolling YEARLY/MONTHLY buckets: approximate (≈), unclipped, missing uninstalled apps.
// Everything is turned into per-day averages over the window the buckets really cover.
export function normalizeYear(y) {
  const from = isoDate(y.from);
  const to = isoDate(y.to) || new Date().toISOString().slice(0, 10);
  const spanDays = from ? Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 864e5)) : 365;
  const days = clampNum(y.days, 1, 800) || spanDays;
  const totalSecs = clampNum(y.s, 0, 800 * DAY) || 0;
  const top = (y.top || []).slice(0, 20).map((t) => {
    const name = String(t.n ?? '').slice(0, 60);
    const cat = categorize({ name, pkg: t.p || '', acat: t.c });
    const secs = clampNum(t.s, 0, 800 * DAY) || 0;
    return { name, cat, secs, daily: Math.round(secs / days), mode: SENSITIVE.has(cat) ? 'cat' : 'show' };
  }).filter((t) => t.name && t.daily > 0);
  const cats = {};
  for (const t of top) cats[t.cat] = (cats[t.cat] || 0) + t.daily;
  const months = (y.months || []).slice(-14).map((m) => {
    const f = isoDate(m.from), t2 = isoDate(m.to);
    const d = f && t2 ? Math.max(1, Math.round((Date.parse(t2) - Date.parse(f)) / 864e5)) : 30;
    return { label: f ? MONTHS[+f.slice(5, 7) - 1] : '?', from: f, daily: Math.round((clampNum(m.s, 0, 62 * DAY) || 0) / d) };
  }).filter((m) => m.daily > 0);
  const out = { from, to, days, totalSecs, dailySecs: Math.round(totalSecs / days), top, cats, months };
  if (y.unlocks?.n != null) {
    out.unlocksTotal = clampNum(y.unlocks.n, 0, 1e7);
    out.unlockDays = clampNum(y.unlocks.days, 1, 800) || days;
    if (out.unlocksTotal != null) out.unlocksPerDay = Math.round(out.unlocksTotal / out.unlockDays);
  }
  return out;
}

// What actually leaves the browser when you join a room: hidden apps vanish (their time still counts in totals/categories),
// "cat" apps become "a dating app".
export function redact(p) {
  const apps = p.apps
    .filter((a) => a.mode !== 'hide')
    .map((a) => (a.mode === 'cat' ? { ...a, name: `a ${CATS[a.cat].label.toLowerCase()} app`, masked: true } : a));
  const { year, longest, topDataApp, oldestApp, ...rest } = p;
  const privateApp = (entry) => {
    if (!entry) return null;
    const mode = p.apps.find((a) => a.name.toLowerCase() === entry.name.toLowerCase())?.mode
      ?? p.year?.top.find((a) => a.name.toLowerCase() === entry.name.toLowerCase())?.mode
      ?? entry.mode ?? (SENSITIVE.has(entry.cat) ? 'cat' : 'show');
    if (mode === 'hide') return null;
    return mode === 'cat' ? { ...entry, name: `a ${CATS[entry.cat].label.toLowerCase()} app`, masked: true } : entry;
  };
  const lApp = longest && p.apps.find((a) => a.name === longest.name);
  // Longest session on a masked/hidden app must not reveal its name either.
  const safeLongest = !longest ? null : lApp?.mode === 'hide' ? null : lApp?.mode === 'cat' ? { ...longest, name: `a ${CATS[lApp.cat].label.toLowerCase()} app` } : longest;
  // Year apps follow the same show / category / hide choice as the 7-day list (matched by name).
  const modeOf = (t) => p.apps.find((a) => a.name === t.name)?.mode ?? t.mode;
  const yearOut = year && {
    ...year,
    top: year.top.filter((t) => modeOf(t) !== 'hide').map((t) => (modeOf(t) === 'cat' ? { ...t, name: `a ${CATS[t.cat].label.toLowerCase()} app`, masked: true } : t)),
  };
  return { ...rest, apps, topDataApp: privateApp(topDataApp), oldestApp: privateApp(oldestApp), ...(safeLongest ? { longest: safeLongest } : {}), ...(yearOut ? { year: yearOut } : {}) };
}

// ---------- formatting ----------
export function fmt(secs) {
  const m = Math.round(secs / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}
