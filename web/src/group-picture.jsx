// The pictures of a whole room: what hangs over its cork board, and the window where they are made and shared.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Pager, TitleBar } from './ui.jsx';
import { ReferenceDialog } from './reference-player.jsx';
import { Share } from './share.jsx';
import { Swatches, clothLook } from './swatches.jsx';
import { FORMATS } from './lib/keepsake.js';
import { pagesOf } from './lib/room-deck.js';

const drawing = () => import('./lib/group-picture.js'); // The drawing kit is only fetched on a room's page.

/** The room's name in letters cut out of newspapers, with a paper chain, paper stars and a satin bow. */
export function BoardTop({ name }) {
  const node = useRef(null), [text, setText] = useState('');
  useEffect(() => {
    let watcher, gone = false, was;
    (async () => {
      const { boardArt, drawTop, lettersOf } = await drawing(), art = await boardArt();
      await Promise.all(["700 40px 'DM Sans'", '40px Pixelta'].map((font) => document.fonts.load(font)));
      if (gone) return;
      setText(lettersOf(name));
      const top = node.current.parentNode, board = top.nextElementSibling; // It hangs over the board that comes after it, whose pages differ in height.
      const draw = () => { const wide = top.clientWidth, size = `${wide} ${board.offsetHeight}`; if (wide && size !== was) { was = size; top.style.marginBottom = `${-drawTop(node.current, art, name, wide, board.offsetHeight)}px`; } };
      watcher = new ResizeObserver(draw); watcher.observe(top); watcher.observe(board);
    })().catch(() => {}); // Without its name the board is still a board.
    return () => { gone = true; watcher?.disconnect(); };
  }, [name]);
  return <div className="board-top"><canvas ref={node} role="img" aria-label={text} height="0" /></div>;
}

const BACKDROPS = { wallpaper: 'Mint wallpaper', gingham: 'Pink gingham', denim: 'Denim', dots: 'Black polka', hills: 'Blue sky', sunset: 'Neon sunset' };
const backdropLook = (id) => (id === 'wallpaper' ? { background: 'repeating-linear-gradient(90deg, #a5d5cb 0 7px, #8fc7bd 0 14px)' } : ['hills', 'sunset'].includes(id) ? { background: `url(/assets/keepsake/kit/wall-${id}.webp) 50% 60% / cover` } : clothLook(id));
const chosen = { yearbook: 'wallpaper', group: 'gingham' }; // Kept while the page is open, for the next time the window is.

/** The waiting window of old Windows: green blocks that walk by until it's done. */
const Waiting = ({ done, children }) => <section className="win xp-wait" role="status"><TitleBar>please_wait.exe</TitleBar><div className="win-body">
  <p>{children}</p><div className="xp-progress"><i /></div><small>{done < 1 ? `Getting the pictures, ${Math.round(done * 100)}%` : 'Putting it all together'}</small></div></section>;

/** A button that opens the maker. `kind` is 'yearbook', nine people to a picture, or 'group', everything on one. */
export function GroupPicture({ kind, label, title, room, quiet }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className={quiet ? 'btn quiet' : 'btn'} onClick={() => setOpen(true)}>{label}<Icon name="open" /></button>
    {open && <Maker {...{ kind, title, room }} onClose={() => setOpen(false)} />}</>;
}

function Maker({ kind, title, room, onClose }) {
  const pages = useMemo(() => (kind === 'group' ? [room.everyone] : pagesOf(room.everyone, 9)), [kind, room]);
  const [format, setFormat] = useState('story'), [back, setBack] = useState(chosen[kind]), [page, setPage] = useState(0), [again, setAgain] = useState(0);
  const [made, setMade] = useState({}), [done, setDone] = useState(0), [failed, setFailed] = useState(false);
  const urls = useRef([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  // The shape on show comes first. A story and a post are made after it, because their buttons need a file that is ready.
  useEffect(() => {
    let gone = false;
    (async () => {
      setFailed(false);
      for (const shape of new Set([format, 'story', 'post'])) {
        const key = `${back}-${page}-${shape}`;
        if (made[key]) continue;
        await new Promise((resolve) => setTimeout(resolve, 60)); // Drawing holds up the page, so the window is painted first.
        if (gone) return;
        const { groupPicture } = await drawing(), file = await groupPicture(kind, { ...room, people: pages[page], page, pages: pages.length }, shape, back, (much) => { if (!gone) setDone(much); });
        if (gone) return;
        const url = URL.createObjectURL(file); urls.current.push(url);
        setMade((all) => ({ ...all, [key]: { file, url } }));
        return; // The change above starts this again for the next shape.
      }
    })().catch((error) => { console.warn('The picture stopped.', error); if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [kind, room, pages, format, back, page, made, again]);
  const [now, story, post] = [format, 'story', 'post'].map((shape) => made[`${back}-${page}-${shape}`]);
  return <ReferenceDialog title={title} className="ref-site share-dialog group-dialog" onClose={onClose}>
    {({ requestClose }) => <section className="win"><TitleBar onClose={requestClose}>{kind}.png</TitleBar><div className="win-body">
      <div className="group-screen" style={{ '--tall': FORMATS[format][1] / 1080 }}>
        {now ? <img src={now.url} alt={`${title}: ${pages[page].map((m) => `${m.name}, ${m.time}`).join('; ')}`} />
          : failed ? <div role="alert" className="group-failed"><p>The picture didn’t come out. Check your connection and try again.</p><button type="button" className="btn" onClick={() => setAgain((n) => n + 1)}>Try again<Icon name="retry" /></button></div>
            : <Waiting done={done}>{kind === 'group' ? 'Sticking the whole group on one page.' : 'Pinning everybody up.'}</Waiting>}</div>
      <div className="group-side"><h2>{title}</h2>
        <div className="studio-shape" role="group" aria-label="Shape">{Object.entries(FORMATS).map(([id, [name, tall]]) => <button key={id} type="button" aria-pressed={format === id} onClick={() => setFormat(id)}><i style={{ aspectRatio: `1080 / ${tall}` }} />{name}</button>)}</div>
        <Swatches label="Background" names={BACKDROPS} value={back} look={backdropLook} onChange={(id) => { chosen[kind] = id; setBack(id); }} />
        <Pager page={page} count={pages.length} onTurn={setPage} label="Pictures of the yearbook" word="Picture" />
        {(now || !failed) && <Share files={now && (failed || (story && post)) ? { story: (story ?? now).file, post: (post ?? now).file, main: now.file } : undefined} />}</div>
    </div></section>}
  </ReferenceDialog>;
}
