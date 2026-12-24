// Sends a picture or a film to where people post things.
import { useState } from 'react';
import { Icon, platform, saveFile } from './ui.jsx';
import { APP_ICONS } from './lib/app-icons.js';

const LINK = 'https://chronicallyonline.vercel.app', TAG = '#chronicallyonline';
const places = {
  story: ['Instagram story', 'instagram', 'https://www.instagram.com/'],
  post: ['Instagram post', 'instagram', 'https://www.instagram.com/'],
  whatsapp: ['WhatsApp', 'whatsapp', 'https://web.whatsapp.com/'],
  x: ['X', 'x', 'https://x.com/intent/post'],
};
const canSheet = (file) => platform() !== 'desktop' && Boolean(navigator.canShare?.({ files: [file] }));

/** `files` is { story, post, main }, ready before the tap: a phone only opens its share sheet straight after one. `main` is the shape the person picked, when that isn't a story. */
export function Share({ files }) {
  const [link, setLink] = useState(true), [tag, setTag] = useState(true), [note, setNote] = useState('');
  const ready = Boolean(files), main = files?.main ?? files?.story, text = [tag && TAG, link && LINK].filter(Boolean).join(' ');
  const sheet = async (file, extra) => {
    try { await navigator.share({ files: [file], ...extra }); setNote(''); }
    catch (error) { if (error.name !== 'AbortError') setNote('Your phone didn’t open the share menu. Save it instead, then add it to your post.'); }
  };
  const send = async (to) => {
    const file = to === 'post' ? files.post ?? files.story : to === 'story' ? files.story : main, words = to === 'x' && text ? { text } : {};
    if (canSheet(file)) { sheet(file, words); return; }
    const [name, , site] = places[to];
    let copied = false;
    if (file.type === 'image/png') try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); copied = true; } catch { /* Not every browser can copy a picture. */ }
    if (!copied) saveFile(file);
    open(to === 'x' && text ? `${site}?text=${encodeURIComponent(text)}` : site, '_blank', 'noopener');
    setNote(copied ? `Copied. Paste it into ${name === 'X' ? 'your post' : name}.` : `It’s in your downloads. Add it to ${name === 'X' ? 'your post' : name}.`);
  };
  return <div className="share">
    <div className="share-to">
      {Object.entries(places).map(([to, [name, icon]]) => <button key={to} type="button" className="share-icon" disabled={!ready} onClick={() => send(to)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ '--brand': APP_ICONS[icon][0] }}><path d={APP_ICONS[icon][1]} fill="currentColor" /></svg>{name}</button>)}
      {ready && canSheet(main) && <button type="button" className="share-icon" onClick={() => sheet(main)}><span><Icon name="open" /></span>More apps</button>}
      <button type="button" className="share-icon" disabled={!ready} onClick={() => saveFile(main)}><span><Icon name="download" /></span>Save</button>
    </div>
    <p className="share-with">On X, add <label><input type="checkbox" checked={link} onChange={() => setLink(!link)} />our link</label> <label><input type="checkbox" checked={tag} onChange={() => setTag(!tag)} />{TAG}</label></p>
    <p role="status" className="share-note">{ready ? note : 'Getting it ready…'}</p>
  </div>;
}
