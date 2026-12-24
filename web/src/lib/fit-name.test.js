import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { short } from './fit-name.js';

test('long app names are cut to fit and end in an ellipsis', () => {
  assert.equal(short('YouTube Music', 13), 'YouTube Music');
  assert.equal(short('YouTube Music', 9), 'YouTube…');
  assert.equal(short('Donaudampfschifffahrt', 8), 'Donauda…');
  assert.equal(short('👩‍🚀👩‍🚀', 60), '👩‍🚀👩‍🚀');
  assert.equal(short(undefined, 5), '');
  assert.ok([...short('x'.repeat(60), 22)].length === 22);
});
