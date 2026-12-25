import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { LuaFactory } from 'wasmoon';
import { demoRoom } from './demo.js';
import { renameInRooms } from './rename.js';
import { MAX_MEMBERS, newMemberId, publicIdOf } from './sanitize.js';

// Redis, in memory, answering as Upstash does over HTTP. The scripts are run for real.
const store = new Map(), lua = await new LuaFactory().createEngine();
let down = null;
const commands = {
  EXISTS: (key) => (store.has(key) ? 1 : 0),
  DEL: (key) => (store.delete(key) ? 1 : 0),
  HLEN: (key) => store.get(key)?.size ?? 0,
  HGET: (key, field) => store.get(key)?.get(field) ?? false,
  HMGET: (key, ...fields) => fields.map((field) => store.get(key)?.get(field) ?? false),
  HGETALL: (key) => [...(store.get(key) ?? [])].flat(),
  HSET: (key, ...pairs) => {
    if (!store.has(key)) store.set(key, new Map());
    for (let i = 0; i < pairs.length; i += 2) store.get(key).set(pairs[i], String(pairs[i + 1]));
    return 1;
  },
  HDEL: (key, field) => { const had = store.get(key)?.delete(field); if (!store.get(key)?.size) store.delete(key); return had ? 1 : 0; },
  EVAL: (script, keys, key, ...args) => { assert.equal(keys, 1); lua.global.set('KEYS', [key]); lua.global.set('ARGV', args.map(String)); return lua.doStringSync(`unpack = table.unpack ${script}`); },
};
const call = (name, ...args) => commands[name.toUpperCase()](...args);
lua.global.set('redis', { call });
globalThis.fetch = async (url, { body }) => (down ? down() : Response.json({ result: call(...JSON.parse(body)) }));
Object.assign(process.env, { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'x', UPSTASH_REDIS_REST_URL: '', UPSTASH_REDIS_REST_TOKEN: '' });
const { GET, POST, PATCH, DELETE } = await import('../../api/room.js');

const send = (handler, body) => handler(new Request('https://x.test/api/room', { method: 'POST', body: JSON.stringify(body) }));
const look = async (code) => (await (await GET(new Request(`https://x.test/api/room?code=${code}`))).json()).members ?? [];

test('only the person who made a room can remove people from it', async () => {
  const [ana, bo, cy] = demoRoom();
  const host = await (await send(POST, { member: ana })).json(), { code } = host;
  const guest = await (await send(POST, { code, member: { ...bo, host: true } })).json();
  const other = await (await send(POST, { code, member: cy })).json();
  assert.deepEqual((await look(code)).filter((m) => m.host).map((m) => m.id), [host.publicId]);

  assert.equal((await send(DELETE, { code, memberId: guest.memberId, id: other.publicId })).status, 403);
  assert.equal((await send(DELETE, { code, memberId: host.publicId, id: other.publicId })).status, 400);
  assert.equal((await look(code)).length, 3);

  // Updating a card keeps the host the host, and one card per person.
  await send(POST, { code, memberId: host.memberId, member: ana });
  assert.equal((await send(DELETE, { code, memberId: host.memberId, id: guest.publicId })).status, 200);
  assert.deepEqual((await look(code)).map((m) => m.id).sort(), [host.publicId, other.publicId].sort());

  // The host can't empty the room by accident.
  await send(DELETE, { code, memberId: host.memberId, id: host.publicId });
  assert.equal((await look(code)).length, 2);
});

test('two devices with the same id are one person in a room', async () => {
  const [ana, bo] = demoRoom(), who = newMemberId();
  const { code, publicId } = await (await send(POST, { memberId: who, member: ana })).json();
  await send(POST, { code, member: bo });
  await send(POST, { code, memberId: who, member: ana });
  assert.equal(publicId, await publicIdOf(who));
  assert.equal((await look(code)).filter((m) => m.id === publicId && m.host).length, 1);
  assert.equal((await look(code)).length, 2);
});

test('the host can lock, name and close the room, and nobody else can', async () => {
  const [ana, bo, cy] = demoRoom(), lock = (code, memberId, locked) => send(PATCH, { code, memberId, locked });
  const host = await (await send(POST, { member: ana })).json(), { code } = host;
  const guest = await (await send(POST, { code, member: bo })).json();

  assert.equal((await lock(code, guest.memberId, true)).status, 403);
  assert.equal((await lock(code, host.memberId, 'yes')).status, 400);
  assert.equal((await lock(code, host.memberId, true)).status, 200);
  assert.equal((await send(POST, { code, member: cy })).status, 403);
  // People already inside can still update their card, and the lock isn't a person.
  assert.equal((await send(POST, { code, memberId: guest.memberId, member: bo })).status, 200);
  assert.equal((await look(code)).length, 2);
  // Someone who was removed stays out until it's open again.
  await send(DELETE, { code, memberId: host.memberId, id: guest.publicId });
  assert.equal((await send(POST, { code, memberId: guest.memberId, member: bo })).status, 403);
  await lock(code, host.memberId, false);
  assert.equal((await send(POST, { code, memberId: guest.memberId, member: bo })).status, 200);

  const name = async () => (await (await GET(new Request(`https://x.test/api/room?code=${code}`))).json()).name;
  assert.equal((await send(PATCH, { code, memberId: guest.memberId, name: 'mine' })).status, 403);
  await send(PATCH, { code, memberId: host.memberId, name: '  hostel\n wifi thieves ' + 'x'.repeat(60) });
  assert.equal(await name(), ('hostel wifi thieves ' + 'x'.repeat(60)).slice(0, 28));
  assert.equal((await look(code)).length, 2);
  await send(PATCH, { code, memberId: host.memberId, name: ' ' });
  assert.equal(await name(), undefined);
  await send(PATCH, { code, memberId: host.memberId, name: 'again' });

  await lock(code, host.memberId, true);
  assert.equal((await send(DELETE, { code, memberId: guest.memberId, all: true })).status, 403);
  assert.equal((await send(DELETE, { code, memberId: host.memberId, all: true })).status, 200);
  assert.equal([...store.keys()].filter((key) => key.includes(code)).length, 0);
  assert.equal((await send(POST, { code, member: cy })).status, 404);
});

test('a new name and face reach my rooms, and nothing else there changes', async () => {
  const [ana, bo] = demoRoom(), face = { name: 'Ana B', avatar: 'wolf' }, posts = [];
  const host = await (await send(POST, { member: ana })).json();
  const guest = await (await send(POST, { member: bo })).json(), mine = await (await send(POST, { code: guest.code, member: ana })).json();
  const out = await (await send(POST, { member: bo })).json(), before = await look(host.code);
  const rooms = { [host.code]: host, [guest.code]: mine, [out.code]: mine, GONE22: mine, DOWN22: mine };
  const ask = async (url, init) => {
    if (url.includes('DOWN22')) throw new TypeError('offline');
    if (init.method === 'POST') posts.push(JSON.parse(init.body));
    return (init.method === 'POST' ? POST : GET)(new Request('https://x.test' + url, init));
  };
  assert.deepEqual(await renameInRooms(rooms, face, ask), ['DOWN22']);
  const still = ({ joinedAt: _, ...card }) => card;
  assert.deepEqual((await look(host.code)).map(still), before.map((card) => still({ ...card, ...face })));
  assert.deepEqual((await look(guest.code)).map((m) => m.name).sort(), [bo.name, 'Ana B'].sort());
  // Never put back into a room we're not in, and nothing but the card is sent.
  assert.deepEqual((await look(out.code)).map((m) => m.id), [out.publicId]);
  assert.deepEqual(posts.map((post) => post.code).sort(), [host.code, guest.code].sort());
  assert.ok(posts.every(({ member }) => !('id' in member || 'joinedAt' in member || 'host' in member)));
});

test('a store that fails is never taken for a room that is gone', async (t) => {
  const [ana, bo] = demoRoom(), logged = t.mock.method(console, 'error', () => {});
  const host = await (await send(POST, { member: ana })).json(), { code, memberId } = host;
  down = () => Response.json({ error: 'ERR max requests limit exceeded' }, { status: 400 });
  try {
    const all = [GET(new Request(`https://x.test/api/room?code=${code}`)), send(POST, { member: bo }), send(POST, { code, member: bo }), send(PATCH, { code, memberId, locked: true }), send(DELETE, { code, memberId, all: true })];
    for (const response of await Promise.all(all)) {
      assert.equal(response.status, 503);
      assert.ok((await response.json()).error);
    }
    assert.deepEqual(await renameInRooms({ [code]: host }, { name: 'Ana B', avatar: 'wolf' }, (url, init) => (init.method === 'POST' ? POST : GET)(new Request('https://x.test' + url, init))), [code]);
  } finally { down = null; }
  // Nobody's card or key ends up in the logs.
  const said = JSON.stringify(logged.mock.calls.map((one) => one.arguments));
  assert.match(said, /max requests limit/);
  assert.ok(![bo.name, bo.apps[0].name, memberId, host.publicId].some((secret) => said.includes(secret)));
  assert.equal((await look(code)).length, 1);
});

test('nobody can bring a closed room back', async () => {
  const [ana, bo, cy] = demoRoom();
  const { code, memberId } = await (await send(POST, { member: ana })).json(), guest = await (await send(POST, { code, member: bo })).json();
  const all = await Promise.all([send(DELETE, { code, memberId, all: true }), send(POST, { code, member: cy }), send(POST, { code, memberId: guest.memberId, member: bo }), send(PATCH, { code, memberId, name: 'late' })]);
  assert.equal(all[0].status, 200);
  assert.equal((await send(POST, { code, memberId, member: ana })).status, 404);
  assert.equal((await send(PATCH, { code, memberId, locked: true })).status, 403);
  assert.equal(store.has(`room:${code}`), false);
});

test('a room holds as many as it says, however they arrive', async () => {
  const [ana, bo] = demoRoom();
  const { code, memberId, publicId } = await (await send(POST, { member: ana })).json();
  await send(PATCH, { code, memberId, name: '123' });
  const answers = await Promise.all(Array.from({ length: MAX_MEMBERS + 4 }, () => send(POST, { code, member: bo })));
  assert.deepEqual([200, 409].map((status) => answers.filter((one) => one.status === status).length), [MAX_MEMBERS - 1, 5]);
  assert.equal((await look(code)).length, MAX_MEMBERS);
  // Full or not, your own card can change, and a name made of digits stays a name.
  assert.equal((await send(POST, { code, memberId, member: { ...ana, name: 'Ana B' } })).status, 200);
  const response = await GET(new Request(`https://x.test/api/room?code=${code}`)), room = await response.json();
  // A kept copy would show somebody who has just joined the room from before they did.
  assert.deepEqual([response.headers.get('cache-control'), response.headers.get('vercel-cdn-cache-control')], ['no-store', null]);
  assert.equal(room.name, '123');
  assert.equal(room.members.find((m) => m.id === publicId).name, 'Ana B');
});

test('what a client sends can neither make a host nor touch the room itself', async () => {
  const [ana, bo] = demoRoom(), early = '2001-01-01T00:00:00.000Z';
  const { code, memberId, publicId } = await (await send(POST, { member: ana })).json();
  const guest = await (await send(POST, { code, member: { ...bo, id: publicId, host: true, joinedAt: early } })).json();
  await send(PATCH, { code, memberId, name: 'us' });
  await send(PATCH, { code, memberId, locked: true });
  for (const id of ['host', 'locked', 'name', publicId, null]) assert.equal((await send(DELETE, { code, memberId, id })).status, 200);
  const { members, locked, name } = await (await GET(new Request(`https://x.test/api/room?code=${code}`))).json();
  assert.deepEqual([locked, name], [true, 'us']);
  assert.deepEqual(members.map((m) => [m.id, Boolean(m.host)]).sort(), [[publicId, true], [guest.publicId, false]].sort());
  assert.ok(members.every((m) => m.joinedAt > early));
  assert.ok(![...store.get(`room:${code}`)].flat().some((text) => text.includes(memberId) || text.includes(guest.memberId)));
});
