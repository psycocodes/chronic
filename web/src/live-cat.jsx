import { useEffect, useRef, useState } from 'react';
import { mountCat } from './cat-stage.js';
import { catKey } from './lib/cats.js';

/** Somebody's cat, moving, wherever there is room for one. It is only there while it can be seen: a phone keeps few of these drawings at a time. */
export function LiveCat({ type, at = 0, className = '' }) {
  const host = useRef(null);
  const [flat, setFlat] = useState(false);
  const name = catKey(type);
  useEffect(() => {
    let drop;
    const show = () => {
      const canvas = document.createElement('canvas');
      let gone = false, stop;
      host.current.append(canvas);
      mountCat(canvas, { name, at, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
        .then((end) => { if (gone) end(); else { stop = end; canvas.classList.add('is-here'); } })
        .catch((error) => { console.warn('Showing the flat cat instead.', error); if (!gone) setFlat(true); });
      return () => { gone = true; stop?.(); canvas.remove(); canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); };
    };
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) drop ??= show(); else { drop?.(); drop = null; } }, { rootMargin: '20%' });
    observer.observe(host.current);
    return () => { observer.disconnect(); drop?.(); };
  }, [name, at]);
  return <span ref={host} className={'live-cat ' + className} aria-hidden="true">{flat && <img src={`/assets/room/cat-${name}.webp`} alt="" />}</span>;
}
