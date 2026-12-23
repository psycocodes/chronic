import { useMemo } from 'react';
import { drawPillow } from './lib/pillow.js';

const art = (name) => `/assets/keepsake/${name}.webp`;
// Front edge of each shelf, as a share of the slide height.
const SHELVES = [40.6, 54.35, 68.05, 81.8];
// How many things came before each shelf: three, two, three, two, so tags hang between the things below.
const STARTS = [0, 3, 5, 8, 10];
const cats = { Checker: 'checker', 'Night Owl': 'night-owl', Pacer: 'pacer' };

function Pillow({ name, seed }) {
  const src = useMemo(() => drawPillow(name, { size: 210, seed }).toDataURL(), [name, seed]);
  return <img className="fridge-pillow" src={src} alt="" />;
}

const Tag = ({ value, label }) => <div className="fridge-tag"><b>{value}</b><span>{label}</span></div>;

export function Keepsake({ data }) {
  const { items } = data;
  const rows = SHELVES.map((_, r) => items.slice(STARTS[r], STARTS[r + 1]));
  return <>
    <img className="ref-plate ref-full" src={art('fridge')} alt="" />
    <div className="fridge-top"><span>{data.title}</span><h2>{data.amount}</h2><p>of screen time, kept fresh.</p></div>
    <div className="fridge-item fridge-cat" style={{ '--i': 0 }}><img src={`/assets/room/cat-${cats[data.type]}.webp`} alt="" /><Tag value={`The ${data.type}`} label="that’s your type" /></div>
    {rows.map((row, r) => <div key={r} className="fridge-shelf" style={{ top: SHELVES[r] + '%' }}>
      {row.map((item, i) => <div key={item.label} className="fridge-item" style={{ '--i': r * 2 + i + 1 }}>
        {item.app ? <Pillow name={item.app} seed={r + 1} /> : <img className={'fridge-' + item.art} src={art(item.art)} alt="" />}
        <Tag {...item} />
      </div>)}
    </div>)}
    <i className="fridge-dark" />
    <div className="fridge-door"><i /><i /></div>
  </>;
}
