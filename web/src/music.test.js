import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BANDS, BARS, TUNE, notesAt } from './music.js';

test('every band plays full bars, in key', () => {
  const scale = new Set([0, 2, 4, 5, 7, 9, 11]);
  for (const [name, band] of Object.entries(BANDS)) {
    for (const [part, line] of Object.entries(band)) if (typeof line === 'string' && part !== 'lead') assert.equal(line.length, 16, `${name} ${part}`);
    for (let step = 0; step < 256; step++) for (const [player, note] of notesAt(band, step)) {
      if (note) assert.ok(scale.has(note % 12), `${name} ${player} plays ${note}`);
      assert.ok(Number.isFinite(note));
    }
  }
});

test('the melody opens each bar on a note of its chord', () => {
  TUNE.forEach(([[at, note]], bar) => {
    assert.equal(at, 0);
    assert.ok([BARS[bar][0], ...BARS[bar][1]].some((tone) => (note - tone) % 12 === 0), `bar ${bar + 1}`);
  });
});

test('shy players rest the first time round', () => {
  const lead = (from) => Array.from({ length: 128 }, (_, i) => notesAt(BANDS.den, from + i)).flat().some(([player]) => player === 'flute');
  assert.equal(lead(0), false);
  assert.equal(lead(128), true);
});
