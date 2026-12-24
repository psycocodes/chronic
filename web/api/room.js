import { put, list, get, del } from '@vercel/blob';
import { sanitizeMember, newMemberId, publicIdOf, roomName, ROOM_RE, MEMBER_RE } from '../src/lib/sanitize.js';

const MAX_MEMBERS = 30;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = (n, chars) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => chars[x % chars.length]).join('');
// The memberId is the client's write secret; only its hash is ever stored in a path or returned by GET.
// The person who made the room has ".host" in their path, so it can't be claimed through the member they send.
const idOf = (path) => path.split('/').pop().split('.')[0];
const isHost = (path) => path.endsWith('.host.json');
// Files next to the members' cards: while the first is there nobody new gets in, and the second holds the name the host gave the room.
const lockOf = (code) => `rooms/${code}/locked.json`;
const nameOf = (code) => `rooms/${code}/name.json`;
/** What's stored for a room: everybody's card, whether the host has locked it, and whether it has a name. */
async function filesOf(code) {
  const { blobs } = await list({ prefix: `rooms/${code}/`, limit: MAX_MEMBERS + 5 });
  const has = (path) => blobs.some((b) => b.pathname === path);
  return { cards: blobs.filter((b) => ![lockOf(code), nameOf(code)].includes(b.pathname)), locked: has(lockOf(code)), named: has(nameOf(code)) };
}
const json = (body, status = 200, headers) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function read(path) {
  const r = await get(path, { access: 'private', useCache: false });
  return r?.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : null;
}

async function readRoom(code) {
  const { cards, locked, named } = await filesOf(code);
  const [called, ...members] = await Promise.all([
    named && read(nameOf(code)),
    ...cards.map(async (b) => {
      const m = await read(b.pathname);
      return m && { ...m, id: idOf(b.pathname), joinedAt: b.uploadedAt, ...(isHost(b.pathname) ? { host: true } : {}) };
    }),
  ]);
  return { name: called?.name, locked, members: members.filter(Boolean).sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt)) };
}

export async function GET(request) {
  const code = new URL(request.url).searchParams.get('code')?.toUpperCase();
  if (!code || !ROOM_RE.test(code)) return json({ error: 'bad room code' }, 400);
  const { members, ...room } = await readRoom(code);
  if (!members.length) return json({ error: 'room not found' }, 404);
  // Open rooms look again every 30 seconds. Vercel answers people in the same room from one read of the store.
  return json({ code, members, ...room }, 200, { 'vercel-cdn-cache-control': 'max-age=20' });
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

// PATCH { code, memberId, locked } or { …, name } → the host locks the room, opens it again, or names it.
export async function PATCH(request) {
  const { refused, code, body } = await fromHost(request);
  if (refused) return refused;
  const name = roomName(body.name);
  const [path, content] = typeof body.locked === 'boolean' ? [lockOf(code), body.locked && {}] : [nameOf(code), name && { name }];
  if (typeof body.locked !== 'boolean' && name == null) return json({ error: 'bad request' }, 400);
  if (content) await put(path, JSON.stringify(content), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  else await del(path);
  return json({ ok: true });
}

// DELETE { code, memberId, id } → the host takes someone else out of the room. With { all: true } instead of an id, the room closes for everyone.
export async function DELETE(request) {
  const { refused, code, body, cards } = await fromHost(request);
  if (refused) return refused;
  if (body.all === true) await del([...cards.map((b) => b.pathname), lockOf(code), nameOf(code)]);
  else {
    const target = cards.find((b) => idOf(b.pathname) === body.id && !isHost(b.pathname));
    if (target) await del(target.pathname);
  }
  return json({ ok: true });
}
