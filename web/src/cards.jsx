import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToPng } from 'modern-screenshot';
import { CATS } from './lib/categories.js';
import { fmt } from './lib/payload.js';
import { blend } from './lib/compare.js';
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
          <p className="rise" style={T(1.15, { marginTop: '3cqw' })}>by <b>{fmt(r.diff)} a day</b> across your recorded windows.</p>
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

    { id: 'damage', sfx: [['tick', 650]], alt: `Combined daily average: ${fmt(a.dailySecs + b.dailySecs)}`, el: (
      <div className="card" style={{ background: HEX.pink }}>
        <div className="kick rise">combined damage · joint invoice</div>
        <div className="invoice">
          <span className="slide-l" style={T(0.05)}>{a.emoji} {fmt(a.dailySecs)}</span><b className="pop" style={T(0.5)}>+</b><span className="slide-r" style={T(0.05)}>{b.emoji} {fmt(b.dailySecs)}</span>
        </div>
        <div className="spacer" />
        <div className="mid"><Count n={a.dailySecs + b.dailySecs} f={fmt} delay={0.65} ms={450} /></div>
        <h2 className="rise" style={T(1)}>a day, together.</h2>
        <p className="rise" style={T(1.15, { marginTop: '4cqw' })}>Combined daily averages from your recorded windows.</p>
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
