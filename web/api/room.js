import { Redis } from '@upstash/redis';
import { sanitizeMember, newMemberId, publicIdOf, roomName, MAX_MEMBERS, ROOM_RE, MEMBER_RE } from '../src/lib/sanitize.js';

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = (n, chars) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => chars[x % chars.length]).join('');
// Everything comes back as the text that was stored: left on, a room called "123" would turn into a number.
const redis = Redis.fromEnv({ automaticDeserialization: false, enableAutoPipelining: false, signal: () => AbortSignal.timeout(8e3) });

// A room is one hash. Each person's card is under their publicId; "host" is the publicId of whoever made the room, "locked" is there while
// nobody new gets in, and "name" is what the host called it. The memberId is the client's write secret: only its hash, the publicId, is stored.
const keyOf = (code) => `room:${code}`;
const ID_RE = /^[0-9a-f]{12}$/;
// Redis runs a script in one go, so nobody can join a room while it's being closed, or take the last place twice.
const CREATE = `if redis.call('EXISTS', KEYS[1]) == 1 then return 'taken' end
redis.call('HSET', KEYS[1], 'host', ARGV[1], ARGV[1], ARGV[2])
return 'ok'`;
const JOIN = `local host, mine, locked, name = unpack(redis.call('HMGET', KEYS[1], 'host', ARGV[1], 'locked', 'name'))
if not host then return 'gone' end
if not mine then
  if locked then return 'locked' end
  if redis.call('HLEN', KEYS[1]) - (name and 2 or 1) >= tonumber(ARGV[3]) then return 'full' end
end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
return 'ok'`;
// For the host only: sets a field to a value, removes it without one, and without a field removes the room.
const AS_HOST = `if redis.call('HGET', KEYS[1], 'host') ~= ARGV[1] then return 'refused' end
if ARGV[3] then redis.call('HSET', KEYS[1], ARGV[2], ARGV[3])
elseif ARGV[2] then redis.call('HDEL', KEYS[1], ARGV[2])
else redis.call('DEL', KEYS[1]) end
return 'ok'`;
const run = (script, code, ...args) => redis.eval(script, [keyOf(code)], args);
const json = (body, status = 200, headers) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

/** Without the store nothing here works. That has to look different from a room that's gone, which is a 404. */
const safely = (handler) => async (request) => {
  try { return await handler(request); } catch (error) {
    // The rest of the message repeats what was sent: somebody's card.
    console.error('room store:', error.name, String(error.message).split(', command was')[0].slice(0, 200));
    return json({ error: 'rooms are unavailable' }, 503);
  }
};

async function readRoom(code) {
  const flat = await redis.hgetall(keyOf(code)) ?? [], fields = {};
  for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = flat[i + 1];
  const members = Object.entries(fields).filter(([id]) => ID_RE.test(id)).map(([id, card]) => ({ ...JSON.parse(card), id, ...(id === fields.host ? { host: true } : {}) }));
  return { name: fields.name, locked: 'locked' in fields, members: members.sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt)) };
}

export const GET = safely(async (request) => {
  const code = new URL(request.url).searchParams.get('code')?.toUpperCase();
  if (!code || !ROOM_RE.test(code)) return json({ error: 'bad room code' }, 400);
  const { members, ...room } = await readRoom(code);
  if (!members.length) return json({ error: 'room not found' }, 404);
  // Vercel answers people in the same room from one read of the store.
  return json({ code, members, ...room }, 200, { 'vercel-cdn-cache-control': 'max-age=20' });
});

// POST { code?, memberId?, member } → creates the room when code is absent, else joins / updates your own entry.
export const POST = safely(async (request) => {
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
  // The time is ours, never the client's.
  const card = JSON.stringify({ ...member, joinedAt: new Date() });
  if (code) {
    const answer = await run(JOIN, code, publicId, card, MAX_MEMBERS);
    if (answer === 'gone') return json({ error: 'room not found' }, 404);
    if (answer === 'locked') return json({ error: 'room is locked' }, 403);
    if (answer === 'full') return json({ error: 'room is full' }, 409);
  } else {
    do code = rand(6, ALPHA); while (await run(CREATE, code, publicId, card) === 'taken');
  }
  return json({ code, memberId, publicId });
});

/** Does what only the host may ask for. `change` turns the request into a field and its value, or into null if it makes no sense. */
const forHost = (change) => safely(async (request) => {
  let body;
  try { body = JSON.parse(await request.text()); } catch { return json({ error: 'bad json' }, 400); }
  const code = String(body?.code).toUpperCase();
  if (!ROOM_RE.test(code) || !MEMBER_RE.test(body.memberId)) return json({ error: 'bad request' }, 400);
  const me = await publicIdOf(body.memberId), args = change(body, me);
  if (!args) return json({ error: 'bad request' }, 400);
  if (await run(AS_HOST, code, me, ...args) === 'refused') return json({ error: 'only the host can do that' }, 403);
  return json({ ok: true });
});

// PATCH { code, memberId, locked } or { …, name } → the host locks the room, opens it again, or names it.
export const PATCH = forHost(({ locked, name }) => {
  if (typeof locked === 'boolean') return locked ? ['locked', '1'] : ['locked'];
  const called = roomName(name);
  return called == null ? null : called ? ['name', called] : ['name'];
});

// DELETE { code, memberId, id } → the host takes someone else out of the room. With { all: true } instead of an id, the room closes for everyone.
// Asking for themselves, or for something that isn't a person, removes nobody.
export const DELETE = forHost(({ all, id }, me) => (all === true ? [] : [ID_RE.test(id) && id !== me ? id : 'nobody']));
