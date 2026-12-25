import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameWrap, stageOf } from './stage.js';

test('what comes first on the page', () => {
  assert.equal(stageOf('0', null), 'play');
  assert.equal(stageOf('0', '1'), 'play');
  assert.equal(stageOf('1', null), 'keepsake');
  assert.equal(stageOf(null, null), 'keepsake', 'a wrap from before this was kept');
  assert.equal(stageOf('1', '1'), 'friends');
});
test('the same numbers sent twice do not lock the page again', () => {
  const day = (to) => ({ year: { to } });
  assert.equal(sameWrap(day('2026-12-25'), 'abc', day('2026-12-25'), 'abc'), true);
  assert.equal(sameWrap(day('2026-12-24'), 'abc', day('2026-12-25'), 'abc'), false);
  assert.equal(sameWrap(day('2026-12-25'), 'abc', day('2026-12-25'), 'xyz'), false);
  assert.equal(sameWrap(day('2026-12-25'), 'abc', day('2026-12-25'), undefined), false);
  assert.equal(sameWrap({}, 'abc', {}, 'abc'), false);
  assert.equal(sameWrap(null, 'abc', day('2026-12-25'), 'abc'), false);
});
