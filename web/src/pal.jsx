import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';

/** A pixel friend. Hold it, with a mouse, finger, Space or Enter, and it goes happy and squishy. The frames are in one strip (site.css plays them). */
export function Pal({ id, name }) {
  const [held, setHeld] = useState(false);
  const [hearts, setHearts] = useState([]);
  const letGo = useRef(0);
  const count = useRef(0);
  useEffect(() => () => clearTimeout(letGo.current), []);
  useEffect(() => {
    if (!held) return;
    const love = () => setHearts((all) => [...all.slice(-4), { key: ++count.current, x: 25 + Math.random() * 50, drift: Math.random() * 40 - 20 }]);
    const first = setTimeout(love, 200), more = setInterval(love, 900);
    return () => { clearTimeout(first); clearInterval(more); };
  }, [held]);

  const hold = () => { clearTimeout(letGo.current); setHeld(true); };
  // A quick tap still gets a whole squish.
  const release = () => { clearTimeout(letGo.current); letGo.current = setTimeout(() => setHeld(false), 900); };

  return <button type="button" className={`pal is-${id}${held ? ' is-held' : ''}`} aria-label={`Pet ${name}`}
    onPointerDown={(event) => { if (event.button) return; event.currentTarget.setPointerCapture(event.pointerId); hold(); }}
    onLostPointerCapture={release} onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') hold(); }} onKeyUp={release} onBlur={release}>
    <span />
    {hearts.map(({ key, x, drift }) => <i key={key} style={{ left: `${x}%`, '--drift': `${drift}px` }} onAnimationEnd={() => setHearts((all) => all.filter((heart) => heart.key !== key))}><Icon name="heart" /></i>)}
  </button>;
}
