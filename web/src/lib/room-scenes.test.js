import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { blendAt, sides, water } from './room-blend.js';
import { cakePieces } from './room-cake.js';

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

test('ink poured into the water spreads downwards and stays in the glass', () => {
  const sea = water(), [w, h] = sea.size;
  for (let i = 0; i < 90; i++) sea.step(1);
  for (const ink of sea.ink()) {
    assert.ok(ink.every((n) => n >= 0 && n < 2));
    const rows = Array.from({ length: h }, (_, y) => ink.subarray(y * w, y * w + w).some((n) => n > .1));
    assert.ok(rows.lastIndexOf(true) > h * .2);
    assert.ok(ink.subarray((h - 1) * w).every((n) => n === 0));
  }
});
