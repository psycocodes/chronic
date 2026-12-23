import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS, arranged, artFor, pieceAt } from './keepsake-boards.js';
import { existsSync } from 'node:fs';

const layers = [{ id: 'a', x: 100, y: 100, r: 0, s: 1, w: 200, h: 100, z: 0 }, { id: 'b', x: 120, y: 100, r: 90, s: 2, w: 100, h: 20, z: 1 }];

test('a person’s changes win over the usual layout, and taken-off pieces stay off', () => {
  assert.deepEqual(arranged(layers, { a: { z: 5, x: 7 } }).map(({ id, x }) => [id, x]), [['b', 120], ['a', 7]]);
  assert.deepEqual(arranged(layers, { a: { gone: true } }).map(({ id }) => id), ['b']);
});

test('the top piece under a finger is picked, turned and resized as drawn', () => {
  assert.equal(pieceAt(layers, 120, 190).id, 'b'); // Turned upright and twice as long, so it reaches down here.
  assert.equal(pieceAt(layers, 15, 100).id, 'a');
  assert.equal(pieceAt(layers, 600, 600), undefined);
});

test('every sticker and background has its picture', () => {
  for (const name of [...artFor(), ...Object.values(STICKERS).flat()]) assert.ok(existsSync(new URL(`../../public/assets/keepsake/kit/${name}.webp`, import.meta.url)), name);
});
