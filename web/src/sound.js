// Every sound on the site is made here with Web Audio, no files. It starts with the first tap, because browsers
// allow it no sooner, and stays off if the person muted it or asked their device for reduced motion.
import { useSyncExternalStore } from 'react';
import { soundtrack } from './music.js';

const KEY = 'chronic.sound';
let ctx, master, beds, hiss, out, music;
const live = new Set(); // Every scheduled one-off, so leaving a slide can stop them.
const subs = new Set();
const browser = typeof window !== 'undefined';
const saved = browser && localStorage.getItem(KEY);
let on = browser && (saved ? saved === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches);
let lastTap = 0;
let waiting = null; // Cues asked for before the browser let us play: { from, list }.
let bed = null, wanted = null;

function audio() {
  if (ctx) return ctx;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  ctx = new Context();
  const squash = out = ctx.createDynamicsCompressor();
  squash.threshold.value = -18; squash.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = .9;
  beds = ctx.createGain(); beds.gain.value = .6;
  master.connect(squash); beds.connect(squash); squash.connect(ctx.destination);
  hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  music = soundtrack(ctx, squash, hiss);
  ctx.onstatechange = () => { if (ctx.state === 'running') catchUp(); };
  return ctx;
}
const running = () => on && ctx?.state === 'running';
const wake = () => { if (on && audio() && ctx.state !== 'running') ctx.resume().catch(() => {}); };
function catchUp() {
  if (waiting) { const { from, list } = waiting; waiting = null; schedule(list, performance.now() - from); }
  if (wanted !== (bed?.name ?? null)) startBed(wanted);
}
function schedule(list, late = 0) {
  for (const [ms, name, value] of list) if (ms >= late) make(name, ctx.currentTime + (ms - late) / 1000, value);
}
function make(name, at, value) { try { recipes[name]?.(at, value); } catch { /* Sound is decoration; it never breaks the page. */ } }

export const sound = {
  get on() { return on; },
  set(next) {
    on = next;
    localStorage.setItem(KEY, next ? 'on' : 'off');
    if (next) { wake(); if (running()) catchUp(); } else { stopAll(); endBed(.15); music?.play(null); }
    subs.forEach((notify) => notify());
  },
  wake,
  play(name, delay = 0) {
    if (!running()) return;
    if (name === 'tap') { const now = performance.now(); if (now - lastTap < 80) return; lastTap = now; }
    make(name, ctx.currentTime + delay / 1000);
  },
  /** Plays a slide's sounds in step with its motion: [[ms, name, value], …], counted from now. */
  cue(list) {
    if (running()) schedule(list);
    else waiting = { from: performance.now(), list };
  },
  stop() { waiting = null; stopAll(); },
  /** The site's sound as a track for a film. Null while muted. */
  record() {
    if (!running()) return null;
    const tape = ctx.createMediaStreamDestination(), [track] = tape.stream.getAudioTracks();
    out.connect(tape);
    const end = track.stop.bind(track);
    track.stop = () => { track.stop = end; out.disconnect(tape); end(); };
    return track;
  },
  /** Holds everything, notes included, while a film gets its next slide ready. */
  async rest(still) { if (ctx && on) await (still ? ctx.suspend() : ctx.resume()).catch(() => {}); },
  /** The music and the quiet noise of a place, faded over from the last one. Pass null for silence. */
  ambience(name) { wanted = name; if (running() && name !== bed?.name) startBed(name); },
};
export const useSound = () => useSyncExternalStore((notify) => { subs.add(notify); return () => subs.delete(notify); }, () => on);

/** What a page sounds like while no slide is playing. */
export const placeOf = (path) => (path.startsWith('/r/') || path === '/room' || path === '/keepsake' || ((path === '/me' || path === '/done') && localStorage.getItem('chronic.seen') !== '0') ? 'den' : path === '/debug' ? null : 'meadow');

if (browser) {
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, (event) => {
    wake();
    if (type === 'keydown' ? event.key === 'Enter' : event.button === 0) {
      const button = event.target.closest?.('button, a.btn, [role=button], summary');
      if (button && !button.disabled) sound.play('tap', 0);
    }
  }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend().catch(() => {}); else wake(); });
}

function stopAll() {
  for (const source of live) { try { source.stop(); } catch { /* Already stopped. */ } }
  live.clear();
}
const track = (source, until) => { live.add(source); source.onended = () => { live.delete(source); source.disconnect(); }; source.stop(until); };
function shape(t, peak, attack, release) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, t + attack + release);
  gain.connect(master);
  return gain;
}
function tone(t, type, from, to, peak, attack, release, through) {
  const wave = ctx.createOscillator();
  wave.type = type;
  wave.frequency.setValueAtTime(from, t);
  if (to !== from) wave.frequency.exponentialRampToValueAtTime(to, t + attack + release);
  const gain = shape(t, peak, attack, release);
  if (through) { const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = through; wave.connect(filter).connect(gain); } else wave.connect(gain);
  wave.start(t); track(wave, t + attack + release + .01);
}
function noise(t, type, freqs, q, peak, attack, release) {
  const source = ctx.createBufferSource(); source.buffer = hiss; source.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.Q.value = q;
  filter.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((value, i, all) => filter.frequency.exponentialRampToValueAtTime(value, t + (attack + release) * (i + 1) / all.length));
  source.connect(filter).connect(shape(t, peak, attack, release));
  source.start(t, Math.random() * 2); track(source, t + attack + release + .01);
}
const any = (low, high) => low + Math.random() * (high - low);

const recipes = {
  tap: (t) => { noise(t, 'highpass', [2600], .6, .05, .001, .016); tone(t, 'sine', 420, 210, .07, .002, .04); },
  whoosh: (t) => noise(t, 'bandpass', [650, 2200, 900], .7, .07, .055, .175),
  whooshBack: (t) => noise(t, 'bandpass', [900, 2200, 650], .7, .07, .055, .175),
  shutter: (t) => { noise(t, 'highpass', [3200], .7, .12, .001, .03); noise(t + .07, 'bandpass', [1800], .8, .12, .001, .05); },
  // A keycap: the click, then the board underneath.
  key: (t) => { const by = any(.9, 1.12); noise(t, 'bandpass', [3400 * by], 1.1, .13, .001, .022); tone(t + .004, 'sine', 205 * by, 120 * by, .16, .002, .05); },
  typebar: (t) => { const by = any(.92, 1.1); noise(t, 'bandpass', [2300 * by], .8, .16, .001, .03); tone(t, 'square', 310 * by, 150, .035, .001, .035, 1400); noise(t + .03, 'highpass', [5000], .7, .03, .001, .02); },
  bell: (t) => { for (const [f, g] of [[2093, .07], [4180, .035], [5600, .015]]) tone(t, 'sine', f, f, g, .002, 1.1); },
  ratchet: (t) => { for (let i = 0; i < 7; i++) noise(t + i * .026, 'bandpass', [1500 + i * 60], 2, .06, .001, .012); },
  page: (t) => { const by = any(.85, 1.15); noise(t, 'bandpass', [700 * by, 3600 * by, 1500], .55, .13, .05, .2); noise(t + .2, 'lowpass', [900, 300], .6, .09, .004, .07); },
  hop: (t, step = 0) => { const f = [523, 587, 659, 784, 1047][step] ?? 523; tone(t, 'triangle', f, f, .1, .004, step === 4 ? .7 : .18); tone(t, 'sine', f * 2, f * 2, .03, .004, .22); },
  // One pass of a dot-matrix printer.
  print: (t) => { noise(t, 'bandpass', [2700, 3100], 3, .07, .004, .055); tone(t, 'sawtooth', 190, 210, .012, .004, .05, 900); },
  clip: (t) => { noise(t, 'bandpass', [2100], 2, .16, .001, .03); tone(t + .05, 'triangle', 1250, 980, .05, .001, .09); },
  glint: (t, step = 0) => { const f = 1568 * 1.122 ** (step * 2); tone(t, 'sine', f, f, .035, .003, .5); tone(t + .05, 'sine', f * 1.5, f * 1.5, .02, .003, .5); },
  rise: (t) => { noise(t, 'bandpass', [260, 900], .5, .06, .5, 1.3); for (let i = 0; i < 4; i++) tone(t + .15 + i * .2, 'sine', 330 + i * 70, 520 + i * 90, .022, .04, .22); },
  bolt: (t) => { tone(t, 'square', 140, 70, .06, .002, .07, 700); noise(t, 'bandpass', [1300], 1.4, .13, .001, .04); noise(t + .12, 'bandpass', [2300], 1.6, .1, .001, .05); },
  swell: (t) => { for (const f of [196, 293.7, 392]) tone(t, 'sine', f, f, .04, .7, 1.8); },
  tally: (t) => { let at = 0; for (let i = 0; i < 18; i++) { tone(t + at, 'triangle', 900 + i * 14, 900 + i * 14, .022, .001, .02); at += .042 + i * .0042; } },
  blip: (t) => { const f = [660, 880, 990, 1320][Math.floor(Math.random() * 4)]; tone(t, 'square', f, f, .012, .002, .05, 2600); },
  buzz: (t) => { for (let i = 0; i < 2; i++) tone(t + i * .36, 'sawtooth', 152, 150, .085, .02, .24, 420); },
  beep: (t) => [988, 1319, 1175, 1568].forEach((f, i) => tone(t + i * .11, 'square', f, f, .022, .002, .085, 3200)),
  motor: (t, long = 900) => { const s = long / 1000; tone(t, 'sawtooth', 88, 104, .06, s * .2, s * .8, 520); noise(t, 'bandpass', [1200, 1500], 3, .025, s * .2, s * .8); },
  clunk: (t) => { tone(t, 'sine', 120, 62, .18, .002, .12); noise(t, 'bandpass', [1700], 1.5, .09, .001, .04); },
  squish: (t) => noise(t, 'lowpass', [1300, 320], .6, .16, .015, .13),
  prize: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * .08, 'triangle', f, f, .06, .004, .24)),
  drawer: (t) => { noise(t, 'lowpass', [240, 620, 260], .7, .3, .3, 1.35); noise(t, 'bandpass', [1500, 2300, 1200], 4, .03, .3, 1.3); tone(t + 1.62, 'sine', 92, 48, .24, .003, .18); noise(t + 1.62, 'bandpass', [900], 1, .12, .001, .06); },
  slide: (t) => noise(t, 'bandpass', [1300, 2700, 1700], .5, .085, .5, 1.3),
  thud: (t) => { tone(t, 'sine', 88, 38, .34, .003, .24); noise(t, 'lowpass', [700, 180], .7, .2, .002, .16); },
  static: (t) => { noise(t, 'highpass', [1800], .5, .06, .02, .42); tone(t, 'sine', 9000, 12500, .004, .1, .8); },
  flicker: (t) => [0, .1, .19, .31].forEach((at, i) => { noise(t + at, 'bandpass', [3100], 2, .045, .002, .03 + i * .012); tone(t + at, 'sawtooth', 120, 120, .025, .002, .05, 1500); }),
  snap: (t, step = 0) => { const f = 261.6 * 1.0595 ** [0, 2, 4, 7, 9][step % 5] * (step > 9 ? 2 : 1); noise(t, 'bandpass', [2500], 1.2, .1, .001, .02); tone(t, 'triangle', f, f, .055, .002, .13); },
  ping: (t) => { tone(t, 'sine', 1175, 1175, .045, .003, .22); tone(t + .09, 'sine', 1568, 1568, .045, .003, .35); },
  ufo: (t, long = 1500) => { const s = long / 1000; for (let i = 0; i < s * 7; i++) tone(t + i / 7, 'sine', i % 2 ? 520 : 610, i % 2 ? 610 : 520, .03, .05, .1); noise(t, 'bandpass', [420, 900], 1.6, .03, s * .4, s * .6); },
  beam: (t) => { for (const f of [220, 277, 330]) tone(t, 'sawtooth', f, f * 2, .014, .5, 1.1, 1500); },
  boing: (t) => { tone(t, 'sine', 150, 330, .14, .01, .12); tone(t + .12, 'sine', 330, 210, .08, .01, .16); },
  splash: (t) => { noise(t, 'bandpass', [900, 380], .6, .16, .006, .3); for (let i = 0; i < 4; i++) tone(t + .06 + i * .05, 'sine', any(500, 900), any(900, 1500), .03, .004, .05); },
  bubble: (t) => { const f = any(420, 900); tone(t, 'sine', f, f * 1.9, .03, .008, .07); },
  crackle: (t) => noise(t, 'bandpass', [any(1200, 3600)], 2, any(.01, .035), .001, .012),
  chirp: (t) => { const f = any(2300, 3400); for (let i = 0; i < 3; i++) tone(t + i * .11, 'sine', f, f * any(1.1, 1.35), .01, .01, .06); },
  text: (t) => { tone(t, 'sine', 784, 784, .05, .003, .09); tone(t + .07, 'sine', 1175, 1175, .05, .003, .2); },
  count: (t, step = 0) => { const f = [523, 659, 784][step]; tone(t, 'triangle', f, f, .09, .003, .22); },
  boot: (t) => [[0, 392], [.16, 523], [.32, 659], [.56, 988], [.56, 784], [.56, 262]].forEach(([at, f]) => { tone(t + at, 'triangle', f, f, .05, .02, 1.6); tone(t + at, 'sine', f * 2, f * 2, .016, .02, 1.9); }),
  drip: (t) => tone(t, 'sine', any(900, 1300), any(500, 700), .014, .002, .07),
};

// Under the music: [noise filter, frequency, loudness, how fast and how far it wanders], an electric hum, and what is heard now and then.
const places = {
  meadow: { air: ['lowpass', 420, .055, .09, 190], often: [['chirp', 5200], ['bubble', 2600]] },
  sky: { air: ['bandpass', 380, .1, .12, 180], often: [['chirp', 6000]] },
  desk: { air: ['lowpass', 220, .06, .05, 40] },
  shop: { air: ['lowpass', 320, .05, .07, 60], often: [['crackle', 900]] },
  keyhole: { air: ['bandpass', 300, .1, .1, 140] },
  signal: { air: ['lowpass', 160, .07, .05, 40], often: [['blip', 520]] },
  pocket: { air: ['lowpass', 300, .05, .05, 50], often: [['drip', 3400]] },
  arcade: { air: ['lowpass', 260, .06, .08, 60], often: [['blip', 1700]] },
  office: { air: ['lowpass', 190, .07, .05, 30], hum: [60, 120], loud: .008 },
  attic: { air: ['lowpass', 260, .06, .06, 70], often: [['crackle', 420]] },
  tube: { air: ['highpass', 5200, .006, .3, 900], hum: [60, 120, 180], loud: .012, often: [['crackle', 700]] },
  boot: { air: ['lowpass', 260, .05, .06, 60] },
  night: { air: ['lowpass', 520, .07, .1, 160], hum: [120, 240], loud: .004, often: [['drip', 1400]] },
  space: { air: ['lowpass', 170, .06, .04, 60], often: [['glint', 5200]] },
  den: { air: ['lowpass', 240, .05, .06, 60], often: [['crackle', 260]] },
};

function endBed(fade = 1.1) {
  if (!bed) return;
  const { gain, sources, timers } = bed;
  bed = null;
  timers.forEach(clearInterval);
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
  sources.forEach((source) => source.stop(ctx.currentTime + fade * 1.5));
}
function startBed(name) {
  endBed();
  const place = places[name];
  music.play(name);
  if (!place) return;
  const gain = ctx.createGain(), sources = [], timers = [], now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now); gain.gain.setTargetAtTime(1, now, .5); gain.connect(beds);
  const [type, frequency, loud, rate, depth] = place.air;
  const air = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain(), wander = ctx.createOscillator(), far = ctx.createGain();
  air.buffer = hiss; air.loop = true; filter.type = type; filter.frequency.value = frequency; level.gain.value = loud * 2; wander.frequency.value = rate; far.gain.value = depth;
  wander.connect(far).connect(filter.frequency); air.connect(filter).connect(level).connect(gain);
  sources.push(air, wander);
  (place.hum ?? []).forEach((f, i) => {
    const wave = ctx.createOscillator(), soft = ctx.createGain(), slow = ctx.createOscillator(), sway = ctx.createGain();
    wave.type = i % 2 ? 'sine' : 'triangle'; wave.frequency.value = f; wave.detune.value = i % 2 ? 4 : -4;
    soft.gain.value = place.loud * 2; slow.frequency.value = .05 + i * .023; sway.gain.value = place.loud * .9;
    slow.connect(sway).connect(soft.gain); wave.connect(soft).connect(gain); sources.push(wave, slow);
  });
  sources.forEach((source) => source.start(now));
  for (const [recipe, every] of place.often ?? []) timers.push(setInterval(() => { if (running() && Math.random() < .55) make(recipe, ctx.currentTime + Math.random() * every / 1000); }, every));
  bed = { name, gain, sources, timers };
}
