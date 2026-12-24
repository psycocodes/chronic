import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAT_KEYS, EVERY_CAT, poseOf } from './cat-moves.js';
import { TYPES, catKey } from './cats.js';

test('every type has a cat whose moves only name parts it has, with sane numbers', () => {
  assert.deepEqual([...CAT_KEYS].sort(), Object.keys(TYPES).map(catKey).sort());
  for (const key of CAT_KEYS) {
    const { parts } = JSON.parse(readFileSync(new URL(`../../public/assets/room/cats/${key}.json`, import.meta.url)));
    const names = parts.map((p) => p.name);
    parts.forEach((p, i) => assert.ok(!p.parent || names.indexOf(p.parent) < i, `${key}: ${p.name} comes before its parent`));
    for (let t = -1; t < 12; t += .037) for (const [name, move] of Object.entries(poseOf(key, t))) {
      assert.ok(name === 'all' || EVERY_CAT.includes(name) || names.includes(name), `${key} has no ${name}`);
      assert.ok(move.every((v) => Number.isFinite(v)), `${key} ${name} at ${t}`);
    }
  }
});

test('every cat has two ears that move, and eyes that are open in its picture', () => {
  for (const key of CAT_KEYS) {
    assert.notDeepEqual(poseOf(key, .78)['ear-left'], poseOf(key, 1)['ear-left'], key);
    assert.equal(poseOf(key, 0).lid0[6], 0);
  }
});
