import { useEffect, useRef, useState } from 'react';
import { Avatar, Icon, store } from './ui.jsx';
import { AVATARS, AVATAR_NAMES, avatarOf, randomAvatar } from './lib/avatars.js';
import { cropBox, isPhoto, savePhoto } from './lib/photo.js';

const middle = { x: .5, y: .5, zoom: 1 };
const nudges = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Drag the picture under the circle, zoom, done. It never leaves the browser from here. */
function Crop({ file, onDone, onCancel }) {
  const [src, setSrc] = useState(null), [size, setSize] = useState(null), [crop, setCrop] = useState(middle), [failed, setFailed] = useState(false);
  const img = useRef(null), stage = useRef(null), from = useRef(null);
  useEffect(() => { const url = URL.createObjectURL(file); setSrc(url); setSize(null); setCrop(middle); setFailed(false); return () => URL.revokeObjectURL(url); }, [file]);
  useEffect(() => { if (size) stage.current.focus({ preventScroll: true }); stage.current?.scrollIntoView({ block: 'nearest' }); }, [size]);
  const box = size && cropBox(...size, crop);
  /** Moves the square by a share of its own size, starting from where it really is, so there's no dead stretch at an edge. */
  const move = (dx, dy, { side, left, top } = box) => {
    const to = cropBox(...size, { ...crop, x: (left + side * (.5 + dx)) / size[0], y: (top + side * (.5 + dy)) / size[1] });
    setCrop((now) => ({ ...now, x: (to.left + side / 2) / size[0], y: (to.top + side / 2) / size[1] }));
  };
  const drag = (event) => {
    if (from.current?.id !== event.pointerId) return;
    const wide = stage.current.clientWidth;
    move((from.current.x - event.clientX) / wide, (from.current.y - event.clientY) / wide, from.current.box);
  };
  const done = () => { try { onDone(savePhoto(img.current, crop)); } catch { setFailed(true); } };
  if (failed) return <p role="alert" className="form-error">This browser can’t open that picture. Try a JPG or PNG. <button type="button" className="link" onClick={onCancel}>OK</button></p>;
  return <div className="face-crop">
    <div className="face-stage" ref={stage} tabIndex={0} role="group" aria-label="Your photo. Drag it, or use the arrow keys, to move it."
      onPointerDown={(event) => { if (!box || event.button) return; event.currentTarget.setPointerCapture(event.pointerId); from.current = { id: event.pointerId, x: event.clientX, y: event.clientY, box }; }}
      onPointerMove={drag} onLostPointerCapture={() => { from.current = null; }}
      onKeyDown={(event) => { const step = nudges[event.key]; if (step && box) { event.preventDefault(); move(step[0] * .06, step[1] * .06); } }}>
      {src && <img ref={img} src={src} alt="" draggable="false" onError={() => setFailed(true)} onLoad={(event) => setSize([event.target.naturalWidth, event.target.naturalHeight])}
        style={box ? { width: `${size[0] / box.side * 100}%`, left: `${-box.left / box.side * 100}%`, top: `${-box.top / box.side * 100}%` } : { opacity: 0 }} />}</div>
    <div className="face-tools">
      <label className="field">Zoom<input type="range" min="1" max="4" step=".01" value={crop.zoom} onChange={(event) => setCrop((now) => ({ ...now, zoom: Number(event.target.value) }))} /></label>
      <button type="button" className="btn" disabled={!box} onClick={done}>Use this photo<Icon name="keep" /></button>
      <button type="button" className="btn quiet" onClick={onCancel}>Cancel<Icon name="close" /></button>
    </div>
  </div>;
}

export function AvatarPicker({ value, onChange }) {
  const [file, setFile] = useState(null);
  // Stays on offer after another face is picked, until it's removed or the page closes.
  const [mine, setMine] = useState(isPhoto(value) ? value : null);
  const picker = useRef(null);
  const choose = () => picker.current.click();
  return <fieldset className="avatar-picker"><legend>Pick your face</legend>
    <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { const [one] = event.target.files; event.target.value = ''; if (one) setFile(one); }} />
    {file ? <Crop file={file} onCancel={() => setFile(null)} onDone={(photo) => { setMine(photo); setFile(null); onChange(photo); }} />
      : <div className="face-list">
        {mine ? <button type="button" aria-pressed={value === mine} aria-label="Your photo" title="Your photo" onClick={() => onChange(mine)}><Avatar name={mine} /></button>
          : <button type="button" className="face-add" onClick={choose}><Icon name="photo" />Use my photo</button>}
        {AVATARS.map((name) => <button key={name} type="button" aria-pressed={value === name} aria-label={AVATAR_NAMES[name]} title={AVATAR_NAMES[name]} onClick={() => onChange(name)}><Avatar name={name} sprite /></button>)}</div>}
    {mine && !file && <div className="face-mine"><button type="button" className="link" onClick={choose}><Icon name="photo" />Change photo</button><button type="button" className="link" onClick={() => { setMine(null); if (value === mine) onChange(randomAvatar()); }}><Icon name="bin" />Remove photo</button></div>}
    <p className="face-note">People in your rooms will see it.</p>
  </fieldset>;
}

/** The same picker where a room is joined or started. `onChange` lets the page around it show the new face. */
export function ChangeFace({ onChange }) {
  const [me, setMe] = useState(store.me);
  const pick = (avatar) => { const next = { ...me, avatar }; store.setMe(next); store.setDraft({ name: next.name, avatar }); setMe(next); onChange?.(); };
  return <details className="change-face"><summary>Change my face</summary><AvatarPicker value={avatarOf(me)} onChange={pick} /></details>;
}
