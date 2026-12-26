import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, CardBack, Doing, Dots, Hand, Icon, Link, Pager, QR, TitleBar, go, store, Who } from './ui.jsx';
import { CreateRoom, PlayFirst, Window, madeNow } from './App.jsx';
import { FooterNav, ReferenceNav } from './reference-home.jsx';
import { ReferenceArt } from './reference-art.jsx';
import { ReferenceDialog, ReferenceStory, useWarmDeck } from './reference-player.jsx';
import { Polaroid, Prize, roomScenes } from './room-art.jsx';
import { BoardTop, GroupPicture } from './group-picture.jsx';
import { Scenery } from './scenery.jsx';
import { avatarOf } from './lib/avatars.js';
import { ChangeFace } from './face.jsx';
import { group, looksSame } from './lib/compare.js';
import { fmt } from './lib/payload.js';
import { memberOf } from './lib/reference-deck.js';
import { duoDeck, leaderboard, pagesOf, roomAwards, yearbook } from './lib/room-deck.js';
import { MAX_MEMBERS, publicIdOf } from './lib/sanitize.js';

// People who haven't changed stay the same objects, so a slide that's playing isn't interrupted.
const merge = (was = [], now) => {
  const next = now.map((m) => was.find((one) => JSON.stringify(one) === JSON.stringify(m)) ?? m);
  return next.length === was.length && next.every((m, i) => m === was[i]) ? was : next;
};

/** How long ago the room was looked at. Only the words move on; nothing is loaded. */
function Freshness({ at, locked }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 15e3); return () => clearInterval(timer); }, []);
  const minutes = Math.floor((now - at) / 60e3);
  if (minutes < 1) return <>Refreshed just now.{locked && ' The host has locked it, so nobody new can join.'}</>;
  const ago = minutes < 60 ? `${minutes} minute${minutes > 1 ? 's' : ''} ago` : 'over an hour ago';
  return <>Refreshed {ago}. {locked ? 'The host has locked it, so nobody new can join.' : 'Refresh to see who’s new.'}</>;
}

export default function Room({ code }) {
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState('');
  const [joining, setJoining] = useState(false);
  const [looking, setLooking] = useState(false);
  // What the host has asked for and is still waiting on: 'lock', 'name', 'close' or somebody's id.
  const [doing, setDoing] = useState([]);
  // What the host is being asked to confirm: a person to remove, or 'close' for the whole room.
  const [asking, setAsking] = useState(null);
  const [notMe, setNotMe] = useState(false);
  const { publicId: myId, memberId: myKey } = store.rooms()[code] || {};
  const me = store.me(), yearDaily = me && memberOf(me).yearDaily;
  const link = `${location.origin}/r/${code}`;
  // Invited before making or playing their own wrap: it's waiting for them on their page, whichever way they go from here.
  useEffect(() => { if (!(store.me() && store.seen()) && !store.rooms()[code]) store.setPending(code); }, [code]);

  // The store allows a limited number of commands a month, and every look is one. So the room is only loaded
  // when it's opened, refreshed or changed from here, and when someone comes back to it after a minute or more.
  useEffect(() => {
    let last = 0, gone = false;
    const look = async (fresh) => {
      last = Date.now();
      if (fresh) setLooking(true);
      try {
        const response = await fetch(`/api/room?code=${code}`, { signal: AbortSignal.timeout(15e3) });
        const result = await response.json();
        if (gone) return;
        // Joined on another device with the same wrap: this is them here too.
        if (response.ok && !store.rooms()[code]) {
          const who = store.who(), id = await publicIdOf(who);
          if (result.members.some((m) => m.id === id)) store.setRoom(code, who, id);
        }
        if (response.ok) setState((was) => ({ members: merge(was.members, result.members), locked: result.locked, name: result.name, at: Date.now() }));
        else if (response.status === 404) {
          if (store.pending() === code) store.setPending(null);
          setState((was) => ({ error: was.members ? 'The host closed this room.' : (!was.retry && was.error) || 'There’s no room with this code. Check it with whoever sent it.' }));
        } else throw new Error('The room couldn’t be loaded. Try refreshing.');
      } catch (error) {
        if (gone) return;
        // What's already on the page stays. Coming back to it tries again at once.
        last = 0;
        if (fresh) setStatus('The room couldn’t be refreshed. Check your connection and try again.');
        setState((was) => (was.members ? was : { retry: true, error: error.name === 'Error' ? error.message : 'The room couldn’t be loaded. Check your connection and refresh.' }));
      } finally { if (!gone) setLooking(false); }
    };
    const back = () => { if (!document.hidden && Date.now() - last > 60e3) look(); };
    look(tick > 0);
    document.addEventListener('visibilitychange', back);
    return () => { gone = true; document.removeEventListener('visibilitychange', back); };
  }, [code, tick]);

  const members = useMemo(() => state.members || [], [state.members]);
  const mine = members.find((m) => m.id === myId);
  const compare = mine && members.length > 1;
  // What the page will most likely say, so its top stays put when the room arrives.
  const together = compare || (state.loading && myId && madeNow !== code), alone = !together && (mine || (state.loading && myId));
  // Everything the pictures of the group are made of.
  const whole = useMemo(() => compare && { name: state.name, everyone: yearbook(members), board: leaderboard(members), awards: roomAwards(members) }, [compare, members, state.name]);
  const twin = me && !mine && !notMe && members.find((m) => looksSame(m, me));

  const join = async () => {
    setJoining(true);
    setStatus('');
    try {
      const member = memberOf(me);
      const response = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        code, memberId: myKey ?? store.who(), member,
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error === 'room is full' ? `This room is full. ${MAX_MEMBERS} people is the most it holds.` : result.error === 'room is locked' ? 'The host has locked this room.' : 'Joining didn’t work. Try again.');
      store.setRoom(code, result.memberId, result.publicId);
      store.setPending(null);
      // Shown at once: the reload takes seconds, and until then the join button would come back.
      setState((s) => ({ ...s, members: [...(s.members || []).filter((m) => m.id !== result.publicId), { ...member, id: result.publicId, ...(mine?.host ? { host: true } : {}) }] }));
      setTick((t) => t + 1);
    } catch (error) { setStatus(error instanceof TypeError ? 'Joining didn’t work. Check your connection.' : error.message); }
    finally { setJoining(false); }
  };
  const host = mine?.host && myKey;
  const asHost = async (task, method, what) => {
    setDoing((all) => [...all, task]);
    try {
      const response = await fetch('/api/room', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, memberId: myKey, ...what }) });
      if (!response.ok) throw new Error();
    } finally { setDoing((all) => all.filter((one) => one !== task)); }
  };
  const wait = (task) => ({ disabled: doing.includes(task), 'aria-busy': doing.includes(task) });
  const lock = async (locked) => {
    try {
      await asHost('lock', 'PATCH', { locked });
      setState((s) => ({ ...s, locked }));
      setStatus(locked ? 'Locked. Nobody new can join.' : 'Unlocked. Anyone with the code can join.');
      setTick((t) => t + 1);
    } catch { setStatus(`The room couldn’t be ${locked ? 'locked' : 'unlocked'}. Check your connection and try again.`); }
  };
  const rename = async (event) => {
    event.preventDefault();
    const name = event.target.elements.name.value.trim();
    try {
      await asHost('name', 'PATCH', { name });
      setState((s) => ({ ...s, name }));
      setStatus(name ? `This room is called ${name} now.` : 'The room has no name now.');
      setTick((t) => t + 1);
    } catch { setStatus('The name couldn’t be saved. Check your connection and try again.'); }
  };
  const close = async () => {
    try { await asHost('close', 'DELETE', { all: true }); store.forgetRoom(code); go('/'); }
    catch { setStatus('The room couldn’t be closed. Check your connection and try again.'); }
  };
  const kick = async (person) => {
    try {
      await asHost(person.id, 'DELETE', { id: person.id });
      setState((s) => ({ ...s, members: s.members.filter((m) => m.id !== person.id) }));
      setStatus(`${person.name} is out of the room.`);
      setTick((t) => t + 1);
    } catch { setStatus(`${person.name} couldn’t be removed. Check your connection and try again.`); }
  };
  const share = async () => {
    try {
      if (navigator.share && /android|iphone|ipad/i.test(navigator.userAgent)) await navigator.share({ title: state.name || 'How chronically online are we?', url: link });
      else { await navigator.clipboard.writeText(link); setStatus('Link copied.'); }
    } catch (error) { if (error.name !== 'AbortError') setStatus(link); }
  };

  return <div className="ref-site site-page ref-room">
    <Scenery clouds />
    <ReferenceNav>{compare && <><a href="#slides">Blend</a><a href="#awards">Yearbook</a><a href="#leaderboard">Leaderboard</a></>}</ReferenceNav>
    <main className="room-main">
      <div className="room-hero">
        <div>
          <h1>{together || state.error ? <>You’re <em>online</em><br />together.</> : alone ? <>So far, it’s<br />just <em>you</em>.</> : <>You’ve been<br /><em>invited</em>.<Hand id="invite" className="beside" /></>}</h1>
          <p>{together ? 'Pick a friend and play your blend. Then see who won what.' : alone ? 'Send the link to your friends, then refresh to see who’s joined.' : 'Add your screen time to see how you compare.'}</p>
          {compare && <p className="room-links"><a className="btn" href="#slides">Play a blend<Icon name="play" /></a><GroupPicture kind="group" label="Get the group collage" title="The whole group" room={whole} quiet /></p>}
          {together && !compare && <p className="room-links" aria-hidden="true"><i className="ghost" /><i className="ghost" /></p>}
        </div>
        <Window title="room.exe" className="room-window">
          {state.name && <h2 className="room-name">{state.name}</h2>}
          <p className="room-code"><span>Room code</span><b>{code}</b></p>
          {state.error && <p role="alert">{state.error}</p>}
          <ul className="room-roster" aria-label="In this room">{state.loading && [0, 1, 2].map((n) => <li key={n} aria-hidden="true"><i className="avatar ghost" /><b className="ghost" /><small>&nbsp;</small></li>)}{members.map((m, i) => <li key={m.id} style={{ '--i': i }}><Avatar name={avatarOf(m)} size={54} /><b>{m.name}</b>
            {(m.host || m.id === myId) && <small>{m.id !== myId ? 'Host' : m.host ? 'You, host' : 'You'}</small>}{!m.host && host && <button type="button" className="room-kick" aria-label={`Remove ${m.name}`} title={`Remove ${m.name}`} {...wait(m.id)} onClick={() => setAsking(m)}><Icon name="close" /></button>}</li>)}</ul>
          {(!state.error || state.retry) && <p className="room-links">{!state.error && <button className="btn" onClick={share}>Invite friends<Icon name="invite" /></button>}<button className="link" disabled={looking} aria-busy={looking} onClick={() => { setStatus(''); setTick((t) => t + 1); }}><Icon name="retry" />Refresh</button></p>}
          {!state.error && <><p className="room-fresh">{state.at ? <><Freshness key={state.at} at={state.at} locked={state.locked} /> {members.length} of {MAX_MEMBERS} places taken.</> : <span className="late" role="status">Loading the room<Dots /></span>}</p>
              <details><summary>Show a QR code</summary><QR text={link} label="Scan to join" /></details></>}
          {host && <fieldset className="room-host"><legend>Host controls</legend>
            <form key={state.name} onSubmit={rename}><label htmlFor="room-name">Room name</label><input id="room-name" name="name" type="text" defaultValue={state.name} maxLength={30} autoComplete="off" /><button type="submit" className="btn quiet" {...wait('name')}>Save<Icon name="keep" /></button></form>
            <button type="button" className="btn quiet" {...wait('lock')} onClick={() => lock(!state.locked)}>{state.locked ? 'Unlock the room' : 'Lock the room'}<Icon name="lock" /></button>
            <button type="button" className="btn quiet" {...wait('close')} onClick={() => setAsking('close')}>Close the room<Icon name="bin" /></button>
            <p>{members.length > 1 ? 'To remove someone, tap the ✕ on their picture. Lock the room to keep them out.' : 'Lock the room once everyone’s in, so nobody else can join.'}</p></fieldset>}
          <p className="room-status" role="status">{!state.error && status}</p>
        </Window>
      </div>

      {state.members && !mine && <Window title="join.exe" className="room-join">
        {twin ? <><Avatar name={avatarOf(twin)} size={110} /><div><h2>Is this you?</h2>
          <p><b>{twin.name}</b> is already in this room with almost the same numbers as yours.</p>
          <p className="room-links"><button className="btn" onClick={() => { store.setRoom(code, undefined, twin.id); store.setPending(null); setState((s) => ({ ...s })); }}>Yes, that’s me<Icon name="join" /></button><button className="btn quiet" onClick={() => setNotMe(true)}>No, that’s someone else<Icon name="next" /></button></p></div></>
          : state.locked ? <div><h2>This room is locked.</h2><p>The host isn’t letting anyone new in. Ask them to unlock it, then refresh.</p></div>
          : me && !store.seen() ? <><Avatar name={avatarOf(me)} size={110} /><div><h2>First, your wrap, <Who name={me.name} />.</h2><p>Then you can jump in.</p><PlayFirst /></div></>
          : me ? <><Avatar name={avatarOf(me)} size={110} /><div><h2>{myId ? 'You’re not in this room any more.' : <>Jump in, <Who name={me.name} />.</>}</h2>
          <p>The room will see your daily average ({fmt(me.dailySecs)}{yearDaily ? `, and ${fmt(yearDaily)} over the year` : ''}), your categories, and the app names you chose to show. <Link to="/me">Change what’s shown</Link></p>
          <ChangeFace onChange={() => setState((s) => ({ ...s }))} />
          <button className="btn" onClick={join} disabled={joining} aria-busy={joining}><Doing now={joining} word="Joining…">Join the room</Doing><Icon name="join" /></button></div></>
          : <div><h2>First, your numbers.</h2><p>Connect your phone, watch your own wrap, and you’ll land right back here.</p><Link className="btn" to={`/start?room=${code}`}>Make my wrap<Icon name="next" /></Link></div>}
      </Window>}

      {compare && <Together code={code} members={members} myId={myId} whole={whole} />}
      {mine && me && <div className="room-end"><h2>New numbers?</h2><p>{myKey ? 'Your card here is a snapshot. Connect your phone again or change your face whenever you like, then update it.' : 'Your card here is a snapshot. You can update it on the device you joined with.'}</p>
          {myKey && <ChangeFace />}
          <p className="room-links">{myKey && store.seen() && <button className="btn" onClick={join} disabled={joining} aria-busy={joining}><Doing now={joining} word="Updating…">Update my card</Doing><Icon name="retry" /></button>}<CreateRoom label="Start another room" className="link" /></p></div>}
    </main>
    <FooterNav />
    {asking && <ReferenceDialog title={asking === 'close' ? 'Close the room' : `Remove ${asking.name}`} className="ref-site ask-dialog" onClose={() => setAsking(null)}>
      {({ requestClose }) => <section className="win"><TitleBar onClose={requestClose}>room.exe</TitleBar><div className="win-body"><Avatar name={avatarOf(asking === 'close' ? mine : asking)} size={76} />
        {asking === 'close' ? <div><h2>Close this room?</h2><p>Everyone’s cards are deleted and the code stops working. This can’t be undone.</p></div>
          : <div><h2>Remove <Who name={asking.name} />?</h2><p>Their card leaves the room for everyone. {state.locked ? 'The room is locked, so they can’t come back until you unlock it.' : 'They can come back if they still have the code, unless you lock the room.'}</p></div>}
        <div className="ask-buttons"><button type="button" className="btn" onClick={() => { if (asking === 'close') close(); else kick(asking); requestClose(); }}>{asking === 'close' ? 'Close it' : 'Remove'}<Icon name={asking === 'close' ? 'bin' : 'close'} /></button><button type="button" className="btn quiet" onClick={requestClose}>Cancel<Icon name="back" /></button></div></div></section>}
    </ReferenceDialog>}
  </div>;
}

function Together({ code, members, myId, whole }) {
  // Closest match first.
  const others = useMemo(() => group(members).pairs.filter(({ a, b }) => a.id === myId || b.id === myId).map(({ a, b }) => (a.id === myId ? b : a)), [members, myId]);
  const [pick, setPick] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [front, setFront] = useState(null);
  const me = members.find((m) => m.id === myId), friend = others.find((m) => m.id === pick) ?? others[0];
  const cards = useMemo(() => duoDeck(me, friend).map((card) => ({ ...card, Scene: roomScenes[card.id] })), [me, friend]);
  useWarmDeck(cards); // Before anybody presses play.
  const { awards, board } = whole, book = useMemo(() => pagesOf(whole.everyone, 8), [whole]);
  const [turned, setTurned] = useState(null), page = Math.min(turned ?? 0, book.length - 1), paper = useRef(null);
  // The next page starts at its top, wherever the last one was left.
  const turn = (to) => { setTurned(to); if (paper.current.getBoundingClientRect().top < 0) paper.current.scrollIntoView(); };
  const pager = <Pager page={page} count={book.length} onTurn={turn} label="Yearbook pages" />;
  const inView = useReveal();
  // Face down until it has been played once.
  const blend = `${code}:${friend.id}`, played = store.blends().includes(blend);
  const at = Math.min(front ?? Math.floor(cards.length / 2), cards.length - 1);
  // The deck follows a finger sideways and settles on the nearest card. A drag isn't a tap.
  const deck = useRef(null), drag = useRef(null);
  const pull = (x) => { const card = deck.current.offsetWidth * .78; return Math.max(at - cards.length + .7, Math.min(at + .3, (x - drag.current.x) / card)); };
  const grab = (event) => { drag.current = { x: event.clientX, moved: false }; };
  const move = (event) => {
    if (!drag.current || !event.buttons) return;
    if (!drag.current.moved && Math.abs(event.clientX - drag.current.x) < 8) return;
    if (!drag.current.moved) { drag.current.moved = true; deck.current.setPointerCapture(event.pointerId); }
    deck.current.style.setProperty('--drag', pull(event.clientX));
  };
  const drop = (event) => {
    if (!drag.current?.moved) return;
    const far = pull(event.clientX);
    deck.current.style.removeProperty('--drag');
    if (event.type === 'pointerup') setFront(Math.max(0, Math.min(cards.length - 1, at - (Math.abs(far) > .18 ? Math.sign(far) * Math.max(1, Math.round(Math.abs(far))) : 0))));
  };
  const tap = (i) => { if (drag.current?.moved) return; if (i === at) setPlaying(true); else setFront(i); };
  const toAwards = () => { store.setBlend(blend); setPlaying(false); document.getElementById('awards').scrollIntoView(); };
  return <>
    <section id="slides" className="room-slides" aria-label="Your blend">
      <fieldset className="blend-pick"><legend>{others.length > 1 ? 'Blend me with' : `You and ${friend.name}`}</legend>
        {others.length > 1 && <div>{others.map((m) => <button key={m.id} type="button" aria-pressed={m === friend} onClick={() => { setPick(m.id); setFront(null); }}><Avatar name={avatarOf(m)} size={58} /><span>{m.name}</span></button>)}</div>}</fieldset>
      <div className="blend-deck" ref={deck} onPointerDown={grab} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>{cards.map((card, i) => { const step = i - at, far = Math.abs(step); return <button key={card.id} type="button" className="blend-card" style={{ '--step': step, '--far': far }}
        tabIndex={far < 3 ? undefined : -1} aria-hidden={far > 2} aria-label={played ? card.label : `Card ${i + 1}, face down`} onClick={() => tap(i)}>{played ? <ReferenceArt card={card} /> : <CardBack n={i} />}</button>; })}</div>
      <Pager page={at} count={cards.length} onTurn={setFront} word="Card" label="Cards in your blend" />
      <button type="button" className="btn big" onClick={() => setPlaying(true)}>{played ? 'Play it again' : 'Play our blend'}<Icon name={played ? 'retry' : 'play'} /></button>
    </section>
    {playing && <ReferenceStory key={friend.id} title={`Your blend with ${friend.name}`} cards={cards} again={played} name={`chronic-${me.name}-${friend.name}`} onClose={() => setPlaying(false)} onEnd={toAwards}
      exit={<button type="button" className="btn" onClick={toAwards}>On to the yearbook<Icon name="trophy" /></button>} />}

    <section id="awards" className="room-awards" ref={inView}>
      <h2>And the awards<br />go to…<Hand id="awards" className="beside" /></h2>
      {awards.length > 0 && <ul className="prizes">{awards.map((award, i) => <Prize key={award.id} {...award} i={i} />)}</ul>}
      {awards.some((award) => award.of) && <p className="yb-note">iPhones don’t share unlocks, notifications or hours, so those awards are between the Android phones.</p>}
      <BoardTop name={whole.name} />
      <div className="yearbook" ref={paper}>{pager}
        <ul key={page} className={turned == null ? undefined : 'is-turned'}>{book[page].map((m, i) => <li key={m.id} style={{ '--i': i }}><Polaroid {...m} i={i} /></li>)}</ul>{pager}</div>
      <p className="yb-share"><GroupPicture kind="yearbook" label="Share the yearbook" title="The yearbook" room={whole} /></p>
    </section>

    <section id="leaderboard" className="room-board" ref={inView}>
      <h2>Most chronically<br /><em>online</em>.<Hand id="board" className="beside" /></h2>
      <Window title="leaderboard.exe"><ol>{board.map((m, i) => <li key={m.id} className={m.id === myId ? 'is-me' : ''} style={{ '--i': i, '--w': m.width }}>
        <span className="board-place">{i + 1}</span><Avatar name={m.avatar} size={i ? 58 : 86} />
        <div><b>{m.name}</b>{m.app && <small>Mostly {m.app}</small>}<i />{m.year && <small className="board-year">Year: ≈ {m.year} a day</small>}</div><strong>{m.time}</strong>
      </li>)}</ol>
      <p>Ranked by average screen time per day over the last week.</p></Window>
    </section>
  </>;
}

function useReveal() {
  const [observer] = useState(() => new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('is-in'); observer.unobserve(entry.target); }
  }), { rootMargin: '0px 0px -12% 0px' }));
  useEffect(() => () => observer.disconnect(), [observer]);
  return (node) => { if (node && !node.classList.contains('is-in')) observer.observe(node); };
}
