import { useEffect, useState } from 'react';
import { Link, QR, store, androidConnect, iosRun, platform } from './ui.jsx';
import { blendCards, Story } from './cards.jsx';
import { group } from './lib/compare.js';
import { normalize, redact, parseIosText, fmt } from './lib/payload.js';
import { CATS } from './lib/categories.js';
import { DEMO_ANDROID, DEMO_IOS_TEXT } from './lib/demo.js';
import { CreateRoom } from './App.jsx';
import { ChronFor } from './mascot.jsx';
import { ReferenceNav } from './reference-home.jsx';
import { RoomRecap } from './reference-room.jsx';
import { sanitizeMember } from './lib/sanitize.js';

function demoRoom() {
  const a = redact({ ...normalize(DEMO_ANDROID, 'You'), dailySecs: 32100, cats: { messaging: 43, social: 22, video: 19, other: 16 }, hourly: [50, 1500, ...Array(22).fill(50)], emoji: '✳' });
  const b = redact({ ...normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'Mika'), dailySecs: 27720, cats: { messaging: 38, video: 25, social: 14, other: 23 }, hourly: [...Array(23).fill(50), 1500], emoji: '✿' });
  return [{ ...a, id: 'demo000001' }, { ...b, id: 'demo000002' }];
}

export default function Room({ code }) {
  const isDemo = code === 'DEMO22';
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);
  const [story, setStory] = useState(null);
  const [status, setStatus] = useState('');
  const [joining, setJoining] = useState(false);
  const [vsId, setVsId] = useState(null);
  const myId = isDemo ? 'demo000001' : store.rooms()[code]?.publicId;
  const me = store.me();
  const link = `${location.origin}/r/${code}`;

  useEffect(() => {
    if (isDemo) return setState({ members: demoRoom() });
    setState((s) => ({ ...s, loading: true }));
    const controller = new AbortController();
    fetch(`/api/room?code=${code}`, { signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (!controller.signal.aborted) setState(response.ok ? { members: result.members } : {
        error: response.status === 404 ? 'We couldn’t find this room. Check the code.' : result.error,
      });
    }).catch(() => { if (!controller.signal.aborted) setState({ error: 'The room couldn’t be loaded. Try refreshing.' }); });
    return () => controller.abort();
  }, [code, tick, isDemo]);

  const members = state.members || [];
  const mine = members.find((m) => m.id === myId);
  const others = members.filter((m) => m.id !== myId);
  const vs = others.find((m) => m.id === vsId) || others[0];
  const g = !isDemo && members.length >= 2 ? group(members) : null;

  const join = async () => {
    setJoining(true);
    setStatus('');
    try {
      const response = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        code, memberId: store.rooms()[code]?.memberId, member: sanitizeMember(redact(me)),
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      store.setRoom(code, result.memberId, result.publicId);
      store.setPending(null);
      setTick((t) => t + 1);
    } catch (error) { setStatus(error.message); }
    finally { setJoining(false); }
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus(isDemo ? 'Preview link copied.' : 'Invite link copied.');
    } catch { setStatus(link); }
  };

  if (story) return <Story cards={story} name={`blend-${code}`} onClose={() => setStory(null)} />;
  return (
    <div className="ref-site ref-room">
      <ReferenceNav><a href="/#room">← Room entry</a>{mine && vs && <a href="#room-recap">Shared wrap ↓</a>}</ReferenceNav>
      <main className="ref-room-content">
      <div className="ref-room-hero">
        <div>
          <p className="ref-room-meta">✳ CHRONIC TOGETHER</p>
          <h1>You’re <em>online</em><br />together.</h1>
          <p>Compare your wraps and see where your screen time lines up.</p>
        </div>
        <div className="ref-room-window">
          <p className="ref-room-meta">CHRONIC ROOM</p>
          <div className="ref-room-code"><div><p>Room code</p><b>{code}</b></div>{members.length > 0 && <span>{members.length} {members.length === 1 ? 'member' : 'members'}</span>}</div>
          <ul className="ref-roster" aria-label="Room members">{members.map((m) => <li key={m.id}><b aria-hidden="true">{m.emoji}</b><span>{m.name}<small>{m.id === myId ? 'You' : `${fmt(m.dailySecs)}/day`}</small></span></li>)}</ul>
          <div className="ref-room-links">
            <button type="button" onClick={share}>{isDemo ? 'Copy preview link' : 'Copy invite'} ↗</button>
            {!isDemo && <button type="button" disabled={state.loading} onClick={() => setTick((t) => t + 1)}>Refresh room</button>}
          </div>
          <p className="ref-room-status" role="status">{status}</p>
          {!isDemo && !state.error && <details className="ref-room-qr"><summary>Show invite QR code</summary><QR text={link} label="Scan to join this room" /></details>}
        </div>
      </div>

      {state.loading && <p className="note section">loading the room…</p>}
      {state.error && <p className="warn section">{state.error} <Link to="/">home</Link></p>}

      {!state.loading && !state.error && !mine && (
        <section className="section panel">
          <h2>you're <em>not in</em> yet.</h2>
          {me ? (
            <>
              <p className="sub">you'll share your redacted card ({fmt(me.dailySecs)}/day, categories, top apps — masked ones stay masked). <Link to="/me">edit what's shown</Link></p>
              <div className="row" style={{ marginTop: 16 }}><button className="btn pink" onClick={join} disabled={joining}>add me as {me.emoji} {me.name} →</button></div>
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

      {mine && vs && <>
        {others.length > 1 && <label className="ref-slide-picker">Compare with <select value={vs.id} onChange={(e) => setVsId(e.target.value)}>{others.map((o) => <option key={o.id} value={o.id}>{o.emoji} {o.name}</option>)}</select></label>}
        <RoomRecap key={vs.id} mine={mine} other={vs} action={isDemo ? <Link to="/debug">Open the solo wrap ↗</Link>
          : <button type="button" onClick={() => setStory(blendCards(mine, vs))}>Play the full blend ↗</button>} />
      </>}

      {g && !isDemo && (
        <section className="section grid2">
          <div className="panel">
            <h2 style={{ fontSize: 34 }}>most <em>cooked</em> leaderboard</h2>
            <div className="board">{g.board.map((m, i) => <div className={`b ${i === 0 ? 'top' : ''}`} key={m.id} style={{ '--i': i }}><span className="pos">{i === 0 ? '👑' : `#${i + 1}`}</span><span className="av"><ChronFor p={m} size={i === 0 ? 56 : 44} delay={0.1 + i * 0.1} /></span><b>{m.emoji} {m.name}</b><span className="t">{fmt(m.dailySecs)}/day</span></div>)}</div>
            <p className="note" style={{ marginTop: 12 }}>Daily averages let you compare different recording windows.</p>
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
        <p className="note section">your card here is a snapshot. got new stats? <button className="chip" onClick={join} disabled={joining}>update my card</button> · or <CreateRoom p={me} className="chip" label="start another room" /></p>
      )}
      </main>
    </div>
  );
}
