import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAT_KEYS, poseOf, spin } from './cat-moves.js';
import { TYPES, catKey } from './cats.js';

test('every type has a cat whose moves only name parts it has, with sane numbers', () => {
  assert.deepEqual([...CAT_KEYS].sort(), Object.keys(TYPES).map(catKey).sort());
  for (const key of CAT_KEYS) {
    const { parts } = JSON.parse(readFileSync(new URL(`../../public/assets/room/cats/${key}.json`, import.meta.url)));
    const names = parts.map((p) => p.name);
    parts.forEach((p, i) => assert.ok(!p.parent || names.indexOf(p.parent) < i, `${key}: ${p.name} comes before its parent`));
    for (let t = 0; t < 12; t += .037) for (const [name, move] of Object.entries(poseOf(key, t))) {
      assert.ok(name === 'all' || names.includes(name), `${key} has no ${name}`);
      assert.ok(move.every((v) => Number.isFinite(v)), `${key} ${name} at ${t}`);
    }
  }
});

test('the spinning cat stands still first, spins fast, and ends facing us', () => {
  assert.equal(spin(.5).turn, 0);
  const speed = (spin(3).turn - spin(2.9).turn) / .1 / 2 / Math.PI;
  assert.ok(speed > 3 && speed < 3.8, `${speed} turns a second`);
  assert.ok(Math.abs(spin(5.1).turn / 2 / Math.PI - 13) < 1e-9);
});
