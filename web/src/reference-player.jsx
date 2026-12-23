import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToPng } from 'modern-screenshot';
import { CardBack, saveFile } from './ui.jsx';
import { ReferenceArt } from './reference-art.jsx';
import { sound, useSound } from './sound.js';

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

async function saveScene(card, name) {
  const host = document.createElement('div');
  host.className = 'ref-export';
  document.body.append(host);
  const root = createRoot(host);
  try {
    const ready = new Promise((resolve) => flushSync(() => root.render(<ReferenceArt card={card} onReady={resolve} />)));
    await ready;
    await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const image = await domToPng(host.firstElementChild, { width: 1080, height: 1920, scale: 1 });
    await saveFile(new File([await (await fetch(image)).blob()], `${name}-${position(card.id)}.png`, { type: 'image/png' }));
  } finally {
    root.unmount();
    host.remove();
  }
}

export function DeckPlayer({ cards, name, closing = false, onClose, exit, flow = false, debug = false }) {
  const [visit, setVisit] = useState({ index: 0, run: true, key: 0, wipe: null });
  const [paused, setPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const visited = useRef(new Set([cards[0].id]));
  const visitRef = useRef(visit);
  const reduce = useReduced();
  const soundOn = useSound();
  const card = cards[visit.index];
  const animate = visit.run && !paused && !reduce && !closing;
  useLayoutEffect(() => { visitRef.current = visit; }, [visit]);

  const move = (index) => {
    const last = visitRef.current;
    if (index < 0 || index >= cards.length || index === last.index || closing) return;
    const next = cards[index];
    const run = !visited.current.has(next.id);
    visited.current.add(next.id);
    const before = cards[last.index];
    const wipe = before.color === next.color ? null : { color: before.color, direction: index > last.index ? -1 : 1 };
    const current = { index, run, key: last.key + 1, wipe };
    visitRef.current = current;
    setVisit(current);
    setError('');
    sound.stop();
    if (!paused && !reduce) sound.play(index > last.index ? 'whoosh' : 'whooshBack');
  };

  useEffect(() => {
    const settle = () => {
      if (!document.hidden) return;
      sound.stop();
      setPaused(true);
    };
    document.addEventListener('visibilitychange', settle);
    return () => { document.removeEventListener('visibilitychange', settle); sound.stop(); };
  }, []);
  useEffect(() => {
    if (reduce) {
      sound.stop();
      setVisit((v) => v.run ? { ...v, run: false } : v);
    }
  }, [reduce]);
  useEffect(() => { if (closing) sound.stop(); }, [closing]);

  const gestureMove = (index) => { sound.wake(); move(index); };
  const keys = (event) => {
    if (event.target.closest('select, input, textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      gestureMove(visitRef.current.index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  };
  const replay = () => {
    sound.stop();
    sound.wake();
    sound.play('tap');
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
    try { await saveScene(card, name); }
    catch { setError('The card couldn’t be saved. Try again.'); }
    finally { setSaving(false); }
  };

  return <section className="ref-player" aria-label="Wrap player" onKeyDown={keys} tabIndex={0}>
    {debug && <label className="ref-slide-picker">Slide
      <select value={visit.index} onChange={(e) => move(Number(e.target.value))}>
        {cards.map((entry, index) => <option key={entry.id} value={index}>{position(entry.id)} · {entry.label}</option>)}
      </select>
    </label>}
    <div className="ref-player-head">
      <span aria-live="polite">{position(visit.index + 1)} / {position(cards.length)} <span className="ref-player-label">{card.label}</span></span>
      <progress aria-label="Wrap progress" value={visit.index + 1} max={cards.length} />
      {onClose && <button type="button" className="ref-x" onClick={onClose} aria-label="Close wrap">×</button>}
    </div>
    <div className={debug && card.note ? 'ref-stage-with-note' : flow ? 'ref-flow' : undefined}>
      {flow && [-2, -1, 1, 2].map((step) => cards[visit.index + step] && <div key={cards[visit.index + step].id} className="ref-flow-side" style={{ '--step': step, '--far': Math.abs(step) }}
        aria-hidden="true" onClick={() => gestureMove(visit.index + step)}>{visited.current.has(cards[visit.index + step].id) ? <ReferenceArt card={cards[visit.index + step]} /> : <CardBack n={visit.index + step} />}</div>)}
      <div className="ref-frame" onClick={(event) => { const box = event.currentTarget.getBoundingClientRect(); gestureMove(visit.index + (event.clientX < box.left + box.width / 3 ? -1 : 1)); }}>
        <ReferenceArt key={card.id + '-' + visit.key + '-' + animate} card={card} animate={animate} />
        {visit.wipe && !reduce && !paused && !closing && <i aria-hidden="true" key={visit.key} className="ref-wipe" style={{ backgroundColor: visit.wipe.color, '--wipe-direction': `${visit.wipe.direction * 102}%` }} />}
      </div>
      {debug && card.note && <aside className="ref-slide-note" aria-label="Slide data note">
        <strong>Slide {position(card.id)} · {card.label}</strong>
        <p>{card.note}</p>
      </aside>}
    </div>
    <div className="ref-player-controls">
      <button type="button" onClick={() => gestureMove(visit.index - 1)} disabled={visit.index === 0} aria-label="Previous card">Previous</button>
      <button type="button" onClick={() => gestureMove(visit.index + 1)} disabled={visit.index === cards.length - 1} aria-label="Next card">Next</button>
    </div>
    <div className="ref-player-actions">
      <button type="button" onClick={replay} disabled={reduce}>Replay</button>
      <button type="button" onClick={pause} disabled={reduce}>{paused ? 'Resume motion' : 'Pause motion'}</button>
      <button type="button" onClick={() => { sound.set(!soundOn); if (!soundOn) sound.play('tap', 30); }} aria-pressed={soundOn}>{soundOn ? 'Mute' : 'Sound off'}</button>
      <button type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save card'}</button>
      {visit.index < cards.length - 1 && <button type="button" onClick={() => gestureMove(cards.length - 1)}>Skip to the end</button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {visit.index === cards.length - 1 && exit && <div className="ref-player-exit">{exit}</div>}
  </section>;
}

export function ReferenceStory({ onClose, ...props }) {
  return <ReferenceDialog title="Your Chronic wrap" className="ref-story-dialog" onClose={onClose}>
    {({ closing, requestClose }) => <DeckPlayer {...props} closing={closing} onClose={requestClose} />}
  </ReferenceDialog>;
}
