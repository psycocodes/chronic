import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, go, saveFile, store } from './ui.jsx';
import { redact } from './lib/payload.js';
import { referenceDeck } from './lib/reference-deck.js';
import { H, W, asFile, canvas, findPerson, loadImage } from './lib/keepsake.js';
import { FONTS, LETTERS } from './lib/keepsake-parts.js';
import { CATS, makeKit } from './lib/keepsake-kit.js';
import { BOARDS, LOOKS, STICKERS, artFor, arranged, defaults, drawBoard, layOut, pieceAt, readable } from './lib/keepsake-boards.js';
import { keep as keepHere, recall } from './lib/keep.js';
import { Choice, Tiles } from './keepsake-tiles.jsx';

const MOST_PHOTOS = 6;
const VERSIONS = { ...Object.fromEntries(Object.entries(BOARDS).map(([id, { name }]) => [id, name])), tiles: '3D tiles' };
const TABS = { photos: 'Photos', design: 'Design', stats: 'Stats', words: 'Words', stickers: 'Stickers' };
const kitArt = (name) => `/assets/keepsake/kit/${name}.webp`;
const fresh = (id) => ({ options: defaults(id), words: null, edits: {}, extras: [], seed: 0 });

async function openPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  const photo = canvas(bitmap.width * scale, bitmap.height * scale);
  photo.getContext('2d').drawImage(bitmap, 0, 0, photo.width, photo.height);
  bitmap.close();
  return photo;
}
const asBlob = (source, type) => new Promise((resolve) => { source.toBlob(resolve, type, .92); });
const fromBlob = async (blob) => openPhoto(blob);

function Swatches({ label, names, value, onChange, look }) {
  return <fieldset className="studio-set"><legend>{label}: {names[value]}</legend>
    <div>{Object.entries(names).map(([id, name]) => <button key={id} type="button" className="studio-swatch" aria-pressed={value === id} aria-label={name} title={name} style={look(id)} onClick={() => onChange(id)} />)}</div></fieldset>;
}
const clothLook = (id) => ({
  gingham: { background: 'linear-gradient(90deg, #f0418f80 50%, #0000 0) 0 0 / 14px 14px, linear-gradient(#f0418f80 50%, #fff5f8 0) 0 0 / 14px 14px' }, checker: { background: 'repeating-conic-gradient(#2a2730 0 25%, #fffdf4 0 50%) 0 0 / 22px 22px' },
  cream: { background: '#f6efe0' }, pink: { background: '#ffc4dc' }, sky: { background: '#a9d6f5' }, lilac: { background: '#cdb7f2' }, mint: { background: '#bdeed9' }, yellow: { background: '#ffd640' }, black: { background: '#2a2730' },
}[id] ?? { backgroundImage: `url(${kitArt(`fabric-${id}`)})`, backgroundSize: '90px' });

function Option({ id, option, value, onChange }) {
  if (option.colors) return <Swatches label={option.label} names={Object.fromEntries(Object.keys(option.colors).map((key) => [key, key === 'hot' ? 'Hot pink' : key[0].toUpperCase() + key.slice(1)]))} value={value} onChange={onChange} look={(key) => ({ background: option.colors[key] })} />;
  if (option.max) return <label className="field">{option.label}: {value}<input type="range" min={option.min} max={option.max} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
  if (id === 'back') return <Swatches label={option.label} names={option.values} value={value} onChange={onChange} look={clothLook} />;
  return <Choice label={option.label} options={option.values} value={value} onChange={onChange} />;
}

/** A keepsake you put together by hand: pick a version, then drag, turn, swap and add. */
function Board({ design, setDesign, scene, off, data, keep, busy, photosTab, statsTab, tab, setTab, undo, canUndo }) {
  const screen = useRef(null), touches = useRef(new Map()), hold = useRef(null);
  const [chosen, setChosen] = useState(null);
  const [live, setLive] = useState(null); // The piece being dragged, before it's put down.
  const [line, setLine] = useState('');
  const board = BOARDS[design.id], { options } = design;
  const edits = useMemo(() => (live ? { ...design.edits, [live.id]: { ...design.edits[live.id], ...live.to } } : design.edits), [design.edits, live]);
  const layers = useMemo(() => (scene ? arranged(scene.layers, edits) : []), [scene, edits]);
  const loose = layers.filter((layer) => !layer.fixed), piece = loose.find((layer) => layer.id === chosen);
  const away = scene ? scene.layers.filter((layer) => design.edits[layer.id]?.gone) : [];

  useEffect(() => { if (scene) drawBoard(screen.current.getContext('2d'), scene.back, layers, chosen); }, [scene, layers, chosen]);

  const set = (patch, tag) => setDesign((now) => ({ ...now, ...patch(now) }), tag);
  const option = (key) => (value) => set((now) => ({ options: { ...now.options, [key]: value } }), key);
  const edit = (id, to, tag) => set((now) => ({ edits: { ...now.edits, [id]: { ...now.edits[id], ...to } } }), tag);
  const nudge = (to) => piece && edit(piece.id, to, `nudge-${piece.id}`);
  const size = (by) => nudge({ s: Math.max(.25, Math.min(4, piece.s * by)) });
  const order = (up) => nudge({ z: up ? Math.max(...layers.map((l) => l.z)) + 1 : Math.min(...layers.map((l) => l.z)) - 1 });
  const remove = () => {
    if (!piece) return;
    if (design.extras.some((extra) => extra.id === piece.id)) set((now) => ({ extras: now.extras.filter((extra) => extra.id !== piece.id) }));
    else edit(piece.id, { gone: true });
    setChosen(null);
  };
  const add = (extra) => {
    const id = `extra-${Date.now()}`, spread = design.extras.length % 5;
    set((now) => ({ extras: [...now.extras, { id, ...extra }], edits: { ...now.edits, [id]: { x: W / 2 + (spread - 2) * 60, y: 900 + spread * 50, z: 1000 + now.extras.length } } }));
    setChosen(id);
  };

  const point = (event) => { const box = screen.current.getBoundingClientRect(); return [(event.clientX - box.left) / box.width * W, (event.clientY - box.top) / box.height * H]; };
  const gap = () => { const [a, b] = [...touches.current.values()]; return { long: Math.hypot(a[0] - b[0], a[1] - b[1]), turn: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; };
  const grab = (target) => { const [[x, y]] = [...touches.current.values()]; hold.current = target && { id: target.id, from: target, x, y, pinch: touches.current.size === 2 ? gap() : null }; };
  const down = (event) => {
    if (!scene || touches.current.size > 1) return;
    touches.current.set(event.pointerId, point(event));
    screen.current.setPointerCapture(event.pointerId);
    if (touches.current.size === 2) { grab(piece); return; }
    const under = pieceAt(layers, ...point(event)), target = under?.fixed ? null : under;
    setChosen(target?.id ?? null); grab(target);
  };
  const move = (event) => {
    if (!touches.current.has(event.pointerId)) return;
    touches.current.set(event.pointerId, point(event));
    const held = hold.current;
    if (!held) return;
    if (held.pinch && touches.current.size === 2) {
      const now = gap();
      setLive({ id: held.id, to: { s: Math.max(.25, Math.min(4, held.from.s * now.long / held.pinch.long)), r: held.from.r + now.turn - held.pinch.turn } });
      return;
    }
    const [x, y] = point(event);
    if (!held.far && Math.hypot(x - held.x, y - held.y) < 10) return;
    held.far = true;
    setLive({ id: held.id, to: { x: Math.max(0, Math.min(W, held.from.x + x - held.x)), y: Math.max(0, Math.min(H, held.from.y + y - held.y)) } });
  };
  const up = (event) => {
    if (!touches.current.delete(event.pointerId)) return;
    if (live) edit(live.id, live.to);
    setLive(null);
    // Lifting one finger of a pinch leaves the piece where it is until it's picked up again.
    hold.current = null;
  };
  const keys = (event) => {
    if (!piece) return;
    const far = event.shiftKey ? 40 : 10;
    const act = { ArrowLeft: () => nudge({ x: piece.x - far }), ArrowRight: () => nudge({ x: piece.x + far }), ArrowUp: () => nudge({ y: piece.y - far }), ArrowDown: () => nudge({ y: piece.y + far }), '+': () => size(1.08), '=': () => size(1.08), '-': () => size(1 / 1.08), '[': () => nudge({ r: piece.r - 5 }), ']': () => nudge({ r: piece.r + 5 }), Delete: remove, Backspace: remove, Escape: () => setChosen(null) }[event.key];
    if (act) { event.preventDefault(); act(); }
  };

  const save = () => keep(() => { const out = canvas(W, H); drawBoard(out.getContext('2d'), scene.back, layers); return out; }, `chronic-${design.id}.png`);
  const preset = (words) => () => set(() => ({ words }));
  const tool = (label, act, text) => <button type="button" className={text.length === 1 ? 'is-sign' : undefined} disabled={!piece} aria-label={label} title={label} onClick={act}>{text}</button>;
  return <div className="studio">
    <div className="studio-stage">
      <canvas ref={screen} width={W} height={H} tabIndex={0} role="application" aria-label={`Your ${board.name.toLowerCase()} keepsake: ${data.amount} ${data.line}. Pick a piece, then move it with the arrow keys.`} aria-busy={!scene}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} />
      <div className="studio-bar" role="group" aria-label="Selected piece">
        <select aria-label="Pick a piece" value={piece?.id ?? ''} onChange={(e) => setChosen(e.target.value || null)}><option value="">Pick a piece</option>{loose.map((layer) => <option key={layer.id} value={layer.id}>{layer.label}</option>)}</select>
        {tool('Remove', remove, 'Remove')}<button type="button" disabled={!canUndo} onClick={() => { setChosen(null); undo(); }}>Undo</button>
        {tool('Smaller', () => size(1 / 1.12), '−')}{tool('Bigger', () => size(1.12), '+')}{tool('Turn left', () => nudge({ r: piece.r - 8 }), '↺')}{tool('Turn right', () => nudge({ r: piece.r + 8 }), '↻')}
        {tool('Send to the back', () => order(false), 'Back')}{tool('Bring to the front', () => order(true), 'Front')}
      </div>
    </div>
    <div className="studio-tools">
      <div className="studio-tabs" role="group" aria-label="What to change">{Object.entries(TABS).map(([id, name]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>
      {tab === 'photos' && <>{photosTab}<Choice label="Filter" options={LOOKS} value={options.look} onChange={option('look')} />
        <Choice label="Cat" options={{ mine: `Mine (${data.type})`, ...Object.fromEntries(Object.entries(CATS).filter(([, name]) => name !== data.type)), none: 'No cat' }} value={options.cat} onChange={option('cat')} /></>}
      {tab === 'design' && Object.entries(board.options).filter(([key, o]) => key !== 'stats' && (!o.when || o.when(options))).map(([key, o]) => <Option key={key} id={key} option={o} value={options[key]} onChange={option(key)} />)}
      {tab === 'stats' && <>{statsTab(off)}{board.options.stats && <Option option={board.options.stats} value={options.stats} onChange={option('stats')} />}</>}
      {tab === 'words' && <>
        <label className="field">Main words<input type="text" maxLength={48} value={design.words ?? (board.words === 'name' ? data.name : `${data.amount} ${data.line}`)} onChange={(e) => { const words = e.target.value; set(() => ({ words }), 'words'); }} /></label>
        <fieldset className="studio-set"><legend>Or use</legend><div><button type="button" onClick={preset(`${data.amount} ${data.line}`)}>My number</button><button type="button" onClick={preset(data.name)}>My name</button><button type="button" onClick={preset(`The ${data.type}`)}>My cat</button><button type="button" onClick={preset('')}>Nothing</button></div></fieldset>
        <Choice label="Lettering" options={LETTERS} value={options.lettering} onChange={option('lettering')} />
        <form className="studio-line" onSubmit={(e) => { e.preventDefault(); if (line.trim()) { add({ text: line.trim(), style: options.lettering }); setLine(''); } }}>
          <label className="field">Add another line<input type="text" maxLength={32} value={line} onChange={(e) => setLine(e.target.value)} /></label><button className="btn quiet" disabled={!line.trim()}>Add it<Icon name="plus" /></button></form></>}
      {tab === 'stickers' && Object.entries(STICKERS).map(([group, names]) => <fieldset key={group} className="studio-set studio-stickers"><legend>{group}</legend>
        <div>{names.slice(0, 6).map((name) => <button key={name} type="button" aria-label={`Add ${readable(name)}`} onClick={() => add({ art: name })}><img src={kitArt(name)} alt="" loading="lazy" /></button>)}</div></fieldset>)}
      {away.length > 0 && <fieldset className="studio-set"><legend>Taken off</legend><div>{away.map((layer) => <button key={layer.id} type="button" onClick={() => edit(layer.id, { gone: false })}>Put back {layer.label}</button>)}</div></fieldset>}
      <div className="studio-go">
        <button type="button" className="btn quiet" disabled={!scene} onClick={() => { setChosen(null); set((now) => ({ seed: now.seed + 1, edits: Object.fromEntries(Object.entries(now.edits).filter(([id]) => id.startsWith('extra-'))) })); }}>Shuffle<Icon name="shuffle" /></button>
        <button type="button" className="btn quiet" onClick={() => { setChosen(null); set(() => fresh(design.id)); }}>Start over<Icon name="retry" /></button>
        <button type="button" className="btn" disabled={busy || !scene} onClick={save}>{busy ? 'Saving…' : 'Save my keepsake'}<Icon name="download" /></button>
      </div>
      <p className="studio-note">Every version keeps your changes on this device, so you can switch and come back.</p>
    </div>
  </div>;
}

export default function Studio({ exit }) {
  const [me] = useState(store.me);
  const data = useMemo(() => {
    if (!me) return null;
    const deck = referenceDeck(redact(me));
    return { ...deck.at(-1).data, name: me.name || 'Me', apps: (deck.find((card) => card.id === 3)?.data.rows ?? []).filter((app) => !app.masked).map(({ name, time }) => ({ name, time })) };
  }, [me]);
  const [version, setVersion] = useState('pocket');
  const [designs, setDesigns] = useState({});
  const [off, setOff] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [stock, setStock] = useState(null);
  const [scene, setScene] = useState(null);
  const [tab, setTab] = useState('photos');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const past = useRef({});
  const [, redraw] = useState(0);
  const key = me?.name || 'me';

  useEffect(() => {
    if (!data) { go('/start', true); return undefined; }
    let live = true;
    const names = artFor(), cats = Object.keys(CATS);
    Promise.all([Promise.all(names.map((name) => loadImage(kitArt(name)))), Promise.all(cats.map((cat) => loadImage(`/assets/room/cat-${cat}.webp`))), ...FONTS.map((font) => document.fonts.load(font))])
      .then(([art, faces]) => live && setStock({ art: new Map(names.map((name, i) => [name, art[i]])), cats: Object.fromEntries(cats.map((cat, i) => [cat, faces[i]])) }))
      .catch(() => live && setError('The studio didn’t load. Check your connection and open it again.'));
    // A private window may refuse storage. The studio still works; it just won't remember.
    Promise.all([recall(`${key}:designs`), recall(`${key}:photos`)]).then(async ([saved, shots]) => {
      const back = await Promise.all((shots ?? []).map(async ({ blob, mask, ...rest }) => ({ ...rest, photo: await fromBlob(blob), mask: mask && await fromBlob(mask), blob, maskBlob: mask })));
      if (!live) return;
      if (saved) { setDesigns(saved.designs); setOff(saved.off); setVersion(saved.version in VERSIONS ? saved.version : 'pocket'); }
      setPhotos((now) => (now.length ? now : back));
    }).catch(() => {}).finally(() => live && setOpened(true));
    return () => { live = false; };
  }, [data, key]);

  useEffect(() => { if (!opened) return undefined; const timer = setTimeout(() => keepHere(`${key}:designs`, { designs, off, version }).catch(() => {}), 400); return () => clearTimeout(timer); }, [opened, key, designs, off, version]);
  useEffect(() => { if (!opened) return undefined; const timer = setTimeout(() => keepHere(`${key}:photos`, photos.map(({ id, crop, blob, maskBlob }) => ({ id, crop, blob, mask: maskBlob }))).catch(() => {}), 400); return () => clearTimeout(timer); }, [opened, key, photos]);

  const design = useMemo(() => {
    if (version === 'tiles') return null;
    const start = fresh(version), saved = designs[version];
    return { ...start, ...saved, options: { ...start.options, ...saved?.options }, id: version };
  }, [designs, version]);
  const setDesign = useCallback((change, tag) => {
    const now = design, log = past.current[version] ??= [], last = log.at(-1);
    // A slider or a word being typed is one step back, not twenty.
    if (!tag || last?.tag !== tag || Date.now() - last.at > 1200) log.push({ design: now, tag, at: Date.now() }); else last.at = Date.now();
    if (log.length > 40) log.shift();
    setDesigns((all) => ({ ...all, [version]: change({ ...now, ...all[version], options: { ...now.options, ...all[version]?.options } }) }));
  }, [design, version]);
  const undo = () => { const last = past.current[version]?.pop(); if (last) setDesigns((all) => ({ ...all, [version]: last.design })); redraw((n) => n + 1); };
  const keepTiles = useCallback((tiles) => setDesigns((all) => ({ ...all, tiles })), []);

  // Laying a board out takes a moment, so it waits for a pause in the typing or sliding.
  // Moving a piece isn't part of the recipe, so it never rebuilds the board.
  const recipe = design && JSON.stringify([design.id, design.options, design.words, design.extras, design.seed]);
  useEffect(() => {
    if (!stock || !opened || !recipe) return undefined;
    const [id, options, words, extras, seed] = JSON.parse(recipe);
    const timer = setTimeout(() => {
      const kit = makeKit({ data, apps: data.apps, name: data.name, ...stock, photos, design: { id, options, words }, off });
      setScene({ id, ...layOut(id, kit, options, seed, extras) });
    }, 60);
    return () => clearTimeout(timer);
  }, [stock, opened, data, photos, off, recipe]);

  const addPhotos = async (event) => {
    const files = [...event.target.files].slice(0, MOST_PHOTOS - photos.length);
    event.target.value = '';
    if (!files.length) return;
    setError(''); setStatus('Opening your photos…');
    let failed = 0, found = 0;
    for (const file of files) {
      try {
        const photo = await openPhoto(file), entry = { id: `${Date.now()}-${Math.random()}`, photo, crop: { zoom: 1, x: .5, y: .35 }, blob: await asBlob(photo, 'image/jpeg') };
        setPhotos((all) => [...all, entry]);
        // The cut-out only lifts a person off their background, so the photo works without it.
        const mask = await findPerson(photo).catch(() => null);
        if (mask) { found += 1; const maskBlob = await asBlob(mask, 'image/png'); setPhotos((all) => all.map((one) => (one.id === entry.id ? { ...one, mask, maskBlob } : one))); }
      } catch { failed += 1; }
    }
    setStatus(failed < files.length ? (found ? 'Added. You’re cut out where the design needs it.' : 'Added.') : '');
    if (failed) setError('This browser can’t open some of those photos. Try a JPG or PNG.');
  };
  const crop = (one, to) => setPhotos((all) => all.map((shot) => (shot.id === one ? { ...shot, crop: { ...shot.crop, ...to } } : shot)));

  const keep = async (draw, name) => {
    setBusy(true); setError('');
    try { await saveFile(await asFile(draw(), name)); }
    catch { setError('The picture couldn’t be saved. Try again.'); }
    finally { setBusy(false); }
  };

  if (!data) return null;
  const photosTab = <div className="studio-photos">
    <label className="btn studio-photo" aria-disabled={photos.length >= MOST_PHOTOS}>{photos.length ? 'Add more photos' : 'Add your photos'}<Icon name="plus" /><input type="file" accept="image/*" multiple disabled={photos.length >= MOST_PHOTOS} onChange={addPhotos} /></label>
    <p className="studio-note">Up to six. You, your pet, your desk, anything. They stay on this device.</p>
    <p role="status" className="studio-status">{status}</p>
    {photos.map((one, i) => <details key={one.id} className="studio-shot" open={photos.length === 1 || undefined}><summary><Thumb photo={one.photo} />Photo {i + 1}</summary>
      {[['Zoom', 'zoom', 1, 3], ['Left to right', 'x', 0, 1], ['Up and down', 'y', 0, 1]].map(([label, prop, min, max]) => <label key={prop} className="field">{label}<input type="range" min={min} max={max} step=".01" value={one.crop[prop]} onChange={(e) => crop(one.id, { [prop]: Number(e.target.value) })} /></label>)}
      <div className="studio-set"><div>{i > 0 && <button type="button" onClick={() => setPhotos((all) => [one, ...all.filter((shot) => shot !== one)])}>Make it the main one</button>}<button type="button" onClick={() => setPhotos((all) => all.filter((shot) => shot.id !== one.id))}>Remove photo {i + 1}</button></div></div>
    </details>)}
  </div>;
  const statsTab = () => <fieldset className="studio-set"><legend>Which stats</legend><p className="studio-note">The first six you leave on are the big ones. Receipts list the rest.</p>
    <div>{data.items.map((item, i) => <button key={i} type="button" aria-pressed={!off.includes(i)} onClick={() => setOff((now) => (now.includes(i) ? now.filter((n) => n !== i) : [...now, i]))}>{item.value} {item.label}</button>)}</div></fieldset>;
  const ownCat = stock?.cats[data.type.toLowerCase().replace(' ', '-')];
  return <>
    <fieldset className="studio-versions"><legend>Pick a version</legend>
      <div>{Object.entries(VERSIONS).map(([to, name]) => <button key={to} type="button" aria-pressed={version === to} onClick={() => setVersion(to)}><img src={`/assets/keepsake/version-${to}.webp`} alt="" width="90" height="160" />{name}</button>)}</div></fieldset>
    {error && <p role="alert" className="form-error">{error}</p>}
    {!stock || !opened ? !error && <p role="status">Getting the craft box out…</p>
      : version === 'tiles' ? <Tiles data={data} photo={photos[0]} cat={ownCat} keep={keep} busy={busy} kept={designs.tiles} onKeep={keepTiles}>{photosTab}</Tiles>
        : <Board key={version} design={design} setDesign={setDesign} scene={scene?.id === version ? scene : null} off={off} data={data} keep={keep} busy={busy} photosTab={photosTab} statsTab={statsTab} tab={tab} setTab={setTab} undo={undo} canUndo={past.current[version]?.length > 0} />}
    <div className="studio-exit">{exit}</div>
  </>;
}

function Thumb({ photo }) {
  const spot = useRef(null);
  useEffect(() => { const ctx = spot.current.getContext('2d'), s = Math.max(48 / photo.width, 48 / photo.height); ctx.drawImage(photo, (48 - photo.width * s) / 2, (48 - photo.height * s) / 2, photo.width * s, photo.height * s); }, [photo]);
  return <canvas ref={spot} width={48} height={48} aria-hidden="true" />;
}
