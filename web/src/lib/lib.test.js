import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHash, b64ToText, textToB64url, parseDuration, parseIosText, normalize, redact, rawFromHash } from './payload.js';
import { blend, group, looksSame } from './compare.js';
import { categorize } from './categories.js';
import { DEMO_ANDROID, DEMO_IOS_TEXT } from './demo.js';

test('hash parsing keeps + intact and base64 variants round-trip with unicode', () => {
  assert.equal(parseHash('#d=ab+c/=&room=XY').d, 'ab+c/=');
  const text = JSON.stringify({ n: 'Café ☕ 🎧' });
  const url = textToB64url(text);
  assert.equal(b64ToText(url), text);
  assert.equal(b64ToText(Buffer.from(text).toString('base64').replace(/(.{10})/g, '$1\n')), text);
});

test('durations from every format the Shortcut may emit', () => {
  assert.equal(parseDuration('5400'), 5400);
  assert.equal(parseDuration('1:30:00'), 5400);
  assert.equal(parseDuration('1h 30m'), 5400);
  assert.equal(parseDuration('1 hr, 30 min'), 5400);
  assert.equal(parseDuration('2 hours 3 minutes'), 7380);
  assert.equal(parseDuration('1h30m'), 5400);
  assert.equal(parseDuration('3,226.479 sec'), 3226);
  assert.equal(parseDuration('5,400'), 5400);
  assert.equal(parseDuration('1,23,456.7 sec'), 123457);
  assert.equal(parseDuration('91.999秒'), 92);
  assert.equal(parseDuration('1,5 h'), 5400);
  assert.ok(Number.isNaN(parseDuration('lol')));
});

test('ios durations keep their thousands, in English and in European number formats', () => {
  const secs = (text) => parseIosText(text).map((a) => a.s);
  assert.deepEqual(secs('Instagram::12,345.678 sec\nClock::91.999 sec'), [12346, 92]);
  assert.deepEqual(secs('Instagram::12.345,678 Sek.\nUhr::91,999 Sek.'), [12346, 92]);
  assert.deepEqual(secs('Instagram::12\u202f345,678 s\nHorloge::91,999 s'), [12346, 92]);
});

test('ios text parses and normalizes to per-day averages', () => {
  const apps = parseIosText(DEMO_IOS_TEXT);
  assert.equal(apps.length, 10);
  const p = normalize({ src: 'ios', days: 7, apps });
  assert.equal(p.apps[0].name, 'TikTok');
  assert.equal(p.apps[0].daily, 2 * 3600 + 40 * 60);
  assert.equal(p.apps[0].cat, 'shortvid');
  const r = rawFromHash('#ios=' + encodeURIComponent(DEMO_IOS_TEXT) + '&days=7&room=abc123');
  assert.equal(r.room, 'ABC123');
  assert.equal(r.raw.apps.length, 10);
});

test('android payload uses union daily time, categories and redaction', () => {
  const p = normalize(DEMO_ANDROID);
  assert.equal(p.dailySecs, Math.round(DEMO_ANDROID.daily.reduce((a, b) => a + b) / 7));
  assert.equal(categorize({ name: 'Firefox', pkg: 'org.mozilla.firefox' }), 'browser');
  const hinge = p.apps.find((a) => a.name === 'Hinge');
  assert.equal(hinge.mode, 'cat');
  const r = redact(p);
  assert.ok(!r.apps.some((a) => a.name === 'Hinge'));
  assert.ok(r.apps.some((a) => a.name === 'a dating app'));
  assert.equal(r.cats.dating, p.cats.dating);
  const lp = { ...p, longest: { name: 'Hinge', secs: 9000 } };
  assert.equal(redact(lp).longest.name, 'a dating app');
  lp.apps = lp.apps.map((a) => (a.name === 'Hinge' ? { ...a, mode: 'hide' } : a));
  assert.equal(redact(lp).longest, undefined);
});

test('year: buckets become per-day averages, months labelled, masked apps follow the 7-day choice', () => {
  const p = normalize(DEMO_ANDROID);
  assert.equal(p.year.days, 366);
  assert.equal(p.year.dailySecs, Math.round((2489 * 3600) / 366));
  assert.equal(p.year.months.length, 6);
  assert.equal(p.year.months[0].label, 'jun');
  assert.equal(p.year.unlocksPerDay, Math.round(33580 / 366));
  const r = redact(p);
  assert.ok(!r.year.top.some((t) => t.name === 'Hinge'));
  assert.ok(r.year.top.some((t) => t.name === 'a dating app'));
  p.apps = p.apps.map((a) => (a.name === 'Instagram' ? { ...a, mode: 'hide' } : a));
  assert.ok(!redact(p).year.top.some((t) => t.name === 'Instagram'));
});

test('blend: identical profiles score 100, disjoint ones score low; group ranks by daily avg', () => {
  const a = normalize(DEMO_ANDROID, 'a');
  const b = normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'b');
  assert.equal(blend(a, a).score, 100);
  const ab = blend(a, b);
  assert.ok(ab.score > 0 && ab.score < 100);
  assert.ok(ab.shared.some((s) => s.name === 'Instagram'));
  const lonely = normalize({ src: 'manual', days: 1, apps: [{ n: 'Kindle', s: 3600 }] }, 'c');
  assert.ok(blend(a, lonely).score < 10);
  const g = group([lonely, a, b]);
  assert.equal(g.board[0].name, 'a');
  assert.equal(g.pairs.length, 3);
});

test('a second card from the same phone is spotted, a friend is not', () => {
  const a = { src: 'android', name: 'Ana', cats: { social: 7200, video: 3600, tools: 600 } };
  const later = { ...a, cats: { social: 7500, video: 3500, tools: 650 } }, weekOn = { ...a, cats: { social: 6000, video: 4200, tools: 500 } };
  assert.ok(looksSame(a, { ...later, name: 'someone' }) && looksSame(a, { ...weekOn, name: ' ana' }));
  assert.ok(!looksSame(a, { ...weekOn, name: 'Bo' }) && !looksSame(a, { ...later, src: 'ios' }) && !looksSame({ ...a, cats: {} }, { ...a, cats: {} }));
  assert.ok(!looksSame(a, { ...a, cats: { messaging: 9000 } }));
});
