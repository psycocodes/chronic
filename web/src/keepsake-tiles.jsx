import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { H, LOOKS, W, aiPrompt, arrange, canvas, develop, hit, loadImage, makeTiles, paint, tileSheet, uncover } from './lib/keepsake.js';

const START = 8;

export function Choice({ label, options, value, onChange }) {
  return <fieldset className="studio-set"><legend>{label}</legend>
    <div>{Object.entries(options).map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}</div></fieldset>;
}

/** Your photo with your stats floating round it as 3D tiles. */
export function Tiles({ data, photo, cat, keep, busy, kept, onKeep, children }) {
  const [backdrop, setBackdrop] = useState(null);
  const [tiles, setTiles] = useState(null);
  const [look, setLook] = useState(kept?.look ?? 'digicam');
  const [off, setOff] = useState(() => new Set(kept?.off ?? [...data.items.keys()].filter((i) => i >= START)));
  const [turn, setTurn] = useState(kept?.turn ?? 0);
  const [moved, setMoved] = useState(kept?.moved ?? {});
  const [zoom, setZoom] = useState(kept?.zoom ?? 1);
  const [pan, setPan] = useState(kept?.pan ?? [0, 0]);
  const [status, setStatus] = useState('');
  const screen = useRef(null);
  const scene = useRef(null);
  const drag = useRef(null);
  useEffect(() => onKeep({ look, off: [...off], turn, moved, zoom, pan }), [onKeep, look, off, turn, moved, zoom, pan]);

  useEffect(() => {
    let live = true;
    loadImage('/assets/reference/carton-wall.jpeg').then((wall) => { if (live) { setTiles(makeTiles(data.items)); setBackdrop(wall); } }, () => live && setStatus('This one didn’t load. Check your connection and open it again.'));
    return () => { live = false; };
  }, [data]);
  // A cut-out person can stand in front of some tiles. Until there's a photo, the cat stands there.
  const subject = useMemo(() => (photo ? { photo: photo.photo, mask: photo.mask } : backdrop && { photo: cat, mask: cat, backdrop }), [photo, cat, backdrop]);

  const shown = useMemo(() => tiles?.filter((_, i) => !off.has(i)), [tiles, off]);
  const shot = useMemo(() => subject && develop({ ...subject, look, zoom, pan }), [subject, look, zoom, pan]);
  const places = useMemo(() => shown && uncover(arrange(shown, turn), shown, shot?.cover).map((place, i) => ({ ...place, ...moved[shown[i].id] })), [shown, turn, moved, shot]);

  useEffect(() => {
    if (!shot || !places) return undefined;
    scene.current = { look, shot, tiles: shown, places, title: data.amount, line: data.line, when: new Date() };
    const ctx = screen.current.getContext('2d');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(ctx, scene.current); return undefined; }
    let timer, last = -Infinity;
    const tick = (time) => {
      timer = requestAnimationFrame(tick);
      if (time - last < 32) return;
      last = time;
      paint(ctx, { ...scene.current, time: drag.current ? undefined : time });
    };
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [shot, places, shown, look, data]);

  const point = (event) => {
    const box = screen.current.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width * W, (event.clientY - box.top) / box.height * H];
  };
  const down = (event) => {
    if (!places) return;
    const [x, y] = point(event), index = hit(places, shown, x, y), place = places[index];
    drag.current = { x, y, far: false, pan, tile: shown[index]?.id, place };
    screen.current.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    const from = drag.current;
    if (!from) return;
    const [x, y] = point(event), dx = x - from.x, dy = y - from.y;
    if (!from.far && Math.hypot(dx, dy) < 14) return;
    from.far = true;
    if (from.tile != null) setMoved((all) => ({ ...all, [from.tile]: { ...all[from.tile], x: from.place.x + dx, y: from.place.y + dy } }));
    else setPan([from.pan[0] + dx / W, from.pan[1] + dy / H]);
  };
  const up = () => {
    const from = drag.current;
    drag.current = null;
    if (from?.tile != null && !from.far) setMoved((all) => ({ ...all, [from.tile]: { ...all[from.tile], behind: !from.place.behind } }));
  };

  const save = () => keep(() => { const out = canvas(W, H); paint(out.getContext('2d'), scene.current); return out; }, 'chronic-keepsake.png');
  const prompt = shown ? aiPrompt({ title: data.amount, line: data.line, items: shown }) : '';
  const copy = () => navigator.clipboard.writeText(prompt).then(() => setStatus('Prompt copied.'), () => setStatus('Copying didn’t work. Open the prompt below and copy it by hand.'));

  return <div className="studio">
    <div className="studio-stage">
      <canvas ref={screen} width={W} height={H} role="img" aria-label={`Your keepsake: ${data.amount} ${data.line}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />
      <p>Drag a tile to move it. Tap one to send it behind you. Drag the photo to line it up.</p>
    </div>
    <div className="studio-tools">
      {children}
      <p role="status" className="studio-status">{status}</p>
      <Choice label="Filter" options={LOOKS} value={look} onChange={setLook} />
      <fieldset className="studio-set"><legend>Stats</legend>
        <div>{data.items.map((item, i) => <button key={i} type="button" aria-pressed={!off.has(i)} onClick={() => setOff((now) => { const next = new Set(now); if (!next.delete(i)) next.add(i); return next; })}>{item.value} {item.label}</button>)}</div></fieldset>
      <label className="field">Photo size<input type="range" min=".6" max="2.5" step=".01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
      <div className="studio-go">
        <button type="button" className="btn quiet" disabled={!shown?.length} onClick={() => { setMoved({}); setTurn(turn + 1); }}>Shuffle<Icon name="shuffle" /></button>
        <button type="button" className="btn" disabled={busy || !shot || !places} onClick={save}>{busy ? 'Saving…' : 'Save my keepsake'}<Icon name="download" /></button>
      </div>
      <details className="studio-ai"><summary>Take it further with AI</summary>
        <p>Any image app that edits photos can build a wilder version. Give it three things: your photo, the tiles, and this prompt.</p>
        <div className="studio-go">
          <button type="button" className="btn quiet" onClick={copy}>Copy the prompt<Icon name="copy" /></button>
          <button type="button" className="btn quiet" disabled={busy || !shown?.length} onClick={() => keep(() => tileSheet(shown), 'chronic-tiles.png')}>Save the tiles<Icon name="download" /></button>
        </div>
        <textarea readOnly rows={6} value={prompt} aria-label="Prompt" onFocus={(e) => e.target.select()} />
        <p className="studio-note">Your photo and these numbers go to the app you pick.</p>
      </details>
    </div>
  </div>;
}
