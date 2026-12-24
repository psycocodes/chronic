import { strict as assert } from 'node:assert';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { demoRoom } from './demo.js';
import { newMemberId, publicIdOf } from './sanitize.js';

// The blob store, in memory.
globalThis.blobs = new Map();
const fake = `const all = globalThis.blobs;
export const put = async (path, text) => { all.set(path, text); };
export const del = async (paths) => { [paths].flat().forEach((path) => all.delete(path)); };
export const list = async ({ prefix }) => ({ blobs: [...all.keys()].filter((path) => path.startsWith(prefix)).map((pathname) => ({ pathname, uploadedAt: new Date() })) });
export const get = async (path) => ({ statusCode: 200, stream: new Response(all.get(path)).body });`;
registerHooks({ resolve: (name, context, next) => (name === '@vercel/blob' ? { url: `data:text/javascript,${encodeURIComponent(fake)}`, shortCircuit: true } : next(name, context)) });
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
  assert.equal([...globalThis.blobs.keys()].filter((path) => path.includes(code)).length, 0);
  assert.equal((await send(POST, { code, member: cy })).status, 404);
});
