import { getCache } from '@vercel/functions';
import { PAIR_ID_RE } from '../src/lib/pair.js';

// A short-lived mailbox between a phone and the computer whose QR code it scanned. It holds sealed bytes it can't open.
const TTL = 30 * 60;
const MAX_BYTES = 64_000;
const cache = () => getCache({ namespace: 'chronic-pair' });
const reply = (status, body = null) => new Response(body, { status, headers: { 'cache-control': 'no-store', 'content-type': 'application/octet-stream' } });
const idOf = (request) => {
  const id = new URL(request.url).searchParams.get('id');
  return PAIR_ID_RE.test(id || '') ? id : null;
};

export async function GET(request) {
  const id = idOf(request);
  if (!id) return reply(400);
  const sealed = await cache().get(id);
  return sealed ? reply(200, Buffer.from(sealed, 'base64')) : reply(204);
}

export async function POST(request) {
  const id = idOf(request);
  if (!id) return reply(400);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length) return reply(400);
  if (bytes.length > MAX_BYTES) return reply(413);
  const sealed = bytes.toString('base64');
  await cache().set(id, sealed, { ttl: TTL, name: 'pair' });
  // The cache swallows its own write errors, so read it back before telling the phone it worked.
  return reply((await cache().get(id)) === sealed ? 204 : 503);
}

export async function DELETE(request) {
  const id = idOf(request);
  if (!id) return reply(400);
  await cache().delete(id);
  return reply(204);
}
