import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DELETE, GET, POST } from '../../api/pair.js';
import { sampleProfile } from './demo.js';
import { ROOM_RE } from './sanitize.js';
import { fromTyped, isPairCode, newPairCode, newTypedCode, seal, unseal } from './pair.js';

const ask = (id, init) => new Request(`https://x.test/api/pair?id=${id}`, init);

test('a wrap survives the trip through the mailbox and is gone after pickup', async () => {
  const code = newPairCode();
  assert.ok(isPairCode(code));
  const [id, key] = code.split('.');
  assert.equal((await GET(ask(id))).status, 204);

  const sealed = Buffer.from(await (await seal(code, sampleProfile)).arrayBuffer());
  assert.ok(!sealed.includes(sampleProfile.apps[0].name) && !sealed.includes(key));
  assert.equal((await POST(ask(id, { method: 'POST', body: sealed }))).status, 204);

  const got = await GET(ask(id));
  assert.equal(got.status, 200);
  const buffer = await got.arrayBuffer();
  assert.deepEqual(await unseal(code, buffer), JSON.parse(JSON.stringify(sampleProfile)));
  await assert.rejects(unseal(`${id}.${newPairCode().split('.')[1]}`, buffer));

  await DELETE(ask(id, { method: 'DELETE' }));
  assert.equal((await GET(ask(id))).status, 204);
});

test('six typed characters give both ends the same full code', async () => {
  const typed = newTypedCode();
  assert.match(typed, ROOM_RE);
  const code = await fromTyped(typed);
  assert.ok(isPairCode(code) && !code.includes(typed));
  assert.equal(await fromTyped(typed), code);
  assert.notEqual(await fromTyped('AAAAAA'), await fromTyped('AAAAAB'));
});

test('the mailbox refuses bad ids and oversized or empty bodies', async () => {
  const [id] = newPairCode().split('.');
  assert.equal((await GET(ask('../../x'))).status, 400);
  assert.equal((await POST(ask(id, { method: 'POST', body: '' }))).status, 400);
  assert.equal((await POST(ask(id, { method: 'POST', body: new Uint8Array(64_001) }))).status, 413);
});
