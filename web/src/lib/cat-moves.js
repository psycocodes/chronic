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

// Still for a beat, then round and round at a bit over three turns a second, like the video.
const SPIN = 5.6, TURNS = 13;
export function spin(t) {
  const p = every(t, SPIN), run = clamp((p - .6) / 4.1);
  // Quick to start, quick to stop, and always back to the front.
  const wind = .07, area = 1 - wind, done = run < wind ? run * run / 2 / wind : run > 1 - wind ? area - (1 - run) ** 2 / 2 / wind : run - wind / 2;
  return { turn: done / area * TURNS * 2 * PI, fast: clamp(min(run, 1 - run) / wind) };
}

// One ear, then the other: paw up, grab, throw, and a moment later they are back.
const THROW = 5.2;
// `side` is how far the paw has to pull it across.
function thrown(p, at, side) {
  const fly = clamp((p - at) / 1.05), back = p - (at < 1.5 ? 3.75 : 3.95);
  if (back > 0) return [0, 0, 0, 0, 0, 0, 1 - exp(-back * 9) * Math.cos(back * 17)];
  if (p < at - .22) return [0, 0, 0, 0, 0, 0, 1];
  if (p < at) { const pull = span(p, at - .22, at); return [0, 0, .4 * pull, side * pull, .02 * pull, .1 * pull, 1]; }
  if (fly >= 1) return gone;
  return [fly * 5, fly * 3, .4 + fly * 9, side - fly * 1.25, .02 + fly * 1.15 - fly * fly * .62, .1 + fly * .2, 1 - span(fly, .75, 1)];
}

const moves = {
  'deep-scroller'(t) {
    const { turn, fast } = spin(t);
    return { all: [0, turn, 0, 0, fast * .012 * abs(sin(t * 21)), 0, 1], head: [fast * .1, 0, fast * .1 * sin(t * 21)], tail: [.15 * fast, 0, sin(t * (fast ? 21 : 2.4)) * mix(.12, .4, fast)] };
  },
  'main-character': (t) => ({
    head: [sin(t * 1.3) * .05 - .04, sin(t * .7) * .34, sin(t * 1.1) * .05], tail: [0, 0, sin(t * 2.2) * .22],
    crown: [0, 0, sin(t * 2.6) * .03, 0, .03 * bell(every(t, 4), 2, 2.5), 0], cape: [-.05 - .06 * (1 + sin(t * 1.9)), 0, sin(t * 1.4) * .04],
  }),
  pacer(t) {
    const beat = t * PI * 2 * 1.9, hit = abs(sin(beat / 2));
    const note = (late) => { const p = every(t, 2.1, late) / 2.1; return [0, sin(p * 9) * .5, sin(p * 7) * .3, .05 * sin(p * 6), p * .34, 0, bell(p, 0, 1) ** .5]; };
    return { all: [0, 0, sin(beat / 2) * .035, 0, .018 * hit, 0, 1], head: [.2 * (1 - hit) - .06, sin(beat / 4) * .16, sin(beat / 2) * .13], tail: [0, 0, sin(beat / 2) * .3], note0: note(0), note1: note(1.05) };
  },
  doomscroller(t) {
    const swipe = floor(t / .9) + ease(every(t, .9) / .32), out = { head: [.24 + sin(t * .9) * .03, sin(t * .5) * .05, 0], tail: [0, sin(t * 1.6) * .25, 0] };
    // The feed climbs the phone, which leans back by 52 degrees. A post shrinks away at the top and grows in at the bottom.
    for (let i = 0; i < 4; i++) {
      const row = every(i - swipe, 4), at = row > 3.5 ? row - 4 : row, shift = (i - at) * .0736;
      out['post' + i] = [0, 0, 0, 0, shift * .616, -shift * .788, 1 - 2 * abs(at - max(0, min(3, at)))];
    }
    return out;
  },
  'night-owl'(t) {
    const p = every(t, 4.4), go = span(p, 1.3, 1.7) * (1 - span(p, 3.3, 3.8)), flap = go * (.85 + .75 * sin(p * 19));
    return { all: [0, 0, 0, 0, go * (.05 + .02 * sin(p * 19 + 2)), 0, 1], head: [0, mix(sin(t * .8) * .5, 0, go), sin(t * .9) * .08], 'wing-right': [0, 0, flap + .02 * sin(t * 2)], 'wing-left': [0, 0, -flap - .02 * sin(t * 2)] };
  },
  'group-chat-mvp'(t) {
    const p = every(t, 3.4), wag = bell(p, .3, 2.1) ** .4;
    return { head: [-.06 * wag, sin(t * .8) * .12, sin(t * 1.2) * .05], hand: [0, 0, wag * sin(p * 12) * .2 - .04, 0, .05 * wag, 0], glasses: [0, 0, 0, 0, .025 * bell(p, 2.3, 2.9), 0], tail: [0, sin(t * 2) * .3, 0] };
  },
  checker(t) {
    const p = every(t, 3.6), push = span(p, .3, .5) * (1 - span(p, 2.4, 2.9)), pop = exp(-max(0, p - .5) * 6) * sin(max(0, p - .5) * 22);
    return { head: [0, sin(t * .7) * .16, .07 * push], paw: [-.26 + push * .26 + pop * .05, 0, 0, 0, -.05 * (1 - push), .1 * push + pop * .04, 1], tail: [0, sin(t * 2.1) * .35, 0] };
  },
  'night-texter'(t) {
    const p = every(t, 2.6), lick = bell(p, 1.7, 2.3), show = (i) => { const q = every(t, 4.4) - .3 - i * .7; return [0, 0, 0, 0, 0, 0, q < 0 ? 0 : q > 3.7 - i * .7 ? 0 : 1 - exp(-q * 12) * Math.cos(q * 18)]; };
    return { head: [sin(t * .8) * .04, .1 + sin(t * .6) * .14, .05 * sin(t * 1.4) + .06 * lick], tongue: [-.5 * lick, 0, .16 * sin(t * 3) * (1 - lick)], phone: [0, 0, sin(t * 31) * .025 * bell(every(t, 4.4), .3, 2.6)], text0: show(0), text1: show(1), text2: show(2), text3: show(3), tail: [0, sin(t * 2.3) * .3, 0] };
  },
  '3-am-regular'(t) {
    const p = every(t, 3), ring = bell(p, .5, 1.7) ** .3, blink = sin(t * 60);
    return { head: [-.05, sin(t * .5) * .1 - .16 * ring, .12 + .05 * sin(t)], tongue: [.25 + .2 * sin(t * 6), 0, .1 * sin(t * 4)], clock: [0, 0, ring * blink * .07, 0, ring * abs(sin(t * 31)) * .02, 0], hammer: [0, 0, ring * blink * .7], 'ear-left': [0, 0, .25 * bell(p, .5, .9)], 'ear-right': [0, 0, -.25 * bell(p, .55, .95)], tail: [0, sin(t * 2) * .2, 0] };
  },
  'light-sleeper'(t) {
    const p = every(t, THROW), swing = (at) => span(p, at - .75, at - .25) * (1 - span(p, at - .02, at + .13)), up = max(swing(1.1), swing(2.35)), after = max(bell(p, 1.08, 1.75), bell(p, 2.33, 3));
    return {
      head: [-.05 * after, sin(t * .9) * .06, .14 * up - .1 * after], body: [0, 0, .03 * up - .03 * after], arm: [0, 0, -1.2 * up + .35 * after, .03 * up, .02 * up, .12 * up, 1 + .6 * up],
      'ear-left': thrown(p, 1.1, -.03), 'ear-right': thrown(p, 2.35, -.24),
      dash0: [0, 0, 0, -.1 * after, .06 * after, 0, after > 0 ? after ** .4 : 0], dash1: [0, 0, 0, -.14 * after, .04 * after, 0, after > 0 ? after ** .4 : 0], tail: [0, sin(t * 2.4) * .3, 0],
    };
  },
  'binge-watcher'(t) {
    const p = every(t, 4.2), push = span(p, 1.5, 1.9) * (1 - span(p, 3.2, 3.9));
    return { head: [.05 + .1 * push, -.24 * push + sin(t * .7) * .06, -.09 * push + .03 * sin(t)], plate: [0, .5 * push, 0, 0, .008 * bell(p, 1.5, 1.8), .05 * push], paws: [-.06 * push, 0, 0, 0, .012 * bell(p, 1.4, 1.8), .03 * push] };
  },
};

/** How it sits in a picture. */
const rest = { 'light-sleeper': { dash0: gone, dash1: gone }, pacer: {} };

export const poseOf = (name, t) => (t > 0 ? moves[name](t) : rest[name] ?? {});
export const CAT_KEYS = Object.keys(moves);
