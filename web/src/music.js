// The soundtrack: one eight-bar tune that keeps playing under the whole site. A place only decides who plays it and
// how, so going from slide to slide changes the band and never the beat. All of it is made with Web Audio, no files.
export const STEP = 60 / 100 / 4; // A sixteenth note.

// Each bar: the bass note, then the chord from low to high, as MIDI numbers.
export const BARS = [
  [36, [60, 64, 67, 71, 74]], [45, [57, 60, 64, 67, 72]], [41, [57, 60, 65, 69, 72]], [43, [59, 62, 67, 69, 74]],
  [40, [59, 64, 67, 71, 74]], [45, [57, 60, 64, 69, 76]], [38, [57, 62, 65, 69, 72]], [43, [60, 62, 65, 67, 74]],
];
// The melody, bar by bar: [sixteenth, note].
export const TUNE = [
  [[0, 76], [3, 74], [6, 72], [10, 67]], [[0, 69], [3, 72], [6, 76], [10, 74]],
  [[0, 72], [3, 69], [6, 72], [10, 77]], [[0, 74], [6, 71], [10, 67], [13, 69]],
  [[0, 79], [3, 76], [6, 74], [10, 71]], [[0, 72], [3, 76], [6, 81], [10, 79]],
  [[0, 77], [3, 76], [6, 74], [10, 72]], [[0, 74], [8, 67], [11, 69], [14, 71]],
];

// Who plays where. In `bass` a 0 is the root and a 2 the fifth; in `keys` and `arp` a digit picks a note of the chord.
// `shy` players sit out every other time round, for pages people stay on.
export const BANDS = {
  meadow: { pad: 1, keys: '0...2...4...3...', lead: 'bell', shy: true },
  den: { pad: .8, bass: '0.....0...2.....', keys: '..1..3....2..4..', kick: 'x.......x.x.....', rim: '....x.......x...', hat: '..x...x...x...x.', lead: 'flute', shy: true },
  desk: { pad: .7, bass: '0.......0.......', keys: '0..2..4..2..3...', hat: '..x...x...x...x.' },
  shop: { pad: .4, bass: '0..0....0..0..2.', keys: '..2...2...3...3.', kick: 'x.......x.......', rim: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  sky: { pad: 1, keys: '0.1.2.3.4.3.2.1.', lead: 'bell' },
  keyhole: { pad: .9, bass: '0.0.....0.0.....', kick: 'x.x.....x.x.....' },
  signal: { pad: .3, bass: '0...0...0...2...', arp: '0123432101234321', kick: 'x...x...x...x...', hat: '..x...x...x...x.' },
  pocket: { bass: '0..0..0...0.2...', keys: '....2.......3.4.', kick: 'x.....x...x.....', clap: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.' },
  arcade: { bass: '0.0.2.0.0.0.2.0.', arp: '0.2.4.2.0.2.4.2.', kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.', lead: 'chip' },
  office: { pad: .4, bass: '0.....2.0.....2.', keys: '0..2..2...2..2..', rim: 'x..x..x...x..x..', hat: 'x.x.x.x.x.x.x.x.', lead: 'flute' },
  attic: { pad: .6, lead: 'box' },
  tube: { pad: .7, bass: '0.......0.......', arp: '0...4...2...3...', kick: 'x.......x.......' },
  night: { pad: 1, bass: '0...............', keys: '......4.......3.' },
  space: { pad: .9, bass: '0.....0...0...2.', arp: '0.2.4.2.1.3.4.3.', kick: 'x.....x...x.....', clap: '....x.......x...', hat: '..x...x...x...x.', lead: 'bell' },
  boot: { pad: 1, bass: '0...0...0...0...', arp: '0123432101234321', kick: 'x...x...x...x...', hat: 'xxxxxxxxxxxxxxxx' },
};

/** Everything a band plays on one sixteenth, as [instrument, MIDI note, loudness]. */
export function notesAt(band, step) {
  const bar = Math.floor(step / 16) % BARS.length, at = step % 16, [root, chord] = BARS[bar], out = [];
  if (!band) return out;
  if (band.pad && at === 0) for (const note of chord) out.push(['pad', note, band.pad]);
  if (band.bass?.[at] > -1) out.push(['bass', root + (band.bass[at] === '2' ? 7 : 0), 1]);
  for (const part of ['keys', 'arp']) if (band[part]?.[at] > -1) out.push([part, chord[band[part][at]] + (part === 'arp' ? 12 : 0), at % 4 ? .75 : 1]);
  for (const drum of ['kick', 'clap', 'rim', 'hat']) if (band[drum]?.[at] === 'x') out.push([drum, 0, at % 4 ? .7 : 1]);
  if (band.lead && !(band.shy && Math.floor(step / 128) % 2 === 0)) for (const [when, note] of TUNE[bar]) if (when === at) out.push([band.lead, note, 1]);
  return out;
}

// [waves as [shape, times the note, loudness], attack, release, lowpass, how much goes to the echo]
const players = {
  pad: [[['triangle', 1, .016], ['sine', 1.003, .012]], .5, 2.3, 1100, 0],
  bass: [[['triangle', 1, .15]], .01, .3, 420, 0],
  keys: [[['sine', 1, .05], ['sine', 2, .012], ['triangle', 4, .004]], .004, .55, 4000, .3],
  arp: [[['square', 1, .009]], .004, .13, 2000, .35],
  bell: [[['sine', 1, .04], ['sine', 3, .008]], .004, 1.1, 6000, .4],
  box: [[['sine', 2, .035], ['sine', 8, .006]], .003, .9, 9000, .4],
  chip: [[['square', 1, .017]], .004, .17, 3400, .2],
  flute: [[['triangle', 1, .036], ['sine', 2, .006]], .05, .4, 2400, .3],
};
const drums = { clap: ['bandpass', 1500, .11, .12], rim: ['bandpass', 2300, .06, .03], hat: ['highpass', 7500, .022, .035] };

/** `loop` is a buffer of noise for the drums. */
export function soundtrack(ctx, out, loop) {
  const bus = ctx.createGain(), echo = ctx.createDelay(1), back = ctx.createGain();
  echo.delayTime.value = STEP * 3; back.gain.value = .32;
  echo.connect(back).connect(echo); echo.connect(bus); bus.connect(out);
  let band = null, step = 0, next = 0, timer = 0;

  const fade = (t, peak, attack, release, to) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + attack + release);
    gain.connect(to);
    return gain;
  };
  const start = (source, t, long) => { source.start(t); source.stop(t + long + .02); };
  const play = (t, [name, note, loud]) => {
    if (name === 'kick') {
      const wave = ctx.createOscillator();
      wave.frequency.setValueAtTime(125, t); wave.frequency.exponentialRampToValueAtTime(46, t + .11);
      wave.connect(fade(t, .19 * loud, .003, .2, bus)); start(wave, t, .21);
    } else if (drums[name]) {
      const [type, frequency, peak, long] = drums[name], source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      source.buffer = loop; source.loop = true; filter.type = type; filter.frequency.value = frequency;
      source.connect(filter).connect(fade(t, peak * loud, .001, long, bus)); start(source, t, long);
    } else {
      const [waves, attack, release, cutoff, wet] = players[name], filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = cutoff; filter.connect(bus);
      if (wet) { const send = ctx.createGain(); send.gain.value = wet; filter.connect(send).connect(echo); }
      for (const [shape, times, peak] of waves) {
        const wave = ctx.createOscillator();
        wave.type = shape; wave.frequency.value = 440 * 2 ** ((note - 69) / 12) * times;
        wave.connect(fade(t, peak * loud, attack, release, filter)); start(wave, t, attack + release);
      }
    }
  };
  const ahead = () => {
    const now = ctx.currentTime;
    // After a stall, drop the missed notes and stay on the beat.
    while (next < now) { step++; next += STEP; }
    while (next < now + .3) { for (const note of notesAt(band, step)) play(next + (step % 2 ? STEP * .14 : 0), note); step++; next += STEP; }
  };
  return {
    /** Hands the tune to another band, or stops it with null. */
    play(name) {
      band = BANDS[name] ?? null;
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now); bus.gain.setTargetAtTime(band ? 2 : 0, now, band ? .25 : .12);
      if (!band) { clearInterval(timer); timer = 0; return; }
      if (timer) return;
      step = 0; next = now + .08; ahead(); timer = setInterval(ahead, 80);
    },
  };
}
