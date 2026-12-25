import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
const BUMP = jump([0, 0], [0, 0], [0, 0], [1, 0], [1, 0], [0, 0], [0, 0]); // The rabbit, when the books reach it.
const active = new WeakMap();
/** Plays frames on parts of the room; `moves` maps a selector inside the scene to its frames. */
const play = (event, moves, ms) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const room = event.currentTarget.closest('.den');
  for (const [selector, frames] of Object.entries(moves)) room.querySelectorAll(selector).forEach((part) => {
    active.get(part)?.cancel();
    active.set(part, part.animate(frames, ms));
  });
};

const place = (img, frame, count) => { if (img) img.style.objectPosition = `${(frame / (count - 1)) * 100}% 0`; };
/** A strip that steps strictly through whole frames, so rapid clicks never sample across frame boundaries. */
function Strip({ name, className, target, count, stepMs }) {
  const ref = useRef(null);
  const at = useRef(target);
  useEffect(() => {
    place(ref.current, at.current, count);
    if (at.current === target) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { at.current = target; place(ref.current, target, count); return; }
    let timer = 0;
    const step = () => {
      at.current += Math.sign(target - at.current);
      place(ref.current, at.current, count);
      if (at.current !== target) timer = setTimeout(step, stepMs);
    };
    timer = setTimeout(step, stepMs);
    return () => clearTimeout(timer);
  }, [target, count, stepMs]);
  return <img ref={ref} className={className} src={`/assets/home/den/${name}.webp`} alt="" loading="lazy" draggable="false" />;
}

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
  return open.map((out, i) => <button key={i} type="button" className="den-drawer" style={{ '--i': i }} aria-label={`Drawer ${i + 1}`} aria-expanded={out} onClick={() => setOpen((all) => all.map((one, at) => (at === i ? !one : one)))}><Strip name={`drawer-${i + 1}`} target={out ? 4 : 0} count={5} stepMs={55} /></button>);
}

/** A picture that hangs crooked after a touch and straight after the next, or books that lean and stand up again. */
function Tip({ name, label, count, stepMs, moves = {}, ms }) {
  const [tipped, setTipped] = useState(false);
  return <button type="button" className={`den-thing den-${name}${tipped ? ' is-tipped' : ''}`} aria-label={label} aria-pressed={tipped} onClick={(event) => { const next = !tipped; setTipped(next); if (next) play(event, moves, ms); }}><Strip name={name} target={tipped ? count - 1 : 0} count={count} stepMs={stepMs} /></button>;
}

const useMedia = (query) => useSyncExternalStore((tell) => { const media = matchMedia(query); media.addEventListener('change', tell); return () => media.removeEventListener('change', tell); }, () => matchMedia(query).matches);

const Steam = () => <img className="den-steam" src="/assets/home/den/steam.webp" alt="" loading="lazy" />;

export function Den() {
  const [lights, setLights] = useState({ ceiling: true, shell: true, lamp: true, tomato: true });
  // Small screens get fewer lamps (den.css), and the room is dark when the ones it shows are off.
  const roomy = useMedia('(min-width: 900px)'), phone = useMedia('(max-width: 599px)');
  const lit = (roomy ? ['ceiling', 'shell', 'lamp', 'tomato'] : phone ? ['ceiling'] : ['ceiling', 'shell']).filter((id) => lights[id]);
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

  return <div className="den" ref={scene} data-lit={lit.join(' ')}>
    <div className="den-stage">
      <i className="den-wall" /><i className="den-floor" />
      <Thing name="doorway" />
      <span className={drawn ? 'den-thing den-curtain is-drawn' : 'den-thing den-curtain'}><Strip name="curtain" target={drawn ? 5 : 0} count={6} stepMs={120} />
        <button type="button" className="den-tieback" aria-label={drawn ? 'Tie the curtain back' : 'Let go of the curtain'} aria-pressed={drawn} onClick={() => setDrawn(!drawn)}><Pic name="tieback" /></button></span>
      <Thing name="rod" />
      <Tip name="portrait" label="Tip the picture" count={3} stepMs={80} />
      <button type="button" className="den-thing den-shell" aria-label="Shell lamp" aria-pressed={lights.shell} onClick={(event) => { flip('shell'); play(event, { '.den-beads': SWAY }, 1500); }}>
        <Pic name="sconce" /><Pic name="beads" className="den-beads" /><Strip name="shell" className="den-clam" target={lights.shell ? 0 : 2} count={3} stepMs={120} /></button>
      <Clock />
      {light('ceiling', 'Ceiling lamp')}
      <Thing name="rug"><Pic name="rug" className="is-wide" /><Pic name="rug-small" className="is-small" /></Thing>
      <Touch name="monstera" label="Touch the monstera" moves={{ '.den-monstera img': SWAY }} />
      <span className="den-thing den-sideboard"><Pic name="sideboard" /><Drawers /></span>
      <Thing name="miffy" /><Tip name="books" label="Tip the books" count={4} stepMs={105} ms={420} moves={{ '.den-miffy img': BUMP }} /><Thing name="speaker" />
      <Thing name="tank"><Pic name="tank" />
        <span className="den-water">{[1, 3, 2, 4, 2].map((n, i) => <i key={i} className="den-fish" style={{ '--i': i }}><Pic name={`fish-${n}`} /></i>)}{[0, 1, 2].map((i) => <i key={i} className="den-bubble" style={{ '--i': i }} />)}</span></Thing>
      <Touch name="strelitzia" label="Touch the tall plant" moves={{ '.den-strelitzia img': SWAY }} />
      {light('tomato', 'Tomato lamp')}
      <Thing name="sofa"><Pic name="sofa" className="is-wide" /><Pic name="sofa-small" className="is-small" /></Thing>
      <Thing name="throw" />
      <Thing name="pillow-dice" /><Thing name="pillow-heart" /><Thing name="pillow-check" /><Thing name="pillow-eight" />
      <div className="den-pals"><Pal id="hachiware" name="Hachiware" asleep={!lit.length} /><Pal id="usagi" name="Usagi" asleep={!lit.length} /></div>
      <Thing name="table" />
      {light('lamp', 'Cat lamp')}
      <Touch name="flowers" label="Touch the flowers" moves={{ '.den-flowers img': SWAY }} />
      <Touch name="mug-moth" label="Nudge the moth mug" ms={240} moves={{ '.den-mug-moth img:last-child': NUDGE }}><Steam /><Pic name="mug-moth" /></Touch>
      <Touch name="mug-wave" label="Nudge the blue mug" ms={240} moves={{ '.den-mug-wave img:last-child': NUDGE }}><Steam /><Pic name="mug-wave" /></Touch>
      <div className="den-dark" aria-hidden="true">{['stairs', 'tank', 'ceiling', 'portrait', 'lamp', 'tomato', 'shell'].map((id) => <i key={id} className={`den-glow is-${id}`} />)}</div>
      {['ceiling', 'lamp', 'tomato', 'shell'].map((id) => <i key={id} className={`den-halo is-${id}`} aria-hidden="true" />)}
    </div>
    <i className="den-beam" aria-hidden="true" />
  </div>;
}
