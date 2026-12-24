import { put, list, get } from '@vercel/blob';
import { sanitizeMember, ROOM_RE, MEMBER_RE } from '../src/lib/sanitize.js';

const MAX_MEMBERS = 30;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = (n, chars) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => chars[x % chars.length]).join('');
// The memberId is the client's write secret; only its hash is ever stored in a path or returned by GET.
const publicIdOf = async (id) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))).toString('hex').slice(0, 12);
const json = (body, status = 200, headers) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function readRoom(code) {
  const { blobs } = await list({ prefix: `rooms/${code}/`, limit: MAX_MEMBERS + 5 });
  const members = await Promise.all(
    blobs.map(async (b) => {
      const r = await get(b.pathname, { access: 'private', useCache: false });
      if (!r || r.statusCode !== 200) return null;
      const m = JSON.parse(await new Response(r.stream).text());
      return { ...m, id: b.pathname.split('/').pop().replace('.json', ''), joinedAt: b.uploadedAt };
    }),
  );
  return members.filter(Boolean).sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt));
}

export async function GET(request) {
  const code = new URL(request.url).searchParams.get('code')?.toUpperCase();
  if (!code || !ROOM_RE.test(code)) return json({ error: 'bad room code' }, 400);
  const members = await readRoom(code);
  if (!members.length) return json({ error: 'room not found' }, 404);
  // Open rooms look again every 30 seconds. Vercel answers people in the same room from one read of the store.
  return json({ code, members }, 200, { 'vercel-cdn-cache-control': 'max-age=20' });
}

// POST { code?, memberId?, member } → creates the room when code is absent, else joins / updates your own entry.
export async function POST(request) {
  const text = await request.text();
  if (text.length > 64_000) return json({ error: 'too big' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
  let member;
  try { member = sanitizeMember(body.member); } catch (e) { return json({ error: e.message }, 400); }

  let code = body.code ? String(body.code).toUpperCase() : null;
  if (code && !ROOM_RE.test(code)) return json({ error: 'bad room code' }, 400);
  const memberId = body.memberId && MEMBER_RE.test(body.memberId) ? body.memberId : rand(10, 'abcdefghijklmnopqrstuvwxyz0123456789');
  const publicId = await publicIdOf(memberId);
  if (code) {
    const { blobs } = await list({ prefix: `rooms/${code}/`, limit: MAX_MEMBERS + 1 });
    if (!blobs.length) return json({ error: 'room not found' }, 404);
    if (blobs.length >= MAX_MEMBERS && !blobs.some((b) => b.pathname.endsWith(`/${publicId}.json`))) return json({ error: 'room is full' }, 409);
  } else {
    code = rand(6, ALPHA);
  }
  await put(`rooms/${code}/${publicId}.json`, JSON.stringify(member), {
    access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
  });
  return json({ code, memberId, publicId });
}
