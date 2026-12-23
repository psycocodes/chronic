import { useMemo, useState } from 'react';
import { Avatar, CardBack, Hand, Link, go, store } from './ui.jsx';
import { reference } from './reference-art.jsx';
import { Scenery } from './scenery.jsx';
import { avatarOf } from './lib/avatars.js';
import { demoRoom } from './lib/demo.js';
import { ROOM_RE } from './lib/sanitize.js';

const teasers = ['How many days?', 'Which app won?', 'When do you peak?', 'Who ate your data?', 'How many unlocks?', 'What’s your oldest app?', 'How needy is it?', 'What type are you?'];

export function ReferenceNav({ children }) {
  const myWrap = store.me();
  return <header className="ref-nav">
    <Link to="/" className="ref-brand" aria-label="Chronic home">Chronic<span aria-hidden="true">✳</span></Link>
    <nav aria-label="Main navigation">{children}{myWrap && <Link to="/me">{myWrap.name === 'you' ? 'My wrap' : myWrap.name}</Link>}</nav>
  </header>;
}

export function ReferenceHome() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const friends = useMemo(demoRoom, []);
  const myWrap = store.me();
  const join = (event) => {
    event.preventDefault();
    const value = code.trim().toUpperCase();
    if (!ROOM_RE.test(value)) { setError('Enter the six characters from your invite.'); return; }
    go('/r/' + value);
  };
  return <div className="ref-site home">
    <div className="hero">
      <img className="hero-wall" src={reference('carton-wall.jpeg')} alt="" />
      <Scenery clouds />
      <ReferenceNav><a href="#room">Join a room</a></ReferenceNav>
      <main className="hero-body">
        <h1 aria-label="How chronically online are you?"><span aria-hidden="true">{['How', 'chronically'].map((word, i) => <i key={word} style={{ '--i': i }}>{word} </i>)}<br /><i style={{ '--i': 2 }}><em>online</em> </i><i style={{ '--i': 3 }}>are </i><i style={{ '--i': 4 }}>you?</i></span></h1>
        <p>Your phone kept count. See it as a wrap, then find out which friend is worse.</p>
        <div className="hero-actions"><Link to={myWrap ? '/wrap' : '/start'} className="btn big">{myWrap ? 'Play my wrap' : 'Make my wrap'}</Link><Hand id="home" className="beside" /></div>
        <Link to={myWrap ? '/wrap' : '/start'} className="hero-folder" aria-label="Open your folder">
          {[-2, -1, 0, 1, 2].map((n) => <CardBack key={n} n={n + 2} className="hero-card" style={{ '--n': n }} />)}
          <img className="hero-folder-front" src={reference('folder-closed.png')} alt="" />
          <span>Yours is in here</span>
        </Link>
      </main>
    </div>

    <section className="reel" aria-label="What’s inside">
      <h2>Sixteen cards.<br />No spoilers.</h2>
      <div className="reel-window"><div className="reel-track">{[...teasers, ...teasers].map((question, i) => <CardBack key={i} n={i % teasers.length}>{question}</CardBack>)}</div></div>
    </section>

    <section className="how" aria-labelledby="how-heading">
      <h2 id="how-heading">Three steps,<br />about two minutes.</h2>
      <ol>
        <li><Avatar name="hero" size={128} /><h3>Say who you are</h3><p>A name and a face. No account, no email.</p></li>
        <li><span className="how-phones"><img src={reference('android-phone.png')} alt="" /><img src={reference('iphone.webp')} alt="" /></span><h3>Connect your phone</h3><p>A tiny app on Android, a Shortcut on iPhone.</p></li>
        <li><img className="how-folder" src={reference('open-wrap-fish.png')} alt="" /><h3>Press play</h3><p>Your hours, apps and habits, one scene at a time.</p></li>
      </ol>
      <Link to="/start" className="btn big">Make my wrap</Link>
    </section>

    <section id="room" className="home-room" aria-labelledby="room-heading">
      <div><h2 id="room-heading">Then make it<br />a <em>group</em> problem.</h2>
        <p>Start a room and send the link. You’ll get five slides together, awards, and a leaderboard. Android and iPhone play on the same terms.</p>
        <p className="home-friends">{friends.map((m, i) => <span key={m.id} style={{ '--i': i }}><Avatar name={avatarOf(m)} size={62} /></span>)}</p>
        <Link to="/r/DEMO22" className="btn alt">Look around a demo room</Link>
        <form onSubmit={join} className="home-code">
          <label className="field">Got a room code?<input type="text" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={6} placeholder="ABC234" value={code} required onChange={(e) => { setCode(e.target.value); setError(''); }} /></label>
          <button type="submit" className="btn quiet">Join</button>
          {error && <p role="alert" className="form-error">{error}</p>}
        </form></div>
      <Link to="/r/DEMO22" className="home-fan" aria-label="Look around a demo room">{[-2, -1, 0, 1, 2].map((n) => <CardBack key={n} n={n + 3} style={{ '--n': n }} />)}</Link>
    </section>

    <section id="privacy" className="home-privacy"><h2>What leaves your phone?</h2>
      <p>Your numbers travel from your phone to this browser and stay here. If you join a room, it gets a summary: your daily average, categories, and only the app names you allow.</p></section>

    <footer className="ref-footer"><div>
      <Link to="/" className="ref-brand">Chronic<span aria-hidden="true">✳</span></Link>
      <nav aria-label="Footer"><Link to="/start">Make my wrap</Link><a href="#room">Rooms</a><a href="#privacy">Privacy</a></nav>
    </div></footer>
  </div>;
}
