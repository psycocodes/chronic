import { useEffect, useRef, useState } from 'react';
import { Pal } from './pal.jsx';
import { handAngles, handCells } from './lib/clock.js';
import './den.css';

// Every picture is drawn by tools/den/draw.py, one pixel for one cell of the page. den.css says where things stand.
const Pic = ({ name, className }) => <img className={className} src={`/assets/home/den/${name}.webp`} alt="" loading="lazy" draggable="false" />;
const Thing = ({ name, children }) => <span className={`den-thing den-${name}`} aria-hidden="true">{children ?? <Pic name={name} />}</span>;

// What a touch does. Nothing turns or fades: a strip shows its next frame, or a thing jumps by whole cells.
const show = (count, ...frames) => frames.map((i) => ({ objectPosition: `${i / (count - 1) * 100}% 0`, easing: 'steps(1)' }));
const jump = (...cells) => cells.map(([x, y]) => ({ translate: `calc(${x} * var(--c)) calc(${y} * var(--c))`, easing: 'steps(1)' }));
const SWAY = show(5, 3, 4, 4, 3, 1, 0, 1, 3, 3, 1, 2, 2);
const RATTLE = jump([-1, 0], [1, 0], [-1, -1], [1, 0], [0, -1], [-1, 0], [1, 0], [0, 0], [0, 0]);
const HOP = jump([0, -1], [0, -3], [0, -4], [0, -4], [0, -3], [0, -1], [0, 0], [0, 0], [0, -1], [0, -1], [0, 0], [0, 0]);
const GUST = show(6, 3, 5, 4, 3, 5, 4, 1, 3, 1, 0, 0);
const DIM = [1, .5, .8, .3, .8, .5, 1, 1].map((opacity) => ({ opacity, easing: 'steps(1)' }));

/** A thing that moves when it is touched. `moves` maps a selector inside the scene to its frames. */
function Touch({ name, label, ms = 1500, moves, children }) {
  const touch = (event) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const room = event.currentTarget.closest('.den');
    for (const [selector, frames] of Object.entries(moves)) room.querySelectorAll(selector).forEach((part) => part.animate(frames, ms));
  };
  return <button type="button" className={`den-thing den-${name}`} aria-label={label} onClick={touch}>{children ?? <Pic name={name} />}</button>;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const tick = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(tick); }, []);
  const { hour, minute, second } = handAngles(now);
  return <span className="den-thing den-clock" role="img" aria-label={`Clock, ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}>
    <Pic name="clock" />
    <svg viewBox="-12 -16 25 33" shapeRendering="crispEdges" aria-hidden="true">
      <path d={handCells(second, 7)} fill="#c04030" /><path d={handCells(minute, 7)} fill="#4a281c" /><path d={handCells(hour, 4)} fill="#14131b" /><path d="M-1 0h3v1h-3zM0-1h1v3h-1z" fill="#14131b" /></svg></span>;
}

const Steam = () => <img className="den-steam" src="/assets/home/den/steam.webp" alt="" loading="lazy" />;

export function Den() {
  const [lights, setLights] = useState({ ceiling: true, lamp: true, tomato: true });
  const scene = useRef(null);
  useEffect(() => {
    // The room only moves while someone can see it: browsers keep redrawing a moving picture that is off the screen.
    const watcher = new IntersectionObserver(([entry]) => entry.target.classList.toggle('is-seen', entry.isIntersecting));
    watcher.observe(scene.current);
    return () => watcher.disconnect();
  }, []);
  const light = (id, label) => <button type="button" className={`den-thing den-${id}`} aria-label={label} aria-pressed={lights[id]} onClick={() => setLights((all) => ({ ...all, [id]: !all[id] }))}><Pic name={`${id}-off`} /><Pic name={id} className="is-on" /></button>;

  return <div className="den" ref={scene} data-lit={Object.keys(lights).filter((id) => lights[id]).join(' ')}>
    <div className="den-stage">
      <i className="den-wall" /><i className="den-floor" />
      <Thing name="doorway" />
      <Thing name="tapestry" />
      <Touch name="candle" label="Touch the candle" ms={1300} moves={{ '.den-flame': GUST, '.den-glow.is-candle, .den-halo.is-candle': DIM, '.den-beads': SWAY }}>
        <Pic name="candle" /><Pic name="beads" className="den-beads" /><Pic name="flame" className="den-flame" /></Touch>
      <Clock />
      {light('ceiling', 'Ceiling lamp')}
      <Thing name="rug"><Pic name="rug" className="is-wide" /><Pic name="rug-small" className="is-small" /></Thing>
      <Touch name="strelitzia" label="Touch the tall plant" moves={{ '.den-strelitzia img': SWAY }} />
      <Thing name="sofa"><Pic name="sofa" className="is-wide" /><Pic name="sofa-small" className="is-small" /></Thing>
      <Thing name="pillow-star" /><Thing name="pillow-check" />
      <div className="den-pals"><Pal id="hachiware" name="Hachiware" /><Pal id="usagi" name="Usagi" /></div>
      <Thing name="sideboard"><Pic name="sideboard" className="is-wide" /><Pic name="bench" className="is-small" /></Thing>
      <Thing name="books" /><Thing name="miffy" /><Thing name="speaker" />
      <Thing name="tank"><Pic name="tank" className="is-wide" /><Pic name="tank-small" className="is-small" />
        <span className="den-water">{[1, 3, 2, 4, 2].map((n, i) => <i key={i} className="den-fish" style={{ '--i': i }}><Pic name={`fish-${n}`} /></i>)}{[0, 1, 2].map((i) => <i key={i} className="den-bubble" style={{ '--i': i }} />)}</span></Thing>
      {light('tomato', 'Tomato lamp')}
      <Thing name="table"><Pic name="table" className="is-wide" /><Pic name="table-small" className="is-small" /></Thing>
      {light('lamp', 'Cat lamp')}
      <Touch name="flowers" label="Touch the flowers" moves={{ '.den-flowers img': SWAY }} />
      <Touch name="mug-moth" label="Nudge the moth mug" ms={620} moves={{ '.den-mug-moth img:last-child': RATTLE }}><Steam /><Pic name="mug-moth" /></Touch>
      <Touch name="mug-wave" label="Nudge the blue mug" ms={620} moves={{ '.den-mug-wave img:last-child': RATTLE }}><Steam /><Pic name="mug-wave" /></Touch>
      <Touch name="eeyore" label="Poke the donkey" ms={700} moves={{ '.den-eeyore img': HOP }} />
      <Touch name="tigger" label="Poke the tiger" ms={700} moves={{ '.den-tigger img': HOP }} />
      <Touch name="capybara" label="Poke the capybara" ms={700} moves={{ '.den-capybara img': HOP }} />
      <div className="den-dark" aria-hidden="true">{['stairs', 'tank', 'ceiling', 'lamp', 'tomato', 'candle'].map((id) => <i key={id} className={`den-glow is-${id}`} />)}</div>
      {['ceiling', 'lamp', 'tomato', 'candle'].map((id) => <i key={id} className={`den-halo is-${id}`} aria-hidden="true" />)}
    </div>
    <i className="den-beam" aria-hidden="true" />
  </div>;
}
