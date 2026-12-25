// The page being put together: the picture, the box round the piece in hand, and what can be done with it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { W, canvas } from './lib/keepsake.js';
import { drawBoard, mark, pieceAt, step } from './lib/keepsake-boards.js';
import { sound } from './sound.js';

const SMALLEST = .2, BIGGEST = 5;
const within = (v, low, high) => Math.max(low, Math.min(high, v));
/** Turning stops for a moment at the straight angles. */
const straighten = (r) => { const near = Math.round(r / 90) * 90; return Math.abs(r - near) < 4 ? near : r; };

/** Paints the pieces. While one is held, the ones under and over it stay as two flat pictures, so moving it is quick. */
function usePainting(screen, scene, layers, held) {
  const flat = useRef(null);
  useEffect(() => {
    if (!scene) return;
    const ctx = screen.current.getContext('2d');
    if (!held) { flat.current = null; drawBoard(ctx, scene.back, layers); mark(ctx, scene.h); return; }
    const at = layers.findIndex((layer) => layer.id === held);
    if (flat.current?.held !== held || flat.current.scene !== scene) {
      const under = canvas(W, scene.h), over = canvas(W, scene.h);
      drawBoard(under.getContext('2d'), scene.back, layers.slice(0, at)); drawBoard(over.getContext('2d'), null, layers.slice(at + 1));
      flat.current = { held, scene, under, over };
    }
    drawBoard(ctx, flat.current.under, [layers[at]]); ctx.drawImage(flat.current.over, 0, 0); mark(ctx, scene.h);
  }, [screen, scene, layers, held]);
}

/** `edit(id, change, tag)` keeps a change to one piece. `pan` is the photo behind everything, on the boards that have one: { zoom, x, y, set }. */
export function Stage({ scene, layers: placed, label, chosen, choose, edit, remove, onFixed, pan, photos, swaps, swap, addPhoto, undo, children }) {
  const screen = useRef(null), touches = useRef(new Map()), hold = useRef(null);
  const [live, setLive] = useState(null); // The piece being changed, before it's let go.
  const [swapping, setSwapping] = useState(false);
  const layers = useMemo(() => (live ? placed.map((layer) => (layer.id === live.id ? { ...layer, ...live.to } : layer)) : placed), [placed, live]);
  const loose = layers.filter((layer) => !layer.fixed), piece = loose.find((layer) => layer.id === chosen);
  usePainting(screen, scene, layers, live?.id);
  const h = scene?.h ?? 1920, photo = chosen === 'photo' && pan; // The photo behind everything can be picked too.

  const point = (event) => { const box = screen.current.getBoundingClientRect(); return [(event.clientX - box.left) / box.width * W, (event.clientY - box.top) / box.height * h]; };
  const gap = () => { const [a, b] = [...touches.current.values()]; return { long: Math.hypot(a[0] - b[0], a[1] - b[1]), turn: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; };
  const down = (event) => {
    if (!scene || touches.current.size > 1 || event.button > 0) return;
    const [x, y] = point(event); touches.current.set(event.pointerId, [x, y]); screen.current.setPointerCapture(event.pointerId);
    if (touches.current.size === 2) { hold.current = piece ? { id: piece.id, from: piece, pinch: gap() } : pan && { photo: pan, pinch: gap() }; return; }
    const found = pieceAt(layers, x, y), target = found?.fixed ? null : found;
    if (target && target.id !== chosen) sound.play('clip');
    choose(target?.id ?? (pan && 'photo')); setSwapping(false);
    hold.current = target ? { id: target.id, from: target, x, y } : pan ? { photo: pan, again: photo, x, y } : { fixed: found, x, y };
  };
  const move = (event) => {
    if (!touches.current.has(event.pointerId)) return;
    const [x, y] = point(event), held = hold.current; touches.current.set(event.pointerId, [x, y]);
    if (!held) return;
    if (held.pinch && touches.current.size === 2) {
      const now = gap(), by = now.long / held.pinch.long;
      if (held.photo) held.photo.set({ zoom: within(held.photo.zoom * by, 1, 4) }); else setLive({ id: held.id, to: { s: within(held.from.s * by, SMALLEST, BIGGEST), r: straighten(held.from.r + now.turn - held.pinch.turn) } });
      return;
    }
    if (held.pinch || (!held.far && Math.hypot(x - held.x, y - held.y) < 10)) return;
    held.far = true;
    if (held.photo) { const { spare } = held.photo; held.photo.set({ x: spare[0] ? within(held.photo.x - (x - held.x) / spare[0], 0, 1) : .5, y: spare[1] ? within(held.photo.y - (y - held.y) / spare[1], 0, 1) : .5 }); }
    else if (held.id) setLive({ id: held.id, to: { x: within(held.from.x + x - held.x, 0, W), y: within(held.from.y + y - held.y, 0, h) } });
  };
  const settle = () => { if (live) edit(live.id, live.to); setLive(null); hold.current = null; };
  const up = (event) => {
    if (!touches.current.delete(event.pointerId)) return;
    const held = hold.current;
    // A second tap on the photo lets it go.
    if (held && !held.id && !held.far && !held.pinch) { if (held.again) choose(null); else onFixed(held.fixed); }
    // Lifting one finger of a pinch leaves the piece where it is until it's picked up again.
    settle();
  };
  /** A corner stretches the piece from its middle; the handle above it turns it. */
  const handle = (kind) => ({
    onPointerDown: (event) => {
      event.preventDefault(); event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId);
      const [x, y] = point(event);
      if (kind === 'zoom') { hold.current = { kind, photo: pan, far: Math.hypot(x - W / 2, y - h / 2) }; return; }
      hold.current = { kind, id: piece.id, from: piece, far: Math.hypot(x - piece.x, y - piece.y), turn: Math.atan2(y - piece.y, x - piece.x) };
    },
    onPointerMove: (event) => {
      const held = hold.current; if (held?.kind !== kind) return;
      const [x, y] = point(event), { from } = held;
      if (kind === 'zoom') { held.photo.set({ zoom: within(held.photo.zoom * Math.hypot(x - W / 2, y - h / 2) / held.far, 1, 4) }); return; }
      setLive({ id: held.id, to: kind === 'turn' ? { r: straighten(from.r + (Math.atan2(y - from.y, x - from.x) - held.turn) * 180 / Math.PI) } : { s: within(from.s * Math.hypot(x - from.x, y - from.y) / Math.max(20, held.far), SMALLEST, BIGGEST) } });
    },
    onPointerUp: settle, onPointerCancel: settle,
  });
  // React listens to the wheel passively, and a pinch on a trackpad would zoom the whole page.
  const wheel = useRef(null);
  useEffect(() => { wheel.current = (event) => {
    if (!event.ctrlKey || (!piece && !pan)) return;
    event.preventDefault(); const by = Math.exp(-event.deltaY * .01);
    if (piece) edit(piece.id, { s: within(piece.s * by, SMALLEST, BIGGEST) }, `size-${piece.id}`); else pan.set({ zoom: within(pan.zoom * by, 1, 4) });
  }; });
  useEffect(() => { const node = screen.current, on = (event) => wheel.current(event); node.addEventListener('wheel', on, { passive: false }); return () => node.removeEventListener('wheel', on); }, []);

  // Clicking anywhere off the page lets the piece go, except on a control, which may be about that piece. A drag that ends out there keeps it.
  useEffect(() => {
    if (!chosen) return undefined;
    const off = ({ target }) => !target.closest?.('.studio-screen, button, select, input, label, a'); let began = false;
    const down = (event) => { began = off(event); }, click = (event) => { if (began && off(event)) choose(null); };
    addEventListener('pointerdown', down, true); addEventListener('click', click, true);
    return () => { removeEventListener('pointerdown', down, true); removeEventListener('click', click, true); };
  }, [chosen, choose]);

  const nudge = (to) => piece && edit(piece.id, to, `nudge-${piece.id}`);
  const size = (by) => (photo ? photo.set({ zoom: within(photo.zoom * by, 1, 4) }) : nudge({ s: within(piece.s * by, SMALLEST, BIGGEST) }));
  const slide = (axis, by) => { const spare = photo.spare[axis === 'x' ? 0 : 1]; if (spare) photo.set({ [axis]: within(photo[axis] - by / spare, 0, 1) }); };
  const order = (z) => { if (z != null) { sound.play('page'); nudge({ z }); } };
  const drop = () => { if (piece) { sound.play('squish'); remove(piece); choose(null); } };
  const keys = (event) => {
    if (!piece && !photo) return;
    const far = event.shiftKey ? 40 : 10;
    const act = (photo ? { ArrowLeft: () => slide('x', -far), ArrowRight: () => slide('x', far), ArrowUp: () => slide('y', -far), ArrowDown: () => slide('y', far), '+': () => size(1.08), '=': () => size(1.08), '-': () => size(1 / 1.08), Escape: () => choose(null) } : { ArrowLeft: () => nudge({ x: piece.x - far }), ArrowRight: () => nudge({ x: piece.x + far }), ArrowUp: () => nudge({ y: piece.y - far }), ArrowDown: () => nudge({ y: piece.y + far }), '+': () => size(1.08), '=': () => size(1.08), '-': () => size(1 / 1.08), '[': () => nudge({ r: piece.r - 5 }), ']': () => nudge({ r: piece.r + 5 }), Delete: drop, Backspace: drop, Escape: () => choose(null) })[event.key];
    if (act) { event.preventDefault(); act(); }
  };
  const tool = (icon, name, act, text, on = piece) => <button type="button" disabled={!on} title={name} aria-label={name} onClick={act}><Icon name={icon} />{text && <span>{text}</span>}</button>;
  const zs = layers.map((layer) => layer.z), slots = photo ? [0] : piece?.slots ?? [];
  return <div className="studio-stage">
    <div className="studio-screen" style={{ '--tall': h / W }}>
      <canvas ref={screen} width={W} height={h} tabIndex={0} role="application" aria-label={`${label}. Pick a piece, then move it with the arrow keys.`} aria-busy={!scene}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} />
      {photo && <div className="studio-box is-photo">{['nw', 'ne', 'sw', 'se'].map((corner) => <i key={corner} className={`is-${corner}`} {...handle('zoom')} />)}</div>}
      {piece && <div className={`studio-box${live ? ' is-held' : ''}`} style={{ left: `${piece.x / W * 100}%`, top: `${piece.y / h * 100}%`, width: `${piece.w * piece.s / W * 100}%`, height: `${piece.h * piece.s / h * 100}%`, rotate: `${piece.r}deg` }}>
        {['nw', 'sw', 'se'].map((corner) => <i key={corner} className={`is-${corner}`} {...handle('size')} />)}
        <button type="button" className="is-ne" title="Remove" aria-label={`Remove ${piece.label}`} onClick={drop}><Icon name="close" /></button>
        <b {...handle('turn')}><Icon name="turn" /></b>
      </div>}
    </div>
    <div className="studio-bar" role="group" aria-label="The piece in your hand">
      <select aria-label="Pick a piece" value={piece?.id ?? (photo ? 'photo' : '')} onChange={(event) => { choose(event.target.value || null); setSwapping(false); }}><option value="">{pan ? 'Tap a piece, or drag the photo' : 'Tap a piece to change it'}</option>{pan && <option value="photo">Your photo</option>}{loose.map((layer) => <option key={layer.id} value={layer.id}>{layer.label}</option>)}</select>
      {undo}
      <div>
        {tool('bottom', 'Send to the back', () => order(Math.min(...zs) - 1), 'Back')}{tool('down', 'One layer back', () => order(step(layers, piece, false)), '1 back')}{tool('up', 'One layer forward', () => order(step(layers, piece, true)), '1 up')}{tool('top', 'Bring to the front', () => order(Math.max(...zs) + 1), 'Front')}
      </div>
      <div>
        {tool('minus', 'Smaller', () => size(1 / 1.12), '', piece || photo)}{tool('plus', 'Bigger', () => size(1.12), '', piece || photo)}{tool('unturn', 'Turn left', () => nudge({ r: piece.r - 8 }))}{tool('turn', 'Turn right', () => nudge({ r: piece.r + 8 }))}
        {slots.length > 0 && <button type="button" aria-expanded={swapping} onClick={() => (photos.length ? setSwapping(!swapping) : addPhoto())} title="Change the photo" aria-label="Change the photo"><Icon name="photo" /></button>}
        {tool('bin', 'Remove', drop)}
      </div>
    </div>
    {(piece || photo) && swapping && <div className="studio-swap">{slots.map((slot, n) => <fieldset key={slot}><legend>{slots.length > 1 ? `Picture ${n + 1}` : 'Which photo?'}</legend>
      <div>{photos.map((photo, i) => <button key={photo.id} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={(swaps[slot] ?? photos[slot % photos.length].id) === photo.id} onClick={() => swap(slot, photo.id)}><Thumb photo={photo.photo} /></button>)}</div></fieldset>)}</div>}
    {children}
  </div>;
}

export function Thumb({ photo, size = 56 }) {
  const spot = useRef(null);
  useEffect(() => { const ctx = spot.current.getContext('2d'), s = Math.max(size / photo.width, size / photo.height); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(photo, (size - photo.width * s) / 2, (size - photo.height * s) * .35, photo.width * s, photo.height * s); }, [photo, size]);
  return <canvas ref={spot} width={size} height={size} aria-hidden="true" />;
}
