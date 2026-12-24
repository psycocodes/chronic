import test from 'node:test';
import assert from 'node:assert/strict';
import { short } from './fit-name.js';

test('long names are cut with an ellipsis and short ones are left alone', () => {
  assert.equal(short('YouTube Music', 13), 'YouTube Music');
  assert.equal(short('YouTube Music', 9), 'YouTube…');
  assert.equal([...short('x'.repeat(60), 18)].length, 18);
  assert.equal(short('🐟🐟🐟🐟', 3), '🐟🐟…');
  assert.equal(short(undefined, 5), '');
});
