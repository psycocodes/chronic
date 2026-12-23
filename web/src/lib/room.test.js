import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { demoRoom, sampleProfile } from './demo.js';
import { roomAwards, roomDeck, leaderboard } from './room-deck.js';
import { referenceDeck } from './reference-deck.js';
import { redact } from './payload.js';
import { sanitizeMember } from './sanitize.js';
import { NOTES, noteFor } from './hand.js';
import { AVATARS, avatarOf } from './avatars.js';
import { pillowSpec } from './pillow.js';
import { W, aiPrompt, arrange, hit, lean, project, uncover } from './keepsake.js';

const room = demoRoom();

test('the room deck has five different slides and its cake adds up', () => {
  const deck = roomDeck(room);
  assert.deepEqual(deck.map((card) => card.id), ['cake', 'gumball', 'signpost', 'spill', 'plate']);
  assert.ok(Math.abs(deck[0].data.slices.reduce((sum, slice) => sum + slice.share, 0) - 1) < 1e-9);
  assert.doesNotThrow(() => roomDeck([room[0]]));
});

test('awards only rank phones that report the number, and need two of them', () => {
  const { awards } = roomAwards(room);
  const unlocks = awards.find((award) => award.id === 'unlocks');
  assert.equal(unlocks.of, 2);
  assert.equal(unlocks.who.name, 'You');
  const oneAndroid = roomAwards(room.filter((member) => member.name !== 'Zoya')).awards.map((award) => award.id);
  for (const id of ['unlocks', 'notifs', 'night']) assert.ok(!oneAndroid.includes(id), `${id} had one entrant`);
  assert.equal(leaderboard(room)[0].width, 1);
});

test('every card gets a handwritten line that exists', () => {
  for (const card of [...referenceDeck(redact(sampleProfile)), ...roomDeck(room)]) {
    const note = noteFor(card);
    assert.ok(NOTES[note?.id], `card ${card.id} asks for ${note?.id}`);
  }
});

test('unknown avatars are dropped and replaced by a stable one', () => {
  const member = sanitizeMember({ ...room[0], avatar: '../../x.svg' });
  assert.equal(member.avatar, undefined);
  assert.ok(AVATARS.includes(avatarOf({ id: 'abc' })));
  assert.equal(avatarOf({ id: 'abc' }), avatarOf({ id: 'abc' }));
});

test('pillows use the real logo when there is one and a letter otherwise', () => {
  assert.ok(pillowSpec('YouTube').path);
  assert.equal(pillowSpec('Zebra Notes').letter, 'Z');
  assert.equal(pillowSpec('constructor').letter, 'C');
  assert.equal(pillowSpec('').letter, '?');
});

const tiles = Array.from({ length: 10 }, (_, id) => ({ id, w: 300 + 40 * (id % 4), h: 320 - 40 * (id % 3) }));
test('keepsake tiles stay in the frame, lean to the middle and differ in angle', () => {
  for (const count of [1, 2, 5, 8, 10]) for (const turn of [0, 1, 4]) {
    const some = tiles.slice(0, count), places = arrange(some, turn);
    assert.equal(places.filter(Boolean).length, count);
    places.forEach((place, i) => {
      for (const u of [-.5, .5]) for (const v of [-.5, .5]) {
        const [x] = project(place, u * some[i].w, v * some[i].h);
        assert.ok(x > 0 && x < W, `tile ${i} of ${count} leaves the frame at ${x}`);
      }
      assert.ok(Math.sign(lean(place).yaw) === Math.sign(place.x - W / 2));
      assert.equal(hit([place], [some[i]], place.x, place.y), 0);
    });
    if (count > 4) assert.ok(new Set(places.map((place) => place.roll)).size > 4);
  }
  assert.equal(hit(arrange(tiles), tiles, W / 2, 30), -1);
});

test('a tile the person would hide comes to the front', () => {
  const places = arrange(tiles);
  assert.ok(places.some((place) => place.behind));
  assert.ok(uncover(places, tiles, () => 1).every((place) => !place.behind));
  assert.deepEqual(uncover(places, tiles, undefined), places);
});

test('the AI prompt carries every stat and nothing else about the person', () => {
  const { items, amount, line } = referenceDeck(redact(sampleProfile)).at(-1).data;
  const prompt = aiPrompt({ title: amount, line, items });
  for (const item of items) assert.ok(prompt.includes(`"${item.value}" with "${item.label}"`));
  assert.ok(!prompt.includes('Hinge'));
});
