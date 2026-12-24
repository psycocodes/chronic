// After the last slide: keep the slides, the film, or go and make a keepsake.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CardBack, Icon, Link, Pager, TitleBar, saveFile } from './ui.jsx';
import { ReferenceDialog, liveCard, pictureOf } from './reference-player.jsx';
import { FILM_H, FILM_W, canFilm, film, isAlive } from './lib/film.js';
import { Share } from './share.jsx';

const made = new Map(); // Pictures of the slides, kept while the page is open.
const keyOf = (card) => card.id + JSON.stringify(card.data);

async function makeFiles(card, name) {
  const story = new File([await pictureOf(card)], `${name}.png`, { type: 'image/png' });
  return { story, post: await asPost(story, card.color), url: URL.createObjectURL(story), thumb: URL.createObjectURL(await asThumb(story)) };
}

/** Small enough for a phone to keep a whole grid of them ready to draw. */
async function asThumb(file) {
  const image = await createImageBitmap(file), out = Object.assign(document.createElement('canvas'), { width: 360, height: 640 }), ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, 360, 640);
  image.close();
  return new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', .9));
}

/** Turns the slides into pictures one after another, so saving and sharing are instant later. */
function useSlides(cards, name) {
  const [, refresh] = useState(0), [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const card of cards) {
        if (!alive) return;
        const key = keyOf(card);
        if (made.has(key)) continue;
        try {
          made.set(key, await makeFiles(card, `${name}-${String(card.id).padStart(2, '0')}`));
        } catch { setFailed(true); }
        if (alive) refresh((n) => n + 1);
      }
    })();
    return () => { alive = false; };
  }, [cards, name]);
  return [cards.map((card) => made.get(keyOf(card))), failed];
}

/** A slide on a 4:5 post, on its own colours. */
async function asPost(file, color) {
  const image = await createImageBitmap(file), out = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), ctx = out.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, 1080, 1350);
  // Shrunk and blown up again, which blurs it in Safari too.
  const tiny = Object.assign(document.createElement('canvas'), { width: 27, height: 48 });
  tiny.getContext('2d').drawImage(image, 0, 0, 27, 48);
  ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = .75; ctx.drawImage(tiny, -60, -340, 1200, 2133); ctx.globalAlpha = 1;
  const wide = 1350 * 9 / 16;
  ctx.drawImage(image, (1080 - wide) / 2, 0, wide, 1350);
  image.close();
  return new File([await new Promise((resolve) => out.toBlob(resolve, 'image/png'))], file.name.replace('.png', '-post.png'), { type: 'image/png' });
}

function Film({ cards, slides, name }) {
  const screen = useRef(null), stop = useRef(null);
  const [state, setState] = useState('ready'), [done, setDone] = useState(0), [file, setFile] = useState(null);
  const url = useMemo(() => file && URL.createObjectURL(file), [file]);
  useEffect(() => () => { stop.current?.abort(); }, []);
  const all = slides.every(Boolean);
  const start = async () => {
    setState('filming'); setDone(0); stop.current = new AbortController();
    const scenes = cards.map((card, i) => ({
      card,
      still: async () => createImageBitmap(isAlive(card) ? await pictureOf(card, 'back') : slides[i].story),
      ...(isAlive(card) ? { words: async () => createImageBitmap(await pictureOf(card, 'words')), live: () => liveCard(card) } : {}),
      ...(card.id === 8 && { front: async () => createImageBitmap(await pictureOf(card, 'front')) }),
    }));
    try {
      const reel = await film(screen.current, scenes, { name, onProgress: setDone, signal: stop.current.signal });
      setFile(reel); setState(reel ? 'done' : 'ready');
    } catch (error) { console.warn('The film stopped.', error); setState('failed'); }
  };
  if (!canFilm()) return null;
  return <section className="win film"><TitleBar>your_wrap.{file?.name.split('.').at(-1) ?? 'mp4'}</TitleBar><div className="win-body">
    <div className="film-screen">{file ? <video src={url} controls playsInline /> : <canvas ref={screen} width={FILM_W} height={FILM_H} />}
      {state === 'ready' && <img src={slides[0]?.url} alt="" />}</div>
    <div className="film-copy">
      <h2>The whole thing, as a video</h2>
      {state === 'filming' ? <>
        <p>Filming your wrap. It takes as long as it plays, about a minute. Keep this page open.</p>
        <div className="xp-progress" role="progressbar" aria-label="Filming" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)}><i style={{ width: `${done * 100}%` }} /></div>
        <button type="button" className="btn quiet" onClick={() => stop.current.abort()}>Cancel<Icon name="close" /></button></>
        : file ? <><p>{file.name.endsWith('webm') ? 'This browser saves WebM. If an app won’t take it, make it again in Chrome or Safari for an MP4.' : 'Ready to post.'}</p><Share files={{ story: file }} /></>
          : <><p>All your slides back to back, with the sound if it’s on. It’s made on this device.</p>
            <button type="button" className="btn" disabled={!all} onClick={start}>{all ? 'Make the video' : 'Getting the slides ready…'}<Icon name="play" /></button>
            {state === 'failed' && <p role="alert" className="form-error">The video didn’t finish. Try again.</p>}</>}
    </div></div></section>;
}

/** A card that lies face down until its picture is there, and then turns over once. */
function Flip({ src, alt, n }) {
  const [up, setUp] = useState(false);
  // Only a decoded picture is turned up, or the card would flash white halfway.
  const ready = ({ currentTarget: image }) => image.decode().catch(() => {}).then(() => requestAnimationFrame(() => setUp(true)));
  return <span className={up ? 'flip is-up' : 'flip'}><CardBack n={n} />{src && <img src={src} alt={alt} onLoad={ready} />}</span>;
}

export function Gallery({ cards, name, friends }) {
  const [slides, failed] = useSlides(cards, name);
  const [open, setOpen] = useState(null);
  const count = slides.filter(Boolean).length;
  const saveAll = async () => { for (const slide of slides) { if (slide) { saveFile(slide.story, true); await new Promise((resolve) => setTimeout(resolve, 350)); } } };
  return <>
    <section className="win keep-door"><TitleBar>keepsake.exe</TitleBar><div className="win-body">
      <img src="/assets/keepsake/shelf.webp" alt="" />
      <div><h2>Make a keepsake</h2><p>Your numbers on a photo, a desk, a lunchbox. Pick one and move everything around.</p><Link to="/keepsake" className="btn big">Make my keepsake<Icon name="keep" /></Link></div>
    </div></section>
    <Film cards={cards} slides={slides} name={name} />
    <section className="win slides-window"><TitleBar>slides</TitleBar><div className="win-body">
      <div className="slides-head"><h2>Every slide</h2><p role="status">{count < cards.length ? `Developing ${count} of ${cards.length}…` : 'Pick one to save or share.'}</p>
        <button type="button" className="btn quiet" disabled={count < cards.length} onClick={saveAll}>Save all {cards.length}<Icon name="download" /></button></div>
      {failed && <p role="alert" className="form-error">Some slides didn’t come out. Reload the page to try them again.</p>}
      <ul className="slides-grid">{cards.map((card, i) => <li key={card.id}><button type="button" disabled={!slides[i]} onClick={() => setOpen(i)}><Flip src={slides[i]?.thumb} alt={card.alt} n={i} /><span>{card.label}</span></button></li>)}</ul>
    </div></section>
    <div className="after-wrap"><h2>Then compare with friends.</h2>{friends}</div>
    {open != null && <ShareDialog card={cards[open]} files={slides[open]} onClose={() => setOpen(null)} />}
  </>;
}

const ShareDialog = ({ card, files, pager, onClose }) => <ReferenceDialog title={card.label} className="ref-site share-dialog" onClose={onClose}>
  {({ requestClose }) => <section className="win"><TitleBar onClose={requestClose}>{card.label}</TitleBar><div className="win-body"><div>{files ? <img src={files.url} alt={card.alt} /> : <CardBack />}{pager}</div><Share files={files} /></div></section>}
</ReferenceDialog>;

/** A button that turns cards into pictures, one page at a time, and offers the places to post them. */
export function ShareCard({ cards, name, children }) {
  const [page, setPage] = useState(null), [files, setFiles] = useState([]), [failed, setFailed] = useState(false);
  const turn = async (to) => {
    setPage(to); setFailed(false);
    if (files[to]) return;
    try { const made = await makeFiles(cards[to], cards.length > 1 ? `${name}-${to + 1}` : name); setFiles((all) => Object.assign([...all], { [to]: made })); }
    catch { setPage(null); setFailed(true); }
  };
  return <><button type="button" className="btn" onClick={() => turn(0)}>{children}<Icon name="open" /></button>
    {failed && <p role="alert" className="form-error">The picture didn’t come out. Try again.</p>}
    {cards[page] && <ShareDialog card={cards[page]} files={files[page]} onClose={() => { setPage(null); setFiles([]); }}
      pager={<Pager page={page} count={cards.length} onTurn={turn} label="Pictures of the group" />} />}</>;
}
