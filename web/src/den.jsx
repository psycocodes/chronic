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
const NUDGE = jump([0, -1], [0, 0], [0, 0]); // Hardly anything: a mug lifts by one cell and stands where it stood.
const HOP = jump([0, -1], [0, -3], [0, -4], [0, -4], [0, -3], [0, -1], [0, 0], [0, 0], [0, -1], [0, -1], [0, 0], [0, 0]);
/** Plays frames on parts of the room; `moves` maps a selector inside the scene to its frames. */
const play = (event, moves, ms) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const room = event.currentTarget.closest('.den');
  for (const [selector, frames] of Object.entries(moves)) room.querySelectorAll(selector).forEach((part) => part.animate(frames, ms));
};

/** A thing that moves when it is touched. */
function Touch({ name, label, ms = 1500, moves, children }) {
  return <button type="button" className={`den-thing den-${name}`} aria-label={label} onClick={(event) => play(event, moves, ms)}>{children ?? <Pic name={name} />}</button>;
}

/** The cat on the wall tells the time with its belly, and swings its tail when somebody touches it. */
function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const tick = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(tick); }, []);
  const { hour, minute, second } = handAngles(now);
  return <Touch name="clock" label={`Cat clock, ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Touch its tail`} ms={2400} moves={{ '.den-tail': [...SWAY, ...SWAY] }}>
    <Pic name="clock-tail" className="den-tail" /><Pic name="clock" />
    <svg viewBox="-11 -31 23 43" shapeRendering="crispEdges" aria-hidden="true">
      <path d={handCells(second, 5)} fill="#c04030" /><path d={handCells(minute, 5)} fill="#f7edd2" /><path d={handCells(hour, 3)} fill="#f7edd2" /><path d="M0 0h1v1h-1z" fill="#d6b152" /></svg></Touch>;
}

/** Three drawers. Each one comes out when it is clicked, and goes back in when it is clicked again. */
function Drawers() {
  const [open, setOpen] = useState([false, false, false]);
  return open.map((out, i) => <button key={i} type="button" className="den-drawer" style={{ '--i': i }} aria-label={`Drawer ${i + 1}`} aria-expanded={out} onClick={() => setOpen((all) => all.map((one, at) => (at === i ? !one : one)))}><Pic name="drawer" /></button>);
}

const Steam = () => <img className="den-steam" src="/assets/home/den/steam.webp" alt="" loading="lazy" />;

export function Den() {
  const [lights, setLights] = useState({ ceiling: true, shell: true, lamp: true, tomato: true });
  const [drawn, setDrawn] = useState(false);
  const scene = useRef(null);
  useEffect(() => {
    // The room only moves while someone can see it: browsers keep redrawing a moving picture that is off the screen.
    const watcher = new IntersectionObserver(([entry]) => entry.target.classList.toggle('is-seen', entry.isIntersecting));
    watcher.observe(scene.current);
    return () => watcher.disconnect();
  }, []);
  const flip = (id) => setLights((all) => ({ ...all, [id]: !all[id] }));
  const light = (id, label) => <button type="button" className={`den-thing den-${id}`} aria-label={label} aria-pressed={lights[id]} onClick={() => flip(id)}><Pic name={`${id}-off`} /><Pic name={id} className="is-on" /></button>;

  return <div className="den" ref={scene} data-lit={Object.keys(lights).filter((id) => lights[id]).join(' ')}>
    <div className="den-stage">
      <i className="den-wall" /><i className="den-floor" />
      <Thing name="doorway" />
      <span className={drawn ? 'den-thing den-curtain is-drawn' : 'den-thing den-curtain'}><Pic name="curtain" />
        <button type="button" className="den-tieback" aria-label={drawn ? 'Tie the curtain back' : 'Let go of the curtain'} aria-pressed={drawn} onClick={() => setDrawn(!drawn)}><Pic name="tieback" /></button></span>
      <Thing name="rod" />
      <Thing name="tapestry" />
      <button type="button" className="den-thing den-shell" aria-label="Shell lamp" aria-pressed={lights.shell} onClick={(event) => { flip('shell'); play(event, { '.den-beads': SWAY }, 1500); }}>
        <Pic name="sconce" /><Pic name="beads" className="den-beads" /><Pic name="shell-off" className="den-clam" /><Pic name="shell" className="den-clam is-on" /></button>
      <Clock />
      {light('ceiling', 'Ceiling lamp')}
      <Thing name="rug"><Pic name="rug" className="is-wide" /><Pic name="rug-small" className="is-small" /></Thing>
      <Touch name="strelitzia" label="Touch the tall plant" moves={{ '.den-strelitzia img': SWAY }} />
      <Thing name="sofa"><Pic name="sofa" className="is-wide" /><Pic name="sofa-small" className="is-small" /></Thing>
      <Thing name="throw" />
      <Thing name="pillow-dice" /><Thing name="pillow-heart" /><Thing name="pillow-check" /><Thing name="pillow-eight" />
      <div className="den-pals"><Pal id="hachiware" name="Hachiware" /><Pal id="usagi" name="Usagi" /></div>
      <span className="den-thing den-sideboard"><Pic name="sideboard" className="is-wide" /><Pic name="bench" className="is-small" /><Drawers /></span>
      <Thing name="books" /><Thing name="miffy" /><Thing name="speaker" />
      <Thing name="tank"><Pic name="tank" className="is-wide" /><Pic name="tank-small" className="is-small" />
        <span className="den-water">{[1, 3, 2, 4, 2].map((n, i) => <i key={i} className="den-fish" style={{ '--i': i }}><Pic name={`fish-${n}`} /></i>)}{[0, 1, 2].map((i) => <i key={i} className="den-bubble" style={{ '--i': i }} />)}</span></Thing>
      {light('tomato', 'Tomato lamp')}
      <Thing name="table"><Pic name="table" className="is-wide" /><Pic name="table-small" className="is-small" /></Thing>
      {light('lamp', 'Cat lamp')}
      <Touch name="flowers" label="Touch the flowers" moves={{ '.den-flowers img': SWAY }} />
      <Touch name="mug-moth" label="Nudge the moth mug" ms={240} moves={{ '.den-mug-moth img:last-child': NUDGE }}><Steam /><Pic name="mug-moth" /></Touch>
      <Touch name="mug-wave" label="Nudge the blue mug" ms={240} moves={{ '.den-mug-wave img:last-child': NUDGE }}><Steam /><Pic name="mug-wave" /></Touch>
      <Touch name="eeyore" label="Poke the donkey" ms={700} moves={{ '.den-eeyore img': HOP }} />
      <Touch name="tigger" label="Poke the tiger" ms={700} moves={{ '.den-tigger img': HOP }} />
      <Touch name="capybara" label="Poke the capybara" ms={700} moves={{ '.den-capybara img': HOP }} />
      <div className="den-dark" aria-hidden="true">{['stairs', 'tank', 'ceiling', 'lamp', 'tomato', 'shell'].map((id) => <i key={id} className={`den-glow is-${id}`} />)}</div>
      {['tank', 'ceiling', 'lamp', 'tomato', 'shell'].map((id) => <i key={id} className={`den-halo is-${id}`} aria-hidden="true" />)}
    </div>
    <i className="den-beam" aria-hidden="true" />
  </div>;
}
