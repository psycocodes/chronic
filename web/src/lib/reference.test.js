import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { referenceDeck, categorySplit } from './reference-deck.js';
import { recapCsv, recapManual } from './reference-import.js';
import { normalize, redact } from './payload.js';
import { sanitizeMember } from './sanitize.js';
import { PHONE_PRESETS, PHONE_PRESET_META } from './phone-presets.js';

test('a sparse manual import yields only the recorded window and its type', () => {
  const raw = recapManual(new URLSearchParams({ days: '7', hours: '3', minutes: '1', basis: 'daily' }));
  const cards = referenceDeck(normalize(raw));
  assert.deepEqual(cards.map((card) => card.id), [1, 15]);
  assert.equal(cards[0].data.total, 7 * (3 * 3600 + 60));
  assert.equal(cards[0].data.period, '7-day window');
  assert.equal(cards[0].data.approximate, false);
});

test('Android monthly buckets pick a page without a peak-day star', () => {
  const p = normalize({
    src: 'android', days: 7, daily: Array(7).fill(3600), apps: [],
    year: { from: '2026-03-17', to: '2026-12-08', days: 266, s: 270 * 3600, months: [
      { from: '2026-10-01', to: '2026-11-01', s: 41 * 3600 },
      { from: '2026-11-01', to: '2026-12-01', s: 28 * 3600 },
    ] },
  });
  const [total, peak] = referenceDeck(p);
  assert.equal(total.data.total, 270 * 3600);
  assert.equal(total.data.approximate, true);
  assert.equal(peak.data.month, 10);
  assert.equal(peak.data.peakDay, null);
});

test('CSV keeps additive totals, derives a real peak date, and leaves missing hours absent', () => {
  const csv = [
    'date,app,minutes,unlocks,notifications,cellular_mb,wifi_mb,download_mb,upload_mb,hour,short_checks,shares,installed_on',
    '2026-08-30,Hinge,600,2,2,200,0,300,20,1,3,0,2024-05-22',
    '2026-08-31,WhatsApp,60,5,3,10,1,0,0,2,0,0,2025-05-15',
    '2026-09-01,"Video, Inc.",500,0,0,0,0,0,0,,0,4,',
  ].join('\r\n');
  const p = normalize(recapCsv(csv));
  assert.equal(p.peakDate, '2026-08-30');
  assert.equal(p.unlocksTotal, 7);
  assert.equal(p.notifsTotal, 5);
  assert.equal(p.sharesTotal, 4);
  assert.equal(p.hourly, undefined);
  assert.equal(p.topDataApp.name, 'Hinge');
  assert.equal(p.oldestApp.name, 'Hinge');
  assert.equal(p.apps[1].name, 'Video, Inc.');
  const masked = redact(p);
  assert.equal(masked.topDataApp.name, 'a dating app');
  assert.equal(masked.oldestApp.name, 'a dating app');
  const room = sanitizeMember(masked);
  assert.equal(room.oldestApp, undefined);
  assert.equal(room.topDataApp, undefined);
  assert.equal(room.totalSecs, undefined);
  assert.ok(!room.apps.some((app) => app.name === 'Hinge' || 'secs' in app));
  p.apps[0].mode = 'hide';
  assert.ok(!referenceDeck(redact(p)).some(({ id }) => id === 8 || id === 10));
  assert.throws(() => recapCsv('date,app,minutes\n2026-02-30,App,10'), /Check date/);
  assert.throws(() => recapCsv('date,app,minutes\n2026-02-01,App,10\n2026-02-03,App,10'), /consecutive dates/);
});

test('category art includes the full distribution in its five available positions', () => {
  const split = categorySplit({ messaging: 43, social: 22, video: 19, maps: 6, other: 4, tools: 4, productivity: 2 });
  assert.deepEqual(split.map((row) => row.percent), [43, 22, 19, 10, 6]);
  assert.equal(split.find((row) => row.label === 'Other').percent, 10);
});

test('all four recorded phone presets build honest decks without fabricated fields', () => {
  const ids = Object.keys(PHONE_PRESETS);
  assert.deepEqual(ids, ['nothing_a069', 'nothing_a069p', 'iqoo_i2302', 'redmi_2602']);
  for (const id of ids) {
    assert.ok(PHONE_PRESET_META[id]?.note);
    const p = normalize(PHONE_PRESETS[id], PHONE_PRESET_META[id].label);
    const cards = referenceDeck(redact(p));
    assert.ok(cards.length >= 2);
    for (const card of cards) assert.ok(card.note?.length > 0, `${id} card ${card.id} missing note`);
  }
  const meCards = referenceDeck(redact(normalize(PHONE_PRESETS.nothing_a069, 'Your Nothing A069')));
  const mePeak = meCards.find((c) => c.id === 2);
  assert.equal(mePeak.label, 'Peak month');
  assert.equal(mePeak.data.peakDay, null);
  assert.equal(mePeak.data.month, 11);
  const meCats = meCards.find((c) => c.id === 4);
  assert.match(meCats.data.period, /Mar 17, 2026.*top 15 apps/);
  const meNet = meCards.find((c) => c.id === 6);
  assert.equal(meNet.data.period, 'Dec 14, 2025 – Dec 14, 2026');

  const friend = normalize(PHONE_PRESETS.nothing_a069p, "Friend's Nothing A069P");
  assert.equal(friend.year.to, '2026-12-13');
  assert.equal(friend.year.days, 303);

  const iqooCards = referenceDeck(redact(normalize(PHONE_PRESETS.iqoo_i2302, 'iQOO I2302')));
  const iqoo = iqooCards.map((c) => c.id);
  for (const missingId of [6, 7, 8, 9, 10, 12]) {
    assert.ok(!iqoo.includes(missingId), `iQOO should omit card ${missingId}`);
  }
  assert.equal(iqooCards.find((c) => c.id === 2).label, 'Peak date');
});
