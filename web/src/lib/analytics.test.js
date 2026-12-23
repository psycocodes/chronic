import test from 'node:test';
import assert from 'node:assert/strict';
import { scrub } from './analytics.js';

test('analytics never sees stats or room codes', () => {
  const at = (url) => scrub({ type: 'pageview', url }).url;
  assert.equal(at('https://x.app/import#d=abc&room=ABC234'), 'https://x.app/import');
  assert.equal(at('https://x.app/connect/android?room=ABC234#me=abc'), 'https://x.app/connect/android');
  assert.equal(at('https://x.app/r/ABC234'), 'https://x.app/r/room');
  assert.equal(at('https://x.app/'), 'https://x.app/');
});
