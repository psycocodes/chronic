import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { avatarOf } from './avatars.js';
import { demoRoom } from './demo.js';
import { cropBox, isPhoto, photoSide } from './photo.js';
import { sanitizeMember } from './sanitize.js';

const webp = 'data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAABwCACdASqgAKAAP83m8XM/uDOsoGgD8DmJaW7hdfAAO6HVUmyYh1VJsmIdVSbJiHVUmyYh1VJsmIdVSbJiHVUmyYh1VJsmIdVSbIIAAP79zn/g13pPi6WYAAAAAAAA';
const lossless = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4TBcAAAAvn8AnAAfQoMLUtv8BAEX6/58i+p/6AQA=';
const alpha = 'data:image/webp;base64,UklGRooAAABXRUJQVlA4WAoAAAAQAAAAnwAAdwAAQUxQSBAAAAABB1C8iAgAKNL//xLR/9QrVlA4IFQAAABQBwCdASqgAHgAP83m8XM/uDOsoGgD8DmJaW7hdUAAO6HVUmyYh1VJsmIdVSbJiHVUmyYh1VJsmIdVSbJiHVUmyYWAAP79Dwfg13pPi6WYAAAAAAA=';
const jpegOf = (side) => { const at = [side >> 8, side & 255]; return `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, ...at, ...at, 1, 1, 0x11, 0, 0xff, 0xd9]).toString('base64')}`; };
// The start of real pictures that say they're 6000 and 3000 wide, in about a kilobyte.
const huge = ['data:image/webp;base64,UklGRsoDAABXRUJQVlA4TL0DAAAvb9fnAwfQ', 'data:image/webp;base64,UklGRpYEAABXRUJQVlA4IIoEAACwhgCdASq4C8gAP83m', jpegOf(9000)];
const [ana] = demoRoom();
const faceOf = (avatar) => sanitizeMember({ ...ana, avatar }).avatar;

test('a room keeps a photo exactly as it is, in the forms browsers save', () => {
  for (const photo of [webp, lossless, alpha, jpegOf(160)]) { assert.equal(faceOf(photo), photo); assert.equal(avatarOf({ avatar: photo }), photo); }
  assert.deepEqual([webp, lossless, alpha, jpegOf(160)].map(photoSide), [160, 160, 160, 160]);
});

test('anything else in place of a photo becomes a normal face', () => {
  const body = webp.split(',')[1];
  const bad = [`data:image/svg+xml;base64,${body}`, `data:image/png;base64,${body}`, `data:text/html;base64,${body}`, `data:image/jpeg;base64,${body}`, `data:image/webp,${body}`, `DATA:image/webp;base64,${body}`, ` ${webp}`, `${webp}\n`,
    `${webp}" onerror="x`, `${webp.slice(0, -4)}) url(x)`, `${webp}=`, `${webp}A`, `https://x.test/${body}`, webp + 'A'.repeat(16_400), 'data:image/webp;base64,UklGRg==', { toString: () => webp }, [webp], ...huge];
  for (const avatar of bad) assert.equal(faceOf(avatar), undefined, String(avatar).slice(0, 60));
  assert.ok(huge.every(isPhoto), 'only their size gives these away');
  assert.ok(!isPhoto(avatarOf({ id: 'abc', avatar: bad[0] })));
});

test('thirty full-size photos fit in one answer, and one fits in a request', () => {
  const most = 'data:image/webp;base64,UklGR' + webp.slice(28, 200) + 'A'.repeat(16_384 - 5 - webp.slice(28, 200).length), full = JSON.stringify(sanitizeMember({ ...ana, avatar: most, apps: Array.from({ length: 40 }, () => ({ name: 'é'.repeat(60), cat: 'social', daily: 86400 })) }));
  assert.ok(full.includes(most) && full.length < 32_000);
  assert.ok(new TextEncoder().encode(full).length * 30 < 1e6);
});

test('a crop is always a square inside the picture', () => {
  assert.deepEqual(cropBox(400, 200, { x: .5, y: .5, zoom: 1 }), { side: 200, left: 100, top: 0 });
  for (const x of [-1, 0, .3, 1, 2]) for (const zoom of [1, 2.5, 4]) { const { side, left, top } = cropBox(300, 700, { x, y: x, zoom }); assert.ok(left >= 0 && top >= 0 && left + side <= 300 && top + side <= 700); }
});
