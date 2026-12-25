import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centred, onePerson } from './keepsake.js';
import { BOARDS, arranged, pieceAt, refit, step } from './keepsake-boards.js';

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

test('one layer up or down goes past the next piece it touches, and stops at the end', () => {
  const three = [...layers, { id: 'c', x: 900, y: 900, r: 0, s: 1, w: 50, h: 50, z: 2 }];
  assert.equal(step(three, three[0], true), 1.5);
  assert.equal(step(three, three[2], false), null);
});

test('changes keep their place when the page gets shorter, and come back the same', () => {
  const edits = { a: { x: 200, y: 960, r: 12, s: 1 }, b: { gone: true } }, short = refit(edits, 'story', 'square');
  assert.equal(short.a.y, 540); assert.equal(short.a.x, 200); assert.ok(short.a.s < 1); assert.deepEqual(short.b, { gone: true });
  const back = refit(short, 'square', 'story').a; assert.ok(Math.abs(back.y - 960) < 1e-6 && Math.abs(back.s - 1) < 1e-6);
});

test('a board’s own choices never share a name with the ones every board has', () => {
  for (const { name, options } of Object.values(BOARDS)) for (const key of ['look', 'tint', 'flash', 'dull', 'cat', 'lettering']) assert.ok(!(key in options), `${name}: ${key}`);
});

test('only one clear person is cut out: not a crowd, not someone far away', () => {
  const w = 20, h = 20, scene = (...boxes) => { const a = new Uint8ClampedArray(w * h); for (const [x, y, bw, bh] of boxes) for (let r = y; r < y + bh; r++) a.fill(255, r * w + x, r * w + x + bw); return a; };
  const alone = onePerson(scene([4, 4, 10, 16], [17, 0, 2, 2]), w, h);
  assert.equal(alone[10 * w + 8], 255); assert.equal(alone[17], 0); // The speck in the corner goes.
  assert.equal(onePerson(scene([0, 4, 6, 16], [8, 4, 6, 16], [15, 4, 5, 16]), w, h), null);
  assert.equal(onePerson(scene([9, 9, 3, 6]), w, h), null);
  assert.equal(onePerson(scene(), w, h), null);
});

test('a wide photo slides to the person in it', () => {
  const at = (x) => { const a = new Uint8Array(160 * 90); for (let y = 20; y < 90; y++) a.fill(255, y * 160 + x - 5, y * 160 + x + 5); return centred(a, 160, 90); };
  assert.ok(Math.abs(at(80) - .5) < .02);
  assert.ok(at(40) < .2 && at(120) > .8);
  assert.equal(centred(new Uint8Array(90 * 160), 90, 160), .5);
});
