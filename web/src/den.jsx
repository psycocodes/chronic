import { useEffect, useRef, useState } from 'react';
import { Pal } from './pal.jsx';
import { handAngles } from './lib/clock.js';
import './den.css';

const Pic = ({ name, className }) => <img className={className} src={`/assets/home/den/${name}.webp`} alt="" loading="lazy" draggable="false" />;
/** Something that stands or hangs in the room. den.css says where. */
const Thing = ({ name, children }) => <span className={`den-thing den-${name}`} aria-hidden="true">{children ?? <Pic name={name} />}</span>;

// What a touch does: a swing that dies out, a rattle, a gust on the flame.
const SWAY = [0, 6.5, -5, 3.4, -2, 1, 0].map((deg) => ({ rotate: `${deg}deg` }));
const SWING = [0, 8, -6, 4, -2.5, 1.2, 0].map((deg) => ({ rotate: `${deg}deg` }));
const RATTLE = [[0, 0], [-3, -4], [3, 3.4], [-2.4, -2.6], [2, 1.8], [-1, -1], [0, 0]].map(([x, deg]) => ({ translate: `${x}%`, rotate: `${deg}deg` }));
const GUST = [[1, 1, 0], [.62, 1.3, -20], [1.35, .8, 16], [.4, 1.2, -26], [1.25, .85, 14], [.7, 1.1, -9], [1.1, 1, 5], [1, 1, 0]].map(([y, x, deg]) => ({ scale: `${x} ${y}`, rotate: `${deg}deg` }));
const DIM = [1, .45, 1, .3, .9, .55, 1].map((opacity) => ({ opacity }));

/** A thing that moves when it is touched. `moves` maps a selector inside the scene to its frames. */
function Touch({ name, label, ms = 1500, moves, children }) {
  const touch = (event) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const room = event.currentTarget.closest('.den');
    for (const [selector, frames] of Object.entries(moves)) room.querySelectorAll(selector).forEach((part) => part.animate(frames, { duration: ms, easing: 'ease-in-out' }));
  };
  return <button type="button" className={`den-thing den-${name}`} aria-label={label} onClick={touch}>{children}</button>;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const tick = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(tick); }, []);
  const { hour, minute, second } = handAngles(now);
  return <span className="den-thing den-clock" role="img" aria-label={`Clock, ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}>
    <Pic name="clock" />
    <svg viewBox="-50 -70 100 140" aria-hidden="true">
      <defs><linearGradient id="den-steel" x1="0" x2="1"><stop offset="0" stopColor="#fffdf2" /><stop offset=".5" stopColor="#c9c8bb" /><stop offset="1" stopColor="#77776a" /></linearGradient></defs>
      <path className="den-hand" d="M-2.9 3V-17a2.9 4 0 0 1 5.8 0V3Z" transform={`rotate(${hour})`} />
      <path className="den-hand" d="M-2.2 3V-28a2.2 4 0 0 1 4.4 0V3Z" transform={`rotate(${minute})`} />
      <path d="M-.5 7h1l-.2-37h-.6Z" fill="#7d2b1d" transform={`rotate(${second})`} />
      <circle r="4.4" fill="#4d4c43" /><circle r="3.9" cx="-.2" cy="-.3" fill="url(#den-steel)" /></svg></span>;
}

const Steam = () => <span className="den-steam"><i /><i /><i /></span>;

export function Den() {
  const [lights, setLights] = useState({ ceiling: true, lamp: true, tomato: true });
  const scene = useRef(null);
  useEffect(() => {
    // The room only moves while someone can see it: browsers keep redrawing a moving picture that is off the screen.
    const watcher = new IntersectionObserver(([entry]) => entry.target.classList.toggle('is-seen', entry.isIntersecting));
    watcher.observe(scene.current);
    return () => watcher.disconnect();
  }, []);
  const light = (id, label, pictures) => <button type="button" className={`den-thing den-${id}`} aria-label={label} aria-pressed={lights[id]} onClick={() => setLights((all) => ({ ...all, [id]: !all[id] }))}>{pictures}</button>;

  return <div className="den" ref={scene} data-lit={Object.keys(lights).filter((id) => lights[id]).join(' ')}>
    <div className="den-room"><div className="den-stage">
      <i className="den-wall" /><i className="den-floor" />
      <Thing name="doorway" /><Thing name="stairs" /><Thing name="curtain" />
      <Thing name="tapestry" /><Thing name="frame" />
      <Touch name="candle" label="Touch the candle" ms={1300} moves={{ '.den-flame': GUST, '.den-glow.is-candle, .den-halo.is-candle': DIM, '.den-beads': SWING }}>
        <Pic name="candle" /><Pic name="beads-left" className="den-beads is-left" /><Pic name="beads-right" className="den-beads is-right" /><i className="den-flame"><i /></i></Touch>
      <Clock />
      <Thing name="bookshelf" />
      {light('tomato', 'Tomato lamp', <Pic name="tomato" />)}
      <Touch name="strelitzia" label="Touch the tall plant" moves={{ '.den-strelitzia .is-leaves': SWAY }}><Pic name="strelitzia-pot" /><Pic name="strelitzia" className="is-leaves" /></Touch>
      <Thing name="rug" />
      <Thing name="sofa" /><Thing name="throw" /><Thing name="pillow-star" /><Thing name="pillow-check" /><Thing name="pillow-fish" />
      <div className="den-pals"><Pal id="hachiware" name="Hachiware" /><Pal id="usagi" name="Usagi" /></div>
      <Thing name="sideboard" /><Thing name="books" /><Thing name="miffy" /><Thing name="speaker" />
      <Thing name="tank"><Pic name="tank" /><span className="den-water">{[14, 2, 12, 7, 5].map((n, i) => <i key={n} style={{ '--i': i }}><img src={`/assets/fish/${n}.webp`} alt="" loading="lazy" /></i>)}</span></Thing>
      <Touch name="monstera" label="Touch the monstera" moves={{ '.den-monstera .is-leaves': SWAY }}><Pic name="monstera-pot" /><Pic name="monstera" className="is-leaves" /></Touch>
      <Thing name="table" />
      {light('lamp', 'Cat lamp', <Pic name="lamp" />)}
      <Touch name="flowers" label="Touch the flowers" moves={{ '.den-flowers .is-leaves': SWAY }}><Pic name="flowers-pot" /><Pic name="flowers" className="is-leaves" /></Touch>
      <Touch name="mug-moth" label="Nudge the moth mug" ms={620} moves={{ '.den-mug-moth img': RATTLE }}><Steam /><Pic name="mug-moth" /></Touch>
      <Touch name="mug-wave" label="Nudge the blue mug" ms={620} moves={{ '.den-mug-wave img': RATTLE }}><Steam /><Pic name="mug-wave" /></Touch>
      <Thing name="eeyore" /><Thing name="tigger" /><Thing name="capybara" />
      {light('ceiling', 'Ceiling lamp', <><Pic name="ceiling-off" /><Pic name="ceiling-on" className="is-on" /></>)}
      <div className="den-dark" aria-hidden="true">{['stairs', 'tank', 'ceiling', 'lamp', 'tomato', 'candle'].map((id) => <i key={id} className={`den-glow is-${id}`} />)}</div>
      {['ceiling', 'lamp', 'tomato', 'candle'].map((id) => <i key={id} className={`den-halo is-${id}`} aria-hidden="true" />)}
    </div></div>
    <i className="den-beam" aria-hidden="true" />
  </div>;
}
