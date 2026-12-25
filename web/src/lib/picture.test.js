import test from 'node:test';
import assert from 'node:assert/strict';
import { arrive } from './picture.js';

const answers = (t, ...list) => {
  const real = globalThis.fetch; let asked = 0;
  globalThis.fetch = async () => { const next = list[Math.min(asked++, list.length - 1)]; if (next instanceof Error) throw next; return next(); };
  t.mock.method(globalThis, 'setTimeout', (go) => { queueMicrotask(go); });
  t.after(() => { globalThis.fetch = real; });
  return () => asked;
};
const ok = () => new Response('x'), gone = () => new Response('', { status: 404 }), lost = new TypeError('Failed to fetch');
const cut = () => new Response(new ReadableStream({ start: (stream) => stream.error(new TypeError('cut off')) }));

test('a bad connection is waited out', async (t) => {
  const asked = answers(t, ...Array(20).fill(lost), cut, ok);
  await arrive('/a.webp');
  assert.equal(asked(), 22);
});

test('a file that is not there is an error, but one bad answer is not', async (t) => {
  answers(t, gone, ok);
  await arrive('/a.webp');
  const asked = answers(t, gone);
  await assert.rejects(arrive('/b.webp'), /404/);
  assert.equal(asked(), 3);
});

test('a download that stands still is started again', async (t) => {
  const asked = answers(t, ok), after = globalThis.fetch; let first = true;
  globalThis.fetch = (src, { signal }) => { if (!first) return after(src); first = false; return new Promise((_, fail) => signal.addEventListener('abort', () => fail(signal.reason))); };
  await arrive('/a.webp');
  assert.equal(asked(), 1);
});
