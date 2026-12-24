import { useEffect, useRef } from 'react';
import { stockTank } from './lib/fish.js';

const prop = (name) => `/assets/room/${name}.webp`;

// left, size, seconds, head start
const bubbles = [[4, 84, 19, 3], [13, 40, 14, 9], [24, 62, 23, 16], [37, 30, 13, 5], [58, 48, 18, 12], [70, 96, 24, 7], [80, 36, 15, 1], [88, 70, 20, 14], [95, 44, 16, 8]];
// picture, width, top, seconds to cross, head start
const sky = [[1, 25, 15, 170, 60], [4, 34, 33, 230, 190], [2, 18, 5, 210, 20], [3, 10, 25, 150, 118]];

const pop = (event) => {
  const node = event.currentTarget;
  node.classList.add('is-popped');
  node.addEventListener('animationiteration', () => node.classList.remove('is-popped'), { once: true });
};

// Fish, bubbles and clouds behind the page. Purely decorative; bubbles pop when clicked.
export function Scenery({ clouds = false }) {
  const root = useRef(null), tank = useRef(null);
  // Above and below the headline, so they don't swim across the words.
  useEffect(() => stockTank(tank.current, innerWidth < 620 ? 3 : 6, clouds ? [[.62, .84], [.08, .17], [.58, .78]] : [[.62, .9], [.3, .5], [.5, .8]]), [clouds]); // plain pages have small print along the top
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const drift = ({ clientX, clientY }) => {
      root.current?.style.setProperty('--px', (clientX / innerWidth - .5).toFixed(3));
      root.current?.style.setProperty('--py', (clientY / innerHeight - .5).toFixed(3));
    };
    addEventListener('pointermove', drift, { passive: true });
    return () => removeEventListener('pointermove', drift);
  }, []);
  return <div ref={root} className="scenery" aria-hidden="true">
    {clouds && <div className="scenery-layer" style={{ '--depth': '16px' }}>{sky.map(([n, wide, top, time, start]) => <div key={n} className="scenery-cloud" style={{ '--w': `${wide}vw`, '--top': `${top}%`, '--time': `${time}s`, '--start': `-${start}s` }}>
      <img src={prop(`sky-${n}a`)} alt="" /><img src={prop(`sky-${n}b`)} alt="" /></div>)}</div>}
    <div ref={tank} className="scenery-layer" style={{ '--depth': '-26px' }} />
    <div className="scenery-layer" style={{ '--depth': '-46px' }}>
      {bubbles.map(([left, size, time, start], i) => <i key={i} className="scenery-bubble" onPointerDown={pop} style={{ '--left': `${left}%`, '--size': `${size}px`, '--time': `${time}s`, '--start': `-${start}s`, backgroundImage: `url(${prop(size > 44 ? 'bubble-2' : 'bubble-3')})` }} />)}
    </div>
  </div>;
}
