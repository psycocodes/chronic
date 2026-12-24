import { Avatar } from './ui.jsx';
import { LiveCat } from './live-cat.jsx';
import { Painted } from './deck/scenes.jsx';
import { short } from './lib/fit-name.js';
import { isPhoto } from './lib/photo.js';
import { blendFiles, blendScene } from './lib/room-blend.js';
import { SATIN } from './lib/room-deck.js';
import { cakeFiles, cakePieces, cakeScene } from './lib/room-cake.js';

const prop = (name) => `/assets/room/${name}.webp`;
const cq = (n) => `${Math.round(n * 100) / 100}cqw`;
// Pixelta averages a little under half an em per character. A long name shrinks first and is cut short only when it would get too small to read.
const fitted = (text, width, max, min = max * .6) => ({ style: { fontSize: cq(Math.max(min, Math.min(max, width / (text.length * .46)))) }, children: short(text, Math.floor(width / (min * .4))) });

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
      <p>{short(data.biggest.name, 16)} ate {shares.length > 1 ? 'the bigger slice' : 'all of it'}.</p></div>
    <Painted key={shares.join()} files={cakeFiles} make={cakeScene} data={{ shares }} width={1080} height={1920} {...{ animate, onReady }} />
    {data.slices.map((slice, i) => <div key={slice.id} className="room-flag" style={{ '--i': i, '--tall': cq(spots[i].tall), left: cq(spots[i].left), top: cq(spots[i].top) }}>
      <div><p><Avatar name={slice.avatar} /><b>{slice.percent}%</b><span>{short(slice.name, 14)}</span></p></div>
    </div>)}
  </>;
}

// Where each ball comes to rest on the floor: centre x, bottom y, size.
const ballSpots = { 1: [[50, 171, 29]], 2: [[24, 169, 28], [76, 170, 28]] };
// The balls at the front of the globe: centre and radius on the 900 by 540 heap, later ones lie in front. Each is a whole ball of its own (gumballs.webp, eight to a row) in a dark
// hollow of the machine's picture, so nothing is cut off when they rattle.
const loose = [[84, 115, 51], [126, 163, 52], [61, 211, 48], [103, 291, 50], [149, 240, 51], [293, 133, 49], [229, 191, 51], [193, 336, 49], [278, 287, 54], [413, 140, 50], [573, 72, 47], [633, 115, 50], [533, 131, 51], [338, 200, 54], [818, 154, 54],
  [795, 218, 48], [709, 177, 54], [608, 190, 53], [496, 187, 53], [550, 285, 52], [742, 298, 50], [670, 281, 52], [422, 264, 54], [279, 394, 52], [366, 352, 51], [330, 473, 48], [605, 360, 52], [614, 453, 45], [476, 358, 51], [418, 434, 51], [530, 438, 49]];
const pct = (n) => `${Math.round(n * 1e4) / 100}%`;
const rattle = loose.map(([x, y, r], i) => ({ left: pct((x - r) / 900), top: pct((y - r) / 540), width: pct(r / 450), backgroundPosition: `${pct(i % 8 / 7)} ${pct(Math.floor(i / 8) / 3)}`,
  '--dx': cq(((i * 5) % 7 - 3) * .16), '--dy': cq(-.3 - (i * 3) % 5 * .2), '--at': `${-(i * 47) % 170}ms` }));
// The colours of the gumballs in the globe.
const gum = ['#0f6fae', '#d0230f'];

function Gumball({ data }) {
  const spots = ballSpots[data.flavours.length];
  return <>
    <Backdrop name="gumball-bg" />
    <div className="room-floor" />
    <div className="ref-copy room-ink"><span>MOST OF OUR TIME GOES TO</span><h2 {...fitted(data.flavour, 92, 15)} /></div>
    <i className="room-machine-shadow" />
    <div className="room-machine">
      <img src={prop('gumball')} alt="" />
      <div className="room-heap">{rattle.map((style, i) => <i key={i} style={style} />)}</div>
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
const flavours = [['choc', 32, 0, 180, 47, 69], ['straw', 60, 8, 98, 72, 44]];
const scoopSpots = { 1: [[50, 122]], 2: [[29, 94], [64, 150]] };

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

/** One colour each, poured into the same glass. */
function Blend({ data, animate, onReady }) {
  return <>
    <Backdrop name="blend-bg" />
    <div className="ref-copy room-studio"><span>{data.score}% THE SAME</span><h2>{data.verdict[0].toUpperCase() + data.verdict.slice(1)}.</h2>
      <p>{data.both ? `${short(data.both, 22)} is the one you share the most.` : 'Not one app in common.'}</p></div>
    <Painted files={blendFiles} make={blendScene} data={null} width={1080} height={1920} {...{ animate, onReady }} />
    {data.pieces.map((piece, i) => <div key={piece.id} className="room-ink-stat" style={{ '--i': i }}>
      <p><Avatar name={piece.avatar} /><b {...fitted(piece.name, 19, 6.4, 4.2)} /></p><strong>{piece.time}</strong><span>{piece.what}</span>
    </div>)}
  </>;
}

/** One person's polaroid, pinned to the board: their picture, with their numbers and awards printed under it. */
export const Polaroid = ({ name, avatar, time, likely, awards, leads, i = 0 }) => <div className="polaroid" style={{ '--turn': `${[-2.2, 1.4, -.8, 2.4, -1.6][i % 5]}deg` }}>
  <img className="polaroid-paper" src={prop('polaroid')} alt="" draggable="false" /><i className="polaroid-pin" style={{ '--pin': i % 5 }} />
  <div className="polaroid-photo"><img src={isPhoto(avatar) ? avatar : prop(`photo-${avatar}`)} alt="" draggable="false" /></div>
  <h3>{short(name, 24)}</h3>
  <p><strong>{time}</strong> a day</p>
  {awards.length > 0 ? <ul>{awards.map((award) => <li key={award.id} title={award.line}><b>{award.title}</b><span>{award.value}</span></li>)}</ul> : <p>{likely}.</p>}
  {leads.length > 0 && <p className="polaroid-leads"><b>First in</b> {leads.slice(0, 3).join(' · ')}{leads.length > 3 && ` and ${leads.length - 3} more`}</p>}
</div>;

const spoke = (turn, r) => [100 + r * Math.sin(turn), 100 - r * Math.cos(turn)].map((n) => n.toFixed(1)).join(' ');
// A ring of folded ribbon. Every fold has a side that catches the light from the top left and a side that does not.
const pleats = (count, inner, outer, [lit, plain, dark]) => Array.from({ length: count }, (_, i) => {
  const at = (n) => (i + n) * Math.PI * 2 / count, bright = .5 + .5 * Math.cos(at(.5) + .8);
  return <g key={i}><path d={`M${spoke(at(0), inner)}L${spoke(at(-.04), outer - 3)}L${spoke(at(.5), outer)}L${spoke(at(.5), inner)}Z`} fill={plain} />
    <path d={`M${spoke(at(0), inner)}L${spoke(at(-.04), outer - 3)}L${spoke(at(.5), outer)}L${spoke(at(.5), inner)}Z`} fill={lit} opacity={(.15 + .7 * bright).toFixed(2)} />
    <path d={`M${spoke(at(.5), inner)}L${spoke(at(.5), outer)}L${spoke(at(1.04), outer - 3)}L${spoke(at(1), inner)}Z`} fill={plain} />
    <path d={`M${spoke(at(.5), inner)}L${spoke(at(.5), outer)}L${spoke(at(1.04), outer - 3)}L${spoke(at(1), inner)}Z`} fill={dark} opacity={(.75 - .55 * bright).toFixed(2)} /></g>;
});

/** What the room hands out: the winner's cat on a gold podium, with a ribbon for the winner. */
export function Prize({ id, title, line, value, who, type, i }) {
  const [lit, plain, dark] = SATIN[id];
  return <li style={{ '--i': i, '--lit': lit, '--plain': plain, '--satin': dark }}>
    <div className="prize-stage">
      <div className="prize-niche"><i /></div>
      <svg className="prize-podium" viewBox="0 0 300 92" aria-hidden="true">
        <defs><linearGradient id={`gold-${id}`}><stop offset="0" stopColor="#8f6212" /><stop offset=".2" stopColor="#f6d885" /><stop offset=".36" stopColor="#fff6d2" /><stop offset=".6" stopColor="#d9a834" /><stop offset="1" stopColor="#7a4f0c" /></linearGradient></defs>
        <path d="M14 58v14c0 10 61 18 136 18s136-8 136-18V58Z" fill={`url(#gold-${id})`} /><ellipse cx="150" cy="58" rx="136" ry="18" fill="#f3d27a" />
        <path d="M40 22v36c0 8 49 14 110 14s110-6 110-14V22Z" fill={`url(#gold-${id})`} /><path d="M40 27c0 8 49 14 110 14s110-6 110-14" fill="none" stroke="#7a4f0c" strokeOpacity=".45" strokeWidth="1.5" />
        <ellipse cx="150" cy="22" rx="110" ry="15" fill="#fbe6a4" /><ellipse cx="150" cy="22" rx="98" ry="12" fill={plain} /><ellipse cx="150" cy="23" rx="52" ry="7" fill={dark} opacity=".6" />
      </svg>
      <LiveCat type={type} at={i * 1.7} className="prize-cat" />
      <div className="prize-ribbon">
        <svg viewBox="0 0 200 270" aria-hidden="true">
          <defs><linearGradient id={`tail-${id}`} x1="0" x2="1"><stop offset="0" stopColor={dark} /><stop offset=".22" stopColor={plain} /><stop offset=".5" stopColor={lit} /><stop offset=".72" stopColor={plain} /><stop offset="1" stopColor={dark} /></linearGradient></defs>
          <path d="M66 130L38 254L62 240L84 262L104 140Z" fill={`url(#tail-${id})`} /><path d="M134 130L162 254L138 240L116 262L96 140Z" fill={`url(#tail-${id})`} />
          <g className="prize-pleats">{pleats(30, 60, 97, [lit, plain, dark])}<circle cx="100" cy="100" r="76" fill="none" stroke={dark} strokeOpacity=".35" strokeWidth="5" />{pleats(24, 50, 77, ['#fffdf4', '#f3ead2', '#8a7a58'])}</g>
          <circle cx="101" cy="103" r="57" fill={dark} opacity=".4" /><circle cx="100" cy="100" r="56" fill={`url(#gold-${id})`} />
        </svg>
        <Avatar name={who.avatar} />
      </div>
    </div>
    <h3>{title}</h3><p className="prize-winner"><b>{short(who.name, 24)}</b><em>the {type}</em><span>{value}</span></p><small>{line}</small>
  </li>;
}

export const roomScenes = { cake: Cake, gumball: Gumball, signpost: Signpost, spill: Spill, blend: Blend };
