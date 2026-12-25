import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Doing, Dots, Icon, Link, TitleBar, go, saveFile, store } from './ui.jsx';
import { redact } from './lib/payload.js';
import { KEEPSAKE_NAME, keepsakeData, referenceDeck } from './lib/reference-deck.js';
import { FORMATS, LOOKS, TINTS, W, asFile, canvas, findPerson, loadImage } from './lib/keepsake.js';
import { FONTS, LETTERS, shoot } from './lib/keepsake-parts.js';
import { catKey } from './lib/cats.js';
import { short } from './lib/fit-name.js';
import { fetchArt, kitArt, makeKit } from './lib/keepsake-kit.js';
import { CUT, SHEET } from './lib/keepsake-stickers.js';
import { STICKERS, readable, stickerSize } from './lib/keepsake-common.js';
import { BOARDS, arranged, defaults, drawBoard, layOut, refit } from './lib/keepsake-boards.js';
import { carry, keep as keepHere, recall } from './lib/keep.js';
import { Stage, Thumb } from './keepsake-stage.jsx';
import { ReferenceDialog } from './reference-player.jsx';
import { Share } from './share.jsx';
import { Swatches, clothLook } from './swatches.jsx';
import { sound } from './sound.js';

const MOST_PHOTOS = 6, FIRST = Object.keys(BOARDS)[0];
const TABS = { photos: 'Photos', filter: 'Filter', style: 'Style', words: 'Words', stickers: 'Stickers', stats: 'Stats' };
const fresh = (id) => ({ options: defaults(id), words: null, edits: {}, extras: [], swaps: {}, crops: {}, seed: 0, format: 'story' });
const ask = matchMedia('(prefers-reduced-motion: reduce)');

/** A saved design, with anything that no longer exists put back to how it starts. */
function mend(id, saved) {
  const start = fresh(id); if (!saved) return start;
  const known = { ...Object.fromEntries(Object.entries(BOARDS[id].options).map(([key, option]) => [key, option.colors ?? option.values])), lettering: LETTERS, look: LOOKS, tint: TINTS, cat: { mine: 1, none: 1 } };
  return { ...start, ...saved, format: saved.format in FORMATS ? saved.format : 'story', extras: (saved.extras ?? []).filter((extra) => extra.text || CUT[extra.art]), options: { ...start.options, ...Object.fromEntries(Object.entries(saved.options ?? {}).filter(([key, value]) => key in start.options && (!known[key] || value in known[key]))) } };
}

async function openPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  const photo = canvas(bitmap.width * scale, bitmap.height * scale), ctx = photo.getContext('2d');
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bitmap, 0, 0, photo.width, photo.height);
  bitmap.close();
  return photo;
}
const asBlob = (source, type) => new Promise((resolve) => { source.toBlob(resolve, type, .92); });

/** Lays a design out, fetching whatever pictures it turns out to need. */
async function build(person, design, draft, was) {
  for (;;) {
    const kit = makeKit({ ...person, design, draft, was }), scene = layOut(design.id, kit, design.options, design.seed, design.extras);
    if (!kit.missing.size) return { ...scene, words: kit.words };
    await fetchArt([...kit.missing]);
  }
}
/** The finished picture, in any of the shapes. */
async function render(person, design, format) {
  const shaped = { ...design, format, edits: refit(design.edits, design.format, format) }, scene = await build(person, shaped), out = canvas(W, scene.h);
  drawBoard(out.getContext('2d'), scene.back, arranged(scene.layers, shaped.edits));
  return asFile(out, `chronic-${design.id}${format === 'story' ? '' : `-${format}`}.png`);
}

// ---------- whose keepsake it is ----------
function dataOf(me) {
  const deck = referenceDeck(redact(me));
  return { ...keepsakeData(me, deck), name: me.name || 'Me', apps: (deck.find((card) => card.id === 3)?.data.rows ?? []).filter((app) => !app.masked).map(({ name, time }) => ({ app: name, name: short(name, KEEPSAKE_NAME), time })) };
}
const openSitter = (data) => Promise.all([loadImage(`/assets/room/cat-${catKey(data.type)}.webp`), ...FONTS.map((font) => document.fonts.load(font))]).then(([cat]) => cat);
async function openKept(key) {
  const [saved, shots] = await Promise.all([recall(`${key}:designs`), recall(`${key}:photos`)]);
  return { saved: saved && { ...saved, version: saved.version in BOARDS ? saved.version : FIRST }, photos: await Promise.all((shots ?? []).map(async ({ blob, mask, ...rest }) => ({ ...rest, photo: await openPhoto(blob), mask: mask && await openPhoto(mask), blob, maskBlob: mask }))) };
}
/** Each keepsake frames the photos its own way. Until someone moves one, it sits where the person in it was found. */
const cropped = (photos, own) => photos.map((shot) => (own[shot.id] ? { ...shot, crop: { ...shot.crop, ...own[shot.id] } } : shot));
const allShapes = async (person, design) => {
  const story = await render(person, design, 'story'), post = await render(person, design, design.format === 'story' ? 'post' : design.format);
  return { story, post, ...(design.format !== 'story' && { main: post }) };
};

// ---------- the ways to choose ----------
function Choice({ label, options, value, onChange }) {
  return <fieldset className="studio-set"><legend>{label}</legend>
    <div>{Object.entries(options).map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}</div></fieldset>;
}
const Slide = ({ label, value, min, max, step = 1, show, onChange }) => <label className="field studio-slide"><span>{label}<output>{show ?? value}</output></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
const named = (keys) => Object.fromEntries(keys.map((key) => [key, key === 'hot' ? 'Hot pink' : key[0].toUpperCase() + key.slice(1)]));

function Option({ id, option, value, onChange }) {
  if (option.colors) return <Swatches label={option.label} names={named(Object.keys(option.colors))} value={value} onChange={onChange} look={(key) => ({ background: option.colors[key] })} />;
  if (option.max) return <Slide label={option.label} value={value} min={option.min} max={option.max} onChange={onChange} />;
  if (id === 'back') return <Swatches label={option.label} names={option.values} value={value} onChange={onChange} look={clothLook} />;
  return <Choice label={option.label} options={option.values} value={value} onChange={onChange} />;
}

/** The filters, tried on the first photo. */
function Filters({ shot, options, set }) {
  const spots = useRef({}), { tint, flash, look } = options;
  useEffect(() => {
    let next = 0; const left = Object.keys(LOOKS);
    const one = () => { const id = left.shift(), spot = spots.current[id]; if (spot) spot.getContext('2d').drawImage(shoot({ ...shot, scale: 2 }, 0, 76, 95, { look: id, tint, flash }), 0, 0, 152, 190); if (left.length) next = setTimeout(one, 0); };
    next = setTimeout(one, 120);
    return () => clearTimeout(next);
  }, [shot, tint, flash]);
  return <>
    <fieldset className="studio-set studio-looks"><legend>Filter</legend><div>{Object.entries(LOOKS).map(([id, name]) => <button key={id} type="button" aria-pressed={look === id} onClick={() => set('look')(id)}><canvas ref={(node) => { spots.current[id] = node; }} width={152} height={190} aria-hidden="true" />{name}</button>)}</div></fieldset>
    {look === 'digicam' && <Slide label="Flash" value={flash} min={0} max={100} step={5} show={flash ? `${flash}%` : 'Off'} onChange={(v) => set('flash', true)(v)} />}
    {(look === 'halftone' || look === 'riso') && <Swatches label="Ink" names={named(Object.keys(TINTS))} value={tint} onChange={set('tint')} look={(id) => ({ background: `linear-gradient(135deg, ${TINTS[id][1]} 50%, ${look === 'riso' ? TINTS[id][2] : TINTS[id][0]} 0)` })} />}
  </>;
}

const cutFrom = (name, wide) => { const [x, y, w, h] = CUT[name], k = wide / w; return { width: wide, height: h * k, backgroundImage: `url(${kitArt('stickers')})`, backgroundSize: `${SHEET[0] * k}px ${SHEET[1] * k}px`, backgroundPosition: `${-x * k}px ${-y * k}px` }; };

/** Tap one, or drag it to where it goes. A finger holds it for a moment first, so the list can still scroll. */
function Stickers({ add }) {
  const list = useRef(null), hold = useRef(null), dragged = useRef(false), [held, setHeld] = useState(null);
  useEffect(() => {
    const node = list.current, still = (event) => { if (hold.current?.up) event.preventDefault(); };
    node.addEventListener('touchmove', still, { passive: false });
    return () => { node.removeEventListener('touchmove', still); clearTimeout(hold.current?.timer); };
  }, []);
  const page = () => document.querySelector('.studio-screen canvas').getBoundingClientRect();
  const lift = () => { const it = hold.current; it.up = true; it.node.setPointerCapture(it.id); setHeld({ name: it.name, x: it.x, y: it.y, wide: stickerSize(it.name) * 1.25 * page().width / W }); };
  const down = (event, name) => {
    dragged.current = false; if (event.button > 0) return;
    hold.current = { id: event.pointerId, node: event.currentTarget, name, x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
    if (hold.current.touch) hold.current.timer = setTimeout(lift, 220);
  };
  const move = (event) => {
    const it = hold.current; if (it?.id !== event.pointerId) return;
    if (!it.up) {
      if (Math.hypot(event.clientX - it.x, event.clientY - it.y) < 6) return;
      if (it.touch) { clearTimeout(it.timer); hold.current = null; return; }
      lift();
    }
    dragged.current = true; it.x = event.clientX; it.y = event.clientY; setHeld((now) => ({ ...now, x: it.x, y: it.y }));
  };
  const stop = (event) => {
    const it = hold.current; hold.current = null; setHeld(null); if (!it) return;
    clearTimeout(it.timer); if (event.type !== 'pointerup' || !dragged.current) return;
    const { left, top, width } = page(), at = [(event.clientX - left) / width * W, (event.clientY - top) / width * W];
    if (at[0] >= 0 && at[0] <= W && at[1] >= 0 && event.clientY <= page().bottom) put(it.name, at);
  };
  const put = (name, at) => { sound.play('snap', Math.floor(Math.random() * 5)); add({ art: name }, at); };
  return <fieldset className="studio-set studio-stickers"><legend>Tap one, or drag it into place</legend><div ref={list}>{STICKERS.map((name) => {
    const [, , w, h] = CUT[name];
    return <button key={name} type="button" aria-label={`Add ${readable(name)}`} title={readable(name)} onPointerDown={(event) => down(event, name)} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(event) => hold.current && event.preventDefault()} onClick={() => { if (!dragged.current) put(name); dragged.current = false; }}><i style={cutFrom(name, 52 * Math.min(1, w / h))} /></button>;
  })}</div>{held && createPortal(<i className="studio-lifted" style={{ ...cutFrom(held.name, held.wide), left: held.x, top: held.y }} />, document.body)}</fieldset>;
}

/** The photos in the order they're used. Dragging one, or its arrows, changes which picture goes where. */
function Photos({ photos, picker, status, change, crop }) {
  const [open, setOpen] = useState(null), [dragged, setDragged] = useState(null);
  const one = photos.find((photo) => photo.id === open) ?? photos[0], at = photos.indexOf(one);
  const place = (id, to) => change((all) => { const moved = all.find((photo) => photo.id === id), rest = all.filter((photo) => photo !== moved); return [...rest.slice(0, to), moved, ...rest.slice(to)]; });
  return <div className="studio-photos">
    <ol className="studio-roll">
      {photos.map((photo, i) => <li key={photo.id} draggable onDragStart={() => setDragged(photo.id)} onDragEnd={() => setDragged(null)} onDragOver={(event) => dragged && event.preventDefault()} onDrop={() => dragged && place(dragged, i)}>
        <button type="button" aria-pressed={photo === one} aria-label={`Photo ${i + 1}`} onClick={() => setOpen(photo.id)}><Thumb photo={photo.photo} size={72} /><b>{i + 1}</b></button></li>)}
      {photos.length < MOST_PHOTOS && <li><label className="studio-photo"><Icon name="plus" /><span>{photos.length ? 'Add more' : 'Add photos'}</span><input ref={picker.ref} type="file" accept="image/*" multiple onChange={picker.onChange} /></label></li>}
    </ol>
    <p role="status" className="studio-status">{status}</p>
    {one && <div className="studio-crop">
      <div className="studio-set"><div>
        <button type="button" disabled={at === 0} onClick={() => place(one.id, at - 1)} aria-label="Move this photo earlier"><Icon name="back" />Earlier</button>
        <button type="button" disabled={at === photos.length - 1} onClick={() => place(one.id, at + 1)} aria-label="Move this photo later">Later<Icon name="forward" /></button>
        <button type="button" onClick={() => change((all) => all.filter((photo) => photo.id !== one.id))}><Icon name="bin" />Remove</button></div></div>
      <Slide label="Zoom" value={one.crop.zoom} min={1} max={4} step={.01} show={`${one.crop.zoom.toFixed(1)}×`} onChange={(zoom) => crop(one.id, { zoom })} />
      <Slide label="Left to right" value={one.crop.x} min={0} max={1} step={.01} show={`${Math.round(one.crop.x * 100)}%`} onChange={(x) => crop(one.id, { x })} />
      <Slide label="Up and down" value={one.crop.y} min={0} max={1} step={.01} show={`${Math.round(one.crop.y * 100)}%`} onChange={(y) => crop(one.id, { y })} />
    </div>}
    <p className="studio-note">Up to six, of anyone or anything. You can drop them in too. The first one gets the biggest spot. Every keepsake remembers its own zoom and position. They stay on this device.</p>
  </div>;
}

/** The pictures to post, made while this is open. */
function Send({ make }) {
  const [files, setFiles] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; make().then((made) => live && setFiles(made), () => live && setFailed(true)); return () => { live = false; }; }, [make]);
  const views = useMemo(() => files && [files.story, files.main ?? files.post].map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => views?.forEach((url) => URL.revokeObjectURL(url)), [views]);
  return <div className="win-body"><div className="studio-views">{views ? views.map((url, i) => <img key={url} src={url} alt={i ? 'Your keepsake as a post' : 'Your keepsake as a story'} />) : !failed && [9 / 16, 4 / 5].map((shape) => <i key={shape} className="ghost" style={{ aspectRatio: shape }} />)}</div>
    {failed ? <p role="alert" className="form-error">The pictures didn’t come out. Close this and try again.</p> : <Share files={files} onSent={store.setKept} />}</div>;
}

const SendDialog = ({ make, onClose }) => <ReferenceDialog title="Share your keepsake" className="ref-site share-dialog" onClose={onClose}>
  {({ requestClose }) => <section className="win"><TitleBar onClose={requestClose}>share_keepsake</TitleBar><Send make={make} /></section>}
</ReferenceDialog>;

/** The keepsake as it was left, on the person's own page: look at it, roll another one, send it, or open the studio. */
export function Kept({ me }) {
  const key = me.name || 'me', data = useMemo(() => dataOf(me), [me]), owner = useRef(key);
  const [kit, setKit] = useState(null), [desk, setDesk] = useState(null), [past, setPast] = useState([]);
  const [picture, setPicture] = useState(null), [failed, setFailed] = useState(false), [sending, setSending] = useState(false);
  useEffect(() => {
    let live = true;
    const from = owner.current; owner.current = key;
    const kept = (from === key ? Promise.resolve() : carry(from, key)).then(() => openKept(key)).catch(() => ({ photos: [] }));
    Promise.all([openSitter(data), kept]).then(([sitter, { saved, photos }]) => {
      if (!live) return;
      setDesk(saved ?? { designs: {}, off: [], version: FIRST }); setKit({ key, data, sitter, photos, none: !saved }); setFailed(false);
    }, () => live && setFailed(true));
    return () => { live = false; };
  }, [data, key]);
  const design = useMemo(() => desk && { ...mend(desk.version, desk.designs[desk.version]), id: desk.version }, [desk]);
  const person = useMemo(() => kit && design && { data: kit.data, apps: kit.data.apps, name: kit.data.name, sitter: kit.sitter, photos: cropped(kit.photos, design.crops), off: desk.off }, [kit, design, desk]);
  useEffect(() => {
    if (!person || kit.none) return undefined;
    let live = true, url;
    render(person, design, design.format).then((file) => { if (live) { url = URL.createObjectURL(file); setPicture({ url, design }); setFailed(false); } }, () => live && setFailed(true));
    return () => { live = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 4000); };
  }, [person, design, kit]);
  const change = (next) => { sound.play('page'); setDesk(next); keepHere(`${kit.key}:designs`, next).catch(() => {}); };
  const roll = (next) => { setPast((all) => [...all.slice(-19), desk]); change(next); };
  // A new arrangement keeps the words, colours and anything added, as the studio's own Shuffle does.
  const shuffle = () => roll({ ...desk, designs: { ...desk.designs, [desk.version]: { ...design, seed: design.seed + 1, edits: Object.fromEntries(Object.entries(design.edits).filter(([id]) => id.startsWith('extra-'))) } } });
  const another = () => { const all = Object.keys(BOARDS); roll({ ...desk, version: all[(all.indexOf(desk.version) + 1) % all.length] }); };
  const make = useCallback(() => allShapes(person, design), [person, design]);
  const busy = !failed && picture?.design !== design;
  if (kit?.none) return <section className="win keep-door"><TitleBar>keepsake.exe</TitleBar><div className="win-body">
    <img src="/assets/keepsake/shelf.webp" alt="" />
    <div><h2>Make a keepsake</h2><p>Your numbers on a photo, a desk, a lunchbox. Pick one and move everything around.</p><Link to="/keepsake" className="btn big">Make my keepsake<Icon name="keep" /></Link></div>
  </div></section>;
  return <section className="win kept"><TitleBar>keepsake.exe</TitleBar><div className="win-body">
    <div className="kept-picture" aria-busy={busy}>{picture ? <img src={picture.url} alt={`Your ${BOARDS[picture.design.id].name.toLowerCase()} keepsake: ${data.amount} ${data.line}`} /> : <p role="status">{!failed && <>Getting the craft box out<Dots /></>}</p>}</div>
    <div className="kept-copy"><h2>Your keepsake</h2>
      <p>{desk && <><b>{BOARDS[desk.version].name}</b>, one of {Object.keys(BOARDS).length} styles. </>}Shuffle it, try the next style, or open the studio to add photos and move everything around.</p>
      {failed && <p role="alert" className="form-error">The picture didn’t come out. Check your connection and shuffle again.</p>}
      <div className="kept-go">
        <Link to="/keepsake" className="btn">Edit it<Icon name="keep" /></Link>
        <button type="button" className="btn" disabled={!picture} onClick={() => setSending(true)}>Share or save<Icon name="open" /></button>
        <button type="button" className="btn quiet" disabled={!kit || busy} onClick={shuffle}>Shuffle<Icon name="shuffle" /></button>
        <button type="button" className="btn quiet" disabled={!kit || busy} onClick={another}>Next style<Icon name="next" /></button>
        {past.length > 0 && <button type="button" className="btn quiet" disabled={busy} onClick={() => { change(past.at(-1)); setPast((all) => all.slice(0, -1)); }}>Undo<Icon name="undo" /></button>}
      </div></div>
    {sending && <SendDialog make={make} onClose={() => setSending(false)} />}
  </div></section>;
}

export default function Studio({ exit }) {
  const [me] = useState(store.me);
  const data = useMemo(() => me && dataOf(me), [me]);
  const [version, setVersion] = useState(FIRST), [designs, setDesigns] = useState({}), [off, setOff] = useState([]), [photos, setPhotos] = useState([]);
  const [sitter, setSitter] = useState(null), [opened, setOpened] = useState(false), [scene, setScene] = useState(null);
  const [tab, setTab] = useState('photos'), [chosen, setChosen] = useState(null), [line, setLine] = useState('');
  const [status, setStatus] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [sending, setSending] = useState(false);
  const past = useRef({}), hurry = useRef(null), shown = useRef(null), pressed = useRef(false), picker = useRef(null), [, redraw] = useState(0);
  const key = me?.name || 'me', design = useMemo(() => ({ ...mend(version, designs[version]), id: version }), [designs, version]), { options } = design, made = BOARDS[version];

  useEffect(() => {
    if (!data) { go('/start', true); return undefined; }
    let live = true;
    openSitter(data).then((cat) => live && setSitter(cat), () => live && setError('The studio didn’t load. Check your connection and open it again.'));
    // A private window may refuse storage. The studio still works; it just won't remember.
    openKept(key).then(({ saved, photos: back }) => {
      if (!live) return;
      if (saved) { setDesigns(saved.designs); setOff(saved.off); setVersion(saved.version); }
      setPhotos((now) => (now.length ? now : back));
    }).catch(() => {}).finally(() => live && setOpened(true));
    return () => { live = false; };
  }, [data, key]);
  useEffect(() => { if (!opened) return undefined; const timer = setTimeout(() => keepHere(`${key}:designs`, { designs, off, version }).catch(() => {}), 400); return () => clearTimeout(timer); }, [opened, key, designs, off, version]);
  useEffect(() => { if (!opened) return undefined; const timer = setTimeout(() => keepHere(`${key}:photos`, photos.map(({ id, crop, blob, maskBlob }) => ({ id, crop, blob, mask: maskBlob }))).catch(() => {}), 400); return () => clearTimeout(timer); }, [opened, key, photos]);

  const crops = JSON.stringify(design.crops), shots = useMemo(() => cropped(photos, JSON.parse(crops)), [photos, crops]);
  useEffect(() => {
    const on = (event) => { pressed.current = event.type === 'pointerdown'; }, kinds = ['pointerdown', 'pointerup', 'pointercancel'];
    kinds.forEach((kind) => addEventListener(kind, on, true));
    return () => kinds.forEach((kind) => removeEventListener(kind, on, true));
  }, []);
  const person = useMemo(() => sitter && data && { data, apps: data.apps, name: data.name, sitter, photos: shots, off }, [sitter, data, shots, off]);
  // Moving a piece isn't part of the recipe, so it never lays the board out again.
  const recipe = JSON.stringify([design.id, design.format, design.options, design.words, design.extras, design.swaps, design.seed]);
  useEffect(() => {
    if (!person || !opened) return undefined;
    const [id, format, chosenOptions, words, extras, swaps, seed] = JSON.parse(recipe), plan = { id, format, options: chosenOptions, words, extras, swaps, seed };
    let live = true, frame = 0;
    const show = (draft, was) => build(person, plan, draft, was).then((next) => { if (live) { shown.current = { ...next, id }; setScene(shown.current); setError(''); } }, (fault) => { console.warn('The board didn’t lay out.', fault); if (live) setError('Some of the pictures didn’t load. Check your connection and pick the version again.'); });
    // While a slider moves, a rough print keeps up. The proper one follows once it stops.
    const quick = hurry.current; hurry.current = null;
    if (quick) frame = requestAnimationFrame(() => show(true, quick === 'crop' && shown.current?.id === id ? shown.current : undefined));
    // It waits for the finger to let go, so holding still for a moment never makes the photo stick.
    let timer = 0; const finish = () => { if (quick && pressed.current) timer = setTimeout(finish, 120); else show(false); };
    timer = setTimeout(finish, quick ? 260 : 30);
    return () => { live = false; cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [person, opened, recipe]);

  const ready = scene?.id === version ? scene : null;
  const layers = useMemo(() => (ready ? arranged(ready.layers, design.edits) : []), [ready, design.edits]);
  const away = ready ? ready.layers.filter((layer) => design.edits[layer.id]?.gone) : [];

  const set = useCallback((patch, tag) => {
    const log = past.current[version] ??= [], last = log.at(-1);
    // A slider or a word being typed is one step back, not twenty.
    if (!tag || last?.tag !== tag || Date.now() - last.at > 1200) log.push({ design, tag, at: Date.now() }); else last.at = Date.now();
    if (log.length > 40) log.shift();
    setDesigns((all) => { const now = mend(version, all[version]); return { ...all, [version]: { ...now, ...patch(now) } }; });
  }, [design, version]);
  const undo = () => { const last = past.current[version]?.pop(); if (last) { sound.play('page'); setChosen(null); setDesigns((all) => ({ ...all, [version]: last.design })); } redraw((n) => n + 1); };
  const option = (name, slides) => (value) => { hurry.current = slides ? 'option' : null; set((now) => ({ options: { ...now.options, [name]: value } }), name); };
  const edit = (id, to, tag) => set((now) => ({ edits: { ...now.edits, [id]: { ...now.edits[id], ...to } } }), tag);
  const remove = ({ id }) => { if (design.extras.some((extra) => extra.id === id)) set((now) => ({ extras: now.extras.filter((extra) => extra.id !== id) })); else edit(id, { gone: true }); };
  const add = (extra, [x, y] = []) => {
    const id = `extra-${Date.now()}`, n = design.extras.length, h = FORMATS[design.format][1];
    set((now) => ({ extras: [...now.extras, { id, ...extra }], edits: { ...now.edits, [id]: { x: x ?? W / 2 + (n % 5 - 2) * 70, y: y ?? h * .45 + n % 5 * 50, z: 1000 + n } } }));
    setChosen(id);
  };
  const shuffle = () => { sound.play('page'); setChosen(null); set((now) => ({ seed: now.seed + 1, edits: Object.fromEntries(Object.entries(now.edits).filter(([id]) => id.startsWith('extra-'))) })); };
  const crop = (id, to) => { hurry.current = 'crop'; set((now) => ({ crops: { ...now.crops, [id]: { ...now.crops[id], ...to } } }), `crop-${id}`); };
  const main = shots.find((photo) => photo.id === design.swaps[0]) ?? shots[0];
  const framed = () => {
    if (!made.panned || !main || !ready) return null;
    const s = Math.max(W / main.photo.width, ready.h / main.photo.height) * main.crop.zoom;
    return { ...main.crop, spare: [main.photo.width * s - W, main.photo.height * s - ready.h].map((v) => (v > 1 ? v : 0)), set: (to) => crop(main.id, to) };
  };

  const addPhotos = async (picked) => {
    const files = picked.slice(0, MOST_PHOTOS - photos.length);
    if (picked.length && !files.length) setError('Six photos is the most. Remove one first.');
    if (!files.length) return;
    setError(''); setStatus(<>Opening your photos<Dots /></>);
    let failed = 0, found = 0;
    for (const file of files) {
      try {
        const photo = await openPhoto(file), entry = { id: `${Date.now()}-${Math.random()}`, photo, crop: { zoom: 1, x: .5, y: .35 }, blob: await asBlob(photo, 'image/jpeg') };
        setPhotos((all) => [...all, entry]);
        // The cut-out only lifts a person off their background, so the photo works without it.
        const person = await findPerson(photo).catch(() => null);
        if (person) { found += 1; const { mask, middle } = person, maskBlob = await asBlob(mask, 'image/png'); setPhotos((all) => all.map((one) => (one.id === entry.id ? { ...one, mask, maskBlob, crop: { ...one.crop, x: middle } } : one))); }
      } catch { failed += 1; }
    }
    setStatus(failed < files.length ? (found ? 'Added. You’re cut out where the design needs it.' : 'Added.') : '');
    if (failed) setError('This browser can’t open some of those photos. Try a JPG or PNG.');
  };
  // A photo can be dropped anywhere on the page, so a near miss doesn't open it in place of the studio.
  const dropped = useRef(null), [over, setOver] = useState(false);
  useEffect(() => { dropped.current = (files) => { setTab('photos'); addPhotos(files); }; });
  useEffect(() => {
    let last = 0; const has = (event) => event.dataTransfer?.types.includes('Files');
    const on = (event) => { if (has(event)) { event.preventDefault(); setOver(true); clearTimeout(last); last = setTimeout(() => setOver(false), 200); } };
    const drop = (event) => { if (!has(event)) return; event.preventDefault(); clearTimeout(last); setOver(false); dropped.current([...event.dataTransfer.files]); };
    addEventListener('dragover', on); addEventListener('drop', drop);
    return () => { clearTimeout(last); removeEventListener('dragover', on); removeEventListener('drop', drop); };
  }, []);
  const save = async () => {
    setBusy(true); setError('');
    try { await saveFile(await render(person, design, design.format)); store.setKept(); sound.play('shutter'); }
    catch { setError('The picture couldn’t be saved. Try again.'); }
    finally { setBusy(false); }
  };
  const makeAll = useCallback(() => allShapes(person, design), [person, design]);

  if (!data) return null;
  const pickVersion = (to) => { sound.play('page'); setChosen(null); setVersion(to); };
  const preset = (words) => () => set(() => ({ words })), [count, unit] = data.headline;
  const loading = !sitter || !opened;
  return <>
    <fieldset className="studio-versions"><legend>Pick a keepsake</legend>
      <div>{Object.entries(BOARDS).map(([id, { name }]) => <button key={id} type="button" aria-pressed={version === id} onClick={(event) => { pickVersion(id); event.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: ask.matches ? 'auto' : 'smooth' }); }}><img src={`/assets/keepsake/version-${id}.webp`} alt="" width="90" height="160" />{name}</button>)}</div></fieldset>
    {error && <p role="alert" className="form-error">{error}</p>}
    {loading ? !error && <p className="late" role="status">Getting the craft box out<Dots /></p> : <div className={`studio${over ? ' is-over' : ''}`}>
      <Stage key={version} scene={ready} layers={layers} label={`Your ${made.name.toLowerCase()} keepsake: ${data.amount} ${data.line}`} chosen={chosen} choose={setChosen} edit={edit} remove={remove} onFixed={() => { if (made.panned && main) setTab('photos'); else if (ready && Object.keys(made.options).length) setTab('style'); }}
        pan={framed()} photos={photos} swaps={design.swaps} swap={(slot, id) => set((now) => ({ swaps: { ...now.swaps, [slot]: id } }))} addPhoto={() => { setTab('photos'); picker.current?.click(); }}
        undo={<button type="button" disabled={!past.current[version]?.length} onClick={undo} title="Undo" aria-label="Undo"><Icon name="undo" /></button>}>
        <div className="studio-shape" role="group" aria-label="Shape">{Object.entries(FORMATS).map(([id, [name, tall]]) => <button key={id} type="button" aria-pressed={design.format === id} onClick={() => { if (id !== design.format) { sound.play('clip'); set((now) => ({ format: id, edits: refit(now.edits, now.format, id) })); } }}><i style={{ aspectRatio: `${W} / ${tall}` }} />{name}</button>)}</div>
      </Stage>
      <div className="studio-tools">
        <div className="studio-tabs" role="group" aria-label="What to change">{Object.entries(TABS).map(([id, name]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => { sound.play('tap'); setTab(id); }}>{name}</button>)}</div>
        <div className="studio-pane">
          {tab === 'photos' && <Photos photos={shots} picker={{ ref: picker, onChange: (event) => { const files = [...event.target.files]; event.target.value = ''; addPhotos(files); } }} status={status} change={setPhotos} crop={crop} />}
          {tab === 'filter' && <Filters shot={main ?? { cat: sitter }} options={options} set={option} />}
          {tab === 'style' && <>{Object.entries(made.options).filter(([name, o]) => name !== 'stats' && (!o.when || o.when(options))).map(([name, o]) => <Option key={name} id={name} option={o} value={options[name]} onChange={option(name)} />)}
            <Choice label="Your cat" options={{ mine: `${data.type}`, none: 'No cat' }} value={options.cat} onChange={option('cat')} />
            <Slide label="Dull the background" value={options.dull} min={0} max={100} step={5} show={options.dull ? `${options.dull}%` : 'Off'} onChange={option('dull', true)} /></>}
          {tab === 'words' && <>
            <label className="field">Main words<input type="text" maxLength={48} value={design.words ?? ready?.words ?? ''} onChange={(event) => { const words = event.target.value; set(() => ({ words }), 'words'); }} /></label>
            <fieldset className="studio-set"><legend>Or use</legend><div><button type="button" onClick={preset(`${data.amount} ${data.line}`)}>My total</button><button type="button" onClick={preset(`${count} ${unit}`)}>{count} {unit}</button><button type="button" onClick={preset(data.name)}>My name</button><button type="button" onClick={preset(`The ${data.type}`)}>My cat</button><button type="button" onClick={preset('')}>Nothing</button></div></fieldset>
            <Choice label="Lettering" options={LETTERS} value={options.lettering} onChange={option('lettering')} />
            <form className="studio-line" onSubmit={(event) => { event.preventDefault(); if (line.trim()) { add({ text: line.trim(), style: options.lettering }); setLine(''); } }}>
              <label className="field">Add another line<input type="text" maxLength={32} value={line} onChange={(event) => setLine(event.target.value)} /></label><button className="btn quiet" disabled={!line.trim()}>Add it<Icon name="plus" /></button></form></>}
          {tab === 'stickers' && <Stickers add={add} />}
          {tab === 'stats' && (made.panned || version === 'hang' ? <p>{made.panned ? 'This one keeps to a single number.' : 'This one is just the card.'} Every other keepsake shows your stats.</p> : <><fieldset className="studio-set"><legend>Which stats</legend><p className="studio-note">The first six you leave on are the big ones.</p>
            <div>{data.items.map((item, i) => <button key={i} type="button" aria-pressed={!off.includes(i)} onClick={() => setOff((now) => (now.includes(i) ? now.filter((n) => n !== i) : [...now, i]))}>{item.value} {item.label}</button>)}</div></fieldset>
            {made.options.stats && <Option option={made.options.stats} value={options.stats} onChange={option('stats')} />}</>)}
          {away.length > 0 && <fieldset className="studio-set"><legend>Taken off</legend><div>{away.map((layer) => <button key={layer.id} type="button" onClick={() => edit(layer.id, { gone: false })}><Icon name="plus" />{layer.label}</button>)}</div></fieldset>}
        </div>
        <div className="studio-go">
          <button type="button" className="btn" disabled={busy || !ready} aria-busy={busy} onClick={save}><Doing now={busy} word="Saving…">Save it</Doing><Icon name="download" /></button>
          <button type="button" className="btn" disabled={!ready} onClick={() => setSending(true)}>Share it<Icon name="open" /></button>
          <button type="button" className="btn quiet" disabled={!ready} onClick={shuffle}>Shuffle<Icon name="shuffle" /></button>
          <button type="button" className="btn quiet" onClick={() => { setChosen(null); set(() => fresh(version)); }}>Start over<Icon name="retry" /></button>
        </div>
      </div>
    </div>}
    <div className="studio-exit">{exit}</div>
    {sending && <SendDialog make={makeAll} onClose={() => setSending(false)} />}
  </>;
}
