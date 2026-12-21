import { useEffect, useId, useRef, useState } from 'react';
import { clock, number } from './lib/reference-deck.js';
import { drawGlobe } from './reference-globe.js';

export const reference = (name) => '/assets/reference/' + name;
const wrapped = (name) => '/assets/wrapped/' + name;
const at = (left, top, width, height) => ({ left: left + '%', top: top + '%', width: width + '%', height: height == null ? undefined : height + '%' });

function Plate({ src, className = '', style }) {
  return <img className={`ref-plate ${className}`} src={src} alt="" draggable="false" style={style} />;
}

function Trim({ card }) {
  return <>
    <header className="ref-card-label">{String(card.id).padStart(2, '0')} / {card.label}</header>
    {card.data.period && <footer className="ref-card-period">{card.data.period}</footer>}
  </>;
}

function ScreenTime({ data }) {
  const { total, gridYear, dayCount, approximate } = data;
  const days = total / 86400;
  const cells = 365 + Number(gridYear % 4 === 0 && (gridYear % 100 !== 0 || gridYear % 400 === 0));
  return <>
    <Plate src={wrapped('01-screen-time/approved/background.png')} className="ref-full" />
    <svg viewBox="0 0 736 1308" className="ref-full ref-time-art" aria-hidden="true">
      <text x="40" y="123" fontSize="31" fontWeight="700">The hours added up.</text>
      <text x="34" y="288" className="ref-pixel" fontSize="218" letterSpacing="-9" fill="#ff3381">{number(dayCount)}</text>
      <text x="43" y="343" className="ref-pixel" fontSize="43">{dayCount === 1 ? 'day' : 'days'} of screen time.</text>
      <text x="44" y="381" fontSize="22">{approximate ? '(Approximate · full 24-hour days)' : '(Equivalent full 24-hour days)'}</text>
      {Array.from({ length: cells }, (_, i) => {
        const x = 40 + i % 21 * 31.45;
        const y = 421 + Math.floor(i / 21) * 31.45;
        const fill = Math.min(1, days - i);
        return <g key={i}>
          <rect x={x} y={y} width="26.1" height="26.1" rx="2.9" fill="#f9eadc" fillOpacity=".11" stroke="#11110f" strokeOpacity=".92" strokeWidth="1.45" />
          {fill > 0 && <rect className="ref-day-fill" style={{ '--wait': `${Math.round(500 * i / Math.min(cells, days))}ms` }} x={x} y={y} width={26.1 * fill} height="26.1" rx="2.5" fill="#ff3381" stroke="#61162e" strokeWidth="1.3" />}
        </g>;
      })}
      <text x="42" y="1067" fontSize="25" fontWeight="700">Each square represents one day of the year.</text>
      <text x="42" y="1110" fontSize="25">Pink shows what your {number(total / 3600)} hours add up to</text>
      <text x="42" y="1144" fontSize="25">back-to-back across your recorded window.</text>
    </svg>
  </>;
}

function Receipt({ data }) {
  const prefix = '03-top-apps/';
  const stars = [
    [2, 76.4, 74.8, 21.8], [3, 72.5, 85.6, 14.1], [4, 84.8, 88.0, 12.5],
    [9, 82.7, 12.7, 11.7], [10, 89.6, 20.3, 6.8],
  ];
  return <>
    <Plate src={wrapped(prefix + '01-receipt-pinstripe-697cb.webp')} className="ref-full" />
    <div className="ref-receipt">
      <div className="ref-receipt-brand">Chronic<span>✳</span></div>
      <p>APP ACTIVITY RECEIPT</p><small>RANKED BY SCREEN TIME</small>
      <div className="ref-receipt-rows">
        <div><b>#</b><b>APP</b><b>SCREEN TIME</b></div>
        {data.rows.map((row, i) => <div key={i}><span>{i + 1}</span><span>{row.name}</span><span>{row.masked ? '🔒' : row.time}</span></div>)}
        <div><span></span><b>MOST USED APP</b><b>{data.rows[0].name}</b></div>
      </div>
      <div className="ref-barcode" aria-hidden="true" />
    </div>
    <Plate src={wrapped(prefix + 'vector-01-svg.svg')} style={at(4.1, 4, 23.7, 15.4)} />
    {stars.map(([id, x, y, w]) => <Plate key={id} className="ref-star" src={wrapped(prefix + `vector-${String(id).padStart(2, '0')}-svg.svg`)} style={at(x, y, w)} />)}
  </>;
}

const balloonSlots = [
  [222, 581, 106, 122, 25, -5, 12],
  [531, 636, 91, 114, 24, 4, 10],
  [131, 878, 68, 72, 20, -1, 7],
  [350, 906, 69, 79, 20, 2, 8],
  [597, 920, 67, 84, 19, 5, 8],
];
const balloonArt = [
  ['red', 5, 390, 398, 432, 205, 804],
  ['coral', 348, 477, 381, 412, 546, 877],
  ['green', 4, 744, 266, 296, 125, 1020],
  ['orange', 223, 786, 269, 301, 355, 1060],
  ['yellow', 461, 789, 266, 314, 588, 1080],
];
const balloonLayers = balloonArt.map(([color]) => wrapped(`04-categories/balloon-${color}-generated.png`));
const emptySky = wrapped('04-categories/sky-empty-generated.png');
const hotAirBalloon = wrapped('05-unlocks/hot-air-balloon-generated.png');

function useEntranceAssets(animate, assets) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!animate) return;
    let active = true;
    Promise.all(assets.map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
    })).then(() => { if (active) setReady(true); }).catch(() => {});
    return () => { active = false; };
  }, [animate, assets]);
  return animate && ready;
}

const balloonEntrance = [emptySky, ...balloonLayers];
const keyholeEntrance = [hotAirBalloon];

function Balloons({ data, animate }) {
  const uid = useId();
  const enter = useEntranceAssets(animate, balloonEntrance);
  return <svg className="ref-full" viewBox="0 0 736 1308" aria-hidden="true">
    <image href={wrapped('04-categories/approved/translucent-bunch.png')} width="736" height="1308" />
    {enter && <g className="ref-balloon-entrance">
      <image href={emptySky} width="736" height="1308" />
      <g className="ref-balloon-lift">
        {balloonArt.map(([color, , , , , endX, endY]) => <path key={color} d={`M${endX} ${endY} Q${(endX + 350) / 2} 1220 350 1298`} fill="none" stroke="#ded8b2" strokeWidth="2.2" />)}
        {balloonArt.map(([color, x, y, width, height], i) => <image key={color} href={balloonLayers[i]} {...{ x, y, width, height }} />)}
      </g>
    </g>}
    <g className="ref-balloon-title" fill="#fff7df">
      <text x="39" y="152" className="ref-small-svg">CATEGORY SPLIT</text>
      <text x="32" y="254" className="ref-pixel" fontSize="115" letterSpacing="-4">Pure yapping</text>
      <text x="41" y="311" fontSize="27">Where your categorized screen time went.</text>
    </g>
    <g className={enter ? 'ref-balloon-lift' : undefined}>{data.categories.map(({ label, percent }, i) => {
      const [x, y, size, w, labelSize, angle, curve] = balloonSlots[i];
      const id = uid + i;
      return <g key={label} transform={`translate(${x} ${y}) rotate(${angle}) scale(1 .94)`} className="ref-balloon-ink" fill="#fff9e9">
        <defs>
          <path id={id + 'amount'} d={`M${-w} 1 Q0 ${-curve * 2.12} ${w} 0`} />
          <path id={id + 'label'} d={`M${-w} ${labelSize + 13} Q0 ${labelSize + 13 - curve * 1.55} ${w} ${labelSize + 12}`} />
        </defs>
        <text className="ref-pixel" fontSize={size}><textPath href={'#' + id + 'amount'} startOffset="50%" textAnchor="middle">{percent}%</textPath></text>
        <text fontWeight="700" fontSize={Math.min(labelSize, Math.floor(2 * w / (1 + .61 * label.length)))}><textPath href={'#' + id + 'label'} startOffset="50%" textAnchor="middle">{label}</textPath></text>
      </g>;
    })}</g>
  </svg>;
}

function Unlocks({ data, animate }) {
  const road = wrapped('05-unlocks/road-keyhole-cutout.png');
  const enter = useEntranceAssets(animate, keyholeEntrance);
  return <>
    <Plate src={wrapped('05-unlocks/bronze-escutcheon-only.jpg')} className="ref-full" />
    <Plate src={road} style={at(28.77, 21.37, 44.83, 61.36)} />
    {enter && <svg className="ref-full ref-keyhole-entrance" viewBox="0 0 716 1268" aria-hidden="true">
      <svg x="337" y="652" width="59" height="49" viewBox="337 652 59 49" overflow="hidden">
        <image href={road} x="206" y="322" width="321" height="778" />
      </svg>
      <image className="ref-hot-air" href={hotAirBalloon} x="347" y="657" width="36" height="45" />
    </svg>}
    <div className="ref-copy"><span>UNLOCK COUNTER</span><h2>Unlocked</h2></div>
    <div className="ref-lock-stat">{number(data.total ?? data.daily)}<small>{data.total == null ? 'unlocks per day' : <>times you unlocked<br />your phone</>}</small></div>
    {data.total != null && <p className="ref-lock-daily">{number(data.daily)} unlocks per day on average</p>}
  </>;
}

function Globe({ data, animate }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    drawGlobe(canvas, 0);
    if (!animate) return;
    let frame = 0;
    let last = 0;
    const start = performance.now();
    const draw = (now) => {
      if (now - last >= 33) {
        drawGlobe(canvas, ((now - start) % 9000) / 9000);
        last = now;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [animate]);
  return <>
    <Plate src={wrapped('06-mobile-data/01-globe-paper-d0ffe.webp')} className="ref-full" />
    <div className="ref-copy"><span>How much data moved</span><h2>{data.usage}</h2><p>Mobile data used in the recorded window.</p></div>
    <canvas ref={ref} className="ref-globe" width="640" height="640" />
  </>;
}

const lcdGlyphs={
 '0':'0E/1B/11/11/11/1B/0E','1':'04/0C/04/04/04/04/0E','2':'0E/11/01/02/04/08/1F','3':'1E/01/01/0E/01/01/1E','4':'02/06/0A/12/1F/02/02','5':'1F/10/10/1E/01/01/1E','6':'0E/10/10/1E/11/11/0E','7':'1F/01/02/04/08/08/08','8':'0E/11/11/0E/11/11/0E','9':'0E/11/11/0F/01/01/0E',
 '.':'0/0/0/0/0/1/1',':':'0/1/1/0/1/1/0','-':'0/0/0/7/0/0/0','%':'19/19/02/04/08/13/13',
 M:'11/1B/15/11/11/11/11',W:'11/11/11/11/15/1B/11',F:'1F/10/10/1E/10/10/10',
 a:'0/0/E/1/F/11/F',b:'10/10/16/19/11/19/16',d:'1/1/D/13/11/13/D',e:'0/0/E/11/1F/10/E',g:'0/0/F/11/F/1/E',i:'1/0/1/1/1/1/1',l:'2/2/2/2/2/2/1',o:'0/0/E/11/11/11/E',s:'0/0/F/10/E/1/1E',t:'4/4/E/4/4/4/3',u:'0/0/11/11/11/13/D',' ':'0/0/0/0/0/0/0'
};

function LcdText({ value, x, y, size }) {
  const pixel = size / 8.4;
  let col = 0;
  const path = [];
  for (const char of value) {
    const rows = (lcdGlyphs[char] || lcdGlyphs[' ']).split('/');
    const width = ({ ' ': 3, '-': 3, ':': 1, '.': 1, i: 1, l: 2, t: 4 })[char] || 5;
    for (const [row, hex] of rows.entries()) {
      const bits = parseInt(hex, 16);
      for (let i = 0; i < width; i++) {
        if (bits & (1 << (width - i - 1)))
          path.push(`M${x + (col + i) * pixel} ${y + row * pixel}h${pixel * .91}v${pixel * .91}h${-pixel * .91}z`);
      }
    }
    col += width + 1;
  }
  return <path d={path.join(' ')} />;
}

function Nokia({ data }) {
  const uid = useId();
  const { mobile } = data;
  return <>
    <Plate src={wrapped('07-mobile-share/01-nokia-fabric-735ba.webp')} className="ref-full" />
    <div className="ref-copy"><span>Off the Wi-Fi</span><h2>{number(mobile)}%</h2><p>of the recorded traffic used mobile data.</p></div>
    <svg viewBox="0 0 1200 1600" className="ref-nokia" aria-hidden="true">
      <defs>
        <clipPath id={uid + 'shell'}><path d="M7 1600 Q-2 1350 16 885 Q27 542 85 269 Q105 172 143 132 Q213 76 404 54 Q608 28 816 56 Q1018 80 1090 132 Q1121 157 1149 268 Q1185 451 1196 802 L1200 1600Z" /></clipPath>
        <clipPath id={uid + 'display'}><path d="M200 589 Q207 568 261 565 Q669 547 983 567 Q1006 569 1011 610 Q1031 935 1012 1308 Q1010 1340 976 1348 Q604 1375 236 1353 Q197 1349 193 1322 Q174 969 188 667 Q190 612 200 589Z" /></clipPath>
        <linearGradient id={uid + 'glass'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a0aaa4" /><stop offset=".35" stopColor="#bac8bc" /><stop offset="1" stopColor="#8d9a92" /></linearGradient>
        <pattern id={uid + 'lines'} width="8" height="11" patternUnits="userSpaceOnUse"><path d="M0 10H8" stroke="#36413d" strokeOpacity=".19" /></pattern>
      </defs>
      <g clipPath={`url(#${uid}shell)`}>
        <image href={wrapped('07-mobile-share/02-image-88b89.webp')} width="1200" height="1600" />
        <g clipPath={`url(#${uid}display)`}>
          <rect x="175" y="550" width="865" height="820" fill={`url(#${uid}glass)`} />
          <g fill="#222a24" fontFamily="monospace">
            <g className="ref-lcd-row"><LcdText x={221} y={589} size={63} value="11:11" />
              <path d="M809 629h13v-18h-13zm22 0h13v-31h-13zm22 0h13v-44h-13z M886 601 q35 -31 70 0l-7 8q-27 -24 -57 0zm10 12q25-22 48 0l-7 8q-18-16-34 0zm10 12q15-14 28 0l-14 15z" />
              <path fill="none" stroke="#222a24" strokeWidth="4" d="M962 591h37v36h-37z" /><path d="M999 600h7v19h-7zm-33-5h23v28h-23z" />
            </g>
            <g className="ref-lcd-row" style={{ '--wait': '70ms' }}><LcdText x={237} y={792} size={65} value="Mobile data usage" /><LcdText x={261} y={858} size={95} value={number(mobile) + "%"} /></g>
            <g className="ref-lcd-row" style={{ '--wait': '140ms' }}><LcdText x={237} y={1030} size={65} value="Wi-Fi usage" /><LcdText x={261} y={1101} size={95} value={number(100 - mobile) + "%"} /></g>
          </g>
          <rect x="175" y="550" width="865" height="820" fill={`url(#${uid}lines)`} />
        </g>
      </g>
    </svg>
  </>;
}

function Crt({ data }) {
  const max = Math.max(...data.hourly);
  const dots = data.hourly.map((value, i) => [278 + i * 348 / 23, 1245 - value * 151 / max]);
  return <>
    <Plate src={reference('crt-stack.svg')} className="ref-full" />
    <svg viewBox="0 0 340 650" preserveAspectRatio="none" className="ref-full ref-crt" aria-hidden="true">
      <text x="13" y="79" fontSize="17">When you were last most online</text>
      <g transform="translate(-48 34) scale(.424)">
        <text className="ref-crt-screen ref-pixel" x="603" y="341" fontSize="83" textAnchor="middle">{clock(data.hour)}</text>
        <text className="ref-crt-screen" style={{ '--wait': '90ms' }} x="517" y="647" fontSize="47" textAnchor="middle">Your peak hour<tspan x="517" dy="55" fontSize="39">by recorded screen time</tspan></text>
        <polyline className="ref-crt-plot" points={dots.map((xy) => xy.join(',')).join(' ')} pathLength="1" fill="none" stroke="#ff96b7" strokeWidth="5" strokeLinejoin="round" />
      </g>
    </svg>
  </>;
}

const ledGlyphs = {
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 16, 30, 1, 1, 30], '6': [14, 16, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14], 'A': [14, 17, 17, 31, 17, 17, 17], 'D': [30, 17, 17, 17, 17, 17, 30],
  'E': [31, 16, 16, 30, 16, 16, 31], 'H': [17, 17, 17, 31, 17, 17, 17], 'L': [16, 16, 16, 16, 16, 16, 31], 'O': [14, 17, 17, 17, 17, 17, 14],
  'P': [30, 17, 17, 30, 16, 16, 16], 'R': [30, 17, 17, 30, 20, 18, 17], 'S': [15, 16, 16, 14, 1, 1, 30], 'T': [31, 4, 4, 4, 4, 4, 4],
  'Y': [17, 17, 10, 4, 4, 4, 4], ' ': [0, 0, 0, 0, 0, 0, 0], '’': [4, 4, 8, 0, 0, 0, 0],
};

function LedLine({ value, center, y, pixel, width = 110, className, delay }) {
  const scale = Math.min(pixel, width / (value.length * 6));
  const x = center - (value.length * 6 - 1) * scale / 2;
  const dots = [...value].flatMap((glyph, i) => (ledGlyphs[glyph] ?? ledGlyphs[' ']).flatMap((row, j) =>
    Array.from({ length: 5 }, (_, bit) => row & (16 >> bit) ? <circle key={i + '-' + j + '-' + bit} cx={x + (i * 6 + bit) * scale} cy={y + j * scale} r={scale * .36} /> : null)));
  return <g className={className} style={{ '--wait': delay }}>{dots}</g>;
}

function QuickChecks({ data }) {
  return <>
    <Plate src={wrapped('12-quick-checks/01-screen-bg-18122.webp')} className="ref-full" />
    <div className="ref-copy"><span>BRIEF PAUSE</span><h2>Little moments<br />add up.</h2><p>Brief phone checks per day,<br />on average.</p></div>
    <Plate src={reference('led-clouds.svg')} style={at(0, 34, 100, 61)} />
    <svg className="ref-led" viewBox="145 153 491 747" preserveAspectRatio="none" aria-hidden="true">
      <image href={reference('led-signs.svg')} x="145" y="153" width="491" height="747" preserveAspectRatio="none" />
      <g fill="#ffbddb"><LedLine className="ref-led-on" value={String(data.count)} center={301} y={384} pixel={6} />
        <LedLine className="ref-led-on" value="PER DAY" center={301} y={440} pixel={2.65} /></g>
      <g fill="#e4f49c"><LedLine className="ref-led-on" delay="160ms" value={data.count >= 25 ? 'THAT’S' : 'QUICK'} center={508} y={663} pixel={3} />
        <LedLine className="ref-led-on" delay="160ms" value={data.count >= 25 ? 'A LOT' : 'CHECKS'} center={508} y={694} pixel={3} /></g>
    </svg>
    <Plate src={reference('led-front-cloud.svg')} style={at(15, 79.6, 40.8, 9.3)} />
  </>;
}

function Personality({ data }) {
  const uid = useId();
  return <>
    <svg className="ref-full" viewBox="0 0 736 1308" aria-hidden="true">
      <defs><filter id={uid + 'beam'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".52 .53 -.05 0 0 .85 -.62 .77 0 0 .74 -.63 .89 0 0 0 0 0 1 0" /></filter></defs>
      <image className="ref-ufo-sky" href={wrapped('15-personality/01-ufo-profile-beam-29137.webp')} x="143" y="71" width="620" height="1120" filter={`url(#${uid}beam)`} />
    </svg>
    <Plate className={'ref-cat ' + data.type.toLowerCase().replace(' ', '-')} src={wrapped('15-personality/cats/Red Beam/' + encodeURIComponent(data.type) + '.png')} />
    <div className="ref-type"><span>YOUR CHRONIC<br />TYPE</span><h2>The<br />{data.type}</h2><p>{data.line}</p></div>
  </>;
}

const scenes = { 1: ScreenTime, 3: Receipt, 4: Balloons, 5: Unlocks, 6: Globe, 7: Nokia, 11: Crt, 12: QuickChecks, 15: Personality };
const modulePaths = { 2: '02', 8: '08', 9: '09', 10: '10', 14: '14' };
let puzzleArt;

async function mountPuzzle(host, data) {
  puzzleArt ??= fetch(reference('notification-puzzle.svg')).then((res) => {
    if (!res.ok) throw new Error('Puzzle artwork failed to load');
    return res.text();
  }).catch((error) => { puzzleArt = undefined; throw error; });
  const art = new DOMParser().parseFromString(await puzzleArt, 'image/svg+xml').documentElement;
  if (art.localName !== 'svg') throw new Error('Puzzle artwork failed to load');
  const total = art.querySelector('#notification-total');
  const daily = art.querySelector('#daily-average');
  if (data.count == null) art.querySelector('#removable-notification-piece').setAttribute('display', 'none');
  else {
    total.textContent = number(data.count);
    if (data.count >= 10000) total.setAttribute('font-size', '48');
  }
  daily.textContent = number(data.daily);
  host.replaceChildren(art);
  return { destroy: () => art.remove() };
}

function SourceArt({ card, animate, onReady }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const container = host.current;
    const node = document.createElement('div');
    node.className = 'ref-source-mount';
    container.replaceChildren(node);
    let alive = true;
    let mounted;
    async function start() {
      if (card.id === 13) mounted = await mountPuzzle(node, card.data);
      else {
        const source = new URL(wrapped('motion/' + modulePaths[card.id] + '/index.js'), location.origin);
        const module = await import(/* @vite-ignore */ source.href);
        if (!alive) return;
        mounted = module.mount(node, {
          ...card.data, autoplay: animate, reducedMotion: !animate, controls: false, showReplay: false,
        });
      }
      if (!alive) { mounted.destroy(); return; }
      await mounted.ready;
      if (alive) { setReady(true); onReady?.(); }
    }
    start().catch(() => { if (alive) { mounted?.destroy(); onReady?.(); } });
    return () => {
      alive = false;
      mounted?.destroy();
      node.remove();
    };
  }, [card, animate, onReady]);

  return <>
    {!ready && <div className="ref-fallback"><b>{card.alt}</b>{card.data.period && <p>{card.data.period}</p>}</div>}
    <div ref={host} className={`ref-source ${ready ? ' is-ready' : ''}`} aria-hidden="true" />
  </>;
}

export function ReferenceArt({ card, animate = false, onReady }) {
  const Scene = scenes[card.id];
  const liveFooter = [10, 13, 14].includes(card.id);
  useEffect(() => { if (Scene) onReady?.(); }, [Scene, onReady]);
  return <article className={`ref-art ref-art-${card.id}${animate ? ' ref-playing' : ''}`} style={{ backgroundColor: card.color }} role="img" aria-label={card.alt}>
    {Scene ? <Scene data={card.data} animate={animate} /> : <SourceArt card={card} animate={animate} onReady={onReady} />}
    {Scene && <Trim card={card} />}
    {liveFooter && <footer className="ref-card-period">{card.data.period || card.data.footer}</footer>}
  </article>;
}
