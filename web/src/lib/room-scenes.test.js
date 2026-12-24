import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { short } from './fit-name.js';
import { blendAt, sides } from './room-blend.js';
import { cakePieces } from './room-cake.js';

test('names are cut by whole characters, trimmed, with an ellipsis', () => {
  assert.equal(short(' Zoya ', 8), 'Zoya');
  assert.equal(short('Supercalifragilistic', 5), 'Super…');
  assert.equal(short('Duo the owl', 4), 'Duo…');
  assert.equal(short('🍓🍓🍓', 2), '🍓🍓…');
  assert.equal(short(undefined, 4), '');
});

test('the cake is always a whole cake, and even one percent gets a slice', () => {
  for (const shares of [[1], [.5, .5], [.74, .26], [.99, .01]]) {
    const pieces = cakePieces(shares);
    assert.equal(pieces.length, shares.length);
    assert.ok(Math.abs(pieces.reduce((sum, piece) => sum + piece.arc, 0) - Math.PI * 2) < 1e-9);
    assert.ok(pieces.every((piece) => piece.arc > .2));
  }
});

test('the blend starts empty and ends poured and mixed, inside the glass', () => {
  assert.equal(blendAt(0).filled, 0);
  assert.deepEqual([blendAt(Infinity).filled, blendAt(Infinity).stop, blendAt(Infinity).mixed], [1, 1, 1]);
  for (let y = 740; y <= 1600; y += 10) { const [left, right] = sides(y); assert.ok(left >= 171 && right <= 909 && right > left); }
});
