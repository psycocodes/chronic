import { useEffect, useMemo, useState } from 'react';
import { Icon, Avatar, Hand, Link, QR, store } from './ui.jsx';
import { CreateRoom, Window } from './App.jsx';
import { ReferenceNav } from './reference-home.jsx';
import { DeckPlayer } from './reference-player.jsx';
import { roomScenes } from './room-art.jsx';
import { Scenery } from './scenery.jsx';
import { avatarOf } from './lib/avatars.js';
import { demoRoom } from './lib/demo.js';
import { fmt, redact } from './lib/payload.js';
import { leaderboard, roomAwards, roomDeck } from './lib/room-deck.js';
import { sanitizeMember } from './lib/sanitize.js';

export default function Room({ code }) {
  const isDemo = code === 'DEMO22';
  const [state, setState] = useState(() => (isDemo ? { members: demoRoom() } : { loading: true }));
  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState('');
  const [joining, setJoining] = useState(false);
  const myId = isDemo ? 'demo000001' : store.rooms()[code]?.publicId;
  const me = store.me();
  const link = `${location.origin}/r/${code}`;

  useEffect(() => {
    if (isDemo) return;
    const controller = new AbortController();
    fetch(`/api/room?code=${code}`, { signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (!controller.signal.aborted) setState(response.ok ? { members: result.members } : {
        error: response.status === 404 ? 'There’s no room with this code. Check it with whoever sent it.' : 'The room couldn’t be loaded. Try refreshing.',
      });
    }).catch(() => { if (!controller.signal.aborted) setState({ error: 'The room couldn’t be loaded. Check your connection and refresh.' }); });
    return () => controller.abort();
  }, [code, tick, isDemo]);

  const members = useMemo(() => state.members || [], [state.members]);
  const mine = members.find((m) => m.id === myId);
  const compare = mine && members.length > 1;

  const join = async () => {
    setJoining(true);
    setStatus('');
    try {
      const member = sanitizeMember(redact(me));
      const response = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        code, memberId: store.rooms()[code]?.memberId, member,
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error === 'room is full' ? 'This room is full.' : 'Joining didn’t work. Try again.');
      store.setRoom(code, result.memberId, result.publicId);
      store.setPending(null);
      // Shown at once: the reload takes seconds, and until then the join button would come back.
      setState((s) => ({ members: [...(s.members || []).filter((m) => m.id !== result.publicId), { ...member, id: result.publicId }] }));
      setTick((t) => t + 1);
    } catch (error) { setStatus(error instanceof TypeError ? 'Joining didn’t work. Check your connection.' : error.message); }
    finally { setJoining(false); }
  };
  const share = async () => {
    try {
      if (navigator.share && /android|iphone|ipad/i.test(navigator.userAgent)) await navigator.share({ title: 'How chronically online are we?', url: link });
      else { await navigator.clipboard.writeText(link); setStatus('Link copied.'); }
    } catch (error) { if (error.name !== 'AbortError') setStatus(link); }
  };

  return <div className="ref-site site-page ref-room">
    <Scenery clouds />
    <ReferenceNav>{compare && <><a href="#slides">Slides</a><a href="#awards">Awards</a><a href="#leaderboard">Leaderboard</a></>}</ReferenceNav>
    <main className="room-main">
      <div className="room-hero">
        <div>
          <h1>{compare || !state.members ? <>You’re <em>online</em><br />together.</> : mine ? <>So far, it’s<br />just <em>you</em>.</> : <>You’ve been<br /><em>invited</em>.<Hand id="invite" className="beside" /></>}</h1>
          <p>{compare ? 'Five slides, a few awards, and one very honest leaderboard.' : mine ? 'Send the link to your friends. The slides appear when the second person joins.' : 'Add your screen time to see how you compare.'}</p>
          {compare && <a className="btn" href="#slides">Play our wrap<Icon name="play" /></a>}
        </div>
        <Window title={isDemo ? 'demo_room.exe' : 'room.exe'} className="room-window">
          <p className="room-code"><span>Room code</span><b>{code}</b></p>
          {state.loading && <p>Loading the room…</p>}
          {state.error && <p role="alert">{state.error}</p>}
          <ul className="room-roster" aria-label="In this room">{members.map((m, i) => <li key={m.id} style={{ '--i': i }}><Avatar name={avatarOf(m)} size={54} /><b>{m.name}{m.id === myId && m.name !== 'You' ? ' (you)' : ''}</b></li>)}</ul>
          {isDemo ? <p className="room-links"><Link className="btn" to="/start">Make a real one<Icon name="next" /></Link></p>
            : !state.error && <><p className="room-links"><button className="btn" onClick={share}>Invite friends<Icon name="invite" /></button><button className="link" onClick={() => setTick((t) => t + 1)}><Icon name="retry" />Refresh</button></p>
              <details><summary>Show a QR code</summary><QR text={link} label="Scan to join" /></details></>}
          <p className="room-status" role="status">{status}</p>
        </Window>
      </div>

      {state.members && !mine && <Window title="join.exe" className="room-join">
        {me ? <><Avatar name={avatarOf(me)} size={110} /><div><h2>Jump in, {me.name}.</h2>
          <p>The room will see your daily average ({fmt(me.dailySecs)}), your categories, and the app names you chose to show. <Link to="/me">Change what’s shown</Link></p>
          <button className="btn" onClick={join} disabled={joining}>{joining ? 'Joining…' : 'Join the room'}<Icon name="join" /></button></div></>
          : <div><h2>First, your numbers.</h2><p>Connect your phone, watch your own wrap, and you’ll land right back here.</p><Link className="btn" to={`/start?room=${code}`}>Make my wrap<Icon name="next" /></Link></div>}
      </Window>}

      {compare && <Together members={members} myId={myId} />}
      {isDemo ? <div className="room-end"><h2>Your friends are worse.</h2><p>Probably. Make your wrap, start a room, and find out.</p><Link className="btn" to="/start">Make my wrap<Icon name="next" /></Link></div>
        : mine && me && <div className="room-end"><h2>New numbers?</h2><p>Your card here is a snapshot. Connect your phone again whenever you like, then update it.</p>
          <p className="room-links"><button className="btn" onClick={join} disabled={joining}>{joining ? 'Updating…' : 'Update my card'}<Icon name="retry" /></button><CreateRoom p={me} label="Start another room" className="link" /></p></div>}
    </main>
  </div>;
}

function Together({ members, myId }) {
  const cards = useMemo(() => roomDeck(members).map((card) => ({ ...card, Scene: roomScenes[card.id] })), [members]);
  const { awards, champions } = useMemo(() => roomAwards(members), [members]);
  const board = useMemo(() => leaderboard(members), [members]);
  const inView = useReveal();
  return <>
    <section id="slides" className="room-slides" aria-label="Room slides"><DeckPlayer cards={cards} name="chronic-room" flow exit={<a className="btn" href="#awards">On to the awards<Icon name="trophy" /></a>} /></section>

    <section id="awards" className="room-awards" ref={inView}>
      <h2>And the awards<br />go to…<Hand id="awards" className="beside" /></h2>
      <ul className="award-grid">{awards.map((award, i) => <li key={award.id} style={{ '--i': i }}>
        <Avatar name={award.who.avatar} size={104} />
        <div><h3>{award.title}</h3><b>{award.who.name}</b><strong>{award.value}</strong><p>{award.line}{award.of && ` Judged between the ${award.of} phones that share it.`}</p></div>
      </li>)}</ul>
      {champions.length > 0 && <><h3 className="champ-title">Champions by category</h3>
        <ul className="champs">{champions.map((c, i) => <li key={c.cat} style={{ '--i': i, '--c': c.color }}><Avatar name={c.who.avatar} size={64} /><span>{c.label}</span><b>{c.who.name}</b><small>{c.time} a day</small></li>)}</ul></>}
    </section>

    <section id="leaderboard" className="room-board" ref={inView}>
      <h2>Most chronically<br /><em>online</em>.<Hand id="board" className="beside" /></h2>
      <Window title="leaderboard.exe"><ol>{board.map((m, i) => <li key={m.id} className={m.id === myId ? 'is-me' : ''} style={{ '--i': i, '--w': m.width }}>
        <span className="board-place">{i + 1}</span><Avatar name={m.avatar} size={i ? 58 : 86} />
        <div><b>{m.name}</b>{m.app && <small>Mostly {m.app}</small>}<i /></div><strong>{m.time}</strong>
      </li>)}</ol>
      <p>Ranked by average time per day, so a 7-day iPhone and a 10-day Android compete fairly.</p></Window>
    </section>
  </>;
}

function useReveal() {
  const [observer] = useState(() => new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('is-in'); observer.unobserve(entry.target); }
  }), { threshold: .12 }));
  useEffect(() => () => observer.disconnect(), [observer]);
  return (node) => { if (node && !node.classList.contains('is-in')) observer.observe(node); };
}
