import { put, list, get, del } from '@vercel/blob';
import { sanitizeMember, newMemberId, publicIdOf, ROOM_RE, MEMBER_RE } from '../src/lib/sanitize.js';

const MAX_MEMBERS = 30;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = (n, chars) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => chars[x % chars.length]).join('');
// The memberId is the client's write secret; only its hash is ever stored in a path or returned by GET.
// The person who made the room has ".host" in their path, so it can't be claimed through the member they send.
const idOf = (path) => path.split('/').pop().split('.')[0];
const isHost = (path) => path.endsWith('.host.json');
// A file next to the members' cards; while it's there nobody new gets in.
const lockOf = (code) => `rooms/${code}/locked.json`;
/** What's stored for a room: everybody's card, and whether the host has locked it. */
async function filesOf(code) {
  const { blobs } = await list({ prefix: `rooms/${code}/`, limit: MAX_MEMBERS + 5 });
  return { cards: blobs.filter((b) => b.pathname !== lockOf(code)), locked: blobs.some((b) => b.pathname === lockOf(code)) };
}
const json = (body, status = 200, headers) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function readRoom(code) {
  const { cards, locked } = await filesOf(code);
  const members = await Promise.all(
    cards.map(async (b) => {
      const r = await get(b.pathname, { access: 'private', useCache: false });
      if (!r || r.statusCode !== 200) return null;
      const m = JSON.parse(await new Response(r.stream).text());
      return { ...m, id: idOf(b.pathname), joinedAt: b.uploadedAt, ...(isHost(b.pathname) ? { host: true } : {}) };
    }),
  );
  return { locked, members: members.filter(Boolean).sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt)) };
}

export async function GET(request) {
  const code = new URL(request.url).searchParams.get('code')?.toUpperCase();
  if (!code || !ROOM_RE.test(code)) return json({ error: 'bad room code' }, 400);
  const { members, locked } = await readRoom(code);
  if (!members.length) return json({ error: 'room not found' }, 404);
  // Open rooms look again every 30 seconds. Vercel answers people in the same room from one read of the store.
  return json({ code, members, locked }, 200, { 'vercel-cdn-cache-control': 'max-age=20' });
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
  const memberId = body.memberId && MEMBER_RE.test(body.memberId) ? body.memberId : newMemberId();
  const publicId = await publicIdOf(memberId);
  let path;
  if (code) {
    const { cards, locked } = await filesOf(code);
    if (!cards.length) return json({ error: 'room not found' }, 404);
    path = cards.find((b) => idOf(b.pathname) === publicId)?.pathname;
    if (locked && !path) return json({ error: 'room is locked' }, 403);
    if (cards.length >= MAX_MEMBERS && !path) return json({ error: 'room is full' }, 409);
    path ??= `rooms/${code}/${publicId}.json`;
  } else {
    code = rand(6, ALPHA);
    path = `rooms/${code}/${publicId}.host.json`;
  }
  await put(path, JSON.stringify(member), {
    access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
  });
  return json({ code, memberId, publicId });
}

/** Reads a request only the host may make: `{ code, body, cards }`, or `{ refused }` with the answer to send back. */
async function fromHost(request) {
  let body;
  try { body = JSON.parse(await request.text()); } catch { return { refused: json({ error: 'bad json' }, 400) }; }
  const code = String(body?.code).toUpperCase();
  if (!ROOM_RE.test(code) || !MEMBER_RE.test(body.memberId)) return { refused: json({ error: 'bad request' }, 400) };
  const me = await publicIdOf(body.memberId), { cards } = await filesOf(code);
  if (!cards.some((b) => isHost(b.pathname) && idOf(b.pathname) === me)) return { refused: json({ error: 'only the host can do that' }, 403) };
  return { code, body, cards };
}

// PATCH { code, memberId, locked } → the host locks the room, or opens it again.
export async function PATCH(request) {
  const { refused, code, body } = await fromHost(request);
  if (refused) return refused;
  if (typeof body.locked !== 'boolean') return json({ error: 'bad request' }, 400);
  if (body.locked) await put(lockOf(code), '{}', { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  else await del(lockOf(code));
  return json({ ok: true });
}

// DELETE { code, memberId, id } → the host takes someone else out of the room. With { all: true } instead of an id, the room closes for everyone.
export async function DELETE(request) {
  const { refused, code, body, cards } = await fromHost(request);
  if (refused) return refused;
  if (body.all === true) await del([...cards.map((b) => b.pathname), lockOf(code)]);
  else {
    const target = cards.find((b) => idOf(b.pathname) === body.id && !isHost(b.pathname));
    if (target) await del(target.pathname);
  }
  return json({ ok: true });
}
