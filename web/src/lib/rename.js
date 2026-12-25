import { sanitizeMember } from './sanitize.js';

/**
 * Puts a new name and face on the cards already in these rooms, `{ code: { memberId, publicId } }`. The numbers stay the ones the
 * rooms have. A room that is gone, or that we're no longer in, is left alone. Returns the codes that didn't work.
 */
export async function renameInRooms(rooms, { name, avatar }, ask = fetch) {
  const rename = async ([code, { memberId, publicId }]) => {
    // The extra word gets past the copy Vercel hands out for 20 seconds.
    const look = await ask(`/api/room?code=${code}&fresh=${Date.now()}`, { signal: AbortSignal.timeout(15e3) });
    if (look.status === 404) return true;
    if (!look.ok) return false;
    const mine = (await look.json()).members.find((m) => m.id === publicId);
    if (!mine) return true;
    const sent = await ask('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15e3),
      body: JSON.stringify({ code, memberId, member: sanitizeMember({ ...mine, name, avatar }) }) });
    // Closed, or taken out of a locked or full room, since we looked.
    return sent.ok || [403, 404, 409].includes(sent.status);
  };
  const all = Object.entries(rooms), done = await Promise.all(all.map((room) => rename(room).catch(() => false)));
  return all.filter((_, i) => !done[i]).map(([code]) => code);
}
