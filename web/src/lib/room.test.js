import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { demoRoom, sampleProfile } from './demo.js';
import { duoDeck, leaderboard, pagesOf, roomAwards, yearbook } from './room-deck.js';
import { keepsakeData, memberOf, referenceDeck, typeFor } from './reference-deck.js';
import { redact } from './payload.js';
import { sanitizeMember } from './sanitize.js';
import { NOTES, noteFor } from './hand.js';
import { TYPES } from './cats.js';
import { PATHS } from './hand-paths.js';
import { AVATARS, avatarOf, randomAvatar, randomName } from './avatars.js';
import { pillowSpec } from './pillow.js';
import { lettersOf, setLetters, spread } from './group-picture.js';

const room = demoRoom();

test('a blend is five slides for two people, and its cake adds up', () => {
  for (const other of room.slice(1)) {
    const deck = duoDeck(room[0], other);
    assert.deepEqual(deck.map((card) => card.id), ['cake', 'gumball', 'signpost', 'spill', 'blend']);
    assert.ok(Math.abs(deck[0].data.slices.reduce((sum, slice) => sum + slice.share, 0) - 1) < 1e-9);
  }
  const empty = { id: 'x', name: 'Nobody', dailySecs: 0, apps: [], cats: {} };
  assert.deepEqual(duoDeck(empty, { ...empty, id: 'y' }).map((card) => card.id), ['blend']);
});

test('everyone is in the yearbook once and every award lands on somebody', () => {
  const people = yearbook(room);
  assert.deepEqual(people.map((m) => m.id).sort(), room.map((m) => m.id).sort());
  assert.equal(people.flatMap((m) => m.awards).length, roomAwards(room).length);
});

test('pages hold everyone in order, never too many, and nobody alone on the last one', () => {
  for (let n = 2; n <= 30; n++) for (const most of [8, 9]) {
    const list = Array.from({ length: n }, (_, i) => i), pages = pagesOf(list, most);
    assert.deepEqual(pages.flat(), list);
    assert.ok(pages.every((page) => page.length > 1 && page.length <= most), `${n} people, ${pages.map((page) => page.length)}`);
  }
});

test('a room name becomes cut-out letters that always fit', () => {
  assert.equal(lettersOf('  Café № 5: Ana’s 🎉 crew '), 'CAFE NO 5 ANAS CREW');
  for (const nothing of [undefined, '', '🎉🎉', 'दोस्त']) assert.match(lettersOf(nothing), /^CLASS OF \d{4}$/);
  for (const name of ['A', 'the boys', 'W'.repeat(30), 'chronically online support grp', 'a b c d e f g h i j k l m n o']) for (const [wide, tall] of [[270, 190], [330, 190], [1100, 210]]) {
    const { lines, size } = setLetters(lettersOf(name), wide, tall, 96), long = Math.max(...lines.map((line) => line.length));
    assert.equal(lines.join('').replaceAll(' ', ''), lettersOf(name).replaceAll(' ', ''));
    assert.ok(size >= 18 && size * (long * .9 + .3) <= wide + 1e-6 && lines.length * size * 1.16 + 8 <= tall + 1e-6, `${name} at ${wide}: ${size}`);
  }
});

test('things pinned up never touch, however many there are', () => {
  for (let n = 1; n <= 9; n++) for (const [w, h] of [[960, 1300], [520, 400], [480, 460]]) {
    const spots = spread(n, 0, 0, w, h, 1.4);
    assert.equal(spots.length, n);
    for (const [i, [x, y, size]] of spots.entries()) {
      assert.ok(x - size / 2 >= 0 && x + size / 2 <= w && y - size * .7 >= 0 && y + size * .7 <= h);
      assert.ok(spots.slice(i + 1).every(([x2, y2]) => Math.abs(x - x2) >= size - 1e-6 || Math.abs(y - y2) >= size * 1.4 - 1e-6), `${n} in ${w} by ${h}`);
    }
  }
});

test('awards only rank phones that report the number, and need two of them', () => {
  const awards = roomAwards(room);
  const unlocks = awards.find((award) => award.id === 'unlocks');
  assert.equal(unlocks.of, 2);
  assert.equal(unlocks.who.name, 'You');
  const oneAndroid = roomAwards(room.filter((member) => member.name !== 'Zoya')).map((award) => award.id);
  for (const id of ['unlocks', 'notifs', 'night']) assert.ok(!oneAndroid.includes(id), `${id} had one entrant`);
  assert.equal(leaderboard(room)[0].width, 1);
});

test('a room shows people the cat their own wrap did', () => {
  const heavy = { ...sampleProfile, checks: 80 }, own = referenceDeck(redact(heavy)).find((card) => card.id === 15).data.type;
  const member = { ...memberOf(heavy), id: 'a' };
  assert.equal(typeFor(member), own);
  for (const award of roomAwards([member, ...room])) assert.ok(TYPES[award.type], award.id);
  assert.equal(sanitizeMember({ ...member, type: '../../x' }).type, undefined);
});

test('every card gets a handwritten line that exists', () => {
  for (const card of [...referenceDeck(redact(sampleProfile)), ...duoDeck(room[0], room[1])]) {
    const note = noteFor(card);
    assert.ok(NOTES[note?.id], `card ${card.id} asks for ${note?.id}`);
  }
});

test('every handwritten line has been drawn', () => {
  assert.deepEqual(Object.keys(PATHS).sort(), Object.keys(NOTES).sort());
  for (const [width, height, base, line] of Object.values(PATHS)) assert.ok(width > 0 && height > 0 && base > 0 && line.startsWith('M'));
});

test('unknown avatars are dropped and replaced by a stable one', () => {
  const member = sanitizeMember({ ...room[0], avatar: '../../x.svg' });
  assert.equal(member.avatar, undefined);
  assert.equal(sanitizeMember({ ...room[0], avatar: 'royal' }).avatar, avatarOf({ avatar: 'royal' }));
  assert.ok(AVATARS.includes(avatarOf({ id: 'abc' })));
  assert.equal(avatarOf({ id: 'abc' }), avatarOf({ id: 'abc' }));
});

test('pillows use the real logo when there is one and a letter otherwise', () => {
  assert.ok(pillowSpec('YouTube').path);
  assert.equal(pillowSpec('Zebra Notes').letter, 'Z');
  assert.equal(pillowSpec('constructor').letter, 'C');
  assert.equal(pillowSpec('').letter, '?');
});

test('private apps never reach a keepsake', () => {
  assert.ok(!JSON.stringify(keepsakeData(sampleProfile, referenceDeck(redact(sampleProfile)))).includes('Hinge'));
});

test('shuffled names fit and suit the person', () => {
  const hourly = Array(24).fill(0); hourly[3] = 3000; hourly[13] = 1000;
  for (let i = 0; i < 200; i++) {
    const name = randomName(null, { cats: { video: 9 }, hourly });
    assert.ok(name.length <= 24 && name !== 'just checking');
    assert.ok(randomName('brb').length <= 24 && AVATARS.includes(randomAvatar('bob', { cats: {}, hourly })));
  }
});
