import { currentAvatar } from './avatars.js';
import { CATS } from './categories.js';
import { TYPES } from './cats.js';
import { PHOTO_SIDE, isPhoto, photoSide } from './photo.js';

// Server-side trust boundary: rebuild a room member from whitelisted, bounded fields only.
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : undefined);
const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').slice(0, max) : undefined);
const DAY = 86400;
/** How many people fit in a room. */
export const MAX_MEMBERS = 30;

export function sanitizeMember(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.apps)) throw new Error('bad member');
  const name = str(m.name, 24)?.trim();
  if (!name) throw new Error('name required');
  const apps = m.apps.slice(0, 40).map((a) => ({
    name: str(a?.name, 60) || '?',
    cat: CATS[a?.cat] ? a.cat : 'other',
    daily: num(a?.daily, 0, DAY) ?? 0,
    ...(a?.masked ? { masked: true } : {}),
  }));
  const cats = {};
  for (const k of Object.keys(CATS)) { const v = num(m.cats?.[k], 0, DAY); if (v) cats[k] = v; }
  const face = currentAvatar(m.avatar);
  const out = {
    name,
    ...(face && (!isPhoto(face) || photoSide(face) <= PHOTO_SIDE) ? { avatar: face } : {}),
    src: ['android', 'ios', 'manual', 'demo'].includes(m.src) ? m.src : 'manual',
    days: num(m.days, 1, 400) ?? 1,
    dailySecs: num(m.dailySecs, 0, DAY) ?? 0,
    apps,
    cats,
  };
  if (Array.isArray(m.hourly) && m.hourly.length === 24) out.hourly = m.hourly.map((x) => num(x, 0, 3600) ?? 0);
  if (Array.isArray(m.daily)) out.daily = m.daily.slice(-31).map((x) => num(x, 0, DAY) ?? 0);
  const yearDaily = num(m.yearDaily, 0, DAY); if (yearDaily) out.yearDaily = yearDaily;
  for (const k of ['unlocks', 'notifs']) { const v = num(m[k], 0, 1e5); if (v != null) out[k] = v; }
  if (typeof m.type === 'string' && Object.hasOwn(TYPES, m.type)) out.type = m.type;
  if (m.longest) out.longest = { name: str(m.longest.name, 60) || '?', secs: num(m.longest.secs, 0, DAY) ?? 0 };
  return out;
}

/** What a host may call a room; an empty name means none. */
export const roomName = (v) => str(v, 30)?.trim();

export const ROOM_RE = /^[A-Z2-9]{6}$/;
export const MEMBER_RE = /^[a-z0-9]{10}$/;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';
export const newMemberId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => LETTERS[x % LETTERS.length]).join('');
// What a room shows of a memberId, which is the secret that lets someone change their own card.
export const publicIdOf = async (id) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
