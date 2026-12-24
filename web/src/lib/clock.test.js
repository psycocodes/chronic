import test from 'node:test';
import assert from 'node:assert/strict';
import { handAngles, handCells } from './clock.js';

test('the clock hands show the time', () => {
  assert.deepEqual(handAngles(new Date(2026, 0, 1, 15, 30, 0)), { hour: 105, minute: 180, second: 0 });
  assert.deepEqual(handAngles(new Date(2026, 0, 1, 0, 0, 0)), { hour: 0, minute: 0, second: 0 });
  assert.equal(handAngles(new Date(2026, 0, 1, 9, 59, 30)).minute, 357);
});

test('a pixel hand is a line of cells that ends where the hand points', () => {
  assert.equal(handCells(90, 2), 'M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1z');
  assert.match(handCells(180, 5), /M0 5h1v1h-1z$/);
  assert.match(handCells(315, 5), /M-4 -4h1v1h-1z$/);
});
