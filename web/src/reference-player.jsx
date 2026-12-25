import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToPng } from 'modern-screenshot';
import { Doing, Icon, saveFile } from './ui.jsx';
import { ReferenceArt, balloonEntrance } from './reference-art.jsx';
import { placeOf, sound, useSound } from './sound.js';
import { soundsOf } from './deck/cues.js';
import { picture } from './lib/picture.js';

const media = () => matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => media().matches;
const subscribe = (notify) => {
  const query = media();
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const useReduced = () => useSyncExternalStore(subscribe, reduced);
const position = (n) => String(n).padStart(2, '0');

export function ReferenceDialog({ title, className = '', onClose, onClosing, children }) {
  const dialog = useRef(null);
  const closeTimer = useRef(0);
  const [closing, setClosing] = useState(false);
  const requestClose = () => {
    if (closing) return;
    onClosing?.();
    if (reduced()) onClose();
    else {
      setClosing(true);
      closeTimer.current = setTimeout(onClose, 210);
    }
  };

  useLayoutEffect(() => {
    const node = dialog.current;
    const trigger = document.activeElement;
    const from = trigger?.getBoundingClientRect();
    node.showModal();
    if (from?.width && trigger !== document.body) {
      const box = node.getBoundingClientRect();
      node.style.setProperty('--enter-x', `${from.left + from.width / 2 - (box.left + box.width / 2)}px`);
      node.style.setProperty('--enter-y', `${from.top + from.height / 2 - (box.top + box.height / 2)}px`);
      node.style.setProperty('--enter-scale', Math.max(.14, Math.min(.9, from.width / box.width)));
    }
    return () => {
      clearTimeout(closeTimer.current);
      node.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} aria-label={title} className={`ref-dialog ${className}${closing ? ' ref-closing' : ''}`}
    onCancel={(e) => { e.preventDefault(); requestClose(); }}
    onClick={(e) => {
      if (e.target !== dialog.current) return;
      const { left, right, top, bottom } = dialog.current.getBoundingClientRect();
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) requestClose();
    }}>
    {children({ closing, requestClose })}
  </dialog>;
}

// Renders a card out of sight, finished and with its artwork in place.
async function stage(card, animate = false) {
  await null; // Out of any calling effect, where React can't render another root.
  const host = document.createElement('div');
  host.className = 'ref-export';
  document.body.append(host);
  const root = createRoot(host);
  const clear = () => { root.unmount(); host.remove(); };
  try {
    await new Promise((resolve) => flushSync(() => root.render(<ReferenceArt card={card} animate={animate} onReady={resolve} />)));
    await document.fonts.ready;
    return { node: host.firstElementChild, clear };
  } catch (error) { clear(); throw error; }
}

const deep = (root) => [...root.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? deep(el.shadowRoot) : [])]);
const artwork = (el) => {
  const background = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
  return [el.localName === 'img' ? el.src : el.localName === 'image' ? el.href.baseVal : null, background].filter((src) => src && !src.startsWith('data:'));
};

const loading = new Map();
const loaded = new Set();
// Every blend has the same slides with other people's faces on them.
const keyOf = (card) => (card.Scene ? card.id + JSON.stringify(card.data) : card.id);

/** Loads everything a card needs, once. A slow connection is waited out, because a slide without its pictures is worse than a wait. Only what is really missing is left out. */
function warm(card) {
  const key = keyOf(card);
  if (!loading.has(key)) {
    const load = async () => {
      const { node, clear } = await stage(card);
      const urls = new Set([...deep(node).flatMap(artwork), ...(card.id === 4 ? balloonEntrance : [])]);
      clear();
      await Promise.all([...urls].map((src) => picture(src).catch(() => {})));
    };
    loading.set(key, load().catch(() => {}).then(() => { loaded.add(key); }));
  }
  return loading.get(key);
}

/** Loads a whole deck, a few cards at a time, and returns how many of them are ready. */
export function useWarmDeck(cards) {
  const [, refresh] = useState(0);
  useEffect(() => {
    let alive = true;
    const left = cards.filter((card) => !loaded.has(keyOf(card)));
    const work = async () => { while (alive && left.length) { await warm(left.shift()); if (alive) refresh((n) => n + 1); } };
    // The first one goes alone, because it's the one that may already be waited for.
    if (left.length) warm(left[0]).then(() => { for (let i = 0; i < 3; i++) work(); });
    return () => { alive = false; };
  }, [cards]);
  return cards.filter((card) => loaded.has(keyOf(card))).length;
}

/** A slide as a finished picture. For a film, 'back' leaves out what moves, 'words' is only the writing and 'front' what lies over the motion. */
export async function pictureOf(card, layer = 'all') {
  await warm(card);
  const { node, clear } = await stage(card);
  try {
    node.classList.add('is-' + layer);
    await Promise.all([...node.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const image = await domToPng(node, { width: 1080, height: 1920, scale: 1 });
    return await (await fetch(image)).blob();
  } finally { clear(); }
}

/** Plays a slide out of sight and hands over its canvases, with where each one sits on the card (0 to 1). */
export async function liveCard(card) {
  const { node, clear } = await stage(card, true), frame = node.getBoundingClientRect();
  return {
    canvases: [...node.querySelectorAll('canvas')], stop: clear,
    box: (canvas) => { const { left, top, width, height } = canvas.getBoundingClientRect(); return [(left - frame.left) / frame.width, (top - frame.top) / frame.height, width / frame.width, height / frame.height]; },
  };
}

// Seconds on screen: the motion, then time to read. Slides not listed get 7.
const seconds = { 2: 9, 3: 8.5, 8: 11, 9: 8.5, 14: 9.5, 15: 8.5, blend: 9 };

export function DeckPlayer({ cards, name, closing = false, onClose, exit, onEnd, start = 0, onSlide, again = false, debug = false }) {
  const [visit, setVisit] = useState(() => ({ index: Math.min(start, cards.length - 1), run: true, key: 0, wipe: null }));
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const visited = useRef(new Set([cards[visit.index].id]));
  const visitRef = useRef(visit);
  const press = useRef({ timer: 0, held: false });
  const reduce = useReduced();
  const story = !debug;
  const soundOn = useSound();
  const card = cards[visit.index];
  const last = visit.index === cards.length - 1;
  // The first slide starts when the last one is here, so nobody waits in the middle. Somebody who has watched it before has the files already, and starts at once.
  const count = useWarmDeck(cards), [whole, setWhole] = useState(count === cards.length), started = whole || again;
  if (!whole && count === cards.length) setWhole(true);
  const ready = whole || (again && loaded.has(keyOf(card)));
  const animate = visit.run && !paused && !reduce && !closing;
  const auto = !debug && !reduce;
  useLayoutEffect(() => { visitRef.current = visit; }, [visit]);
  useEffect(() => { onSlide?.(visit.index); }, [onSlide, visit.index]);

  const move = (index) => {
    const from = visitRef.current;
    if (!started || index < 0 || index >= cards.length || index === from.index || closing) return;
    const next = cards[index];
    // A story replays every time. The debug page has a Replay button instead.
    const run = story || !visited.current.has(next.id);
    visited.current.add(next.id);
    const before = cards[from.index];
    const wipe = before.color === next.color ? null : { color: before.color, direction: index > from.index ? -1 : 1 };
    const current = { index, run, key: from.key + 1, wipe };
    visitRef.current = current;
    setVisit(current);
    setError('');
    sound.stop();
    if (!paused && !reduce) sound.play(index > from.index ? 'whoosh' : 'whooshBack');
  };

  useEffect(() => {
    let left = false;
    const settle = () => {
      if (document.hidden) {
        sound.stop();
        setPaused((was) => { if (!was) left = true; return true; });
      } else if (left) {
        left = false;
        setPaused(false);
      }
    };
    document.addEventListener('visibilitychange', settle);
    return () => { document.removeEventListener('visibilitychange', settle); sound.stop(); sound.ambience(placeOf(location.pathname)); };
  }, []);
  useEffect(() => {
    if (reduce) {
      sound.stop();
      setVisit((v) => v.run ? { ...v, run: false } : v);
    }
  }, [reduce]);
  useEffect(() => { if (closing) sound.stop(); }, [closing]);
  useEffect(() => { if (ready && animate) sound.cue(soundsOf(card).cues); }, [visit.key, ready, animate]);
  useEffect(() => { if (ready && !closing) sound.ambience(paused ? null : soundsOf(card).place); }, [card.id, ready, closing, paused]);
  useEffect(() => () => clearTimeout(press.current.timer), []);

  const gestureMove = (index) => { sound.wake(); move(index); };
  const forward = () => { if (started && last && onEnd) onEnd(); else gestureMove(visitRef.current.index + 1); };
  const keys = (event) => {
    if (event.target.closest('select, input, textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (event.key === 'ArrowRight') forward(); else gestureMove(visitRef.current.index - 1);
    }
    // A focused button keeps its own Space.
    if (event.key === ' ' && !event.target.closest('button, a')) { event.preventDefault(); if (!reduce) pause(); }
  };
  // Press and hold stops the clock; letting go carries on without changing slide.
  const hold = () => {
    clearTimeout(press.current.timer);
    press.current = { held: false, timer: setTimeout(() => { press.current.held = true; setHeld(true); }, 220) };
  };
  const release = () => { clearTimeout(press.current.timer); setHeld(false); };
  const tap = (event) => {
    if (press.current.held) { press.current.held = false; return; }
    const box = event.currentTarget.getBoundingClientRect();
    const back = event.clientX < box.left + box.width / 3;
    if (back) gestureMove(visitRef.current.index - 1); else forward();
  };
  const replay = () => {
    sound.stop();
    sound.wake();
    setPaused(false);
    setVisit((v) => ({ ...v, run: true, key: v.key + 1, wipe: null }));
  };
  const pause = () => {
    if (!paused) {
      sound.stop();
      setVisit((v) => ({ ...v, run: false, wipe: null }));
    }
    setPaused(!paused);
  };
  const save = async () => {
    setSaving(true);
    setError('');
    try { await saveFile(new File([await pictureOf(card)], `${name}-${position(card.id)}.png`, { type: 'image/png' })); }
    catch { setError('The card couldn’t be saved. Try again.'); }
    finally { setSaving(false); }
  };
  const running = ready && !paused && !held && !saving && !closing;

  return <section className={`ref-player${story ? ' is-story' : ''}${held ? ' is-held' : ''}${last && exit ? ' has-exit' : ''}`} style={{ '--card': card.color }} aria-label="Wrap player" onKeyDown={keys} tabIndex={0}>
    {debug && <label className="ref-slide-picker">Slide
      <select value={visit.index} onChange={(e) => move(Number(e.target.value))}>
        {cards.map((entry, index) => <option key={entry.id} value={index}>{position(entry.id)} · {entry.label}</option>)}
      </select>
    </label>}
    <div className="ref-player-head">
      <span className="ref-player-count" aria-live="polite">{position(visit.index + 1)} / {position(cards.length)} <span className="ref-player-label">{card.label}</span></span>
      <div className="ref-bars" role="progressbar" aria-label="Wrap progress" aria-valuemin={1} aria-valuemax={cards.length} aria-valuenow={visit.index + 1}>
        {cards.map((entry, index) => <i key={entry.id} className={index < visit.index || (index === visit.index && !auto) ? 'is-done' : ''}>
          {auto && index === visit.index && <b key={visit.key} style={{ animationDuration: `${seconds[card.id] ?? 7}s`, animationPlayState: running ? 'running' : 'paused' }}
            onAnimationEnd={() => (last ? onEnd?.() : move(index + 1))} />}
        </i>)}
      </div>
      {onClose && <button type="button" className="ref-x" onClick={onClose} aria-label="Close wrap"><Icon name="close" /></button>}
    </div>
    <div className={debug && card.note ? 'ref-stage-with-note' : undefined}>
      <div className="ref-frame" onPointerDown={hold} onPointerUp={release} onPointerCancel={release} onPointerLeave={release} onContextMenu={(event) => { if (story) event.preventDefault(); }} onClick={tap}>
        {ready ? <ReferenceArt key={card.id + '-' + visit.key + '-' + animate} card={card} animate={animate} />
          : <div className="ref-loading"><p role="status">Loading<i /><i /><i /></p><div className="xp-progress" role="progressbar" aria-label="Loading your slides" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={count}><i style={{ width: `${count / cards.length * 100}%` }} /></div></div>}
        {visit.wipe && !reduce && !paused && !closing && <i aria-hidden="true" key={visit.key} className="ref-wipe" style={{ backgroundColor: visit.wipe.color, '--wipe-direction': `${visit.wipe.direction * 102}%` }} />}
      </div>
      {debug && card.note && <aside className="ref-slide-note" aria-label="Slide data note">
        <strong>Slide {position(card.id)} · {card.label}</strong>
        <p>{card.note}</p>
      </aside>}
    </div>
    <div className="ref-player-controls" inert={!started}>
      <button type="button" onClick={() => gestureMove(visit.index - 1)} disabled={visit.index === 0} aria-label="Previous card"><Icon name="back" />Previous</button>
      <button type="button" onClick={forward} disabled={last && !onEnd} aria-label="Next card">Next<Icon name="forward" /></button>
    </div>
    <div className="ref-player-actions" inert={!started}>
      <button type="button" className="ref-wide-only" onClick={replay} disabled={reduce}><Icon name="retry" /><span>Replay</span></button>
      <button type="button" onClick={pause} disabled={reduce}><Icon name={paused ? 'play' : 'pause'} /><span>{paused ? 'Resume' : 'Pause'}</span></button>
      <button type="button" onClick={() => { sound.set(!soundOn); }} aria-pressed={soundOn}><Icon name={soundOn ? 'sound' : 'mute'} /><span>{soundOn ? 'Mute' : 'Unmute'}</span></button>
      {card.id !== 'end' && <button type="button" onClick={save} disabled={saving} aria-busy={saving}><Icon name="download" /><Doing now={saving} word="Saving…">Save card</Doing></button>}
      {!last && <button type="button" className="ref-wide-only" onClick={() => gestureMove(cards.length - 1)}><Icon name="skip" /><span>Skip to end</span></button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {last && exit && <div className="ref-player-exit">{exit}</div>}
  </section>;
}

export function ReferenceStory({ title = 'Your Chronic wrap', onClose, ...props }) {
  return <ReferenceDialog title={title} className="ref-story-dialog" onClose={onClose}>
    {({ closing, requestClose }) => <DeckPlayer {...props} closing={closing} onClose={requestClose} />}
  </ReferenceDialog>;
}
