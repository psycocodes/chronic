// The cats people turn out to be. Each has its model in assets/room/cats and its picture in assets/room/cat-<key>.webp (tools/cats makes both), and `face` says where on it to look:
// left eye, right eye, nose, mouth and the two ear tips, as shares of the picture.
export const TYPES = {
  'Checker': {
    line: 'A quick check rarely stays a quick check.', says: ['Just checking the time.', 'Still no idea of the time.'],
    habit: 'Checks the phone, puts it down, checks that it is down.',
    story: '“Just a quick check,” said the Checker, for the ninth time since lunch.',
    face: [[0.204, 0.169], [0.423, 0.165], [0.303, 0.291], [0.312, 0.362], [0.144, 0.024], [0.564, 0]],
  },
  'Pacer': {
    line: 'A little screen time, a little breathing room.', says: ['Can put the phone down.', 'Tells everyone about it.'],
    habit: 'Can put the phone down. There are witnesses.',
    story: 'The Pacer took it a little at a time, the way other people eat a whole cake.',
    face: [[0.323, 0.318], [0.588, 0.301], [0.478, 0.368], [0.481, 0.56], [0.18, 0.225], [0.757, 0.175]],
  },
  'Night Owl': {
    line: 'The internet gets a little quieter after midnight.', says: ['Up late.', 'Up early is a rumour.'],
    habit: 'Says good night, then does not have one.',
    story: 'The Night Owl said goodnight at eleven and meant it at about three.',
    face: [[0.225, 0.166], [0.508, 0.168], [0.311, 0.25], [0.318, 0.296], [0.169, 0.003], [0.737, 0]],
  },
  '3 AM Regular': {
    line: 'Everyone else logged off hours ago.', says: ['Knows what 3 AM looks like.', 'It looks like a phone.'],
    habit: 'Seen online at hours that do not have a name.',
    story: 'At three in the morning the 3 AM Regular was wide awake and reading about eels.',
    face: [[0.243, 0.262], [0.533, 0.244], [0.362, 0.354], [0.375, 0.5], [0.244, 0.005], [0.667, 0]],
  },
  'Doomscroller': {
    line: 'Sat down for a minute. Still scrolling.', says: ['Has reached the bottom.', 'There was more under it.'],
    habit: 'Found on the floor, one paw on the feed.',
    story: 'The Doomscroller sat down to rest one eye, and the feed carried on with the other.',
    face: [[0.498, 0.211], [0.669, 0.188], [0.589, 0.28], [0.598, 0.336], [0.382, 0.046], [0.763, 0]],
  },
  'Binge Watcher': {
    line: 'The next episode starts in five seconds.', says: ['One more video.', 'That was four videos ago.'],
    habit: 'Has never once pressed “Cancel” on the next episode.',
    story: '“This is the last one,” said the Binge Watcher, and the screen kindly started another.',
    face: [[0.325, 0.172], [0.498, 0.183], [0.383, 0.249], [0.383, 0.33], [0.227, 0], [0.775, 0.008]],
  },
  'Night Texter': {
    line: 'Awake, and so is the group chat.', says: ['“You up?”', 'Was up.'],
    habit: 'Types “good night” and then keeps typing.',
    story: 'The Night Texter wrote “good night” at one, and was still explaining it at two.',
    face: [[0.291, 0.21], [0.607, 0.205], [0.435, 0.336], [0.442, 0.455], [0.164, 0.013], [0.801, 0]],
  },
  'Light Sleeper': {
    line: 'One buzz and you’re both awake.', says: ['Heard it buzz.', 'It did not buzz.'],
    habit: 'Asleep in theory. Unlocks the phone to make sure.',
    story: 'The Light Sleeper woke up to check whether the phone was asleep. It was not, after that.',
    face: [[0.447, 0.277], [0.666, 0.274], [0.617, 0.344], [0.588, 0.4], [0.28, 0.021], [0.681, 0.019]],
  },
  'Deep Scroller': {
    line: 'One short video, then all the others.', says: ['Watched one video.', 'Then the rest.'],
    habit: 'Opens one short video and comes up for air an hour later.',
    story: 'The Deep Scroller swiped once to see what came next, and something always did.',
    face: [[0.173, 0.278], [0.532, 0.282], [0.323, 0.398], [0.335, 0.459], [0.082, 0], [0.837, 0]],
  },
  'Group Chat MVP': {
    line: 'That chat would be silent without you.', says: ['Replies in seconds.', 'To every chat.'],
    habit: 'Has read every message, including the forty about dinner.',
    story: 'The Group Chat MVP put the phone down, and it buzzed until somebody picked it up again.',
    face: [[0.342, 0.261], [0.644, 0.258], [0.474, 0.379], [0.48, 0.465], [0.304, 0.033], [0.783, 0]],
  },
  'Main Character': {
    line: 'One app has the lead. The rest are extras.', says: ['Has a favourite app.', 'It’s not close.'],
    habit: 'Opens the same app every time, and always acts surprised.',
    story: 'The Main Character had plenty of apps, and only ever gave one of them any lines.',
    face: [[0.219, 0.362], [0.471, 0.366], [0.323, 0.442], [0.326, 0.493], [0.082, 0.119], [0.737, 0.11]],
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
