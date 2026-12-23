import { useEffect, useRef } from 'react';

const prop = (name) => `/assets/room/${name}.webp`;

// left, size, seconds, head start
const bubbles = [[4, 84, 19, 3], [13, 40, 14, 9], [24, 62, 23, 16], [37, 30, 13, 5], [58, 48, 18, 12], [70, 96, 24, 7], [80, 36, 15, 1], [88, 70, 20, 14], [95, 44, 16, 8]];
const fish = [['goldfish', 1, 24, 150, 34, 4], ['red-fish', -1, 58, 190, 47, 21], ['goldfish', 1, 74, 88, 41, 29], ['red-fish', -1, 14, 100, 52, 40]];

const pop = (event) => {
  const node = event.currentTarget;
  node.classList.add('is-popped');
  node.addEventListener('animationiteration', () => node.classList.remove('is-popped'), { once: true });
};

// Fish, bubbles and clouds behind the page. Purely decorative; bubbles pop when clicked.
export function Scenery({ clouds = false }) {
  const root = useRef(null);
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
    {clouds && [1, 2, 3].map((n) => <div key={n} className="scenery-layer" style={{ '--depth': `${n * 9}px` }}><img className={`scenery-cloud cloud-${n}`} src={prop(`cloud-${n}`)} alt="" /></div>)}
    <div className="scenery-layer" style={{ '--depth': '-26px' }}>
      {fish.map(([name, way, top, size, time, start], i) => <div key={i} className={`scenery-fish ${way < 0 ? 'to-left' : ''}`} style={{ '--top': `${top}%`, '--size': `${size}px`, '--time': `${time}s`, '--start': `-${start}s` }}>
        <img src={prop(`avatar-${name}`)} alt="" />
      </div>)}
    </div>
    <div className="scenery-layer" style={{ '--depth': '-46px' }}>
      {bubbles.map(([left, size, time, start], i) => <i key={i} className="scenery-bubble" onPointerDown={pop} style={{ '--left': `${left}%`, '--size': `${size}px`, '--time': `${time}s`, '--start': `-${start}s`, backgroundImage: `url(${prop(size > 44 ? 'bubble-2' : 'bubble-3')})` }} />)}
    </div>
  </div>;
}
