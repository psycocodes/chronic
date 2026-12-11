import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToPng } from 'modern-screenshot';
import { CATS } from './lib/categories.js';
import { fmt, yearDays, awakeShare } from './lib/payload.js';
import { archetype, nightShare, peakHour, cookedLevel, blend, NIGHT_OWL } from './lib/compare.js';
import { Link } from './ui.jsx';
import { Chron, chronOf, HEX } from './mascot.jsx';
import { sound, useSound } from './sound.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// mode: 'story' animates; 'static' (grid) and 'export' (PNG) render the final state straight away.
const Ctx = createContext({ mode: 'static', answers: {}, answer: () => {} });
const useCard = () => useContext(Ctx);

function useCount(target, ms = 1000, delay = 0) {
  const { mode, still } = useCard();
  const instant = mode !== 'story' || still || reduced(); // paused snaps to the final number, like the CSS
  const [v, setV] = useState(instant ? target : 0);
  useEffect(() => {
    if (instant) return setV(target);
    let raf, t0;
    const step = (t) => {
      t0 ??= t + delay * 1000;
      const k = Math.max(0, Math.min(1, (t - t0) / ms));
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, delay, instant]);
  return v;
}
const Count = ({ n, f = (x) => x, ms, delay }) => <>{f(useCount(n, ms, delay))}</>;
const T = (t, extra) => ({ '--t': `${t}s`, ...extra }); // animation delay for .rise/.stamp/... helpers
const hourLabel = (h) => (h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`);
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const dfmt = (s) => (s ? `${+s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]} '${s.slice(2, 4)}` : '?');
const hrs = (secs) => Math.round(secs / 3600).toLocaleString('en');
const SRC = { android: 'android · exact', ios: 'iOS screen time', manual: 'typed in by hand', demo: 'demo data' };
const Brand = ({ p, note }) => <div className="brand"><span>chronically online wrapped · {p.name}</span><span>{note || `last ${p.days}d · ${SRC[p.src]}`}</span></div>;
const Tag = ({ children, style, className = '' }) => <span className={`tag ${className}`} style={style}>{children}</span>;
const Lines = ({ lines, t0 = 0.15, step = 0.12 }) => lines.map((l, i) => <span key={i} className="line rise" style={T(t0 + i * step)}>{l}</span>);

function traits(p, ns) {
  const t = [];
  if (ns != null && ns > NIGHT_OWL) t.push('🦉 night owl');
  if (p.apps[0] && p.apps[0].daily / (p.dailySecs || 1) > 0.3) t.push(`💍 loyal to ${p.apps[0].name}`);
  else if (p.apps.length >= 12) t.push('🦋 app hopper');
  if (p.unlocks > 80) t.push('🔓 compulsive checker');
  if (p.longest?.secs > 5400) t.push('🫥 binger');
  if (Object.keys(p.cats).length >= 8) t.push('🌈 variety pack');
  if (!t.length) t.push('🧘 surprisingly balanced');
  return t.slice(0, 3);
}

// ---------- interactive "guess your #1 app" (pauses the story until answered) ----------
const distinctTop = (p) => [...new Map(p.apps.map((a) => [a.name.toLowerCase(), a])).values()];
function TopApp({ p, id }) {
  const { mode, answers, answer } = useCard();
  const top = p.apps[0];
  const lvl = cookedLevel(p.dailySecs).level;
  const opts = useMemo(() => {
    const pool = distinctTop(p).slice(1, 6);
    const pick = [top, pool[0], pool[Math.min(pool.length - 1, 2)]].filter((x, i, a) => x && a.findIndex((y) => y.name === x.name) === i);
    let seed = [...p.name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7); // stable shuffle per person
    return pick.map((o) => ({ o, k: (seed = (seed * 1103515245 + 12345) >>> 0) })).sort((x, y) => x.k - y.k).map((x) => x.o);
  }, [p, top]);
  const guess = answers[id];
  if (mode === 'story' && opts.length >= 3 && guess == null) {
    const pick = (name) => { sound.wake(); sound.play('tap'); answer(id, name); sound.play('stinger', 380); };
    return (
      <div className="card" style={{ background: HEX.pink }}>
        <div className="kick rise">pop quiz 🫣</div>
        <h2 style={{ fontSize: '15cqw' }}><Lines lines={['guess your', '#1 app.']} /></h2>
        <p className="rise" style={T(0.4, { marginTop: '3cqw' })}>the one that ate the most of your last {p.days} days.</p>
        <div className="quiz" role="group" aria-label="Guess your top app">
          {opts.map((o, i) => <button key={o.name} className="rise" style={T(0.5 + i * 0.1)} onClick={() => pick(o.name)}><span>{['A', 'B', 'C'][i]}</span>{o.name}</button>)}
          <button className="skip" onClick={() => pick('')}>just show me →</button>
        </div>
        <div className="spacer" />
        <Chron cat="plain" level={lvl} pose="point" style={{ position: 'absolute', width: '28cqw', right: '6cqw', bottom: '12cqw' }} />
        <Brand p={p} />
      </div>
    );
  }
  const right = guess && guess === top.name;
  const ch = chronOf(p);
  return (
    <div className="card" style={{ background: HEX.pink }}>
      <div className="kick">your #1, your ride or die</div>
      <Tag className="stamp" style={T(0.9, { top: '26cqw', right: '7cqw', background: HEX.lime, '--r': '8deg', fontSize: '7cqw' })}>#1</Tag>
      <Chron cat={top.cat in CATS ? top.cat : 'other'} level={ch.level} bg={HEX.pink} pose="cheer" delay={0.2} style={{ width: '54cqw', margin: '8cqw auto 0' }} />
      <div className="spacer" />
      <h2 className="rise" style={T(0.45, { fontSize: top.name.length > 12 ? '12cqw' : top.name.length > 8 ? '15cqw' : '20cqw', wordBreak: 'break-word' })}>{top.name}</h2>
      <div className="mid rise" style={T(0.75, { marginTop: '3cqw' })}><Count n={top.daily} f={fmt} delay={0.7} /> / day</div>
      <p className="rise" style={T(1, { marginTop: '3cqw' })}><b>{Math.round((top.daily / (p.dailySecs || 1)) * 100)}%</b> of all your screen time. {top.daily / p.dailySecs > 0.33 ? `it's not a phone, it's a ${top.name} device.` : 'your emotional support app.'}</p>
      {mode === 'story' && guess != null && <p className="verdict rise" style={T(1.1)}>{right ? '✓ you know yourself. concerningly well.' : guess ? `✗ you said ${guess}. plot twist: the receipts say otherwise.` : 'no guess? coward. (affectionate)'}</p>}
      <Brand p={p} />
    </div>
  );
}

// ---------- wrap cards: each returns null when its data isn't there (eligibility gating) ----------
export function wrapCards(p) {
  const top = p.apps[0];
  const arch = archetype(p);
  const lvl = cookedLevel(p.dailySecs);
  const catList = Object.entries(p.cats).sort((a, b) => b[1] - a[1]);
  const catTot = catList.reduce((t, [, v]) => t + v, 0) || 1;
  const ns = nightShare(p);
  const night = ns != null && ns > NIGHT_OWL;
  const ph = peakHour(p);
  const yr = p.year?.totalSecs ? p.year : null;
  const ytop = yr ? [...yr.top].sort((a, b) => b.daily - a.daily) : [];
  const ywin = yr && `≈ ${dfmt(yr.from)} → ${dfmt(yr.to)}`;
  const ynote = 'android yearly buckets · approximate';
  const ydays = yr ? yr.totalSecs / 86400 : 0;
  const months = yr?.months?.length >= 2 ? yr.months : null;
  const mMax = months ? Math.max(...months.map((m) => m.daily)) : 1;
  const peakM = months && months.find((m) => m.daily === mMax);
  const hMax = p.hourly ? Math.max(...p.hourly) || 1 : 1;
  const ch = { cat: arch.cat, level: lvl.level, night };
  const quizzable = distinctTop(p).length >= 3;

  const cards = [
    { id: 'intro', alt: `Intro for ${p.name}: ${p.days} days of evidence`, el: (
      <div className="card dark" style={{ background: HEX.ink }}>
        <Tag className="stamp" style={T(0.7, { top: '22cqw', right: '7cqw', background: HEX.lime, color: HEX.ink, '--r': '6deg' })}>case no. {String(Math.round(p.dailySecs)).slice(-4).padStart(4, '0')}</Tag>
        <div className="blob drift" style={{ width: '90cqw', height: '90cqw', background: HEX.pink, left: '-34cqw', bottom: '-30cqw' }} />
        <div className="tape" />
        <Chron cat="plain" level={Math.min(lvl.level, 3)} pose="cheer" dark delay={0.5} style={{ position: 'absolute', width: '44cqw', right: '5cqw', top: '30cqw' }} />
        <div className="kick rise" style={{ color: HEX.lime }}>{p.emoji || '🫠'} hey {p.name}</div>
        <div className="spacer" />
        <h2 style={{ fontSize: '17cqw' }}><Lines lines={['ok so.', 'we have', 'receipts.']} /></h2>
        <p className="rise" style={T(0.6, { marginTop: '4cqw', color: '#ffffffcc', maxWidth: '52cqw' })}>{p.days} days of evidence{yr ? ' (plus a whole ≈ year)' : ''}. about your phone. and you.</p>
        <Tag className="seal stamp" style={T(1, { top: '40cqw', left: '8cqw', '--r': '-8deg' })}>evidence collected ✓</Tag>
        <Brand p={p} />
      </div>) },

    yr && { id: 'year-days', chapter: true, dur: 7000, sfx: [['tick', 600], ['stinger', 1300]], alt: `About ${Math.round(ydays)} full days on screen between ${dfmt(yr.from)} and ${dfmt(yr.to)}, approximate`, el: (
      <div className="card" style={{ background: HEX.paper }}>
        <div className="kick rise">chapter 1 · your ≈ year on a screen</div>
        <div className="kick rise" style={T(0.1, { opacity: 0.6, marginTop: '1.4cqw' })}>{ywin}</div>
        <div className="row" style={{ alignItems: 'flex-end', gap: '3cqw', marginTop: '5cqw' }}>
          <div className="huge" style={{ fontSize: '34cqw' }}>≈<Count n={Math.round(ydays)} delay={0.6} /></div>
          <div className="mid rise" style={T(1.1, { fontSize: '7cqw', paddingBottom: '2cqw' })}>full<br />24-hour<br />days.</div>
        </div>
        <div className="mosaic" aria-hidden>
          {Array.from({ length: Math.min(yr.days, 400) }, (_, i) => {
            const f = Math.max(0, Math.min(1, ydays - i));
            return <i key={i} className={f ? 'on' : ''} style={{ '--t': `${0.15 + Math.floor(i / 21) * 0.035}s`, ...(f > 0 && f < 1 ? { background: `linear-gradient(90deg, ${HEX.pink} ${f * 100}%, transparent ${f * 100}%)` } : {}) }} />;
          })}
        </div>
        <p className="small rise" style={T(1.3)}>each square = one day of the year. pink = what your <b>≈ {hrs(yr.totalSecs)} hours</b> add up to back-to-back. equivalent time, not the dates you used it.</p>
        <div className="spacer" />
        <Brand p={p} note={ynote} />
      </div>) },

    months && { id: 'year-months', dur: 8000, alt: `Monthly trend: peak ${peakM.label} at ${fmt(peakM.daily)} a day`, el: (
      <div className="card" style={{ background: HEX.lime }}>
        <div className="kick rise">your year had eras · {ywin}</div>
        <h2 style={{ fontSize: '15cqw' }}><Lines lines={[`${peakM.label} had`, 'a plot.']} /></h2>
        <div className="months">
          {months.map((m, i) => (
            <div key={`${m.from}-${i}`} className={m === peakM ? 'peak' : ''}>
              <em className="rise" style={T(0.7 + i * 0.05)}>{(m.daily / 3600).toFixed(1)}h</em>
              <span className="col"><i className="grow-y" style={{ height: `${(m.daily / mMax) * 100}%`, '--t': `${0.15 + i * 0.06}s` }} />{m === peakM && <b className="stamp" style={T(1.2, { '--r': '-5deg', bottom: `calc(${(m.daily / mMax) * 100}% + 7cqw)`, ...(i >= months.length / 2 ? { right: 0 } : { left: 0 }) })}>main character month</b>}</span>
              <span>{m.label}</span>
            </div>))}
        </div>
        <p className="small rise" style={T(1.1, { marginTop: '4cqw' })}>daily average per ≈ month. android only keeps the last {months.length} monthly buckets, so that's what we've got.</p>
        <div className="spacer" />
        <Brand p={p} note={ynote} />
      </div>) },

    ytop.length >= 1 && { id: 'year-apps', dur: 7000, alt: `Top apps of the year: ${ytop.slice(0, 5).map((t) => `${t.name} about ${hrs(t.daily * yr.days)} hours`).join(', ')}`, el: (
      <div className="card" style={{ background: HEX.blue, color: '#fff' }}>
        <div className="kick rise">the apps that got a residency</div>
        <div className="kick rise" style={T(0.1, { opacity: 0.7, marginTop: '1.4cqw' })}>{ywin}</div>
        <div className="tickets">
          {ytop.slice(0, 5).map((t, i) => (
            <div key={t.name} className={`ticket ${i === 0 ? 'big' : ''} ${i % 2 ? 'slide-r' : 'slide-l'}`} style={T(0.15 + i * 0.1, { '--band': CATS[t.cat].color })}>
              <span className="rk">{i + 1}</span>
              <span className="nm">{t.name}</span>
              <span className="hr">≈ {i === 0 ? <Count n={Math.round((t.daily * yr.days) / 3600)} f={(x) => x.toLocaleString('en')} delay={0.8} /> : hrs(t.daily * yr.days)}h</span>
              {i === 0 && <span className="sub2">that's ≈ {Math.round((t.daily * yr.days) / 86400)} whole days. in one app.</span>}
            </div>))}
        </div>
        <div className="spacer" />
        <Chron cat={ytop[0].cat} level={lvl.level} bg={HEX.blue} pose="cheer" delay={0.9} style={{ position: 'absolute', width: '28cqw', right: '6cqw', bottom: '16cqw' }} />
        <Brand p={p} note={ynote} />
      </div>) },

    yr && { id: 'year', dur: 8000, alt: `Approximate yearly receipt ${hrs(yr.totalSecs)} hours`, el: (
      <div className="card" style={{ background: HEX.orange }}>
        <div className="kick rise">the ≈ yearly receipt</div>
        <h2 className="rise" style={T(0.1, { fontSize: '10cqw' })}>{dfmt(yr.from)} → {dfmt(yr.to)}</h2>
        <div className="slot"><div className="receipt print">
          <div className="l"><span>CHRONIC MART</span><span>#{String(yr.totalSecs).slice(-4)}</span></div><hr />
          {ytop.slice(0, 5).map((t) => <div className="l" key={t.name}><span>{t.name}</span><span>{hrs(t.daily * yr.days)}h</span></div>)}
          <hr /><div className="l"><b>TOTAL</b><b>≈ {hrs(yr.totalSecs)}h</b></div>
          <div className="l"><span>= days of your life</span><span>≈ {Math.round(ydays)}</span></div>
          <div className="l"><span>avg per day</span><span>≈ {fmt(yr.dailySecs)}</span></div>
          {yr.unlocksPerDay ? <div className="l"><span>pickups per day</span><span>≈ {yr.unlocksPerDay}</span></div> : null}
          {yr.unlocksPerDay ? <div className="l"><span>pickups all year</span><span>≈ {(yr.unlocksPerDay * yr.days).toLocaleString('en')}</span></div> : null}
          <hr />
          <div style={{ textAlign: 'center' }}>no refunds. ≈ from android's rolling buckets;<br />uninstalled apps not included.</div>
        </div></div>
        <span className="paid stamp" style={T(1.3, { '--r': '-5deg' })}>paid in attention ✓</span>
        <div className="spacer" />
        <Brand p={p} note={ynote} />
      </div>) },

    { id: 'total', chapter: !!yr, sfx: [['tick', 180]], alt: `Daily average ${fmt(p.dailySecs)} over the last ${p.days} days`, el: (
      <div className="card" style={{ background: HEX.lime }}>
        <div className="kick rise">{yr ? `chapter 2 · the exact stuff · last ${p.days} days` : `your daily screen time · last ${p.days} days`}</div>
        <div className="spacer" />
        <div className="kick rise" style={T(0.1)}>daily average</div>
        <div className="huge"><Count n={Math.floor(Math.round(p.dailySecs / 60) / 60)} delay={0.18} ms={700} />h</div>
        <div className="plaque drop" style={T(0.85)}><span className="huge"><Count n={Math.round(p.dailySecs / 60) % 60} delay={0.18} ms={700} />m</span></div>
        <p className="rise" style={T(1.1, { marginTop: '6cqw', maxWidth: '50cqw' })}>a day. that's <b>{awakeShare(p.dailySecs)}%</b> of your waking hours (assuming 16 awake).</p>
        <div className="spacer" />
        <div className="mid rise" style={T(1.3, { maxWidth: '52cqw' })}>at this pace ≈ {yearDays(p.dailySecs)} full days a year 💀</div>
        <Chron cat="plain" level={lvl.level} night={night} delay={0.4} bg={HEX.lime} style={{ position: 'absolute', width: '34cqw', right: '6cqw', bottom: '24cqw' }} />
        <Brand p={p} />
      </div>) },

    { id: 'cooked', sfx: [['flame', 800]], alt: `Cooked level ${lvl.level} of 5: ${lvl.label}`, el: (
      <div className="card" style={{ background: HEX.orange }}>
        <div className="kick rise">official cooked-o-meter · kitchen inspection</div>
        <svg className="gauge" viewBox="0 0 200 112" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => {
            const a0 = Math.PI + (i * Math.PI) / 5 + 0.03, a1 = Math.PI + ((i + 1) * Math.PI) / 5 - 0.03;
            const pt = (a, r) => `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
            const on = i < lvl.level;
            return <g key={i}>
              <path d={`M${pt(a0, 92)} A92 92 0 0 1 ${pt(a1, 92)} L${pt(a1, 58)} A58 58 0 0 0 ${pt(a0, 58)} Z`} fill={on ? [HEX.lime, '#ffe14a', '#ffb02e', HEX.pink, '#ff1f5a'][i] : HEX.paper} stroke={HEX.ink} strokeWidth="4" strokeLinejoin="round" />
              <text x={pt((a0 + a1) / 2, 75).split(' ')[0]} y={+pt((a0 + a1) / 2, 75).split(' ')[1] + 5} textAnchor="middle" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="14" fill={HEX.ink}>{i + 1}</text>
            </g>;
          })}
          <g className="needle" style={{ '--a': `${-90 + ((lvl.level - 0.5) / 5) * 180}deg` }}><path d="M96 100 L100 22 L104 100 Z" fill={HEX.ink} /><circle cx="100" cy="100" r="9" fill={HEX.ink} /></g>
        </svg>
        <Chron cat="plain" level={lvl.level} night={night} bg={HEX.orange} delay={0.6} style={{ width: '52cqw', margin: '0 auto' }} />
        <div className="spacer" />
        <div className="kick rise" style={T(0.8)}>verdict:</div>
        <h2 className="rise" style={T(0.9, { fontSize: lvl.label.length > 14 ? '14cqw' : '17cqw' })}>{lvl.label}.</h2>
        <p className="rise" style={T(1.05, { marginTop: '3cqw' })}>{lvl.line} <span style={{ opacity: 0.7 }}>(a vibe check, not a diagnosis.)</span></p>
        <Tag className="stamp" style={T(1.1, { top: '42cqw', right: '6cqw', background: HEX.ink, color: HEX.paper, '--r': '-8deg', fontSize: '6cqw' })}>{lvl.level}/5</Tag>
        <Brand p={p} />
      </div>) },

    top && { id: 'top', wait: quizzable, alt: `Top app ${top.name}, ${fmt(top.daily)} a day`, el: <TopApp p={p} id="top" /> },

    p.apps.length >= 3 && { id: 'top5', dur: 7000, alt: `Top apps: ${p.apps.slice(0, 5).map((a) => a.name).join(', ')}`, el: (
      <div className="card" style={{ background: HEX.paper }}>
        <div className="kick rise">the rotation · daily average</div>
        <h2 className="rise" style={T(0.1)}>your top {Math.min(5, p.apps.length)}</h2>
        <div className="lineup">
          {p.apps.slice(0, 5).map((a, i) => (
            <div className={`r ${i === 0 ? 'first drop' : 'slide-l'}`} key={a.name} style={T(i === 0 ? 0.1 : 0.2 + i * 0.11)}>
              <span className="n">{i + 1}</span>
              <span className="nm">{CATS[a.cat].emoji} {a.name}</span><span className="t">{fmt(a.daily)}</span>
              <span className="bar"><b className="grow-x" style={{ width: `${(a.daily / p.apps[0].daily) * 100}%`, background: CATS[a.cat].color, '--t': `${0.3 + i * 0.11}s` }} /></span>
            </div>))}
        </div>
        <div className="spacer" />
        <p className="rise" style={T(1)}>five apps. one very busy thumb.</p>
        <Brand p={p} />
      </div>) },

    catList.length >= 2 && { id: 'cats', alt: `Category split, led by ${CATS[catList[0][0]].label} at ${Math.round((catList[0][1] / catTot) * 100)}%`, el: (
      <div className="card" style={{ background: HEX.blue, color: '#fff' }}>
        <div className="kick rise">where your hours actually go</div>
        <h2 style={{ fontSize: '15cqw' }}><Lines lines={[`${CATS[catList[0][0]].emoji} ${Math.round((catList[0][1] / catTot) * 100)}%`, CATS[catList[0][0]].label.toLowerCase()]} /></h2>
        <div className="underline grow-x" style={T(0.6, { background: CATS[catList[0][0]].color })} />
        <div className="catstack mask-x" style={T(0.2, { borderColor: '#fff' })}>{catList.map(([c, v]) => <i key={c} style={{ width: `${(v / catTot) * 100}%`, background: CATS[c].color }} />)}</div>
        <div className="catlegend">{catList.slice(0, 8).map(([c, v], i) => <div key={c} className="rise" style={T(0.7 + i * 0.05)}><span className="sw" style={{ background: CATS[c].color, borderColor: '#fff' }} />{CATS[c].label}<em>{Math.round((v / catTot) * 100)}%</em></div>)}</div>
        <div className="spacer" />
        <div className="mid rise" style={T(1.1, { fontSize: '10cqw' })}>the vibe:<br /><span style={{ color: HEX.lime }}>{CATS[catList[0][0]].vibe}.</span></div>
        <p className="small" style={{ marginTop: '2cqw', opacity: 0.75 }}>% of time in apps we could categorise.</p>
        <Brand p={p} />
      </div>) },

    p.hourly && hMax > 0 && { id: 'clock', alt: `Peak hour ${hourLabel(ph)}, ${Math.round(ns * 100)}% between midnight and 5am`, el: (
      <div className="card dark" style={{ background: '#1b0f2e' }}>
        <div className="kick rise" style={{ color: HEX.lime }}>your phone's rush hour</div>
        <h2 style={{ fontSize: '15cqw' }}><Lines lines={[hourLabel(ph), <span key="s" style={{ color: HEX.pink }}>is your hour.</span>]} /></h2>
        <div className="clock" aria-hidden>{p.hourly.map((v, h) => <i key={h} className={`grow-y ${h < 5 ? 'night' : ''} ${h === ph ? 'pk' : ''}`} style={{ height: `${(v / hMax) * 100}%`, '--t': `${0.15 + h * 0.02}s` }}>{h === ph && <b className="stamp" style={T(1.1, { '--r': '0deg' })}>{hourLabel(h)}</b>}</i>)}</div>
        <div className="clock-axis"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>
        <div className="spacer" />
        <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'nowrap', gap: '3cqw' }}>
          <p className="rise" style={T(1)}><b style={{ color: HEX.pink }}>{Math.round(ns * 100)}%</b> of your screen time happens between midnight and 5am. {night ? 'the algorithm knows your night shift.' : 'sleep made the schedule. respect.'}</p>
          <Chron cat="plain" level={lvl.level} night={night} dark delay={0.8} style={{ width: '28cqw', flex: 'none' }} />
        </div>
        <Brand p={p} />
      </div>) },

    p.unlocks > 0 && { id: 'unlocks', sfx: [['tick', 250]], alt: `${p.unlocks} unlocks a day`, el: (
      <div className="card" style={{ background: HEX.cyan }}>
        <div className="kick rise">pickups</div>
        <div className="locks" aria-hidden>{[[10, 20, -12], [40, 14, 10], [78, 30, -6], [20, 34, 8], [58, 26, 14], [84, 16, -16]].map(([x, y, r], i) => <span key={i} className="pop" style={T(0.1 + i * 0.07, { left: `${x}%`, top: `${y}%`, '--r': `${r}deg` })}>{i === 2 ? '🔓' : '🔒'}</span>)}</div>
        <div className="spacer" />
        <div className="huge" style={{ fontSize: '38cqw' }}><Count n={p.unlocks} delay={0.25} ms={600} /></div>
        <h2 className="rise" style={T(0.9, { marginTop: '2cqw' })}>unlocks a day.</h2>
        <p className="rise" style={T(1.05, { marginTop: '4cqw' })}>≈ once every <b>{Math.max(1, Math.round((16 * 60) / Math.max(1, p.unlocks)))} waking minutes</b> (assuming 16 awake). just checking. again.</p>
        {p.notifs ? <p className="rise" style={T(1.15, { marginTop: '3cqw' })}>plus <b>{p.notifs}</b> notifications a day begging for attention.</p> : null}
        <Tag className="stamp" style={T(1.2, { top: '24cqw', right: '7cqw', background: HEX.pink, '--r': '7deg' })}>again?</Tag>
        <div className="spacer" />
        <Brand p={p} />
      </div>) },

    p.longest?.secs > 1200 && { id: 'longest', alt: `Longest session ${fmt(p.longest.secs)} on ${p.longest.name}`, el: (
      <div className="card dark" style={{ background: HEX.violet }}>
        <div className="kick rise">the extended cut · longest session</div>
        <div className="spacer" />
        <div className="film rise" style={T(0.1)}>
          <div className="holes" /><div className="frame"><span className="huge" style={{ fontSize: '22cqw' }}>{fmt(p.longest.secs)}</span><i className="prog grow-x" style={T(0.4)} /></div><div className="holes" />
        </div>
        <h2 className="rise" style={T(0.9, { fontSize: p.longest.name.length > 12 ? '10cqw' : '13cqw' })}>straight on {p.longest.name}.</h2>
        <p className="rise" style={T(1.05, { marginTop: '4cqw' })}>one quick look became a feature film.</p>
        <Tag className="stamp" style={T(1, { top: '26cqw', right: '7cqw', background: HEX.lime, color: HEX.ink, '--r': '-6deg' })}>longest recorded</Tag>
        <div className="spacer" />
        <Brand p={p} />
      </div>) },

    { id: 'arch', sfx: [['stinger', 700]], alt: `Archetype: ${arch.title}. ${arch.line}`, el: (
      <div className="card dark" style={{ background: HEX.ink }}>
        <div className="kick rise" style={{ color: HEX.lime }}>your chronically online archetype</div>
        <div className="collect frame-in" style={{ '--c': CATS[arch.cat].color }}>
          <span className="serial">#{arch.cat.slice(0, 3).toUpperCase()}-{String(p.dailySecs).slice(-3)} · {p.days}d</span>
          <Chron {...ch} bg={CATS[arch.cat].color} delay={0.55} style={{ width: '50cqw', margin: '0 auto' }} />
          <i className="shutter l" /><i className="shutter r" /><i className="sheen" />
        </div>
        <div className="row" style={{ gap: '2cqw', flexWrap: 'wrap', marginTop: '4cqw' }}>
          {traits(p, ns).map((t, i) => <span key={t} className="trait pop" style={T(1 + i * 0.1, { background: [HEX.lime, HEX.pink, HEX.cyan][i % 3], '--r': `${[-3, 2, -1][i % 3]}deg` })}>{t}</span>)}
        </div>
        <div className="spacer" />
        <div className="kick rise" style={T(0.8)}>you are</div>
        <h2 className="rise" style={T(0.85, { fontSize: arch.title.length > 18 ? '11cqw' : arch.title.length > 13 ? '13cqw' : '15cqw', color: HEX.paper })}>{arch.title}</h2>
        <p className="rise" style={T(1, { marginTop: '3cqw', color: '#fffd' })}>{arch.line}</p>
        <Brand p={p} />
      </div>) },

    { id: 'outro', alt: `${p.name}'s wrap: ${arch.title}, ${fmt(p.dailySecs)} a day${top ? `, number one app ${top.name}` : ''}`, el: (
      <div className="card dark" style={{ background: HEX.ink }}>
        <div className="blob" style={{ width: '70cqw', height: '70cqw', background: HEX.lime, right: '-25cqw', top: '-20cqw' }} />
        <div className="kick rise" style={{ color: HEX.lime }}>{p.name}'s wrap</div>
        <div className="row" style={{ alignItems: 'center', flexWrap: 'nowrap', gap: '4cqw', marginTop: '8cqw' }}>
          <Chron {...ch} dark delay={0.2} style={{ width: '36cqw', flex: 'none' }} />
          <div className="badge rise" style={T(0.35)}><small>archetype</small>{arch.title}</div>
        </div>
        <div className="stats">
          <div className="rise" style={T(0.5)}><small>daily average</small><b>{fmt(p.dailySecs)}</b></div>
          <div className="rise" style={T(0.6)}><small>#1 app</small><b>{top?.name || '—'}</b></div>
          <div className="rise" style={T(0.7)}><small>cooked</small><b>{lvl.level}/5</b></div>
          {yr && <div className="rise" style={T(0.8)}><small>≈ year</small><b>≈ {Math.round(ydays)}d</b></div>}
        </div>
        <div className="spacer" />
        <h2 style={{ fontSize: '13cqw' }}><Lines lines={['same time next year?', <span key="s" style={{ color: HEX.lime }}>maybe less time.</span>]} t0={0.9} /></h2>
        <div className="ticker" aria-hidden><span>logged off ✦ allegedly ✦ logged off ✦ allegedly ✦ logged off ✦ allegedly ✦</span></div>
        <Brand p={p} />
      </div>) },
  ];
  return cards.filter(Boolean);
}

// ---------- blend cards (1v1) ----------
export function blendCards(a, b) {
  const r = blend(a, b);
  const winner = r.moreCooked === 'a' ? a : r.moreCooked === 'b' ? b : null;
  const ca = chronOf(a), cb = chronOf(b);
  const brand = <div className="brand"><span>chronically online blend</span><span>{a.name} × {b.name} · daily averages</span></div>;
  const mx = Math.max(1, ...r.battles.map((x) => Math.max(x.a, x.b)));
  const pose = r.score >= 70 ? 'cheer' : 'rest';
  return [
    { id: 'score', sfx: [['drumroll', 250]], alt: `App-usage blend ${r.score}%: ${r.verdict}`, el: (
      <div className="card" style={{ background: HEX.paper }}>
        <div className="kick rise">app-usage blend · {a.name} × {b.name}</div>
        <div className="seal-wrap">
          <svg viewBox="0 0 100 100" className="rosette" aria-hidden><circle cx="50" cy="50" r="42" fill="none" stroke="#0d0a1418" strokeWidth="12" /><circle className="arc" cx="50" cy="50" r="42" fill="none" stroke={HEX.pink} strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray={`${r.score} 100`} transform="rotate(-90 50 50)" /></svg>
          <div className="huge score"><Count n={r.score} delay={0.95} ms={450} />%</div>
        </div>
        <div className="duo">
          <div className="slide-l" style={T(0.05)}><Chron {...ca} pose={pose} flip={r.score < 30} delay={0.1} style={{ width: '34cqw', margin: '0 auto' }} /><b>{a.emoji} {a.name}</b></div>
          {r.score >= 70 ? <div className="pop heartmid" style={T(1.4)}>💞</div> : <div className="heartmid" aria-hidden>×</div>}
          <div className="slide-r" style={T(0.05)}><Chron {...cb} pose={pose} flip={r.score >= 30} delay={0.2} style={{ width: '34cqw', margin: '0 auto' }} /><b>{b.emoji} {b.name}</b></div>
        </div>
        <h2 className="rise" style={T(1.3, { textAlign: 'center', fontSize: '11cqw' })}>{r.verdict}</h2>
        <p className="rise" style={T(1.4, { textAlign: 'center', marginTop: '2cqw' })}>{r.line}</p>
        <div className="spacer" />
        {r.shared[0] && <p className="pill rise" style={T(1.5)}>you both basically live on <b style={{ color: HEX.lime }}>{r.shared[0].name}</b>{r.shared[1] ? <> and <b style={{ color: HEX.pink }}>{r.shared[1].name}</b></> : null}.</p>}
        <p className="small" style={{ textAlign: 'center', marginTop: '2cqw', opacity: 0.65 }}>score = 60% category overlap + 40% shared-app overlap. not science.</p>
        {brand}
      </div>) },

    { id: 'cooked', sfx: [['flame', 650]], alt: winner ? `${winner.name} is more cooked by ${fmt(r.diff)} a day` : 'A tie: within 10 minutes a day', el: (
      <div className="card" style={{ background: HEX.orange }}>
        <div className="kick rise">who's more cooked? the weigh-in</div>
        <div className="weigh">
          {[[a, ca, 'a'], [b, cb, 'b']].map(([m, c, k]) => {
            const win = r.moreCooked === k, lose = r.moreCooked && !win;
            return (
              <div key={k} className={`side ${win ? 'win' : ''} ${lose ? 'lose' : ''}`}>
                {(win || !r.moreCooked) && <span className="crown pop" style={T(1.1)}>👑</span>}
                <Chron {...c} bg={HEX.orange} flip={k === 'b'} pose={win ? 'point' : undefined} delay={k === 'a' ? 0.1 : 0.25} style={{ width: '38cqw', margin: '0 auto' }} />
                <div className="plate rise" style={T(0.3)}><b>{m.emoji} {m.name}</b><span>{fmt(m.dailySecs)}/day</span></div>
              </div>);
          })}
        </div>
        <div className="spacer" />
        {winner ? <>
          <h2 className="rise" style={T(1, { fontSize: '13cqw' })}>{winner.name} takes the crispy crown.</h2>
          <p className="rise" style={T(1.15, { marginTop: '3cqw' })}>by <b>{fmt(r.diff)} a day</b>. at this pace that's ≈ {yearDays(r.diff)} extra days a year. we're not judging. (we are.)</p>
        </> : <>
          <h2 className="rise" style={T(1, { fontSize: '13cqw' })}>it's a tie.</h2>
          <p className="rise" style={T(1.15, { marginTop: '3cqw' })}>within 10 minutes a day. co-captains of "just one more minute".</p>
        </>}
        {brand}
      </div>) },

    r.battles.length > 0 && { id: 'tug', alt: `Category tug of war: ${r.battles.map((t) => `${CATS[t.cat].label} ${a.name} ${fmt(t.a)} vs ${b.name} ${fmt(t.b)}`).join('; ')}`, el: (
      <div className="card dark" style={{ background: '#151021' }}>
        <div className="kick rise" style={{ color: HEX.lime }}>the attention derby · per day</div>
        <div className="row tug-head">
          <span><Chron {...ca} sm dark style={{ width: '13cqw' }} /><b style={{ color: HEX.lime }}>{a.name}</b></span>
          <span><b style={{ color: HEX.pink }}>{b.name}</b><Chron {...cb} sm dark flip style={{ width: '13cqw' }} /></span>
        </div>
        <div className="tug">
          {r.battles.map((t, i) => (
            <div className="t" key={t.cat}>
              <span className="lbl rise" style={T(0.1 + i * 0.08)}><em>{fmt(t.a)}</em><span>{CATS[t.cat].emoji} {CATS[t.cat].label}</span><em>{fmt(t.b)}</em></span>
              <span className="track a"><i className="grow-x" style={{ width: `${(t.a / mx) * 100}%`, '--t': `${0.15 + i * 0.08}s` }} /></span>
              <span className={`mid-dot ${t.a > t.b ? 'l' : t.b > t.a ? 'r' : ''}`}>{t.a === t.b ? '=' : '👑'}</span>
              <span className="track b"><i className="grow-x" style={{ width: `${(t.b / mx) * 100}%`, '--t': `${0.15 + i * 0.08}s` }} /></span>
            </div>))}
        </div>
        <div className="spacer" />
        <p className="rise" style={T(1, { fontSize: '4cqw', color: '#fffb' })}>{r.battles.slice(0, 3).map((t) => `${CATS[t.cat].emoji} ${t.a === t.b ? 'tie' : t.a > t.b ? a.name : b.name}`).join(' · ')}. same phone size. different priorities.</p>
        {brand}
      </div>) },

    { id: 'shared', alt: r.shared.length ? `Shared apps: ${r.shared.slice(0, 3).map((s) => s.name).join(', ')}` : 'No shared apps', el: (
      <div className="card" style={{ background: HEX.lime }}>
        <div className="kick rise">your shared vices</div>
        <h2 className="rise" style={T(0.1, { fontSize: '12cqw' })}>{r.shared.length ? 'the mutuals behind the mutuals.' : 'different feeds. elite lore exchange.'}</h2>
        <div className="loyalty">
          {r.shared.slice(0, 3).map((s, i) => (
            <div key={s.name} className={`card-t ${i % 2 ? 'slide-r' : 'slide-l'}`} style={T(0.2 + i * 0.12)}>
              <b>{s.name}</b>
              <span className="punch pop" style={T(0.7 + i * 0.12, { background: HEX.lime })}>{a.emoji}</span><span className="punch pop" style={T(0.8 + i * 0.12, { background: HEX.pink })}>{b.emoji}</span>
              <em>{a.name} {fmt(s.a)} · {b.name} {fmt(s.b)}</em>
            </div>))}
        </div>
        <div className="spacer" />
        <div className="only">
          {[[a, r.onlyA, HEX.lime], [b, r.onlyB, HEX.pink]].map(([m, only, col], k) => (
            <div key={k} className="rise" style={T(0.9 + k * 0.1)}>
              <div className="kick" style={{ fontSize: '2.8cqw', color: col }}>only {m.name}</div>
              {only.length ? only.map((o) => <div key={o.name} className="o">{o.name}</div>) : <div className="o" style={{ opacity: 0.7 }}>no secrets</div>}
            </div>))}
        </div>
        {brand}
      </div>) },

    { id: 'damage', sfx: [['tick', 650]], alt: `Combined: about ${r.combinedYearDays} person-days a year at this pace`, el: (
      <div className="card" style={{ background: HEX.pink }}>
        <div className="kick rise">combined damage · joint invoice</div>
        <div className="invoice">
          <span className="slide-l" style={T(0.05)}>{a.emoji} {fmt(a.dailySecs)}</span><b className="pop" style={T(0.5)}>+</b><span className="slide-r" style={T(0.05)}>{b.emoji} {fmt(b.dailySecs)}</span>
        </div>
        <div className="spacer" />
        <div className="huge">≈<Count n={r.combinedYearDays} delay={0.65} ms={450} /></div>
        <h2 className="rise" style={T(1)}>person-days a year.<br />together.</h2>
        <p className="rise" style={T(1.15, { marginTop: '4cqw' })}>projected from your daily averages, at this pace. a joint account, paid in attention. 🫶</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: '3cqw', flexWrap: 'nowrap' }}>
          <Chron {...ca} bg={HEX.pink} pose="cheer" delay={0.9} style={{ width: '24cqw' }} />
          <Chron {...cb} bg={HEX.pink} pose="cheer" flip delay={1} style={{ width: '24cqw' }} />
        </div>
        {brand}
      </div>) },
  ].filter(Boolean);
}

// ---------- export: render a separate final-state copy at 1080x1920 and capture that ----------
export async function saveCard(card, name) {
  const host = document.createElement('div');
  host.className = 'export-host exporting';
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<Ctx.Provider value={{ mode: 'export', answers: {}, answer: () => {} }}>{card.el}</Ctx.Provider>));
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const node = host.querySelector('.card');
    const url = await domToPng(node, { width: 1080, height: 1920, scale: 1 });
    const file = new File([await (await fetch(url)).blob()], `${name}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
      try { await navigator.share({ files: [file], title: 'chronically online wrapped' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  } finally {
    root.unmount();
    host.remove();
  }
}

export function CardCell({ card, name }) {
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); try { await saveCard(card, `${name}-${card.id}`); } finally { setBusy(false); } };
  return (
    <div className="cardcell">
      <div className="card-host static-host" aria-label={card.alt} role="img">
        <Ctx.Provider value={{ mode: 'static', answers: {}, answer: () => {} }}>{card.el}</Ctx.Provider>
      </div>
      <button className="btn sm ghost" disabled={busy} onClick={save}>{busy ? 'saving…' : 'save card ↓'}</button>
    </div>
  );
}

export function Story({ cards, onClose, name, exit }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(reduced());
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);
  const soundOn = useSound();
  const card = cards[i];
  const wait = !!card.wait && answers[card.id] == null;
  const dur = card.dur || 6000;
  const left = useRef(dur);
  const [settledAt, setSettledAt] = useState(-1); // a card paused once stays on its final frame, so resuming doesn't replay it
  useEffect(() => { if (paused) setSettledAt(i); }, [paused, i]);
  const still = paused || settledAt === i;
  const ctx = useMemo(() => ({ mode: 'story', still, answers, answer: (id, v) => setAnswers((x) => ({ ...x, [id]: v })) }), [answers, still]);

  const iRef = useRef(i);
  iRef.current = i;
  const nav = (d) => {
    const n = Math.max(0, Math.min(cards.length - 1, iRef.current + d));
    if (n === iRef.current) return;
    iRef.current = n; // rapid taps: latest request wins
    setDir(d); setI(n);
  };
  // timer keeps its remaining time across pause/resume; resets per card and once a quiz is answered
  useEffect(() => { left.current = dur; }, [i, wait, dur]);
  useEffect(() => {
    if (paused || wait) return;
    const t0 = performance.now();
    const t = setTimeout(() => nav(1), left.current);
    return () => { clearTimeout(t); left.current -= performance.now() - t0; };
  }, [i, paused, wait]); // eslint-disable-line react-hooks/exhaustive-deps
  const mounted = useRef(false);
  useEffect(() => { // whoosh + entry sounds (no-ops while muted); played here so the previous card's cleanup stop() can't cut them
    if (mounted.current) sound.play(dir > 0 ? 'whoosh' : 'whooshBack');
    mounted.current = true;
    for (const [s, ms] of card.sfx || []) sound.play(s, ms);
    return () => sound.stop();
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paused) sound.stop(); }, [paused]);
  useEffect(() => {
    const vis = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);
  useEffect(() => {
    const k = (e) => {
      if (e.target.closest?.('input, select, textarea, .quiz')) return;
      if (e.key === 'ArrowRight') nav(1);
      else if (e.key === 'ArrowLeft') nav(-1);
      else if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'Escape') onClose?.();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [cards.length, onClose]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (d) => () => { sound.wake(); nav(d); };
  const save = async () => { sound.wake(); sound.play('tap'); setSaving(true); try { await saveCard(card, `${name}-${card.id}`); } finally { setSaving(false); } };

  return (
    <div className="story-wrap">
      <div className={`story ${paused ? 'paused' : ''}`}>
        <div className={`bars ${paused || wait ? 'paused' : ''}`}>
          {cards.map((c, j) => <i key={c.id} className={j < i ? 'done' : j === i ? 'on' : ''}><b key={`${i}-${j}-${wait}`} style={{ '--dur': `${c.dur || 6000}ms` }} /></i>)}
        </div>
        <div className="story-ctrl">
          <button onClick={() => { sound.wake(); setPaused((p) => !p); }} aria-label={paused ? 'Play stories' : 'Pause stories'}>{paused ? '▶' : '❚❚'}</button>
          <button onClick={() => { sound.set(!soundOn); if (!soundOn) sound.play('tap', 30); }} aria-pressed={soundOn} aria-label={soundOn ? 'Mute sound' : 'Turn sound on'}>{soundOn ? '🔊' : '🔇'}</button>
          <button onClick={save} disabled={saving} aria-label="Save or share this card">{saving ? '…' : '↓'}</button>
          {onClose && <button onClick={onClose} aria-label="Close">✕</button>}
        </div>
        {!wait && <button className="tap l" aria-label="Previous card" onClick={tap(-1)} />}
        {!wait && <button className="tap r" aria-label="Next card" onClick={tap(1)} />}
        <Ctx.Provider value={ctx}>
          <div key={card.id} className={`scene ${dir > 0 ? 'in-next' : 'in-prev'}${still ? ' still' : ''}`} aria-live="polite" {...(card.wait ? { role: 'group' } : { role: 'img' })} aria-label={wait ? 'Pop quiz: guess your number one app' : card.alt}>{card.el}</div>
        </Ctx.Provider>
        {card.chapter && <div key={`w-${card.id}`} className="wipe" aria-hidden />}
        {i === cards.length - 1 && exit && <div className="story-foot">{exit}</div>}
      </div>
    </div>
  );
}
export { Link };
