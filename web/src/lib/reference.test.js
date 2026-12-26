import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { memberOf, referenceDeck, categorySplit } from './reference-deck.js';
import { TYPES, catKey, typeByApps, typeOf } from './cats.js';
import { normalize, redact } from './payload.js';
import { NOTES, noteFor } from './hand.js';
import { COUNT, TEXTS, finaleCard } from './finale.js';
import { sanitizeMember } from './sanitize.js';
import { PHONE_PRESETS, PHONE_PRESET_META } from './phone-presets.js';

test('a phone that only sends app times still gets honest cards', () => {
  const cards = referenceDeck(normalize({ src: 'ios', days: 7, apps: [{ n: 'Safari', s: 7 * 10860 }] }));
  const ids = cards.map((card) => card.id);
  assert.equal(cards[0].data.total, 7 * 10860);
  for (const missing of [2, 5, 6, 9, 11, 12, 13, 14]) assert.ok(!ids.includes(missing), `card ${missing} has no data behind it`);
  assert.equal(ids.at(-1), 15);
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

test('private apps lose their names in cards and never reach a room', () => {
  const p = normalize({
    src: 'android', days: 7, apps: [{ n: 'Hinge', s: 60000 }, { n: 'WhatsApp', s: 9000 }],
    topDataApp: { name: 'Hinge', mb: 200 }, oldestApp: { name: 'Hinge', date: '2024-05-22' },
  });
  const masked = redact(p);
  assert.equal(masked.topDataApp.name, 'a dating app');
  assert.equal(masked.oldestApp.name, 'a dating app');
  assert.ok(!JSON.stringify(referenceDeck(masked)).includes('Hinge'));
  const room = sanitizeMember(masked);
  assert.equal(room.oldestApp, undefined);
  assert.equal(room.topDataApp, undefined);
  assert.ok(!room.apps.some((app) => app.name === 'Hinge' || 'secs' in app));
  p.apps[0].mode = 'hide';
  assert.ok(!referenceDeck(redact(p)).some(({ id }) => id === 8 || id === 10));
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
  assert.match(meCats.data.period, /Mar 17, 2026/);
  const meNet = meCards.find((c) => c.id === 6);
  assert.equal(meNet.data.period, 'Dec 14, 2025 – Dec 14, 2026');

  const friend = normalize(PHONE_PRESETS.nothing_a069p, "Friend's Nothing A069P");
  assert.equal(friend.year.to, '2026-12-13');
  assert.equal(friend.year.days, 303);
  // A room gets the year's average, but not from a phone that kept much less than a year.
  assert.equal(sanitizeMember(memberOf(friend)).yearDaily, friend.year.dailySecs);
  assert.equal(memberOf({ ...friend, year: { ...friend.year, days: 90 } }).yearDaily, undefined);

  const iqooCards = referenceDeck(redact(normalize(PHONE_PRESETS.iqoo_i2302, 'iQOO I2302')));
  const iqoo = iqooCards.map((c) => c.id);
  for (const missingId of [6, 7, 8, 9, 10, 12]) {
    assert.ok(!iqoo.includes(missingId), `iQOO should omit card ${missingId}`);
  }
  assert.equal(iqooCards.find((c) => c.id === 2).label, 'Peak date');
});

test('night people get told apart', () => {
  const night = { night: .4, late: .1 };
  assert.equal(typeOf({ night: .1, late: 0 }), 'Pacer');
  assert.equal(typeOf({ night: null, late: 0, checks: 30 }), 'Checker');
  assert.equal(typeOf({ ...night, late: .3, top: 'video' }), '3 AM Regular');
  assert.equal(typeOf({ ...night, top: 'video', checks: 60 }), 'Light Sleeper');
  assert.equal(typeOf({ ...night, top: 'messaging' }), 'Night Texter');
  assert.equal(typeOf({ ...night, top: 'maps' }), 'Night Owl');
  for (const type of Object.keys(TYPES)) assert.ok(NOTES['type-' + catKey(type)]);
});

test('phones that only share app times get a type from their apps', () => {
  const daily = 5 * 3600;
  assert.equal(typeByApps({ daily: 3600, top: 'social' }), 'Pacer');
  assert.equal(typeByApps({ daily, top: 'shortvid' }), 'Deep Scroller');
  assert.equal(typeByApps({ daily, top: 'messaging' }), 'Group Chat MVP');
  assert.equal(typeByApps({ daily, top: 'games', lead: .5 }), 'Main Character');
  assert.equal(typeByApps({ daily, top: 'games', lead: .2 }), 'Checker');
  const type = (raw) => referenceDeck(normalize(raw)).at(-1).data.type;
  const apps = [{ n: 'WhatsApp', s: 7 * 3 * 3600 }, { n: 'Instagram', s: 7 * 3600 }];
  assert.equal(type({ src: 'ios', days: 7, apps }), 'Group Chat MVP');
  assert.equal(type({ src: 'android', days: 7, apps, unlocks: 7 * 60 }), 'Checker');
});

test('the closing slide fits in its seven seconds and has its handwriting', () => {
  const card = finaleCard('Night Owl');
  assert.ok(NOTES[noteFor(card).id]);
  assert.ok(TEXTS.every(({ at }) => at < COUNT));
  assert.ok(COUNT + 3000 <= 7000);
});

test('a wrap from the first Android app is recognised by what it leaves out', () => {
  const first = { src: 'android', days: 7, daily: Array(7).fill(3600), hourly: Array(24).fill(1000), unlocks: 70, notifs: 70, apps: [{ n: 'YouTube', s: 9000, c: 2 }] };
  assert.equal(normalize(first).sharesTotal, undefined);
  assert.equal(normalize({ ...first, shares: 0 }).sharesTotal, 0);
});
