import { Avatar } from './ui.jsx';

const prop = (name) => `/assets/room/${name}.webp`;
const cq = (n) => `${Math.round(n * 100) / 100}cqw`;
// Pixelta averages a little under half an em per character.
const fit = (text, width, max) => cq(Math.min(max, width / (text.length * .46)));

function Backdrop({ name }) {
  return <img className="ref-plate ref-full" src={prop(name)} alt="" draggable="false" />;
}

function wedge(from, to) {
  const points = ['50% 50%'];
  const steps = Math.max(2, Math.ceil((to - from) / 8));
  for (let i = 0; i <= steps; i++) {
    const angle = (from + (to - from) * i / steps) * Math.PI / 180;
    points.push(`${50 + 54 * Math.cos(angle)}% ${50 + 54 * Math.sin(angle)}%`);
  }
  return `polygon(${points.join(',')})`;
}

const kit = (name) => `/assets/keepsake/kit/${name}.webp`;
const TOP = 19, TILT = -56;
const PIPED = 20, BERRIES = 10;
const onRing = (count) => Array.from({ length: count }, (_, n) => (n + .5) * 360 / count - 60);

/** A Japanese strawberry shortcake, cut by who ate the most screen time. */
function Cake({ data }) {
  const starts = data.slices.map((_, i) => data.slices.slice(0, i).reduce((sum, slice) => sum + slice.share, 0));
  const slices = data.slices.map((slice, i) => {
    const from = starts[i] * 360 - 60;
    const to = from + slice.share * 360;
    const mid = (from + to) / 2 * Math.PI / 180;
    return { ...slice, i, from, to, clip: slice.share > .999 ? undefined : wedge(from, to), x: Math.cos(mid), y: Math.sin(mid) };
  }).sort((a, b) => a.y - b.y);
  const stand = (angle, reach, up) => `translate3d(${cq(Math.cos(angle * Math.PI / 180) * reach)},${cq(Math.sin(angle * Math.PI / 180) * reach)},${cq(up)}) rotateX(${TILT}deg)`;
  // Only the cut sides that face the viewer: the start of a slice faces back the way, its end faces on.
  const cuts = ({ clip, from, to }) => (clip ? [[from, -.2, -Math.cos(from * Math.PI / 180)], [to, .2, Math.cos(to * Math.PI / 180)]].filter(([, , toward]) => toward > 0) : []);
  // The creamy side is a ring of upright panels. Those round the back can't be seen, so they aren't made.
  const sides = ({ from, to }) => {
    const count = Math.ceil((to - from) / 8), step = (to - from) / count;
    return Array.from({ length: count }, (_, n) => ({ at: from + n * step, mid: from + (n + .5) * step, width: 80 * Math.sin(step * Math.PI / 360) + .12 })).filter(({ mid }) => Math.sin(mid * Math.PI / 180) > -.35);
  };
  return <>
    <Backdrop name="cake-table" />
    <div className="room-invite"><span>THE WHOLE CAKE</span><h2>{data.total} a day,<br />together.</h2>
      <p>{data.slices.length > 1 ? `${data.biggest.name} ate the biggest slice.` : 'And nobody to share it with yet.'}</p></div>
    <div className="room-cake"><div className="room-cake-turn">
      <i className="room-cake-shadow" />
      {slices.map((slice) => {
        const pull = slices.length < 2 ? 0 : slice.i === 0 ? 8 : 2;
        const here = (angle) => angle >= slice.from && angle < slice.to;
        return <div key={slice.id} className="room-slice" style={{ '--x': cq(slice.x * pull), '--y': cq(slice.y * pull), '--i': slice.i }}>
          <i className="room-top" style={{ clipPath: slice.clip, transform: `translateZ(${cq(TOP)})` }} />
          {sides(slice).map(({ at, mid, width }) => <i key={at} className="room-side" style={{ width: cq(width), height: cq(TOP), '--dark': `${Math.round(Math.abs(Math.cos(mid * Math.PI / 180) + .2) ** 2 * 22)}%`,
            transform: `translate3d(${cq(Math.cos(at * Math.PI / 180) * 40)},${cq(Math.sin(at * Math.PI / 180) * 40)},${cq(TOP)}) rotateZ(${mid + 90}deg) rotateX(-90deg)` }} />)}
          {cuts(slice).map(([angle, out]) => <img key={angle} className="room-cut" src={kit('cake-cut')} alt="" style={{ height: cq(TOP), transform: `translateZ(${cq(TOP)}) rotateZ(${angle}deg) translateY(${cq(out)}) rotateX(-90deg)` }} />)}
          {onRing(PIPED).map((angle, n) => here(angle) && <img key={n} className="room-swirl" src={kit('cake-swirl-' + n % 3)} alt="" style={{ transform: stand(angle, 35, TOP - .5) }} />)}
          {onRing(BERRIES).map((angle, n) => here(angle) && <img key={n} className="room-berry" src={kit('cake-berry-' + n % 2)} alt="" style={{ transform: stand(angle, 25, TOP - .5) }} />)}
        </div>;
      })}
      {slices.map((slice) => {
        // Held a little towards the viewer, so no strawberry covers a name.
        const many = slices.length > 5, reach = slices.length < 2 ? 0 : (many ? 27 : 21) + (slice.i === 0 ? 8 : 2);
        return <div key={slice.id} className="room-flag" style={{ '--i': slice.i, transform: `translate3d(${cq(slice.x * reach)},${cq(slice.y * reach)},${cq(TOP - .5)}) rotateX(${TILT}deg) translateZ(${cq(12)}) scale(${many ? .74 : .86})` }}>
          <div><b>{slice.percent}%</b><span>{slice.name}</span></div>{slice.avatar && <Avatar name={slice.avatar} />}
        </div>;
      })}
    </div></div>
  </>;
}

// Where each ball comes to rest on the floor: centre x, bottom y, size. Further back is higher and smaller.
const ballSpots = {
  1: [[50, 171, 29]], 2: [[24, 169, 28], [76, 170, 28]], 3: [[16, 163, 26], [50, 172, 28], [84, 164, 26]],
  4: [[13.5, 159, 24], [37, 171.5, 27], [65.5, 170, 26], [87, 157.5, 23]],
  5: [[12, 154, 22], [27, 169.5, 25], [53, 172.5, 25], [78, 168, 24], [89, 151, 21]],
  6: [[11, 149, 21], [16, 170.5, 22], [39, 172, 23], [63, 172.5, 23], [86, 169, 22], [90, 146, 20]],
};

function Gumball({ data }) {
  const spots = ballSpots[data.flavours.length];
  return <>
    <Backdrop name="gumball-bg" />
    <div className="room-floor"><i /></div>
    <div className="ref-copy room-ink"><span>MOST OF OUR TIME GOES TO</span><h2 style={{ fontSize: fit(data.flavour, 92, 15) }}>{data.flavour}</h2></div>
    <i className="room-machine-shadow" />
    <div className="room-machine">
      <img src={prop('gumball')} alt="" />
      <img className="room-heap" src={prop('gumball')} alt="" />
      <img className="room-crank" src={prop('crank')} alt="" />
    </div>
    {data.flavours.map((ball, i) => ({ ...ball, i, spot: spots[i] })).sort((a, b) => a.spot[1] - b.spot[1]).map(({ i, spot: [x, y, size], ...ball }) => <div key={ball.id} className="room-ball-spot"
      style={{ '--c': ball.color, '--i': i, '--size': cq(size), '--fromx': cq(48 - x), '--fromy': cq(143 - y), '--spin': `${(48 - x) * 14}deg`, left: cq(x), top: cq(y - 2.5) }}>
      <i className="room-ball-shadow" />
      <div className="room-ball"><div><Avatar name={ball.avatar} /><b>{ball.name}</b><span>{ball.label}</span><small>{ball.time}</small></div></div>
    </div>)}
    {data.more > 0 && <p className="room-more room-ink">+{data.more} more in the machine</p>}
  </>;
}

const signArt = [['yellow', 'left', '#43250f', 15, 68, -6], ['dark', 'right', '#f1dfe8', 23, 65, 3], ['orange', 'left', '#fff0dc', 9, 70, -2], ['green', 'right', '#f8e38a', 26, 67, 6], ['yellow', 'left', '#43250f', 13, 66, 3], ['dark', 'right', '#f1dfe8', 24, 66, -4]];

function Signpost({ data }) {
  const count = data.signs.length;
  const gap = Math.min(25, 104 / count);
  const first = 47 + (count > 4 ? 5 : (4 - count) * 9);
  return <>
    <Backdrop name="sign-bg" />
    <img className="room-cloud" src={prop('cloud-2')} alt="" style={{ top: cq(62), '--w': '34cqw', '--s': '-20s' }} />
    <div className="ref-copy room-sky"><span>IF ANYONE’S LOOKING</span><h2>Where to find everyone.</h2></div>
    <img className="room-cloud" src={prop('cloud-3')} alt="" style={{ top: cq(118), '--w': '27cqw', '--s': '-6s' }} />
    <i className="room-post-shadow" />
    <i className="room-post" style={{ top: cq(first - 5) }} />
    {data.signs.map((sign, i) => {
      const [art, points, color, left, width, tilt] = signArt[i];
      return <div key={sign.id} className={`room-sign room-sign-${points}`} style={{ '--i': i, '--tilt': `${tilt}deg`, '--post': cq(49.7 - left), left: cq(left), width: cq(width), height: cq(gap * .86), top: cq(first + i * gap), color }}>
        <img src={prop('sign-' + art)} alt="" />
        <i className="room-nail" /><i className="room-nail" />
        <div><b style={{ fontSize: fit(sign.app, width - 24, Math.min(9, gap * .36)) }}>{sign.app}</b><span><Avatar name={sign.avatar} />{sign.name} · {sign.time}</span></div>
      </div>;
    })}
    <img className="room-flowers" src={prop('flowers')} alt="" />
    <img className="room-flowers room-flowers-back" src={prop('flowers')} alt="" />
    {data.more > 0 && <p className="room-more room-sky">+{data.more} more down the road</p>}
  </>;
}

// Everybody drops a different flavour: art, width, turn, and which side of the puddle has room for the chalk.
const flavours = [['choc', 40, 0], ['vanilla', 52, 0], ['straw', 60, 8], ['mint', 42, 0], ['ube', 58, -14], ['milk', 42, 12]];
const scoopSpots = {
  1: [[50, 122]], 2: [[30, 96], [64, 149]], 3: [[27, 92], [70, 108], [32, 150]], 4: [[24, 84], [72, 90], [30, 132], [75, 151]],
  5: [[23, 75], [73, 79], [27, 112], [75, 123], [38, 154]], 6: [[23, 75], [74, 77], [27, 109], [75, 118], [27, 145], [75, 158]],
};

function Spill({ data }) {
  const count = data.scoops.length;
  const scale = { 1: 1.5, 2: 1.2, 3: 1, 4: .8 }[count] ?? .66;
  return <>
    <Backdrop name="spill-bg" />
    <div className="ref-copy room-chalk"><span>THE APP ONLY THEY WOULD OPEN</span><h2>Guilty flavours.</h2></div>
    {data.scoops.map((scoop, i) => {
      const [x, y] = scoopSpots[count][i];
      const [art, width, turn] = flavours[i];
      return <div key={scoop.id} className="room-scoop" style={{ '--i': i, '--w': cq(width * scale), '--turn': `${turn}deg`, left: cq(x), top: cq(y) }}>
        <i className="room-splash" />
        <img src={prop('ice-' + art)} alt="" />
        <div className="room-chalk"><b style={{ fontSize: fit(scoop.app, 40, count > 4 ? 6.4 : 8.4) }}>{scoop.app}</b><span><Avatar name={scoop.avatar} />{scoop.name} · {scoop.time}</span></div>
      </div>;
    })}
    {data.more > 0 && <p className="room-more room-chalk">+{data.more} more on the pavement</p>}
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
  const count = data.pieces.length;
  const width = 2 * Math.PI / count;
  const start = count === 2 ? -1.1 : -Math.PI / 2 - .22 - (count === 3 || count === 5 ? width / 2 : 0);
  const breaks = data.pieces.map((_, i) => crack(start + i * width, i + 1));
  const polygon = (points) => `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`;
  const text = { 2: 1.15, 3: 1.05, 4: 1 }[count] ?? .78;
  return <>
    <Backdrop name="plate-bg" />
    <div className="ref-copy room-cream"><span>CLOSEST MATCH: {data.a.toUpperCase()} × {data.b.toUpperCase()}</span><h2 style={{ fontSize: fit(data.verdict, 90, 13) }}>{data.verdict[0].toUpperCase() + data.verdict.slice(1)}.</h2></div>
    <div className="room-plate">
      {data.pieces.map((piece, i) => {
        const from = start + i * width, mid = from + width / 2;
        const rim = Array.from({ length: 9 }, (_, k) => point(from + width * k / 8, 56));
        const clipPath = polygon([...breaks[i], ...rim, ...[...breaks[(i + 1) % count]].reverse()]);
        const [x, y] = point(mid, count === 2 ? 26 : 29);
        return <div key={piece.id} className="room-piece" style={{ '--i': i, '--x': cq(Math.cos(mid) * 3), '--y': cq(Math.sin(mid) * 3), '--fx': cq(Math.cos(mid) * -2), '--fy': cq(-70), '--r': `${wobble(i + 3) * 5}deg`, transformOrigin: `${x}% ${y}%` }}>
          <img className="room-piece-edge" src={prop('plate')} alt="" style={{ clipPath }} />
          <img src={prop('plate')} alt="" style={{ clipPath }} />
          <svg viewBox="0 0 100 100" style={{ clipPath }} aria-hidden="true"><path d={[0, 1, 2].map((k) => hairline(from + width * (.2 + k * .3), k === 1 ? 49 : 47, i * 5 + k)).join('')} /></svg>
          <div className="room-piece-stat" style={{ left: `${x}%`, top: `${y}%`, fontSize: cq(text) }}>
            <Avatar name={piece.avatar} /><strong>{piece.score}%</strong><b>{piece.name}</b><span>like {piece.twin}</span>
          </div>
        </div>;
      })}
      {[0, 1, 2, 3, 4].map((k) => <i key={k} className="room-chip" style={{ '--i': k, left: `${HUB[0] + wobble(k + 20) * 13}%`, top: `${HUB[1] + wobble(k + 31) * 13}%`, transform: `rotate(${wobble(k) * 300}deg) scale(${.7 + wobble(k + 9) * .8})` }} />)}
    </div>
    <p className="room-piece-note">{data.more ? `+${data.more} more under the table.` : 'Based on the apps and categories you share.'}</p>
  </>;
}

export const roomScenes = { cake: Cake, gumball: Gumball, signpost: Signpost, spill: Spill, plate: Plate };
