import { typeOf } from './cats.js';
import { isPhoto } from './photo.js';

// The round portraits, then two halftone fish cut out of the wrap.
const CUTOUTS = ['goldfish', 'red-fish'];
export const AVATAR_NAMES = {
  'chill-guy': 'Chill Guy', megamind: 'Megamind', 'monkey-side-eye': 'Monkey Side Eye', 'laughing-baby': 'Laughing Baby', 'thinking-cat': 'Thinking Cat',
  'smug-yellow': 'Smug Yellow', 'side-eye-dog': 'Side Eye Dog', 'tung-tung': 'Tung Tung Tung Sahur', 'thousand-yard-stare': 'Thousand Yard Stare', 'rainbow-unicorn': 'Rainbow Unicorn',
  'hooded-sponge': 'Hooded Sponge', 'pink-hood': 'Pink Hood', 'blue-monster': 'Blue Monster', 'lollipop-dog': 'Lollipop Dog', 'forest-minion': 'Lost in the Woods',
  robot: 'Robot', donkey: 'Donkey', wolf: 'Wolf', praying: 'Praying', 'white-rabbit': 'White Rabbit', 'john-pork': 'John Pork', 'sunset-dog': 'Sunset Dog',
  bob: 'B.O.B.', plankton: 'Plankton', 'thinking-monkey': 'Thinking Monkey',
  goldfish: 'Goldfish Memory', 'red-fish': 'Big Fish',
};
export const AVATARS = Object.keys(AVATAR_NAMES);
export const isCutout = (name) => CUTOUTS.includes(name);

// Six cats that used to be on the list. People who picked one, here or in a room, get the closest face that still is.
const RETIRED = new Map([['clockwatcher', 'white-rabbit'], ['scroller', 'megamind'], ['royal', 'rainbow-unicorn'], ['hero', 'smug-yellow'], ['night-owl', 'hooded-sponge'], ['high-five', 'lollipop-dog']]);
/** A face from the list or someone's own photo. Anything else is nothing. */
export const currentAvatar = (name) => (AVATARS.includes(name) || isPhoto(name) ? name : RETIRED.get(name));

// Members saved before avatars existed get a stable one from their id.
export function avatarOf(member) {
  const avatar = currentAvatar(member.avatar);
  if (avatar) return avatar;
  const key = String(member.id || member.name);
  return AVATARS[[...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATARS.length];
}

// ---------- shuffling ----------
const FACES = {
  Checker: ['white-rabbit', 'side-eye-dog', 'monkey-side-eye'], Pacer: ['chill-guy', 'sunset-dog', 'robot', 'rainbow-unicorn'],
  'Night Owl': ['wolf', 'hooded-sponge', 'bob'], '3 AM Regular': ['thousand-yard-stare', 'blue-monster', 'tung-tung', 'wolf', 'forest-minion'],
  Doomscroller: ['megamind', 'donkey', 'forest-minion', 'plankton'], 'Binge Watcher': ['laughing-baby', 'lollipop-dog', 'smug-yellow', 'pink-hood'],
  'Night Texter': ['praying', 'john-pork', 'thinking-cat'], 'Light Sleeper': ['goldfish', 'thinking-monkey', 'side-eye-dog', 'blue-monster'],
};
const NAMES = {
  Checker: ['just checking', 'what time is it', 'brb', 'one sec'], Pacer: ['touching grass', 'low power mode', 'offline-ish', 'back by six'],
  'Night Owl': ['moonlighter', 'night mode', 'up late', 'dark theme'], '3 AM Regular': ['seen at 3am', 'awake again', 'witching hour', 'still up'],
  Doomscroller: ['end of feed', 'pull to refresh', 'thumb cardio', 'still loading'], 'Binge Watcher': ['next episode', 'skip intro', 'season four', 'still watching'],
  'Night Texter': ['typing…', 'u up', 'left on read', 'last seen 2:14'], 'Light Sleeper': ['do not disturb', 'phantom buzz', 'snoozed', 'on vibrate'],
};
const BY_TOP = {
  social: ['story viewer', 'close friend'], shortvid: ['part 2 pls', 'sound on'], video: ['1080p', 'autoplay'], messaging: ['voice note', 'group admin'], browser: ['47 tabs', 'incognito'],
  music: ['aux cord', 'side b'], games: ['player two', 'respawning'], gallery: ['storage full', 'red eye'], ai: ['as an ai', 'regenerate'], shopping: ['free shipping', 'in my cart'],
  maps: ['rerouting', 'you have arrived'], reading: ['paywalled', 'tl;dr'], productivity: ['per my last email', 'inbox (4,812)'],
};
const ANYONE = ['wifi password', 'buffering', '1% battery', 'airplane mode', 'new phone who', 'screen name', 'forgot password', 'caps lock', 'dial-up', 'away message', 'no signal', 'updating…'];

/** What we know about someone, for picking a face and a name that suit them. Nothing yet means anything goes. */
function known(p) {
  if (!p?.cats) return {};
  const sum = (list) => list.reduce((a, b) => a + b, 0), all = p.hourly ? sum(p.hourly) || 1 : 1, share = (from) => (p.hourly ? sum(p.hourly.slice(from, 5)) / all : 0);
  const top = Object.entries(p.cats).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { type: typeOf({ night: share(0), late: share(2), top, checks: p.checks, unlocks: p.unlocks }), top };
}
const pick = (pool, not) => { const rest = pool.filter((one) => one !== not); return rest[Math.floor(Math.random() * rest.length)]; };
/** Another face. Two times out of three it's one that suits their habits. */
export function randomAvatar(not, p) {
  const { type } = known(p);
  return pick(type && Math.random() < .67 ? FACES[type] : AVATARS, not);
}
/** Another name, made from how they use their phone. */
export function randomName(not, p) {
  const { type, top } = known(p);
  return pick(type ? [...NAMES[type], ...(BY_TOP[top] ?? []), ...(Math.random() < .2 ? ANYONE : [])] : ANYONE, not);
}
