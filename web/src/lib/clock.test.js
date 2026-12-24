import test from 'node:test';
import assert from 'node:assert/strict';
import { handAngles } from './clock.js';

test('the clock hands show the time', () => {
  assert.deepEqual(handAngles(new Date(2026, 0, 1, 15, 30, 0)), { hour: 105, minute: 180, second: 0 });
  assert.deepEqual(handAngles(new Date(2026, 0, 1, 0, 0, 0)), { hour: 0, minute: 0, second: 0 });
  assert.equal(handAngles(new Date(2026, 0, 1, 9, 59, 30)).minute, 357);
});
