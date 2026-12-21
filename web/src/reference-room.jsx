import { useState } from 'react';
import { CATS } from './lib/categories.js';
import { peakHour } from './lib/compare.js';
import { clock } from './lib/reference-deck.js';
import { fmt } from './lib/payload.js';
import { reference } from './reference-art.jsx';

const topCategory = (p) => Object.entries(p.cats).sort((a, b) => b[1] - a[1])[0]?.[0];
const share = (p, cat) => {
  const secs = Object.values(p.cats).reduce((sum, value) => sum + value, 0);
  return secs ? Math.round(100 * (p.cats[cat] || 0) / secs) : 0;
};
const initials = (p) => p.name.slice(0, 1).toUpperCase();

export function RoomRecap({ mine, other, action }) {
  const [index, setIndex] = useState(0);
  const meCat = topCategory(mine);
  const theirCat = topCategory(other);
  const myHour = mine.hourly?.some((x) => x > 0) ? clock(peakHour(mine)) : null;
  const theirHour = other.hourly?.some((x) => x > 0) ? clock(peakHour(other)) : null;
  const diff = mine.dailySecs - other.dailySecs;
  const pair = [mine, other];
  const cards = [
    { label: 'Daily average', cls: 'receipt', kicker: 'SIDE BY SIDE', title: <>Two screens,<br />one routine.</>,
      detail: diff === 0 ? 'Your daily screen-time averages match.' : <>On a typical day, you spent <strong>{fmt(Math.abs(diff))}</strong> {diff > 0 ? 'more' : 'less'} on your phone than {other.name}.</>,
      art: <dl className="ref-room-receipt">{pair.map((p) => <div key={p.id}><dt>{p.id === mine.id ? 'YOU' : p.name}</dt><dd>{fmt(p.dailySecs)}</dd></div>)}<div><dt>DIFFERENCE</dt><dd>{fmt(Math.abs(diff))}</dd></div><span aria-hidden="true">▌▌▐▌▐▌▌▌▐▌▌</span></dl> },
    CATS[meCat] && CATS[theirCat] && { label: 'Top category', cls: 'chat', kicker: 'THE APPS YOU TURNED TO', title: meCat === theirCat && meCat === 'messaging' ? 'Pure yapping.' : meCat === theirCat ? 'Same corner of the internet.' : 'Different corners of the internet.',
      detail: <>Your top category was <strong>{CATS[meCat].label}</strong>. {other.name} spent the most app time on <strong>{CATS[theirCat].label}</strong>.</>,
      art: <div className="ref-room-mirrors">{pair.map((p, i) => <figure key={p.id}><img src={reference(i ? 'room-mirror-pink.webp' : 'room-mirror-blue.webp')} alt="" /><figcaption><b>{share(p, i ? theirCat : meCat)}%</b>{p.id === mine.id ? 'You' : p.name}</figcaption></figure>)}</div> },
    myHour && theirHour && { label: 'Peak hour', cls: 'tv', kicker: 'STILL ONLINE', title: 'After hours.',
      detail: <>Your busiest hour was <strong>{myHour}</strong>. {other.name}’s was <strong>{theirHour}</strong>.</>,
      art: <div className="ref-room-tv"><img src={reference('room-tv.webp')} alt="" /><div><span>YOU<b>{myHour}</b></span><span>{initials(other)}<b>{theirHour}</b></span></div></div> },
  ].filter(Boolean);
  const current = Math.min(index, cards.length - 1);
  const card = cards[current];
  return <section className="ref-room-deck" id="room-recap" aria-labelledby="ref-room-recap-title">
    <header><div><div className="ref-room-meta">ROOM RECAP</div><h2 id="ref-room-recap-title">Your shared wrap.</h2></div>
      <div className="ref-room-arrows" role="group" aria-label="Shared wrap cards">
        <button type="button" aria-label="Previous shared card" disabled={current === 0} onClick={() => setIndex(current - 1)}>←</button>
        <span aria-live="polite">{current + 1} / {cards.length}</span>
        <button type="button" aria-label="Next shared card" disabled={current === cards.length - 1} onClick={() => setIndex(current + 1)}>→</button>
      </div>
    </header>
    <article key={card.cls} className={`ref-room-card ref-room-card-${card.cls}`}>
      <div className="ref-room-meta">{String(current + 1).padStart(2, '0')} / {card.label}</div>
      <div className="ref-room-card-content"><div><p className="ref-room-meta">{card.kicker}</p><h3>{card.title}</h3><p>{card.detail}</p></div>{card.art}</div>
    </article>
    <footer><div className="ref-room-arrows" role="group" aria-label="Jump to a shared card">
      {cards.map(({ label }, i) => <button type="button" key={label} aria-label={label} aria-current={i === current} onClick={() => setIndex(i)}>{String(i + 1).padStart(2, '0')}</button>)}
    </div>{action}</footer>
  </section>;
}
