// The cats people turn out to be. Each has its picture in assets/room/cat-<key>.webp, and `face` says where on it to look:
// left eye, right eye, nose, mouth and the two ear tips, as shares of the picture.
export const TYPES = {
  'Checker': {
    line: 'A quick check rarely stays a quick check.', says: ['Just checking the time.', 'Still no idea of the time.'],
    habit: 'Checks the phone, puts it down, checks that it is down.',
    story: '“Just a quick check,” said the Checker, for the ninth time since lunch.',
    face: [[0.431, 0.286], [0.659, 0.288], [0.538, 0.377], [0.535, 0.431], [0.282, 0.007], [0.849, 0.018]],
  },
  'Pacer': {
    line: 'A little screen time, a little breathing room.', says: ['Can put the phone down.', 'Tells everyone about it.'],
    habit: 'Can put the phone down. There are witnesses.',
    story: 'The Pacer took it a little at a time, the way other people eat a whole cake.',
    face: [[0.48, 0.177], [0.695, 0.202], [0.53, 0.24], [0.53, 0.275], [0.465, 0.009], [0.981, 0.067]],
  },
  'Night Owl': {
    line: 'The internet gets a little quieter after midnight.', says: ['Up late.', 'Up early is a rumour.'],
    habit: 'Says good night, then does not have one.',
    story: 'The Night Owl said goodnight at eleven and meant it at about three.',
    face: [[0.192, 0.205], [0.381, 0.205], [0.258, 0.277], [0.264, 0.313], [0.113, 0.02], [0.555, 0.008]],
  },
  '3 AM Regular': {
    line: 'Everyone else logged off hours ago.', says: ['Knows what 3 AM looks like.', 'It looks like a phone.'],
    habit: 'Seen online at hours that do not have a name.',
    story: 'At three in the morning the 3 AM Regular was wide awake and reading about eels.',
    face: [[0.254, 0.241], [0.627, 0.266], [0.435, 0.322], [0.435, 0.417], [0.101, 0.009], [0.807, 0.069]],
  },
  'Doomscroller': {
    line: 'Lying down. Still scrolling.', says: ['Has reached the bottom.', 'There was more under it.'],
    habit: 'Found flat on the floor, thumb still moving.',
    story: 'The Doomscroller lay down to rest one eye, and the thumb carried on without them.',
    face: [[0.677, 0.133], [0.788, 0.172], [0.699, 0.189], [0.677, 0.206], [0.713, 0.006], [0.993, 0.102]],
  },
  'Binge Watcher': {
    line: 'The next episode starts in five seconds.', says: ['One more video.', 'That was four videos ago.'],
    habit: 'Has never once pressed “Cancel” on the next episode.',
    story: '“This is the last one,” said the Binge Watcher, and the screen kindly started another.',
    face: [[0.228, 0.193], [0.503, 0.214], [0.314, 0.293], [0.314, 0.358], [0.103, 0.005], [0.887, 0.078]],
  },
  'Night Texter': {
    line: 'Awake, and so is the group chat.', says: ['“You up?”', 'Was up.'],
    habit: 'Types “good night” and then keeps typing.',
    story: 'The Night Texter wrote “good night” at one, and was still explaining it at two.',
    face: [[0.288, 0.318], [0.649, 0.367], [0.449, 0.434], [0.442, 0.586], [0.04, 0.014], [0.991, 0.13]],
  },
  'Light Sleeper': {
    line: 'One buzz and you’re both awake.', says: ['Heard it buzz.', 'It did not buzz.'],
    habit: 'Asleep in theory. Unlocks the phone to make sure.',
    story: 'The Light Sleeper woke up to check whether the phone was asleep. It was not, after that.',
    face: [[0.223, 0.309], [0.426, 0.32], [0.309, 0.403], [0.309, 0.575], [0.003, 0.007], [0.756, 0.044]],
  },
  'Deep Scroller': {
    line: 'One short video, then all the others.', says: ['Watched one video.', 'Then the rest.'],
    habit: 'Opens one short video and comes up for air an hour later.',
    story: 'The Deep Scroller swiped once to see what came next, and something always did.',
    face: [[0.342, 0.353], [0.597, 0.332], [0.477, 0.432], [0.47, 0.46], [0.002, 0.169], [0.735, 0.059]],
  },
  'Group Chat MVP': {
    line: 'That chat would be silent without you.', says: ['Replies in seconds.', 'To every chat.'],
    habit: 'Has read every message, including the forty about dinner.',
    story: 'The Group Chat MVP put the phone down, and it buzzed until somebody picked it up again.',
    face: [[0.28, 0.503], [0.735, 0.509], [0.526, 0.649], [0.526, 0.692], [0.016, 0.217], [0.956, 0.223]],
  },
  'Main Character': {
    line: 'One app has the lead. The rest are extras.', says: ['Has a favourite app.', 'It’s not close.'],
    habit: 'Opens the same app every time, and always acts surprised.',
    story: 'The Main Character had plenty of apps, and only ever gave one of them any lines.',
    face: [[0.352, 0.228], [0.672, 0.228], [0.503, 0.336], [0.503, 0.394], [0.003, 0.082], [0.991, 0.082]],
  },
};
export const catKey = (type) => type.toLowerCase().replaceAll(' ', '-');

/** `night` is the share of screen time between midnight and 5 AM, and `late` the part of it after 2. */
export function typeOf({ night, late, top, checks = 0, unlocks = 0 }) {
  if (!(night > .2)) return checks >= 25 || unlocks >= 50 ? 'Checker' : 'Pacer';
  if (late > .55 * night) return '3 AM Regular';
  if (checks >= 50 || unlocks >= 100) return 'Light Sleeper';
  return { video: 'Binge Watcher', messaging: 'Night Texter', social: 'Doomscroller', shortvid: 'Doomscroller' }[top] ?? 'Night Owl';
}

/** For phones that only share time per app, like iPhones. `daily` is seconds a day, `lead` the share of it in the top app. */
export function typeByApps({ daily, top, lead = 0 }) {
  if (daily < 2 * 3600) return 'Pacer';
  return { shortvid: 'Deep Scroller', social: 'Doomscroller', video: 'Binge Watcher', messaging: 'Group Chat MVP' }[top] ?? (lead >= .4 ? 'Main Character' : 'Checker');
}
