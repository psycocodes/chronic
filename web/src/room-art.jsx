import { Avatar } from './ui.jsx';
import { Painted } from './deck/scenes.jsx';
import { isCutout } from './lib/avatars.js';
import { short } from './lib/fit-name.js';
import { cakeFiles, cakePieces, cakeScene } from './lib/room-cake.js';

const prop = (name) => `/assets/room/${name}.webp`;
const cq = (n) => `${Math.round(n * 100) / 100}cqw`;
// Pixelta averages a little under half an em per character. A long name shrinks first and is cut short only when it would get too small to read.
const fitted = (text, width, max, min = max * .6) => ({ style: { fontSize: cq(Math.max(min, Math.min(max, width / (text.length * .46)))) }, children: short(text, Math.floor(width / (min * .4)) - 1) });

function Backdrop({ name }) {
  return <img className="ref-plate ref-full" src={prop(name)} alt="" draggable="false" />;
}

// Sticks in the cake: where each stands on its piece, and how tall it is.
function flagSpots(shares) {
  return cakePieces(shares).map(({ x, y, arc, mid }, i) => {
    const reach = shares.length < 2 ? 0 : 36 * (arc < 1 ? .5 : .24);
    return { left: x + Math.cos(mid) * reach, top: y + Math.sin(mid) * reach * .44, tall: i ? 15 : 20 };
  });
}

/** A strawberry cake, cut by who ate the most screen time. */
function Cake({ data, animate, onReady }) {
  const shares = data.slices.map((slice) => slice.share), spots = flagSpots(shares);
  return <>
    <Backdrop name="cake-table" />
    <div className="room-invite"><span>THE WHOLE CAKE</span><h2>{data.total} a day,<br />together.</h2>
      <p>{short(data.biggest.name, 16)} ate the bigger slice.</p></div>
    <Painted key={shares.join()} files={cakeFiles} make={cakeScene} data={{ shares }} width={1080} height={1920} {...{ animate, onReady }} />
    {data.slices.map((slice, i) => <div key={slice.id} className="room-flag" style={{ '--i': i, '--tall': cq(spots[i].tall), left: cq(spots[i].left), top: cq(spots[i].top) }}>
      <div><p><Avatar name={slice.avatar} /><b>{slice.percent}%</b><span>{short(slice.name, 14)}</span></p></div>
    </div>)}
  </>;
}

// Where each ball comes to rest on the floor: centre x, bottom y, size.
const ballSpots = { 1: [[50, 171, 29]], 2: [[24, 169, 28], [76, 170, 28]] };
// The balls at the front of the globe: centre and radius in the picture, 900 by 540. Each one rattles by itself.
const loose = [[82, 116, 48], [125, 160, 51], [60, 211, 47], [148, 240, 50], [102, 290, 49], [229, 190, 50], [192, 335, 48], [278, 285, 52], [293, 130, 48], [338, 198, 52], [413, 140, 49], [496, 185, 51], [533, 130, 49], [573, 71, 46],
  [608, 187, 50], [422, 262, 52], [550, 283, 50], [670, 280, 48], [707, 168, 51], [633, 113, 48], [818, 153, 50], [742, 298, 46], [603, 357, 48], [476, 357, 49], [365, 350, 49], [280, 392, 49], [418, 433, 49], [530, 437, 48], [614, 453, 44], [330, 473, 47], [798, 212, 40]];
const pct = (n) => `${Math.round(n * 1e4) / 100}%`;
const rattle = loose.map(([x, y, r], i) => ({ left: pct((x - r) / 900), top: pct((y - r) / 540), width: pct(r / 450), backgroundSize: pct(450 / r), backgroundPosition: `${pct((x - r) / (900 - 2 * r))} ${pct((y - r) / (540 - 2 * r))}`,
  '--dx': cq(((i * 5) % 7 - 3) * .16), '--dy': cq(-.3 - (i * 3) % 5 * .2), '--at': `${-(i * 47) % 170}ms` }));
// The colours of the gumballs in the globe.
const gum = ['#0f6fae', '#d0230f'];

function Gumball({ data }) {
  const spots = ballSpots[data.flavours.length];
  return <>
    <Backdrop name="gumball-bg" />
    <div className="room-floor"><i /></div>
    <div className="ref-copy room-ink"><span>MOST OF OUR TIME GOES TO</span><h2 {...fitted(data.flavour, 92, 15)} /></div>
    <i className="room-machine-shadow" />
    <div className="room-machine">
      <img src={prop('gumball')} alt="" />
      <div className="room-heap"><img src={prop('gumballs')} alt="" />{rattle.map((style, i) => <i key={i} style={style} />)}</div>
      <img className="room-crank" src={prop('crank')} alt="" />
    </div>
    {data.flavours.map((ball, i) => ({ ...ball, i, spot: spots[i] })).map(({ i, spot: [x, y, size], ...ball }) => <div key={ball.id} className="room-ball-spot"
      style={{ '--c': gum[i], '--i': i, '--size': cq(size), '--fromx': cq(48 - x), '--fromy': cq(143 - y), '--spin': `${(48 - x) * 14}deg`, left: cq(x), top: cq(y - 2.5) }}>
      <i className="room-ball-shadow" />
      <div className="room-ball"><div><Avatar name={ball.avatar} /><b>{short(ball.name, 12)}</b><span>{ball.label}</span><small>{ball.time}</small></div></div>
    </div>)}
  </>;
}

const signArt = [['yellow', 'left', '#43250f', 13, 71, -5], ['dark', 'right', '#f6e4ea', 18, 70, 3]];

function Signpost({ data }) {
  return <>
    <Backdrop name="sign-bg" />
    <img className="room-cloud" src={prop('cloud-2')} alt="" style={{ top: cq(62), '--w': '34cqw', '--s': '-20s' }} />
    <div className="ref-copy room-sky"><span>IF ANYONE’S LOOKING</span><h2>Where to find you both.</h2></div>
    <img className="room-cloud" src={prop('cloud-3')} alt="" style={{ top: cq(118), '--w': '27cqw', '--s': '-6s' }} />
    <img className="room-flowers room-flowers-back" src={prop('flowers')} alt="" />
    <i className="room-post-shadow" />
    <i className="room-post" />
    {data.signs.map((sign, i) => {
      const [art, points, color, left, width, tilt] = signArt[i];
      return <div key={sign.id} className={`room-sign room-sign-${points}`} style={{ '--i': i, '--tilt': `${tilt}deg`, '--post': cq(49.7 - left), left: cq(left), width: cq(width), top: cq(63 + i * 28), color }}>
        <img src={prop('sign-' + art)} alt="" />
        <i className="room-nail" /><i className="room-nail" />
        <div><b {...fitted(sign.app, width - 19, 9)} /><span><Avatar name={sign.avatar} /><i>{short(sign.name, 16)}</i> · {sign.time}</span></div>
      </div>;
    })}
    <img className="room-flowers" src={prop('flowers')} alt="" />
    <img className="room-grass" src={prop('grass')} alt="" />
  </>;
}

// Each drops a different flavour: the picture, its width, how it lies, how far the falling one turns, and where on the picture the scoop hit the road.
const flavours = [['choc', 34, 0, 180, 47, 69], ['straw', 60, 8, 98, 72, 44]];
const scoopSpots = { 1: [[50, 122]], 2: [[29, 97], [64, 149]] };

function Spill({ data }) {
  const count = data.scoops.length;
  const scale = count > 1 ? 1.2 : 1.5;
  return <>
    <Backdrop name="spill-bg" />
    <div className="ref-copy room-chalk"><span>THE APP ONLY THEY WOULD OPEN</span><h2>Guilty flavours.</h2></div>
    {data.scoops.map((scoop, i) => {
      const [x, y] = scoopSpots[count][i];
      const [art, width, turn, spin, hitX, hitY] = flavours[i];
      return <div key={scoop.id} className="room-scoop" style={{ '--i': i, '--w': cq(width * scale), '--one': cq(20 * scale), '--turn': `${turn}deg`, '--spin': `${spin}deg`, '--hx': `${hitX}%`, '--hy': `${hitY}%`, left: cq(x), top: cq(y) }}>
        <div className="room-ice">
          <img className="room-drops" src={prop(`ice-${art}-drops`)} alt="" />
          <img className="room-splat" src={prop('ice-' + art)} alt="" />
          <img className="room-falling" src={prop(`ice-${art}-whole`)} alt="" />
        </div>
        <div className="room-chalk"><b {...fitted(scoop.app, 40, 8.4)} /><span><Avatar name={scoop.avatar} /><i className="room-name">{short(scoop.name, 14)}</i> · {scoop.time}</span></div>
      </div>;
    })}
  </>;
}

const wobble = (n) => { const x = Math.sin(n * 91.7 + 4.1) * 43758.5; return x - Math.floor(x) - .5; };
const point = (angle, r) => [50 + r * Math.cos(angle), 50 + r * Math.sin(angle)];
const HUB = [51.5, 48.5];

// One jagged break from the middle of the plate to the rim. Neighbouring pieces share it, so they always fit together.
function crack(angle, seed) {
  const steps = 9;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [x, y] = point(angle + (i ? wobble(seed * 13 + i) * .26 * (1 - t * .55) : 0), 52 * t);
    return [x + (HUB[0] - 50) * (1 - t), y + (HUB[1] - 50) * (1 - t)];
  });
}

function hairline(angle, r, seed) {
  let [x, y] = point(angle, r);
  let heading = angle + Math.PI + wobble(seed) * 1.6;
  let path = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  for (let i = 0; i < 5; i++) {
    heading += wobble(seed * 7 + i) * 1.1;
    x += Math.cos(heading) * 2.6; y += Math.sin(heading) * 2.6;
    path += `L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return path;
}

function Plate({ data }) {
  const width = Math.PI, start = -1.1;
  const breaks = data.pieces.map((_, i) => crack(start + i * width, i + 1));
  const polygon = (points) => `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`;
  return <>
    <Backdrop name="plate-bg" />
    <div className="ref-copy room-cream"><span>{data.score}% THE SAME</span><h2>{data.verdict[0].toUpperCase() + data.verdict.slice(1)}.</h2></div>
    <div className="room-plate">
      {data.pieces.map((piece, i) => {
        const from = start + i * width, mid = from + width / 2;
        const rim = Array.from({ length: 9 }, (_, k) => point(from + width * k / 8, 56));
        const clipPath = polygon([...breaks[i], ...rim, ...[...breaks[1 - i]].reverse()]);
        const [x, y] = point(mid, 26);
        return <div key={piece.id} className="room-piece" style={{ '--i': i, '--x': cq(Math.cos(mid) * 3), '--y': cq(Math.sin(mid) * 3), '--fx': cq(Math.cos(mid) * -2), '--fy': cq(-70), '--r': `${wobble(i + 3) * 5}deg`, transformOrigin: `${x}% ${y}%` }}>
          <img className="room-piece-edge" src={prop('plate')} alt="" style={{ clipPath }} />
          <img src={prop('plate')} alt="" style={{ clipPath }} />
          <svg viewBox="0 0 100 100" style={{ clipPath }} aria-hidden="true"><path d={[0, 1, 2].map((k) => hairline(from + width * (.2 + k * .3), k === 1 ? 49 : 47, i * 5 + k)).join('')} /></svg>
          <div className="room-piece-stat" style={{ left: `${x}%`, top: `${y}%`, fontSize: cq(1.15) }}>
            <Avatar name={piece.avatar} /><b>{piece.name}</b><strong>{piece.time}</strong><span>{piece.what}</span>
          </div>
        </div>;
      })}
      {[0, 1, 2, 3, 4].map((k) => <i key={k} className="room-chip" style={{ '--i': k, left: `${HUB[0] + wobble(k + 20) * 13}%`, top: `${HUB[1] + wobble(k + 31) * 13}%`, transform: `rotate(${wobble(k) * 300}deg) scale(${.7 + wobble(k + 9) * .8})` }} />)}
    </div>
    <p className="room-piece-note">{data.both ? `${data.both} is the one you share the most.` : 'Not one app in common.'}</p>
  </>;
}

// A pressed metal star, lit from the top left.
const points = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 20 : 48, turn = (i * 36 - 90) * Math.PI / 180; return [50 + r * Math.cos(turn), 50 + r * Math.sin(turn)].map((n) => n.toFixed(1)).join(' '); });
const shine = ['#e9e9e4', '#8d8f8f', '#b9bab6', '#6d7070', '#a3a5a2', '#7c7f80', '#d5d6d1', '#94979a', '#f7f7f3', '#aeb0ae'];
const Star = ({ style }) => <svg className="yb-star" viewBox="0 0 100 100" style={style} aria-hidden="true">{points.map((from, i) => <path key={i} d={`M50 50L${from}L${points[(i + 1) % 10]}Z`} fill={shine[i]} stroke={shine[i]} strokeWidth=".6" />)}</svg>;
const starAt = [[88, -3, 14], [-5, 20, -9], [84, 66, 30], [6, 86, 8], [40, -6, -20]];

/** A school portrait, signed, with a star for every award. Sizes are in em, so it works on a page and on a card. */
export const Portrait = ({ name, avatar, stars, i = 0 }) => <div className="yb-photo">
  <span className={isCutout(avatar) ? 'yb-cut' : 'yb-oval'}><img src={prop(`avatar-${avatar}`)} alt="" draggable="false" /></span>
  <span className="yb-sign" style={{ fontSize: `${Math.min(3.6, 28 / name.length)}em`, '--turn': `${[-13, -7, -16, -10][i % 4]}deg` }} aria-hidden="true">{name}</span>
  {starAt.slice(0, stars).map(([x, y, turn], n) => <Star key={n} style={{ left: `${x}%`, top: `${y}%`, rotate: `${turn + i * 11}deg`, '--n': n }} />)}
</div>;

function ClassPhoto({ data }) {
  const count = data.people.length + (data.more ? 1 : 0), columns = count <= 4 ? 2 : 3, rows = Math.ceil(count / columns);
  // As large as both the width and the height allow.
  const size = Math.min(88 / (columns * 13.6), 138 / (rows * 20.4));
  return <div className="yb-page">
    <i className="yb-greys" /><i className="yb-inks" />
    <div className="yb-title"><span>TOGETHER, {data.total.toUpperCase()} A DAY</span><h2>Class of {new Date().getFullYear()}.</h2></div>
    <ul style={{ fontSize: cq(size), gridTemplateColumns: `repeat(${columns}, 12.4em)` }}>{data.people.map((m, i) => <li key={m.id}>
      <Portrait {...m} i={i} stars={m.awards.length} />
      <p><b>{i + 1}. {m.name}</b><b>{m.time}</b></p><small>{m.awards[0]?.title ?? m.likely}</small>
    </li>)}{data.more > 0 && <li className="yb-more">+{data.more} more</li>}</ul>
  </div>;
}

export const roomScenes = { cake: Cake, gumball: Gumball, signpost: Signpost, spill: Spill, plate: Plate, class: ClassPhoto };
