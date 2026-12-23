import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, go, saveFile, store } from './ui.jsx';
import { redact } from './lib/payload.js';
import { referenceDeck } from './lib/reference-deck.js';
import { H, LOOKS, W, aiPrompt, arrange, canvas, develop, findPerson, hit, loadImage, makeTiles, paint, tileSheet, uncover } from './lib/keepsake.js';

const FONTS = ['40px Pixelta', "700 40px 'DM Sans'", "400 40px 'DM Sans'", "40px 'Share Tech Mono'"];
const START = 8;

async function openPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  const photo = canvas(bitmap.width * scale, bitmap.height * scale);
  photo.getContext('2d').drawImage(bitmap, 0, 0, photo.width, photo.height);
  bitmap.close();
  return photo;
}

const asFile = (source, name) => new Promise((resolve, reject) => source.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/png' })) : reject(new Error('empty'))), 'image/png'));

function Choice({ label, options, value, onChange }) {
  return <fieldset className="studio-set"><legend>{label}</legend>
    <div>{Object.entries(options).map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}</div></fieldset>;
}

export default function Studio({ exit }) {
  const [me] = useState(store.me);
  const data = useMemo(() => me && referenceDeck(redact(me)).at(-1).data, [me]);
  const [subject, setSubject] = useState(null);
  const [tiles, setTiles] = useState(null);
  const [look, setLook] = useState('digicam');
  const [off, setOff] = useState(() => new Set(data?.items.keys().filter((i) => i >= START)));
  const [turn, setTurn] = useState(0);
  const [moved, setMoved] = useState({});
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState([0, 0]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const screen = useRef(null);
  const scene = useRef(null);
  const drag = useRef(null);
  const latest = useRef(0);

  useEffect(() => {
    if (!data) { go('/start', true); return undefined; }
    let live = true;
    const cat = `/assets/room/cat-${data.type.toLowerCase().replace(' ', '-')}.webp`;
    Promise.all([loadImage(cat), loadImage('/assets/reference/carton-wall.jpeg'), ...FONTS.map((font) => document.fonts.load(font))])
      .then(([photo, backdrop]) => {
        if (!live) return;
        setTiles(makeTiles(data.items));
        setSubject((now) => now ?? { photo, mask: photo, backdrop });
      })
      .catch(() => live && setError('The studio didn’t load. Check your connection and open it again.'));
    return () => { live = false; };
  }, [data]);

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

  const addPhoto = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const run = ++latest.current;
    setError(''); setStatus('Opening your photo…');
    let photo;
    try { photo = await openPhoto(file); }
    catch { if (run === latest.current) { setStatus(''); setError('This browser can’t open that photo. Try a JPG or PNG.'); } return; }
    if (run !== latest.current) return;
    setSubject({ photo }); setZoom(1); setPan([0, 0]); setStatus('Finding who’s in it…');
    // The cut-out only decides what passes behind the person, so the photo works without it.
    const mask = await findPerson(photo).catch(() => null);
    if (run !== latest.current) return;
    if (mask) setSubject({ photo, mask });
    setStatus(mask ? 'Got you. Some tiles go behind you now.' : 'No person found, so every tile sits in front.');
  };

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

  const keep = async (draw, name) => {
    setBusy(true); setError('');
    try { await saveFile(await asFile(draw(), name)); }
    catch { setError('The picture couldn’t be saved. Try again.'); }
    finally { setBusy(false); }
  };
  const save = () => keep(() => { const out = canvas(W, H); paint(out.getContext('2d'), scene.current); return out; }, 'chronic-keepsake.png');
  const prompt = data && shown ? aiPrompt({ title: data.amount, line: data.line, items: shown }) : '';
  const copy = () => navigator.clipboard.writeText(prompt).then(() => setStatus('Prompt copied.'), () => setError('Copying didn’t work. Open the prompt below and copy it by hand.'));

  if (!data) return null;
  return <div className="studio">
    <div className="studio-stage">
      <canvas ref={screen} width={W} height={H} role="img" aria-label={`Your keepsake: ${data.amount} ${data.line}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />
      <p>Drag a tile to move it. Tap one to send it behind you. Drag the photo to line it up.</p>
    </div>
    <div className="studio-tools">
      <label className="btn studio-photo">{subject?.backdrop || !subject ? 'Add your photo' : 'Change photo'}<Icon name="plus" /><input type="file" accept="image/*" onChange={addPhoto} /></label>
      <p className="studio-note">You, your pet, your desk, anything. It stays on this device.</p>
      <p role="status" className="studio-status">{status}</p>
      {error && <p role="alert" className="form-error">{error}</p>}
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
      <div className="studio-exit">{exit}</div>
    </div>
  </div>;
}
