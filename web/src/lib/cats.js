// The cats people turn out to be. Each has its model in assets/room/cats and its picture in assets/room/cat-<key>.webp (tools/cats makes both), and `face` says where on it to look:
// left eye, right eye, nose, mouth and the two ear tips, as shares of the picture.
export const TYPES = {
  'Checker': {
    line: 'A quick check rarely stays a quick check.', says: ['Just checking the time.', 'Still no idea of the time.'],
    habit: 'Checks the phone, puts it down, checks that it is down.',
    story: '“Just a quick check,” said the Checker, for the ninth time since lunch.',
    face: [[0.166, 0.241], [0.636, 0.233], [0.389, 0.378], [0.398, 0.463], [-0.016, 0.001], [0.971, -0.021]],
  },
  'Pacer': {
    line: 'A little screen time, a little breathing room.', says: ['Can put the phone down.', 'Tells everyone about it.'],
    habit: 'Can put the phone down. There are witnesses.',
    story: 'The Pacer took it a little at a time, the way other people eat a whole cake.',
    face: [[0.338, 0.318], [0.627, 0.31], [0.513, 0.361], [0.519, 0.51], [0.153, 0.174], [0.831, 0.162]],
  },
  'Night Owl': {
    line: 'The internet gets a little quieter after midnight.', says: ['Up late.', 'Up early is a rumour.'],
    habit: 'Says good night, then does not have one.',
    story: 'The Night Owl said goodnight at eleven and meant it at about three.',
    face: [[0.117, 0.261], [0.497, 0.258], [0.246, 0.376], [0.259, 0.446], [0.036, 0.037], [0.735, 0.012]],
  },
  '3 AM Regular': {
    line: 'Everyone else logged off hours ago.', says: ['Knows what 3 AM looks like.', 'It looks like a phone.'],
    habit: 'Seen online at hours that do not have a name.',
    story: 'At three in the morning the 3 AM Regular was wide awake and reading about eels.',
    face: [[0.094, 0.244], [0.458, 0.223], [0.266, 0.34], [0.277, 0.49], [-0.006, 0.008], [0.664, -0.022]],
  },
  'Doomscroller': {
    line: 'Sat down for a minute. Still scrolling.', says: ['Has reached the bottom.', 'There was more under it.'],
    habit: 'Lies down to rest. Takes the feed along.',
    story: 'The Doomscroller sat down to rest one eye, and the feed carried on with the other.',
    face: [[0.176, 0.337], [0.606, 0.336], [0.392, 0.487], [0.399, 0.529], [-0.011, -0.002], [0.844, -0.02]],
  },
  'Binge Watcher': {
    line: 'The next episode starts in five seconds.', says: ['One more video.', 'That was four videos ago.'],
    habit: 'Has never once pressed “Cancel” on the next episode.',
    story: '“This is the last one,” said the Binge Watcher, and the screen kindly started another.',
    face: [[0.248, 0.209], [0.42, 0.134], [0.38, 0.206], [0.402, 0.254], [0.02, 0.13], [0.406, -0.015]],
  },
  'Night Texter': {
    line: 'Awake, and so is the group chat.', says: ['“You up?”', 'Was up.'],
    habit: 'Types “good night” and then keeps typing.',
    story: 'The Night Texter wrote “good night” at one, and was still explaining it at two.',
    face: [[0.358, 0.222], [0.761, 0.219], [0.556, 0.34], [0.563, 0.437], [0.202, -0.005], [0.987, -0.024]],
  },
  'Light Sleeper': {
    line: 'One buzz and you’re both awake.', says: ['Heard it buzz.', 'It did not buzz.'],
    habit: 'Asleep in theory. Unlocks the phone to make sure.',
    story: 'The Light Sleeper woke up to check whether the phone was asleep. It was not, after that.',
    face: [[0.416, 0.254], [0.65, 0.251], [0.594, 0.329], [0.598, 0.386], [0.291, 0.084], [0.571, 0.019]],
  },
  'Deep Scroller': {
    line: 'One short video, then all the others.', says: ['Watched one video.', 'Then the rest.'],
    habit: 'Opens one short video and comes up for air an hour later.',
    story: 'The Deep Scroller swiped once to see what came next, and something always did.',
    face: [[0.361, 0.303], [0.786, 0.279], [0.532, 0.397], [0.538, 0.437], [-0.016, 0.134], [1.028, 0.007]],
  },
  'Group Chat MVP': {
    line: 'That chat would be silent without you.', says: ['Replies in seconds.', 'To every chat.'],
    habit: 'Has read every message, including the forty about dinner.',
    story: 'The Group Chat MVP put the phone down, and it buzzed until somebody picked it up again.',
    face: [[0.178, 0.269], [0.53, 0.267], [0.346, 0.399], [0.352, 0.482], [0.039, -0.002], [0.723, -0.021]],
  },
  'Main Character': {
    line: 'One app has the lead. The rest are extras.', says: ['Has a favourite app.', 'It’s not close.'],
    habit: 'Opens the same app every time, and always acts surprised.',
    story: 'The Main Character had plenty of apps, and only ever gave one of them any lines.',
    face: [[0.214, 0.388], [0.631, 0.386], [0.402, 0.481], [0.41, 0.547], [0.053, 0.13], [0.926, 0.115]],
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
