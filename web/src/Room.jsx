import { useEffect, useMemo, useState } from 'react';
import { Nav, Link, QR, store, androidConnect, iosRun, platform, go } from './ui.jsx';
import { blendCards, CardCell, Story } from './cards.jsx';
import { group } from './lib/compare.js';
import { normalize, redact, parseIosText, fmt } from './lib/payload.js';
import { CATS } from './lib/categories.js';
import { DEMO_ANDROID, DEMO_IOS_TEXT } from './lib/demo.js';
import { CreateRoom } from './App.jsx';
import { ChronFor } from './mascot.jsx';

function demoRoom() {
  const a = redact({ ...normalize(DEMO_ANDROID, 'riya'), emoji: '🫠' });
  const b = redact({ ...normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'arjun'), emoji: '👽' });
  const c = redact({ ...normalize({ src: 'manual', days: 1, apps: [{ n: 'Discord', s: 7200 }, { n: 'Chrome', s: 3600 }, { n: 'Clash Royale', s: 4200 }, { n: 'Instagram', s: 1500 }, { n: 'Spotify', s: 2400 }] }, 'kabir'), emoji: '🐸' });
  return [{ ...a, id: 'demo000001' }, { ...b, id: 'demo000002' }, { ...c, id: 'demo000003' }];
}

export default function Room({ code }) {
  const isDemo = code === 'DEMO22';
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);
  const [story, setStory] = useState(null);
  const [vsId, setVsId] = useState(null);
  const myId = isDemo ? 'demo000001' : store.rooms()[code]?.publicId;
  const me = store.me();
  const link = `${location.origin}/r/${code}`;

  useEffect(() => {
    if (isDemo) return setState({ members: demoRoom() });
    setState((s) => ({ ...s, loading: true }));
    fetch(`/api/room?code=${code}`).then(async (r) => {
      const j = await r.json();
      setState(r.ok ? { members: j.members } : { error: r.status === 404 ? 'this room doesn\'t exist (yet?). check the code.' : j.error });
    }).catch(() => setState({ error: 'network said no. try again?' }));
  }, [code, tick, isDemo]);

  const members = state.members || [];
  const mine = members.find((m) => m.id === myId);
  const others = members.filter((m) => m.id !== myId);
  const vs = others.find((m) => m.id === vsId) || others[0];
  const g = useMemo(() => (members.length >= 2 ? group(members) : null), [members]);
  const cards = useMemo(() => (mine && vs ? blendCards(mine, vs) : []), [mine, vs]);

  const join = async () => {
    const res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, memberId: store.rooms()[code]?.memberId, member: redact(me) }) });
    const j = await res.json();
    if (!res.ok) return alert(j.error);
    store.setRoom(code, j.memberId, j.publicId); store.setPending(null); setTick((t) => t + 1);
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'how chronically online are we?', text: 'join my room and let\'s see who\'s more cooked 💀', url: link }); return; } catch { /* cancelled */ } }
    await navigator.clipboard?.writeText(link); alert('link copied ✓');
  };

  if (story) return <Story cards={story} name={`blend-${code}`} onClose={() => setStory(null)} />;
  return (
    <div className="page">
      <Nav />
      <div className="grid2" style={{ alignItems: 'center' }}>
        <div>
          <span className="sticker lime">{isDemo ? 'demo room' : 'room'}</span>
          <h1 style={{ fontSize: 'clamp(56px,10vw,120px)', letterSpacing: '-.06em', lineHeight: .85, fontWeight: 800, marginTop: 14 }} className="mono">{code}</h1>
          <p className="sub">{members.length ? `${members.length} chronically online ${members.length === 1 ? 'person' : 'people'} so far.` : ' '}</p>
          <div className="members">{members.map((m, i) => <div className="member" key={m.id}><span className="av"><ChronFor p={m} size={40} delay={i * 0.08} /><i>{m.emoji}</i></span><div><b>{m.name}{m.id === myId ? ' (you)' : ''}</b><small>{fmt(m.dailySecs)}/day · {m.src}</small></div></div>)}</div>
          <div className="row" style={{ marginTop: 20 }}>
            <button className="btn lime" onClick={share}>send the link 📤</button>
            {!isDemo && <button className="btn ghost sm" onClick={() => setTick((t) => t + 1)}>↻ refresh</button>}
          </div>
        </div>
        <div style={{ justifySelf: 'center' }}><QR text={link} label="scan to join this room" /></div>
      </div>

      {state.loading && <p className="note section">loading the room…</p>}
      {state.error && <p className="warn section">{state.error} <Link to="/">home</Link></p>}

      {!state.loading && !state.error && !mine && (
        <section className="section panel">
          <h2>you're <em>not in</em> yet.</h2>
          {me ? (
            <>
              <p className="sub">you'll share your redacted card ({fmt(me.dailySecs)}/day, categories, top apps — masked ones stay masked). <Link to="/me">edit what's shown</Link></p>
              <div className="row" style={{ marginTop: 16 }}><button className="btn pink" onClick={join}>add me as {me.emoji} {me.name} →</button></div>
            </>
          ) : (
            <>
              <p className="sub">connect your phone first — you'll land right back here.</p>
              <div className="row" style={{ marginTop: 16 }} onClick={() => store.setPending(code)}>
                {platform() !== 'ios' && (platform() === 'android' ? <a className="btn lime" href={androidConnect(code)}>🤖 connect android</a> : <Link to={`/connect/android?room=${code}`} className="btn lime">🤖 connect android</Link>)}
                {platform() !== 'android' && <Link to={`/connect/ios?room=${code}`} className="btn pink">🍎 connect iphone</Link>}
                {platform() === 'ios' && <a className="btn ghost" href={iosRun(code)}>already have the shortcut? run it</a>}
                <Link to="/connect/manual" className="btn ghost">⌨️ type it in</Link>
              </div>
            </>
          )}
        </section>
      )}

      {mine && others.length === 0 && (
        <section className="section panel" style={{ textAlign: 'center' }}>
          <h2>it's just you <em>in here.</em></h2>
          <p className="sub" style={{ margin: '10px auto 0' }}>send the link or let friends scan the QR. you'll get a blend with each person who joins.</p>
        </section>
      )}

      {mine && vs && (
        <section className="section">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>you <em>×</em> {vs.name}</h2>
            <div className="row">
              {others.length > 1 && <select className="input" style={{ width: 'auto' }} value={vs.id} onChange={(e) => setVsId(e.target.value)} aria-label="Compare with">{others.map((o) => <option key={o.id} value={o.id}>{o.emoji} {o.name}</option>)}</select>}
              <button className="btn lime sm" onClick={() => setStory(cards)}>▶ play the blend</button>
            </div>
          </div>
          <div className="cards">{cards.map((c) => <CardCell key={c.id} card={c} name={`${mine.name}-x-${vs.name}`} />)}</div>
        </section>
      )}

      {g && (
        <section className="section grid2">
          <div className="panel">
            <h2 style={{ fontSize: 34 }}>most <em>cooked</em> leaderboard</h2>
            <div className="board">{g.board.map((m, i) => <div className={`b ${i === 0 ? 'top' : ''}`} key={m.id} style={{ '--i': i }}><span className="pos">{i === 0 ? '👑' : `#${i + 1}`}</span><span className="av"><ChronFor p={m} size={i === 0 ? 56 : 44} delay={0.1 + i * 0.1} /></span><b>{m.emoji} {m.name}</b><span className="t">{fmt(m.dailySecs)}/day</span></div>)}</div>
            <p className="note" style={{ marginTop: 12 }}>daily averages, so 7-day iPhone data and 10-day Android data compare fairly. together: ≈ {g.totalYearDays} days a year on screens.</p>
          </div>
          <div className="panel">
            <h2 style={{ fontSize: 34 }}>group <em>awards</em></h2>
            <div className="board">
              {g.champions.map((c) => <div className="b aw" key={c.cat} style={{ background: '#ffffff0a', color: 'inherit' }}><span className="av">{CATS[c.cat].emoji}</span><span className="av">{c.who.emoji}</span><div><b>{CATS[c.cat].label} champ</b><span className="t">{c.who.name} · {fmt(c.secs)}</span></div></div>)}
            </div>
            {g.pairs.length > 1 && <div style={{ marginTop: 16, display: 'grid', gap: 8 }}>
              <p>🫶 <b>most synced duo:</b> {g.bestDuo.a.name} × {g.bestDuo.b.name} — {g.bestDuo.score}% ({g.bestDuo.verdict})</p>
              <p>🙃 <b>opposite universes:</b> {g.oddPair.a.name} × {g.oddPair.b.name} — {g.oddPair.score}%</p>
              <p className="note">room blend: {g.avgScore}% average compatibility.</p>
            </div>}
          </div>
        </section>
      )}

      {mine && !isDemo && me && (
        <p className="note section">your card here is a snapshot. got new stats? <button className="chip" onClick={join}>update my card</button> · or <CreateRoom p={me} className="chip" label="start another room" /></p>
      )}
    </div>
  );
}
