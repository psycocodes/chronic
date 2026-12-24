import assert from 'node:assert/strict';
import test from 'node:test';
import { stamped, unstamped } from '../../asset-version.js';

test('picture addresses carry the stamp, and the stamp comes off again', () => {
  assert.equal(stamped('a("/assets/x.webp",`/assets/${n}.png`,\'/assets/y\') url(/assets/z.ttf)', 'ab12'), 'a("/v-ab12/assets/x.webp",`/v-ab12/assets/${n}.png`,\'/v-ab12/assets/y\') url(/v-ab12/assets/z.ttf)');
  assert.equal(stamped('`motion/09/assets/top.webp`', 'ab12'), '`motion/09/assets/top.webp`');
  assert.equal(unstamped('/v-ab12/assets/x.webp?a'), '/assets/x.webp?a');
  assert.equal(unstamped('/r/v-ab12'), '/r/v-ab12');
});
