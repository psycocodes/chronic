import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { stamped, stampsOf, unstamped } from '../../asset-version.js';

test('picture addresses carry the stamp, and the stamp comes off again', () => {
  assert.equal(stamped('a("/assets/x.webp",`/assets/${n}.png`,\'/assets/y\') url(/assets/z.ttf)', 'ab12'), 'a("/v-ab12/assets/x.webp",`/v-ab12/assets/${n}.png`,\'/v-ab12/assets/y\') url(/v-ab12/assets/z.ttf)');
  assert.equal(stamped('`motion/09/assets/top.webp`', 'ab12'), '`motion/09/assets/top.webp`');
  assert.equal(unstamped('/v-ab12/assets/x.webp?a'), '/assets/x.webp?a');
  assert.equal(unstamped('/r/v-ab12'), '/r/v-ab12');
});

test('per-folder stamps match each folder independently and leave unknown or relative paths safe', () => {
  const map = { room: 'aaaa1111', home: 'bbbb2222', fonts: 'cccc3333' };
  assert.equal(
    stamped('a("/assets/room/x.webp",`/assets/room/avatar-${n}.webp`,\'/assets/home/a.webp\') url(/assets/room/avatars-sheet.webp) url(\'/assets/fonts/f.woff2\')', map),
    'a("/v-aaaa1111/assets/room/x.webp",`/v-aaaa1111/assets/room/avatar-${n}.webp`,\'/v-bbbb2222/assets/home/a.webp\') url(/v-aaaa1111/assets/room/avatars-sheet.webp) url(\'/v-cccc3333/assets/fonts/f.woff2\')',
  );
  assert.equal(stamped('"/assets/unknown/x.webp" "/assets/root.webp" "/assets/toString/x.webp" `motion/09/assets/top.webp`', map), '"/assets/unknown/x.webp" "/assets/root.webp" "/assets/toString/x.webp" `motion/09/assets/top.webp`');
  const withRoot = { ...map, '': 'dddd4444' };
  assert.equal(stamped('"/assets/unknown/x.webp" "/assets/root.webp"', withRoot), '"/v-dddd4444/assets/unknown/x.webp" "/v-dddd4444/assets/root.webp"');
  assert.equal(unstamped('/v-aaaa1111/assets/room/avatars-sheet.webp'), '/assets/room/avatars-sheet.webp');
});

test('stampsOf isolates changes to the edited top-level folder', () => {
  const root = mkdtempSync(join(tmpdir(), 'chronic-stamps-'));
  try {
    mkdirSync(join(root, 'room'));
    mkdirSync(join(root, 'home', 'den'), { recursive: true });
    writeFileSync(join(root, 'room', 'a.webp'), 'room-v1');
    writeFileSync(join(root, 'home', 'den', 'b.webp'), 'home-v1');
    const before = stampsOf(root);
    assert.deepEqual(Object.keys(before).sort(), ['home', 'room']);
    assert.match(before.room, /^[0-9a-f]{8}$/);
    assert.match(before.home, /^[0-9a-f]{8}$/);

    writeFileSync(join(root, 'room', 'a.webp'), 'room-v2');
    const afterRoom = stampsOf(root);
    assert.notEqual(afterRoom.room, before.room);
    assert.equal(afterRoom.home, before.home);

    writeFileSync(join(root, 'root.webp'), 'root-v1');
    const withRoot = stampsOf(root);
    assert.match(withRoot[''], /^[0-9a-f]{8}$/);
    assert.equal(withRoot.room, afterRoom.room);
    assert.equal(withRoot.home, afterRoom.home);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
