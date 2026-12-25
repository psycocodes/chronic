import { Fragment, useEffect, useRef, useState } from 'react';
import { APK, Avatar, Hand, Icon, Link, store } from './ui.jsx';
import { avatarOf } from './lib/avatars.js';
import { sound, useSound } from './sound.js';
import { BendButton } from './crt.jsx';
import { reference } from './reference-art.jsx';
import { Scenery } from './scenery.jsx';
import { Den } from './den.jsx';
import { LensBubble } from './lens.jsx';

const makers = [
  { name: 'oyasumisneha', label: 'Sneha', twitter: 'oyasumisneha', coffee: 'oyasumisneha' },
  { name: 'psycocodes', label: 'Mohikshit', twitter: 'mohikshitghorai', coffee: 'mohikshit' },
];
const coffeeLinks = [
  { label: 'Mohikshit', handle: '/mohikshit', url: 'https://buymeacoffee.com/mohikshit' },
  { label: 'Sneha', handle: '/oyasumisneha', url: 'https://buymeacoffee.com/oyasumisneha' },
];

let coffeeSeen = false;
const lit = (offset, backgroundColor, glow) => ({ offset, backgroundColor, boxShadow: `2px 2px 0 #251b4b, 0 0 ${glow}` });
const LAMP = [{}, lit(.3, '#ffd34d', '26px 7px #ffb92eb3'), lit(.5, '#ffe48c', '16px 4px #ffb92e80'), lit(.7, '#ffd34d', '26px 7px #ffb92eb3'), {}];

function CoffeeMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const sign = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  // A soft reminder: now and then the button lights up like a lamp, until somebody has opened it.
  useEffect(() => {
    if (open) coffeeSeen = true;
    if (coffeeSeen || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer = setTimeout(function glow() {
      sign.current.animate(LAMP, { duration: 4200, easing: 'ease-in-out' });
      timer = setTimeout(glow, 45000);
    }, 12000);
    return () => clearTimeout(timer);
  }, [open]);
  return <div className="nav-coffee" ref={box}>
    <button type="button" ref={sign} className="nav-coffee-btn" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((v) => !v)}>
      <Icon name="coffee" /><span>Buy us a coffee</span>
    </button>
    {open && <div className="coffee-menu" role="menu" aria-label="Buy us a coffee">
      {coffeeLinks.map(({ label, handle, url }) => (
        <a key={handle} role="menuitem" href={url} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
          <Icon name="coffee" /><span><b>{label}</b><small>{handle}</small></span>
        </a>
      ))}
    </div>}
  </div>;
}

export function ReferenceNav({ children }) {
  const me = store.me();
  const soundOn = useSound();
  return <header className="ref-nav">
    <Link to="/" className="ref-brand" aria-label="Chronic home">Chronic<span aria-hidden="true">✳</span></Link>
    <nav aria-label="Main navigation">{children}<CoffeeMenu />
      <button type="button" className="nav-sound" aria-label="Sound" aria-pressed={soundOn} title={soundOn ? 'Mute' : 'Turn sound on'} onClick={() => sound.set(!soundOn)}><Icon name={soundOn ? 'sound' : 'mute'} /></button><BendButton />
      {me && <Link to="/me" className="nav-me"><span>{me.name === 'you' ? 'My wrap' : me.name}</span><Avatar name={avatarOf(me)} size={38} /></Link>}</nav>
  </header>;
}

export const FooterNav = () => <nav className="footer-nav" aria-label="Footer"><Link to="/start">Make my wrap</Link><Link to="/room">Rooms</Link><Link to="/privacy">Privacy</Link>
  <a href={APK.app} download><Icon name="download" />Android app</a>
  <a href="https://github.com/psycocodes/chronic"><Icon name="github" />Repository</a></nav>;

export function ReferenceHome() {
  const myWrap = store.me(), seen = store.seen();
  return <><div className="ref-site home">
    <div className="hero">
      <img className="hero-wall" src={reference('carton-wall.jpeg')} alt="" onLoad={(event) => { event.currentTarget.classList.add('is-in'); new Image().src = '/assets/room/avatars-sheet.webp'; /* the faces on the next page */ }} />
      <Scenery clouds />
      <ReferenceNav />
      <main className="hero-body">
        <h1 aria-label="How chronically online are you?"><span aria-hidden="true">{['How', 'chronically'].map((word, i) => <i key={word} style={{ '--i': i }}>{word} </i>)}<br /><i style={{ '--i': 2 }}><em>online</em> </i><i style={{ '--i': 3 }}>are </i><i style={{ '--i': 4 }}>you?</i></span><Hand id="home" className="beside" /></h1>
        <div className="hero-go"><Link to={!myWrap ? '/start' : seen ? '/me' : '/wrap'} className="btn big"><span>{!myWrap ? 'Make my wrap' : seen ? 'My wrap' : 'Play my wrap'}</span><Icon name={myWrap && !seen ? 'play' : 'next'} /></Link>
          <Link to="/room" className="btn big alt"><span>{Object.keys(store.rooms()).length ? 'My rooms' : 'Join a room'}</span><Icon name="join" /></Link></div>
      </main>
    </div>

    <section className="how" aria-labelledby="how-heading">
      <i className="how-burrows" aria-hidden="true" /><i className="how-eyes" aria-hidden="true" /><i className="how-turf" aria-hidden="true" />
      <h2 id="how-heading">Your phone knows.<br /><em>Make it talk.</em></h2>
      <ol>
        <li><Avatar name={myWrap ? avatarOf(myWrap) : 'lollipop-dog'} size={128} /><h3>Say who you are</h3><p>A name and a face. No account, no email.</p></li>
        <li><span className="how-phones"><img src={reference('android-phone.webp')} alt="" /><img src={reference('iphone.webp')} alt="" /></span><h3>Connect your phone</h3><p>A tiny app on Android, a Shortcut on iPhone.</p></li>
        <li><img className="how-folder" src={reference('open-wrap-fish.png')} alt="" /><h3>Press play</h3><p>Your hours, apps and habits, one scene at a time.</p></li>
      </ol>
    </section>

    <footer className="home-footer">
      <Den />
      <div className="home-credits"><p>Made with love from</p>
      <div className="footer-makers">{makers.map(({ name, label, twitter, coffee }, i) => <Fragment key={name}>{i > 0 && <span>and</span>}<div>
        <b>@{name}</b>
        <span><a href={`https://github.com/${name}`} title={`${name} on GitHub`} aria-label={`${name} on GitHub`}><Icon name="github" /></a>
        <a href={`https://x.com/${twitter}`} title={`${twitter} on Twitter`} aria-label={`${twitter} on Twitter`}><Icon name="twitter" /></a>
        <a href={`https://buymeacoffee.com/${coffee}`} target="_blank" rel="noopener noreferrer" title={`Buy ${label} a coffee`} aria-label={`Buy ${label} a coffee`}><Icon name="coffee" /></a></span>
      </div></Fragment>)}</div>
      <FooterNav /></div>
    </footer>
  </div><LensBubble /></>;
}
