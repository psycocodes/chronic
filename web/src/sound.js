// Procedural Web Audio kit (no files). Muted until the user explicitly unmutes; the choice is kept in localStorage.
// Under prefers-reduced-motion it stays silent unless the user explicitly unmuted. Audio never carries unique info.
import { useSyncExternalStore } from 'react';

const KEY = 'chronic.sound';
let ctx, master, noiseBuf;
const live = new Set(); // every scheduled source, so navigation / pause / mute can stop them
const subs = new Set();
let on = typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'on';
let lastTap = 0;

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0.22;
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

export const sound = {
  get on() { return on; },
  set(v) {
    on = v;
    localStorage.setItem(KEY, v ? 'on' : 'off');
    if (v) audio()?.resume().catch(() => {});
    else stopAll();
    subs.forEach((f) => f());
  },
  // call from a real user gesture (tap / click) so a remembered "on" can actually resume the context
  wake() { if (on) audio()?.resume().catch(() => {}); },
  play(name, delayMs = 0) {
    if (!on || !ctx || ctx.state !== 'running') return;
    if (name === 'tap') { const n = performance.now(); if (n - lastTap < 80) return; lastTap = n; }
    try { RECIPES[name]?.(ctx.currentTime + delayMs / 1000); } catch { /* audio is decoration; never break the UI */ }
  },
  stop: () => stopAll(),
};
export const useSound = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => on);

function stopAll() {
  for (const s of live) { try { s.stop(); } catch { /* already stopped */ } }
  live.clear();
}
const track = (src, stopAt) => { live.add(src); src.onended = () => { live.delete(src); src.disconnect(); }; src.stop(stopAt); return src; };
function env(t, peak, attack, release) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  g.connect(master);
  return g;
}
function tone(t, type, f0, f1, peak, attack, release) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + attack + release);
  o.connect(env(t, peak, attack, release));
  o.start(t); track(o, t + attack + release + 0.01);
}
function noise(t, filterType, freqs, q, peak, attack, release) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.Q.value = q;
  f.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((v, i, a) => f.frequency.exponentialRampToValueAtTime(v, t + ((attack + release) * (i + 1)) / a.length));
  s.connect(f).connect(env(t, peak, attack, release));
  s.start(t); track(s, t + attack + release + 0.01);
}

const RECIPES = {
  tap: (t) => tone(t, 'sine', 720, 420, 0.12, 0.003, 0.045),
  whoosh: (t) => noise(t, 'bandpass', [650, 2200, 900], 0.7, 0.09, 0.055, 0.175),
  whooshBack: (t) => noise(t, 'bandpass', [900, 2200, 650], 0.7, 0.09, 0.055, 0.175),
  tick: (t) => { // one schedule per counter group: 7 ticks rising, slowing towards the end
    let at = 0;
    for (let i = 0; i < 7; i++) { tone(t + at, 'triangle', 520 + i * 87, 520 + i * 87, 0.04, 0.002, 0.022); at += 0.065 + i * 0.011; }
  },
  stinger: (t) => [523.25, 659.25, 783.99].forEach((f, i) => tone(t + i * 0.07, i === 1 ? 'triangle' : 'sine', f, f, 0.07, 0.006, 0.25)),
  flame: (t) => { noise(t, 'lowpass', [900, 2400, 700], 0.5, 0.07, 0.03, 0.3); tone(t, 'sine', 90, 55, 0.05, 0.008, 0.18); },
  drumroll: (t) => {
    [0, 120, 225, 315, 390, 450, 500, 540].forEach((ms, i) => {
      noise(t + ms / 1000, 'bandpass', [1200, 1200], 0.8, 0.025 + i * 0.005, 0.003, 0.022);
      tone(t + ms / 1000, 'triangle', 140, 100, 0.03, 0.003, 0.03);
    });
    RECIPES.stinger(t + 0.62);
  },
};
