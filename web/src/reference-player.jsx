import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToPng } from 'modern-screenshot';
import { CardBack, Icon, saveFile } from './ui.jsx';
import { ReferenceArt, balloonEntrance } from './reference-art.jsx';
import { placeOf, sound, useSound } from './sound.js';
import { soundsOf } from './deck/cues.js';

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
const kept = []; // Holding the decoded images stops the browser from fetching them again.

/** Loads everything a card needs, once. Resolves even if something fails, so a slide is never stuck. */
function warm(card) {
  if (!loading.has(card.id)) {
    const load = async () => {
      const { node, clear } = await stage(card);
      const urls = new Set([...deep(node).flatMap(artwork), ...(card.id === 4 ? balloonEntrance : [])]);
      clear();
      await Promise.all([...urls].map((src) => { const img = new Image(); img.src = src; kept.push(img); return img.decode().catch(() => {}); }));
    };
    loading.set(card.id, Promise.race([load().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 10000))]).then(() => { loaded.add(card.id); }));
  }
  return loading.get(card.id);
}

/** Loads a deck in order, from `from` onwards, and returns how many of its cards are ready. */
export function useWarmDeck(cards, from = 0) {
  const [, refresh] = useState(0);
  const deck = useRef(cards);
  useEffect(() => { deck.current = cards; }, [cards]);
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const card of deck.current.slice(from)) {
        await warm(card);
        if (!alive) return;
        refresh((n) => n + 1);
      }
    })();
    return () => { alive = false; };
  }, [from]);
  return cards.filter((card) => loaded.has(card.id)).length;
}

/** A slide as a finished picture. For a film, 'back' leaves out what moves and 'words' is only the writing. */
export async function pictureOf(card, layer = 'all') {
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
const seconds = { 2: 9, 3: 8.5, 8: 11, 9: 8.5, 15: 8.5 };
const phone = matchMedia('(max-width: 620px)');
const usePhone = () => useSyncExternalStore((notify) => { phone.addEventListener('change', notify); return () => phone.removeEventListener('change', notify); }, () => phone.matches);

export function DeckPlayer({ cards, name, closing = false, onClose, exit, onEnd, flow = false, debug = false }) {
  const [visit, setVisit] = useState({ index: 0, run: true, key: 0, wipe: null });
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(!flow);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const visited = useRef(new Set([cards[0].id]));
  const visitRef = useRef(visit);
  const frame = useRef(null);
  const press = useRef({ timer: 0, held: false });
  const reduce = useReduced();
  const small = usePhone();
  const story = !debug && (small || !flow); // The room keeps its row of cards on a computer.
  const soundOn = useSound();
  const card = cards[visit.index];
  const last = visit.index === cards.length - 1;
  useWarmDeck(cards, visit.index);
  const ready = loaded.has(card.id);
  const animate = visit.run && !paused && !reduce && !closing;
  const auto = !debug && !reduce;
  useLayoutEffect(() => { visitRef.current = visit; }, [visit]);

  const move = (index) => {
    const from = visitRef.current;
    if (index < 0 || index >= cards.length || index === from.index || closing) return;
    const next = cards[index];
    // A story replays every time. The room's row of cards has a Replay button instead.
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
    if (!flow) return;
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: .6 });
    watcher.observe(frame.current);
    return () => watcher.disconnect();
  }, [flow]);
  useEffect(() => {
    if (reduce) {
      sound.stop();
      setVisit((v) => v.run ? { ...v, run: false } : v);
    }
  }, [reduce]);
  useEffect(() => { if (closing) sound.stop(); }, [closing]);
  useEffect(() => { if (ready && animate && seen) sound.cue(soundsOf(card).cues); }, [visit.key, ready, animate, seen]);
  useEffect(() => { if (seen && !closing) sound.ambience(soundsOf(card).place); }, [card.id, seen, closing]);
  useEffect(() => () => clearTimeout(press.current.timer), []);

  const gestureMove = (index) => { sound.wake(); move(index); };
  const keys = (event) => {
    if (event.target.closest('select, input, textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      gestureMove(visitRef.current.index + (event.key === 'ArrowRight' ? 1 : -1));
    }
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
    if (last && !back && onEnd) onEnd();
    else gestureMove(visitRef.current.index + (back ? -1 : 1));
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
  const running = ready && seen && !paused && !held && !saving && !closing;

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
    <div className={debug && card.note ? 'ref-stage-with-note' : flow ? 'ref-flow' : undefined}>
      {flow && [-2, -1, 1, 2].map((step) => cards[visit.index + step] && <div key={cards[visit.index + step].id} className="ref-flow-side" style={{ '--step': step, '--far': Math.abs(step) }}
        aria-hidden="true" onClick={() => gestureMove(visit.index + step)}>{visited.current.has(cards[visit.index + step].id) ? <ReferenceArt card={cards[visit.index + step]} /> : <CardBack n={visit.index + step} />}</div>)}
      <div ref={frame} className="ref-frame" onPointerDown={hold} onPointerUp={release} onPointerCancel={release} onPointerLeave={release} onContextMenu={(event) => { if (story) event.preventDefault(); }} onClick={tap}>
        {ready ? <ReferenceArt key={card.id + '-' + visit.key + '-' + animate} card={card} animate={animate} />
          : <div className="ref-loading" role="status">Loading<i /><i /><i /></div>}
        {visit.wipe && !reduce && !paused && !closing && <i aria-hidden="true" key={visit.key} className="ref-wipe" style={{ backgroundColor: visit.wipe.color, '--wipe-direction': `${visit.wipe.direction * 102}%` }} />}
      </div>
      {debug && card.note && <aside className="ref-slide-note" aria-label="Slide data note">
        <strong>Slide {position(card.id)} · {card.label}</strong>
        <p>{card.note}</p>
      </aside>}
    </div>
    <div className="ref-player-controls">
      <button type="button" onClick={() => gestureMove(visit.index - 1)} disabled={visit.index === 0} aria-label="Previous card"><Icon name="back" />Previous</button>
      <button type="button" onClick={() => gestureMove(visit.index + 1)} disabled={last} aria-label="Next card">Next<Icon name="forward" /></button>
    </div>
    <div className="ref-player-actions">
      <button type="button" className="ref-wide-only" onClick={replay} disabled={reduce}><Icon name="retry" /><span>Replay</span></button>
      <button type="button" onClick={pause} disabled={reduce}><Icon name={paused ? 'play' : 'pause'} /><span>{paused ? 'Resume' : 'Pause'}</span></button>
      <button type="button" onClick={() => { sound.set(!soundOn); }} aria-pressed={soundOn}><Icon name={soundOn ? 'sound' : 'mute'} /><span>{soundOn ? 'Mute' : 'Unmute'}</span></button>
      <button type="button" onClick={save} disabled={saving}><Icon name="download" /><span>{saving ? 'Saving…' : 'Save card'}</span></button>
      {!last && <button type="button" className="ref-wide-only" onClick={() => gestureMove(cards.length - 1)}><Icon name="skip" /><span>Skip to end</span></button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {last && exit && <div className="ref-player-exit">{exit}</div>}
  </section>;
}

export function ReferenceStory({ onClose, ...props }) {
  return <ReferenceDialog title="Your Chronic wrap" className="ref-story-dialog" onClose={onClose}>
    {({ closing, requestClose }) => <DeckPlayer {...props} closing={closing} onClose={requestClose} />}
  </ReferenceDialog>;
}
