import { COUNT, TEXTS } from './lib/finale.js';
import { catKey } from './lib/cats.js';

const ms = (n) => ({ '--at': n + 'ms' });

export function Finale({ data, animate }) {
  return <>
    <img className="ref-full" src="/assets/reference/carton-wall.jpeg" alt="" />
    <section className="finale-chat">
      <header><img src="/assets/reference/folder-closed.png" alt="" />The {data.type}<i /></header>
      <div>
        <img src={`/assets/room/cat-${catKey(data.type)}.webp`} alt="" />
        {TEXTS.map(({ at, text }) => <p key={at} style={ms(at)}>{text}</p>)}
        {animate && TEXTS.map(({ at }, i) => <span key={at} style={{ ...ms(at - 750), '--row': i }}><i /><i /><i /></span>)}
      </div>
    </section>
    <p className="finale-timer" style={ms(COUNT)}>{animate ? <>Opening Chronic OS in <b>{[3, 2, 1].map((n, i) => <i key={n} style={ms(COUNT + i * 1000)}>{n}</i>)}</b></> : 'Tap to open Chronic OS'}</p>
  </>;
}
