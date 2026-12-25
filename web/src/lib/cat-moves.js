// What each cat does once the beam has put it down. `t` is seconds since it landed.
// A move is { part: [turn x, y, z, shift x, y, z, size] } in radians and shares of the cat's height; `all` moves the whole cat.
const { sin, abs, max, min, PI, exp, floor } = Math;
const clamp = (t) => max(0, min(1, t));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
/** Up at `a`, down again by `b`. */
const bell = (t, a, b) => sin(PI * clamp((t - a) / (b - a)));
const every = (t, seconds, late = 0) => ((t - late) % seconds + seconds) % seconds;
const gone = [0, 0, 0, 0, 0, 0, 0];

// One ear, then the other: paw up, grab, throw, and a moment later they are back.
const THROW = 5.2;
// `side` is how far the paw has to pull it across.
// In a small picture the ear shrinks before it reaches the edge; on the slide there's room to watch it go.
function thrown(p, at, side, small) {
  const fly = clamp((p - at) / 1.05), back = p - (at < 1.5 ? 3.75 : 3.95);
  if (back > 0) return [0, 0, 0, 0, 0, 0, 1 - exp(-back * 9) * Math.cos(back * 17)];
  if (p < at - .22) return [0, 0, 0, 0, 0, 0, 1];
  if (p < at) { const pull = span(p, at - .22, at); return [0, 0, .4 * pull, side * pull, .02 * pull, .1 * pull, 1]; }
  if (fly >= 1) return gone;
  return [fly * 5, fly * 3, .4 + fly * 9, side - fly * 1.25, .02 + fly * 1.15 - fly * fly * .62, .1 + fly * .2, 1 - (small ? span(fly, .05, .4) : span(fly, .75, 1))];
}

// The paper the Deep Scroller prints: down from its paws, round the bend and out over the floor. Height and depth of each corner, as in tools/cats.
const PAPER = [[57.4, 25.4], [72, 26.4], [82, 28.4], [85.4, 33], [86.2, 40], [86.4, 50]].map(([y, z]) => [(57.4 - y) / 81, (z - 25.4) / 81]);
const LEGS = PAPER.slice(1).map(([y, z], i) => [y - PAPER[i][0], z - PAPER[i][1]]), LONG = LEGS.reduce((sum, leg) => sum + Math.hypot(...leg), 0);
function onPaper(share) {
  let left = share * LONG, i = 0;
  while (i < LEGS.length - 1 && left > Math.hypot(...LEGS[i])) left -= Math.hypot(...LEGS[i++]);
  const [dy, dz] = LEGS[i], part = left / Math.hypot(dy, dz);
  return [-Math.atan2(dz, -dy), 0, 0, 0, PAPER[i][0] + dy * part, PAPER[i][1] + dz * part, ease(share * 12) * ease((1 - share) * 12)];
}

const moves = {
  'deep-scroller'(t) {
    const out = { head: [.1 + sin(t * 1.1) * .05, sin(t * .6) * .07, sin(t * .9) * .04], printer: [0, 0, 0, 0, abs(sin(t * 9)) * .004, 0], 'arm-left': [sin(t * 3) * .05, 0, 0], 'arm-right': [-sin(t * 3) * .05, 0, 0] };
    for (let i = 0; i < 6; i++) out['post' + i] = onPaper(every(t * .42 + i + .55, 6) / 6);
    return out;
  },
  'main-character'(t) {
    const p = every(t, 4.6), proud = span(p, .6, 1.1) * (1 - span(p, 3, 3.6));
    return { head: [-.1 * proud + sin(t * 1.3) * .03, sin(t * .7) * .26, sin(t * 1.1) * .05], crown: [0, 0, sin(t * 2.6) * .03, 0, .05 * bell(p, 3.5, 4), 0], cape: [.05 + .07 * sin(t * 1.9), 0, sin(t * 1.4) * .04], 'arm-left': [0, 0, -.5 * proud], 'arm-right': [0, 0, .5 * proud] };
  },
  pacer(t) {
    const beat = t * PI * 2 * 1.9, hit = abs(sin(beat / 2)), swing = sin(beat / 2);
    const note = (late) => { const p = every(t, 2.1, late) / 2.1; return [0, sin(p * 9) * .5, sin(p * 7) * .3, .05 * sin(p * 6), p * .2 - .06, 0, bell(p, 0, 1) ** .5]; };
    return { all: [0, 0, swing * .04, 0, .02 * hit, 0, 1], head: [.16 * (1 - hit) - .06, sin(beat / 4) * .16, swing * .11], 'arm-left': [0, 0, -.55 - .45 * swing], 'arm-right': [0, 0, .55 - .45 * swing], note0: note(0), note1: note(1.05) };
  },
  doomscroller(t) {
    const swipe = floor(t / .9) + ease(every(t, .9) / .32), flick = bell(every(t, .9), 0, .32), thump = exp(-every(t, 1.8) * 5) * abs(sin(every(t, 1.8) * 16));
    const out = { head: [.1 + sin(t * .9) * .03, .12 + sin(t * .5) * .05, .03], 'arm-right': [-.04 * flick, 0, .03 * flick], badge: [0, 0, 0, 0, 0, 0, 1 + .45 * thump] };
    // The feed climbs the tilted phone. A post shrinks away at the top and grows in at the bottom.
    for (let i = 0; i < 4; i++) {
      const row = every(i - swipe, 4), at = row > 3.25 ? row - 4 : row, shift = (i - at) * .1195;
      out['post' + i] = [0, 0, 0, shift * .298, shift * .954, -shift * .03, max(0, 1 - 2 * abs(at - max(0, min(2, at))))];
    }
    return out;
  },
  'night-owl'(t) {
    const p = every(t, 4.4), go = span(p, 1.3, 1.7) * (1 - span(p, 3.3, 3.8)), flap = go * (1 + .75 * sin(p * 19));
    return { all: [0, 0, 0, 0, go * (.06 + .02 * sin(p * 19 + 2)), 0, 1], head: [0, mix(sin(t * .8) * .4, 0, go), sin(t * .9) * .08], 'wing-right': [0, 0, flap + .04 + .04 * sin(t * 2)], 'wing-left': [0, 0, -flap - .04 - .04 * sin(t * 2)], moon: [0, sin(t * .9) * .5, sin(t * 1.2) * .12, 0, .012 * sin(t * 1.5), 0], star: [0, t * 1.6, 0, 0, .02 * sin(t * 1.9), 0, 1 + .12 * sin(t * 5)] };
  },
  'group-chat-mvp'(t) {
    const p = every(t, 3.4), wag = bell(p, .3, 2.1) ** .4, dot = (i) => [0, 0, 0, 0, .025 * max(0, sin(t * 6 - i * .9)), 0];
    return { head: [-.06 * wag, sin(t * .8) * .12, sin(t * 1.2) * .05], 'arm-left': [0, 0, -.12 * wag], hand: [0, 0, wag * sin(p * 12) * .2, 0, .04 * wag, 0], glasses: [0, 0, 0, 0, .025 * bell(p, 2.3, 2.9), 0], bubble: [0, sin(t * 1.3) * .25, sin(t * 1.7) * .05, 0, .012 * sin(t * 2.1), 0], dot0: dot(0), dot1: dot(1), dot2: dot(2) };
  },
  checker(t) {
    const p = every(t, 3.2), look = span(p, .3, .6) * (1 - span(p, 1.9, 2.4)), pop = exp(-max(0, p - .7) * 5) * sin(max(0, p - .7) * 20);
    return { head: [.12 * look, .26 * look + sin(t * .7) * .06 * (1 - look), -.08 * look], 'arm-right': [-.7 * look, 0, .12 * look, 0, .03 * look, .04 * look], tick: [0, 0, 0, 0, 0, 0, 1 + .8 * pop], 'arm-left': [0, 0, -.08 - .06 * sin(t * 2)] };
  },
  'night-texter'(t) {
    const buzz = bell(every(t, 3.6), .3, 2.4), show = (i) => { const q = every(t, 3.6) - .3 - i * .9; return [0, 0, 0, 0, 0, 0, q < 0 || q > 3 - i * .9 ? 0 : 1 - exp(-q * 12) * Math.cos(q * 18)]; };
    return { head: [sin(t * .8) * .04, -.12 + sin(t * .6) * .1, .05 * sin(t * 1.4)], tongue: [.12 * sin(t * 5), 0, .14 * sin(t * 3)], 'arm-left': [0, 0, -.06 * buzz + sin(t * 31) * .02 * buzz], 'arm-right': [0, 0, .1 + .1 * sin(t * 2)], text0: show(0), text1: show(1) };
  },
  '3-am-regular'(t) {
    const p = every(t, 3), ring = bell(p, .7, 1.9) ** .3, blink = sin(t * 60);
    return { head: [-.05, sin(t * .5) * .1 + .14 * ring, .06 * sin(t) - .05 * ring], tongue: [.2 * sin(t * 6), 0, .12 * sin(t * 4)], clock: [0, 0, ring * blink * .06, 0, ring * abs(sin(t * 31)) * .02, 0], minute: [0, 0, -2 * PI * span(p, 0, .7)], hammer: [0, 0, ring * blink * .5], 'arm-left': [0, 0, -.9 * ring + ring * blink * .08], 'arm-right': [0, 0, .5 * ring - ring * blink * .08] };
  },
  'light-sleeper'(t, small) {
    const p = every(t, THROW), swing = (at) => span(p, at - .75, at - .25) * (1 - span(p, at - .02, at + .13)), up = max(swing(1.1), swing(2.35)), after = max(bell(p, 1.08, 1.75), bell(p, 2.33, 3));
    return {
      head: [-.05 * after, sin(t * .9) * .06, .14 * up - .1 * after], body: [0, 0, .03 * up - .03 * after], arm: [0, 0, -1.2 * up + .25 * after, .05 * up, .03 * up, .12 * up, 1 + .5 * up], 'arm-right': [0, 0, .06 * sin(t * 2)],
      'ear-left': thrown(p, 1.1, -.09, small), 'ear-right': thrown(p, 2.35, -.36, small), pillow: [0, 0, sin(t * 1.3) * .02, 0, 0, 0, 1 + .03 * after], star: [0, sin(t * 1.2) * .5, sin(t * 1.6) * .12, 0, .02 * sin(t * 2), 0],
    };
  },
  'binge-watcher'(t) {
    const pop = (late) => { const p = every(t, 1.7, late); return [p * 5, 0, p * 3, 0, .16 * bell(p, 0, .7), 0]; }, tap = bell(every(t, 2.8), .4, 1.3) * abs(sin(t * 9));
    return { head: [sin(t * .7) * .04, sin(t * .5) * .1, .05 * sin(t * .9)], paw: [0, 0, .05 * tap, 0, -.012 * tap, 0], pop0: pop(0), pop1: pop(.6), pop2: pop(1.15), tail: [0, sin(t * 2) * .2, sin(t * 2.4) * .22] };
  },
};

/** What every cat does on the side: ears that flick, one after the other, eyes that blink and a tail. */
function alive(name, t) {
  const flick = (late, side) => { const p = every(t, 3.1, late), hit = bell(p, 0, .16) + .7 * bell(p, .2, .34); return [-.12 * hit, .35 * side * hit, side * (.3 * hit + .035 * sin(t * 1.7 + late))]; };
  const p = every(t + 1.2, 3.9), lid = p < .13 || (p > .3 && p < .4) ? [0, 0, 0, 0, 0, 0, 1] : gone;
  return { 'ear-left': flick(.7, 1), 'ear-right': flick(1.5 + name.length % 3 * .4, -1), lid0: lid, lid1: lid, tail: [0, sin(t * 2.1) * .3, sin(t * 1.6) * .12] };
}
export const EVERY_CAT = Object.keys(alive('', 0));

/** How it sits in a picture: eyes open, and the Light Sleeper's ears already in the air. */
const shut = { lid0: gone, lid1: gone };
const rest = {
  'light-sleeper': { 'ear-left': [0, 0, -.105, -.071, .121, 0, 1], 'ear-right': [0, 0, -1.396, -.568, -.022, 0, 1] },
  doomscroller: { post3: gone }, 'deep-scroller': moves['deep-scroller'](0),
};

/** `t` is seconds since it landed; exactly 0 is the picture. */
export const poseOf = (name, t, small) => (t === 0 ? { ...shut, ...rest[name] } : { ...alive(name, max(0, t)), ...moves[name](max(0, t), small) });
export const CAT_KEYS = Object.keys(moves);
