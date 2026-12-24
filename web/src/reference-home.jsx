import { Fragment, useEffect, useRef } from 'react';
import { APK, Avatar, Hand, Icon, Link, store } from './ui.jsx';
import { avatarOf } from './lib/avatars.js';
import { sound, useSound } from './sound.js';
import { reference } from './reference-art.jsx';
import { Scenery } from './scenery.jsx';
import { Pal } from './pal.jsx';
import { LensBubble } from './lens.jsx';

const makers = [
  { name: 'oyasumisneha', twitter: 'oyasumisneha' },
  { name: 'psycocodes', twitter: 'mohikshitghorai' },
];

export function ReferenceNav({ children }) {
  const me = store.me();
  const soundOn = useSound();
  return <header className="ref-nav">
    <Link to="/" className="ref-brand" aria-label="Chronic home">Chronic<span aria-hidden="true">✳</span></Link>
    <nav aria-label="Main navigation">{children}{me && <Link to="/me" className="nav-me"><Avatar name={avatarOf(me)} size={38} /><span>{me.name === 'you' ? 'My wrap' : me.name}</span></Link>}
      <button type="button" className="nav-sound" aria-label="Sound" aria-pressed={soundOn} title={soundOn ? 'Mute' : 'Turn sound on'} onClick={() => sound.set(!soundOn)}><Icon name={soundOn ? 'sound' : 'mute'} /></button></nav>
  </header>;
}

export const FooterNav = () => <nav className="footer-nav" aria-label="Footer"><Link to="/start">Make my wrap</Link><Link to="/room">Rooms</Link><Link to="/privacy">Privacy</Link>
  <a href={APK.app} download><Icon name="download" />Android app</a>
  <a href="https://github.com/psycocodes/chronic"><Icon name="github" />Repository</a></nav>;

export function ReferenceHome() {
  const myWrap = store.me();
  const scene = useRef(null);
  useEffect(() => {
    // The room only moves while someone can see them: browsers keep redrawing a moving picture that is off the screen.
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
        <h1 aria-label="How chronically online are you?"><span aria-hidden="true">{['How', 'chronically'].map((word, i) => <i key={word} style={{ '--i': i }}>{word} </i>)}<br /><i style={{ '--i': 2 }}><em>online</em> </i><i style={{ '--i': 3 }}>are </i><i style={{ '--i': 4 }}>you?</i></span><Hand id="home" className="beside" /></h1>
        <div className="hero-go"><Link to={myWrap ? '/wrap' : '/start'} className="btn big"><span>{myWrap ? 'Play my wrap' : 'Make my wrap'}</span><Icon name={myWrap ? 'play' : 'next'} /></Link>
          <Link to="/room" className="btn big alt"><span>{Object.keys(store.rooms()).length ? 'My rooms' : 'Join a room'}</span><Icon name="join" /></Link></div>
      </main>
    </div>

    <section className="how" aria-labelledby="how-heading">
      <i className="how-burrows" aria-hidden="true" /><i className="how-eyes" aria-hidden="true" /><i className="how-turf" aria-hidden="true" />
      <h2 id="how-heading">Your phone knows.<br /><em>Make it talk.</em></h2>
      <ol>
        <li><Avatar name={myWrap ? avatarOf(myWrap) : 'lollipop-dog'} size={128} /><h3>Say who you are</h3><p>A name and a face. No account, no email.</p></li>
        <li><span className="how-phones"><img src={reference('android-phone.png')} alt="" /><img src={reference('iphone.webp')} alt="" /></span><h3>Connect your phone</h3><p>A tiny app on Android, a Shortcut on iPhone.</p></li>
        <li><img className="how-folder" src={reference('open-wrap-fish.png')} alt="" /><h3>Press play</h3><p>Your hours, apps and habits, one scene at a time.</p></li>
      </ol>
    </section>

    <footer className="home-footer">
      <div className="footer-scene" ref={scene}>
        <div className="den-tank" aria-hidden="true">{[14, 2, 12].map((n, i) => <img key={n} src={`/assets/fish/${n}.webp`} alt="" loading="lazy" style={{ '--i': i }} />)}</div><i className="den-fire" aria-hidden="true" />
        <div className="footer-pals"><Pal id="hachiware" name="Hachiware" /><Pal id="usagi" name="Usagi" /></div></div>
      <p>Made with love from</p>
      <div className="footer-makers">{makers.map(({ name, twitter }, i) => <Fragment key={name}>{i > 0 && <span>and</span>}<div>
        <b>@{name}</b>
        <a href={`https://github.com/${name}`} aria-label={`${name} on GitHub`}><Icon name="github" />{name}</a>
        <a href={`https://x.com/${twitter}`} aria-label={`${twitter} on Twitter`}><Icon name="twitter" />{twitter}</a>
      </div></Fragment>)}</div>
      <FooterNav />
    </footer>
  </div><LensBubble /></>;
}
