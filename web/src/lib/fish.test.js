import test from 'node:test';
import assert from 'node:assert/strict';
import { drawFish } from './fish.js';

test('a swimming fish is drawn in one piece, inside its picture', () => {
  const image = { width: 200, height: 120 };
  for (let beat = 0; beat < 6.3; beat += .4) {
    const strips = [];
    drawFish({ canvas: { width: 200, height: 144 }, clearRect() {}, drawImage: (...args) => strips.push(args) }, image, beat, 1);
    for (const [i, [, from, , , , x, , wide]] of strips.entries()) {
      assert.ok(from >= 0 && x > -4 && x + wide <= 201);
      if (i) assert.ok(x + wide >= strips[i - 1][5], 'no gap between strips');
    }
  }
});
