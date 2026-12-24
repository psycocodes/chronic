// Every handwritten line on the site, as words. hand-paths.js has the same lines as they were written on the whiteboard.
import { catKey } from './cats.js';

export const NOTES = {
  'home': 'be honest',
  'start': 'hi! who are you?',
  'ready': 'its ready!',
  'invite': 'get in here',
  'awards': 'congrats... i guess?',
  'board': '#1 is NOT a flex',
  'time-low': 'ok, impressive',
  'time-mid': 'hmm, okay',
  'time-high': 'touch grass... plz',
  'peak': 'WHAT happened here?',
  'apps': 'no surprises.',
  'cat-chat': 'So popular',
  'cat-feed': 'just one more scroll',
  'cat-video': 'just one more episode',
  'cat-other': 'a bit of everything',
  'unlock-low': 'so calm',
  'unlock-high': 'its still there',
  'data': 'all that, on the go',
  'mobile-low': 'homebody',
  'mobile-high': 'who needs wifi',
  'claw': 'gotcha!',
  'down': 'all take, no give',
  'up': 'so generous',
  'oldest': 'ride or die',
  'hour-night': 'GO TO SLEEP!!',
  'hour-morning': 'good morning??',
  'hour-day': 'aren’t you busy',
  'hour-evening': 'there goes the evening',
  'checks': 'just checking…',
  'notifs-low': 'peace & quiet',
  'notifs-high': 'so needy',
  'shares': 'you HAVE to SEE this',
  'type-checker': 'be right back',
  'type-pacer': 'look at you!',
  'type-night-owl': 'sleep is a rumour',
  'type-3-am-regular': 'why ARE you AWAKEE?',
  'type-doomscroller': 'GET UP!!',
  'type-binge-watcher': 'one more video…',
  'type-night-texter': 'say goodnight',
  'type-light-sleeper': 'it was nothing',
  'type-deep-scroller': 'come back!!',
  'type-group-chat-mvp': 'typing…',
  'type-main-character': 'so loyal',
  'finale': 'WAIT!! the most exciting part',
  'keepsake': 'keep this one',
  'room-cake': 'who ate all this?',
  'room-gumball': 'pick a flavour',
  'room-signpost': 'which way?',
  'room-spill': 'oops',
};

const hour = (h) => (h < 5 || h > 22 ? 'night' : h < 10 ? 'morning' : h < 18 ? 'day' : 'evening');
const feed = { messaging: 'chat', social: 'feed', shortvid: 'feed', video: 'video' };

// [note, left %, top %, colour, size in cqw, tilt in degrees, delay in ms]
const slides = {
  1: (d) => [d.daily < 10800 ? 'time-low' : d.daily < 21600 ? 'time-mid' : 'time-high', 34, 20.5, '#ff9ec4', 8, -6, 2600],
  2: () => ['peak', 35, 88, '#f3dd92', 6.8, -5, 2600],
  3: () => ['apps', 7, 89.6, '#f8ead2', 7.2, -4, 2000],
  4: (d) => ['cat-' + (feed[d.categories[0].key] || 'other'), 50, 28.5, '#fff7df', 5.8, -6, 1900],
  5: (d) => [d.daily < 50 ? 'unlock-low' : 'unlock-high', 51, 13, '#ffe9b8', 7.6, -6, 1900],
  6: () => ['data', 42, 87, '#bbf214', 7, -5, 900],
  7: (d) => [d.mobile > 50 ? 'mobile-high' : 'mobile-low', 44, 14, '#0b332d', 9, -7, 1300],
  8: () => ['claw', 66, 43, '#c3246d', 9.5, -10, 6200],
  9: (d) => [d.downloadMB >= d.uploadMB ? 'down' : 'up', 24, 66, '#3041b6', 7, -4, 2600],
  10: () => ['oldest', 8, 88, '#e6c9f4', 8.2, -5, 2600],
  11: (d) => ['hour-' + hour(d.hour), 3.5, 17.6, '#cbf23f', 7, -9, 2300],
  12: () => ['checks', 6, 69, '#ffffff', 8, -7, 1700],
  13: (d) => [d.daily < 60 ? 'notifs-low' : 'notifs-high', 57, 25.5, '#ffe7b0', 9, -8, 1500],
  14: () => ['shares', 9, 9.5, '#252213', 8.4, -4, 3000],
  15: (d) => ['type-' + catKey(d.type), 5.7, d.type.length > 7 ? 69 : 65, '#ffc0a6', ['3 AM Regular', 'Night Owl'].includes(d.type) ? 5.7 : 6.8, -7, 3900],
  end: () => ['finale', 13, 89, '#fffbea', 9, -4, 4300],
  cake: () => ['room-cake', 47, 91, '#b3193f', 7, -3, 2600],
  gumball: () => ['room-gumball', 56, 23.5, '#24204b', 7, -6, 2600],
  signpost: () => ['room-signpost', 64, 91.5, '#fff6df', 7.6, -7, 2600],
  spill: () => ['room-spill', 78, 17, '#fff6df', 9, -9, 2600],
  blend: () => ['cat-other', 47, 32, '#2a2733', 7, -6, 4300],
};

export function noteFor(card) {
  const pick = slides[card.id];
  if (!pick) return null;
  const [id, left, top, color, size, turn, wait] = pick(card.data);
  return { id, style: { left: left + '%', top: top + '%', color, fontSize: size + 'cqw', '--turn': turn + 'deg', '--wait': wait + 'ms' } };
}
