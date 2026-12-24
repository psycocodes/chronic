import { COUNT, TEXTS } from './lib/finale.js';
import { catKey } from './lib/cats.js';
import { LiveCat } from './live-cat.jsx';

const ms = (n) => ({ '--at': n + 'ms' });
const Bar = ({ children }) => <header><img src="/assets/reference/folder-closed.png" alt="" />{children}<i className="xp-min" /><i className="xp-max" /><i className="xp-close" /></header>;

/** An old messenger window: the cat you got writes, and a progress window counts down over it. */
export function Finale({ data, animate }) {
  return <>
    <img className="ref-full" src="/assets/reference/carton-wall.jpeg" alt="" />
    <section className="finale-chat finale-win">
      <Bar>The {data.type} - Conversation</Bar>
      <div className="finale-menu" aria-hidden="true">{['File', 'Edit', 'Actions', 'Tools', 'Help'].map((word) => <span key={word}><u>{word[0]}</u>{word.slice(1)}</span>)}</div>
      <div className="finale-talk">
        <div className="finale-pane"><small>{data.type} says:</small>{TEXTS.map(({ at, text }) => <p key={at} style={ms(at)}>{text}</p>)}</div>
        <div className="finale-face">{animate ? <LiveCat type={data.type} /> : <img src={`/assets/room/cat-${catKey(data.type)}.webp`} alt="" />}</div>
        <div className="finale-type" aria-hidden="true"><i /><b>Send</b></div>
      </div>
      <div className="finale-status" aria-hidden="true">{animate && TEXTS.map(({ at }) => <span key={at} style={ms(at - 750)}>{data.type} is typing a message…</span>)}</div>
    </section>
    <section className="finale-load finale-win" style={ms(COUNT)}>
      <Bar>Chronic OS</Bar>
      <div><img src="/assets/reference/folder-closed.png" alt="" />
        <p>{animate ? <>Opening Chronic OS in <b>{[3, 2, 1].map((n, i) => <i key={n} style={ms(COUNT + i * 1000)}>{n}</i>)}</b></> : 'Tap to open Chronic OS'}</p>
        <span className="finale-bar"><i /></span></div>
    </section>
  </>;
}
