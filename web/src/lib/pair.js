// Brings a wrap from the phone back to the computer that showed the QR code.
// The code is "<id>.<key>". The server only ever sees the id and sealed bytes: the key travels in the QR's #fragment.
export const PAIR_ID_RE = /^[\w-]{16}$/;
const CODE_RE = /^([\w-]{16})\.([\w-]{22})$/;

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const codeOf = (bytes) => `${b64url(bytes.subarray(0, 12))}.${b64url(bytes.subarray(12))}`;
const random = (bytes) => crypto.getRandomValues(new Uint8Array(bytes));
export const newPairCode = () => codeOf(random(28));

// Without a QR code, the phone shows six characters to type on the computer. Both ends stretch them into the same
// full code, so the server never sees what was typed. Slow on purpose: six characters are otherwise quick to guess.
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newTypedCode = () => Array.from(random(6), (x) => LETTERS[x % LETTERS.length]).join('');
export async function fromTyped(typed) {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(typed), 'PBKDF2', false, ['deriveBits']);
  return codeOf(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('chronic-pair'), iterations: 600_000 }, base, 28 * 8)));
}
export const isPairCode = (code) => CODE_RE.test(code || '');

const split = (code) => code.match(CODE_RE).slice(1);
const keyOf = (k) => crypto.subtle.importKey('jwk', { kty: 'oct', k }, 'AES-GCM', false, ['encrypt', 'decrypt']);
const url = (id) => `/api/pair?id=${id}`;

export async function seal(code, profile) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(split(code)[1]), new TextEncoder().encode(JSON.stringify(profile)));
  return new Blob([iv, body]);
}

export async function unseal(code, buffer) {
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buffer.slice(0, 12) }, await keyOf(split(code)[1]), buffer.slice(12));
  const profile = JSON.parse(new TextDecoder().decode(text));
  if (typeof profile?.name !== 'string' || !Array.isArray(profile.apps)) throw new Error('not a wrap');
  return profile;
}

export async function sendWrap(code, profile) {
  const res = await fetch(url(split(code)[0]), { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: await seal(code, profile), signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error('not sent');
}

/** The wrap, or null while the phone hasn't sent one. A failed check is just "not yet", because the next one is seconds away.
 *  The time limit matters: a stalled connection never fails by itself, and the next check would never come. */
export async function receiveWrap(code) {
  try {
    const res = await fetch(url(split(code)[0]), { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    return res.status === 200 ? await unseal(code, await res.arrayBuffer()) : null;
  } catch { return null; }
}

export const forgetWrap = (code) => fetch(url(split(code)[0]), { method: 'DELETE', keepalive: true }).catch(() => {});
