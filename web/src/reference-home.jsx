import { Fragment, useEffect, useRef } from 'react';
import { Avatar, Hand, Icon, Link, store } from './ui.jsx';
import { reference } from './reference-art.jsx';
import { Scenery } from './scenery.jsx';
import { Pal } from './pal.jsx';
import { LensBubble } from './lens.jsx';

const makers = [
  { name: 'oyasumisneha', twitter: 'oyasumisneha' },
  { name: 'psycocodes', twitter: 'mohikshitghorai' },
];

// The project's own repo is private, so this goes to the profile until it's opened up.
const GITHUB = 'https://github.com/psycocodes';

export function ReferenceNav({ children }) {
  const myWrap = store.me();
  return <header className="ref-nav">
    <Link to="/" className="ref-brand" aria-label="Chronic home">Chronic<span aria-hidden="true">✳</span></Link>
    <nav aria-label="Main navigation">{children}{myWrap && <Link to="/me">{myWrap.name === 'you' ? 'My wrap' : myWrap.name}</Link>}
      <Link to="/privacy" className="btn quiet" aria-label="Privacy"><b>Privacy</b><Icon name="lock" /></Link><a href={GITHUB} className="btn quiet" aria-label="GitHub"><b>GitHub</b><Icon name="github" /></a></nav>
  </header>;
}

export function ReferenceHome() {
  const myWrap = store.me();
  const scene = useRef(null);
  useEffect(() => {
    // The petals only fall while someone can see them: browsers keep redrawing a moving picture that is off the screen.
    const watcher = new IntersectionObserver(([entry]) => entry.target.classList.toggle('is-seen', entry.isIntersecting));
    watcher.observe(scene.current);
    return () => watcher.disconnect();
  }, []);
  return <><div className="ref-site home">
    <div className="hero">
      <img className="hero-wall" src={reference('carton-wall.jpeg')} alt="" />
      <Scenery clouds />
      <ReferenceNav />
      <main className="hero-body">
        <h1 aria-label="How chronically online are you?"><span aria-hidden="true">{['How', 'chronically'].map((word, i) => <i key={word} style={{ '--i': i }}>{word} </i>)}<br /><i style={{ '--i': 2 }}><em>online</em> </i><i style={{ '--i': 3 }}>are </i><i style={{ '--i': 4 }}>you?</i></span></h1>
        <p>Your phone kept count. See it as a wrap, then find out which friend is worse.</p>
        <div className="hero-actions"><Link to={myWrap ? '/wrap' : '/start'} className="btn big">{myWrap ? 'Play my wrap' : 'Make my wrap'}<Icon name={myWrap ? 'play' : 'next'} /></Link><Link to="/room" className="btn big alt">Join a room<Icon name="join" /></Link><Hand id="home" className="beside" /></div>
      </main>
    </div>

    <section className="how" aria-labelledby="how-heading">
      <h2 id="how-heading">Your phone knows.<br /><em>Make it talk.</em></h2>
      <ol>
        <li><Avatar name="hero" size={128} /><h3>Say who you are</h3><p>A name and a face. No account, no email.</p></li>
        <li><span className="how-phones"><img src={reference('android-phone.png')} alt="" /><img src={reference('iphone.webp')} alt="" /></span><h3>Connect your phone</h3><p>A tiny app on Android, a Shortcut on iPhone.</p></li>
        <li><img className="how-folder" src={reference('open-wrap-fish.png')} alt="" /><h3>Press play</h3><p>Your hours, apps and habits, one scene at a time.</p></li>
      </ol>
      <Link to="/start" className="btn big">Make my wrap<Icon name="next" /></Link>
    </section>

    <footer className="home-footer">
      <div className="footer-scene" ref={scene}>
        <div className="footer-pals"><Pal id="hachiware" name="Hachiware" /><Pal id="usagi" name="Usagi" /></div></div>
      <p>Made with love from</p>
      <div className="footer-makers">{makers.map(({ name, twitter }, i) => <Fragment key={name}>{i > 0 && <span>and</span>}<div>
        <b>@{name}</b>
        <a href={`https://github.com/${name}`} aria-label={`${name} on GitHub`}><Icon name="github" />{name}</a>
        <a href={`https://x.com/${twitter}`} aria-label={`${twitter} on Twitter`}><Icon name="twitter" />{twitter}</a>
      </div></Fragment>)}</div>
      <nav aria-label="Footer"><Link to="/start">Make my wrap</Link><Link to="/room">Rooms</Link><Link to="/privacy">Privacy</Link></nav>
    </footer>
  </div><LensBubble /></>;
}
