import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';

/** A pixel friend. Hold it, with a mouse, finger, Space or Enter, and it settles under your hand. */
export function Pal({ id, name }) {
  const [held, setHeld] = useState(false);
  const [hearts, setHearts] = useState([]);
  const letGo = useRef(0);
  const count = useRef(0);
  useEffect(() => () => clearTimeout(letGo.current), []);
  useEffect(() => {
    if (!held) return;
    const love = () => setHearts((all) => [...all.slice(-4), { key: ++count.current, x: 25 + Math.random() * 50, drift: Math.random() * 40 - 20 }]);
    const first = setTimeout(love, 350), more = setInterval(love, 1100);
    return () => { clearTimeout(first); clearInterval(more); };
  }, [held]);

  // Leans into the hand, wherever it rests.
  const lean = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--lean', Math.max(-1, Math.min(1, (event.clientX - box.x) / box.width * 2 - 1)).toFixed(2));
  };
  const hold = () => { clearTimeout(letGo.current); setHeld(true); };
  // Stays content for a moment after the hand has gone.
  const release = () => { clearTimeout(letGo.current); letGo.current = setTimeout(() => setHeld(false), 700); };

  return <button type="button" className={`pal${held ? ' is-held' : ''}`} aria-label={`Pet ${name}`}
    onPointerDown={(event) => { if (event.button) return; event.currentTarget.setPointerCapture(event.pointerId); lean(event); hold(); }}
    onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) lean(event); }}
    onLostPointerCapture={release} onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.currentTarget.style.setProperty('--lean', 0); hold(); } }} onKeyUp={release} onBlur={release}>
    <span><img src={`/assets/footer/${id}.svg`} alt="" draggable="false" /><img src={`/assets/footer/${id}-petted.svg`} alt="" draggable="false" /></span>
    {hearts.map(({ key, x, drift }) => <i key={key} style={{ left: `${x}%`, '--drift': `${drift}px` }} onAnimationEnd={() => setHearts((all) => all.filter((heart) => heart.key !== key))}><Icon name="heart" /></i>)}
  </button>;
}
