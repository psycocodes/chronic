// What each slide sounds like: the place it's in, and [ms, sound, value] in step with its motion.
import { typed } from './keys.js';
import { snaps } from './puzzle.js';
import { clawTimes as claw } from './claw.js';
import { flips, hops } from './calendar.js';
import { COUNT, TEXTS } from '../lib/finale.js';
import { number } from '../lib/reference-deck.js';

const every = (from, step, times, name) => Array.from({ length: times }, (_, i) => [from + i * step, name, i]);
const slides = {
  1: (d) => ['desk', [...every(60, 55, 7, 'key'), ...typed(d.dayCount >= 2 ? d.dayCount : number(Math.round(d.total / 3600))).map((at) => [at, 'key'])]],
  2: (d) => ['desk', [...flips(d).map((flip) => [flip.at + flip.for * .35, 'page']), ...hops(d).map((at, i) => [at, 'hop', i])]],
  3: () => ['shop', [...every(0, 92, 18, 'print'), [1850, 'clip'], ...every(1700, 120, 5, 'glint')]],
  4: () => ['sky', [[100, 'rise'], [900, 'rise']]],
  5: () => ['keyhole', [[150, 'bolt'], [300, 'tally'], [500, 'swell']]],
  6: () => ['signal', every(200, 170, 9, 'blip')],
  7: () => ['pocket', [[60, 'slide'], [1500, 'buzz'], [2350, 'beep'], [4050, 'buzz'], [9250, 'buzz']]],
  8: () => ['arcade', [[claw.slide, 'motor', 900], [claw.slide + 900, 'clunk'], [claw.drop, 'motor', claw.grip - claw.drop], [claw.grip, 'squish'], [claw.lift, 'motor', claw.end - claw.lift], [claw.end, 'clunk'], [claw.end + 350, 'prize']]],
  9: () => ['office', [[460, 'drawer']]],
  10: () => ['attic', [[600, 'slide'], [2500, 'squish']]],
  11: () => ['tube', [[430, 'thud'], [980, 'static'], [1450, 'tally']]],
  12: () => ['night', [[100, 'whoosh'], [1000, 'flicker'], [1160, 'flicker']]],
  13: () => ['space', [...snaps.map((at, i) => [at, 'snap', i]), [snaps.at(-1) + 700, 'ping'], [snaps.at(-1) + 1300, 'ping']]],
  14: (d) => ['desk', typing(['What you sent out', number(d.shares), ...lines(d.caption)])],
  15: () => ['space', [[0, 'ufo', 1500], [1450, 'beam'], [3050, 'boing']]],
  end: () => ['boot', [...TEXTS.map((text) => [text.at, 'text']), ...every(COUNT, 1000, 3, 'count')]],
  cake: () => ['den', [[400, 'squish'], [1200, 'glint'], [1500, 'glint', 2]]],
  gumball: () => ['arcade', [[200, 'clunk'], ...every(500, 130, 9, 'drip')]],
  signpost: () => ['meadow', [[300, 'thud'], [900, 'clunk'], [1300, 'clunk']]],
  spill: () => ['den', [[850, 'splash'], [1370, 'splash']]],
  blend: () => ['den', [[820, 'splash'], ...every(950, 150, 12, 'drip'), [2850, 'glint']]],
};

// The typewriter's own timetable (motion/14/slide14.js).
function lines(text) {
  const words = text.split(' '); let line = '', i = 0;
  while (i < words.length && (!line || line.length + words[i].length < 33)) line += (line ? ' ' : '') + words[i++];
  return [line, words.slice(i).join(' ')];
}
function typing(rows) {
  const out = [[80, 'ratchet'], [330, 'ratchet']];
  let at = 760;
  rows.filter(Boolean).forEach((row, i, all) => {
    const step = row === rows[1] ? 140 : Math.max(40, Math.min(72, 1250 / row.length));
    [...row].forEach((letter, j) => out.push([at + j * step, letter === ' ' ? 'key' : 'typebar']));
    at += (row.length - 1) * step;
    // The bell at the end of the line, the lever, and the carriage running back. The last page is rolled up instead.
    out.push([at + 60, 'bell'], [at + 130, 'ratchet']);
    if (i === all.length - 1) out.push([at + 360, 'ratchet']); else out.push([at + 360, 'clunk']);
    at += 430;
  });
  return out;
}

export function soundsOf(card) { const [place, cues] = slides[card.id]?.(card.data) ?? [null, []]; return { place, cues }; }
