// Sends a picture or a film to where people post things.
import { useState } from 'react';
import { Dots, Icon, platform, saveFile } from './ui.jsx';
import { APP_ICONS } from './lib/app-icons.js';

// Only X takes words along with a picture. They land in the post box, where people can edit or delete them.
const TAG = '#ChronicScrollersClub', text = `${TAG} https://chronicallyonline.site`;
const places = {
  story: ['Instagram story', 'instagram', 'https://www.instagram.com/'],
  post: ['Instagram post', 'instagram', 'https://www.instagram.com/'],
  whatsapp: ['WhatsApp', 'whatsapp', 'https://web.whatsapp.com/'],
  x: ['X', 'x', 'https://x.com/intent/post'],
};
const canSheet = (file) => platform() !== 'desktop' && Boolean(navigator.canShare?.({ files: [file] }));

/** `files` is { story, post, main }, ready before the tap: a phone only opens its share sheet straight after one. `main` is the shape the person picked, when that isn't a story. */
export function Share({ files, onSent }) {
  const [note, setNote] = useState(''), [tagged, setTagged] = useState(false);
  const ready = Boolean(files), main = files?.main ?? files?.story;
  const sheet = async (file, extra) => {
    try { await navigator.share({ files: [file], ...extra }); setNote(''); onSent?.(); }
    catch (error) { if (error.name !== 'AbortError') setNote('Your phone didn’t open the share menu. Save it instead, then add it to your post.'); }
  };
  const send = async (to) => {
    const file = to === 'post' ? files.post ?? files.story : to === 'story' ? files.story : main, words = to === 'x' ? { text } : {};
    if (canSheet(file)) { sheet(file, words); return; }
    const [name, , site] = places[to];
    let copied = false;
    if (file.type === 'image/png') try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); copied = true; } catch { /* Not every browser can copy a picture. */ }
    if (!copied) saveFile(file);
    onSent?.();
    open(to === 'x' ? `${site}?text=${encodeURIComponent(text)}` : site, '_blank', 'noopener');
    setNote(copied ? `Copied. Paste it into ${name === 'X' ? 'your post' : name}.` : `It’s in your downloads. Add it to ${name === 'X' ? 'your post' : name}.`);
  };
  const copyTag = async () => { try { await navigator.clipboard.writeText(TAG); setTagged(true); setTimeout(() => setTagged(false), 2500); } catch { setNote(`Type ${TAG} in your post.`); } };
  return <div className="share">
    <p className="share-tag">Before you post, add this so we can find it: <button type="button" onClick={copyTag} aria-label={`Copy ${TAG}`}>{TAG}<span aria-live="polite">{tagged ? 'Copied' : 'Copy'}</span></button></p>
    <div className="share-to">
      {Object.entries(places).map(([to, [name, icon]]) => <button key={to} type="button" className="share-icon" disabled={!ready} onClick={() => send(to)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ '--brand': APP_ICONS[icon][0] }}><path d={APP_ICONS[icon][1]} fill="currentColor" /></svg>{name}</button>)}
      {ready && canSheet(main) && <button type="button" className="share-icon" onClick={() => sheet(main)}><span><Icon name="open" /></span>More apps</button>}
      <button type="button" className="share-icon" disabled={!ready} onClick={() => { saveFile(main); onSent?.(); }}><span><Icon name="download" /></span>Save</button>
    </div>
    <p role="status" className="share-note">{ready ? note : <>Getting it ready<Dots /></>}</p>
  </div>;
}
