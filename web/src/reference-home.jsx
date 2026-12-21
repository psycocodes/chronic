import { useMemo, useState } from 'react';
import { Link, go, store } from './ui.jsx';
import { reference } from './reference-art.jsx';
import { DeckPlayer, ReferenceStory } from './reference-player.jsx';
import { referenceDeck } from './lib/reference-deck.js';
import { DEMO_ANDROID, DEMO_IOS_TEXT } from './lib/demo.js';
import { PHONE_PRESETS, PHONE_PRESET_META } from './lib/phone-presets.js';
import { normalize, parseIosText, redact } from './lib/payload.js';
import { ROOM_RE } from './lib/sanitize.js';

export function ReferenceNav({ children }) {
  return <header className="ref-nav">
    <Link to="/" className="ref-brand" aria-label="Chronic home">Chronic<span aria-hidden="true">✳</span></Link>
    <nav aria-label="Main navigation">{children}</nav>
  </header>;
}

const setup = [
  { type: 'Digital Wellbeing', name: 'Android', summary: 'Start with your Digital Wellbeing report.', art: 'android-phone.png', path: '/connect/android', detail: 'Use the Chronic bridge to import your recorded usage.' },
  { type: 'Screen Time', name: 'iPhone', summary: 'Use the Screen Time summary in Settings.', art: 'iphone.webp', path: '/connect/ios', detail: 'Use an iPhone Shortcut to import your screen time.' },
  { type: 'Manual entry', name: 'Type it in', summary: 'Enter your screen time. No upload needed.', art: 'keyboard.png', path: '/connect/manual', detail: 'Use a daily average or a total for a period of your choice.' },
];

export function ReferenceHome({ children }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const cards = useMemo(() => referenceDeck(redact(fixtures.reference)), []);
  const join = (event) => {
    event.preventDefault();
    const value = code.trim().toUpperCase();
    if (!ROOM_RE.test(value)) { setError('Enter the six-character code from your invite.'); return; }
    go('/r/' + value);
  };
  const myWrap = store.me();
  return <div className="ref-site">
    <div className="ref-splash">
      <img className="ref-wall" src={reference('carton-wall.jpeg')} alt="" />
      <ReferenceNav><a href="#setup">make your wrap</a><a href="#room">join a room</a></ReferenceNav>
      <img className="ref-bubbles" src={reference('chat-bubbles.webp')} alt="" />
      <main className="ref-splash-body">
        <div className="ref-splash-copy">
          <p className="ref-kicker">★ THE SCREEN-TIME RECAP ★</p>
          <h1>How chronically<br /><em>online</em> are you?</h1>
          <button type="button" className="ref-open-wrap" onClick={() => setOpen(true)}><img src={reference('open-wrap-fish.png')} alt="" /> <span>Open the Wrap ↗</span></button>
          <a className="ref-setup-jump" href="#setup">Choose your setup ↓</a>
          {myWrap && <Link className="ref-setup-jump" to="/wrap">Open my wrap ↗</Link>}
        </div>
      </main>
    </div>
    <section className="ref-about" aria-labelledby="ref-about-heading">
      <h2 id="ref-about-heading">From stats to story</h2>
      <p>Turn your screen time into a little story about where your hours went.</p>
      <div className="ref-home-steps">
        <a href="#setup"><img src={reference('setup-connect.png')} alt="" /><span><b>connect your phone</b><small>Android, iPhone, or manual entry.</small></span></a>
        <button type="button" onClick={() => setOpen(true)}><img src={reference('setup-watch.png')} alt="" /><span><b>watch your wrap</b><small>See what a finished wrap looks like.</small></span></button>
      </div>
    </section>
    <section id="setup" className="ref-home-inner" aria-labelledby="ref-setup-heading">
      <h2 id="ref-setup-heading">choose your setup</h2><p>Use your phone’s screen-time report or type in your numbers.</p>
      <div className="ref-setup-links">
        {setup.map(({ type, name, summary, art, path, detail }) => <details key={name}>
          <summary><span><small>{type}</small><strong>{name} ↗</strong><span>{summary}</span></span><img src={reference(art)} alt="" /></summary>
          <p>{detail}</p><Link to={path}>{name === 'Type it in' ? 'Open manual entry' : `Connect ${name}`} ↗</Link>
        </details>)}
      </div>
      <section id="room" className="ref-room-entry" aria-labelledby="ref-room-heading">
        <img src={reference('room-mark.svg')} className="ref-room-mark" alt="" />
        <h2 id="ref-room-heading">got a room code?</h2>
        <p>Join a friend’s room and see where your screen time lines up.</p>
        <form onSubmit={join} className="ref-room-form">
          <label htmlFor="ref-room-code">Room code</label>
          <div><input id="ref-room-code" type="text" autoComplete="off" autoCapitalize="characters" maxLength={6} placeholder="ABC234" value={code} required
            onChange={(e) => { setCode(e.target.value); setError(''); }} /><button type="submit">Join room ↗</button></div>
          {error && <p role="alert">{error}</p>}
        </form>
        <Link to="/r/DEMO22">Open the preview room ↗</Link>
      </section>
      <section id="privacy" className="ref-privacy"><h2>what leaves your phone?</h2>
        <p>Your usage stays in this browser. Joining a room shares a summary with the app names and privacy choices you approve.</p>
      </section>
    </section>
    <footer className="ref-footer"><div>
      <Link to="/" className="ref-brand">Chronic<span aria-hidden="true">✳</span></Link>
      <nav aria-label="Footer"><a href="#setup">Setup</a><a href="#room">Rooms</a><a href="#privacy">Privacy</a><Link to="/debug">Design preview</Link></nav>
    </div></footer>
    {open && <ReferenceStory name="chronic-preview" cards={cards} onClose={() => setOpen(false)} exit={<a href="#setup" onClick={() => setOpen(false)}>Make your wrap ↗</a>} />}
    {children}
  </div>;
}

const previewApps = [
  ['X', 1240], ['WhatsApp', 980], ['Firefox', 610], ['T3 Code', 482], ['Hinge', 264],
  ['YouTube', 186], ['Instagram', 141], ['Spotify', 105], ['Discord', 68], ['Pinterest', 43],
];
const referenceProfile = {
  ...normalize({
    src: 'demo', days: 10, peakDate: '2026-10-27',
    apps: [{ n: 'WhatsApp', s: 43000 }, { n: 'X', s: 22000 }, { n: 'YouTube', s: 19000 }, { n: 'App', s: 12000 }, { n: 'Docs', s: 4000 }],
    hourly: [5, 27, 6, 1, 0, 1, 2, 8, 9, 8, 8, 8, 7, 2, 8, 6, 13, 11, 9, 11, 13, 10, 8, 17].map((x) => x * 900),
    unlocks: 670, checks: 400, shares: 52, mobileMB: 1022000, wifiMB: 2048,
    downloadMB: 4000000, uploadMB: 100000,
    topDataApp: { name: 'Snapchat', mb: 400000 }, oldestApp: { name: 'WhatsApp', date: '2021-05-18' },
    year: { from: '2025-12-09', to: '2026-12-08', days: 365, s: 2489 * 3600, unlocks: { n: 36605, days: 546 },
      top: previewApps.map(([n, hours]) => ({ n, s: hours * 3600 })) },
  }, 'Reference preview'),
  // These fixture values illustrate two distinct windows in the photographed recap.
  notifs: 10, notifsTotal: 2260,
};

const fixtures = {
  reference: referenceProfile,
  nothing_a069: normalize(PHONE_PRESETS.nothing_a069, 'Your Nothing A069'),
  nothing_a069p: normalize(PHONE_PRESETS.nothing_a069p, "Friend's Nothing A069P"),
  iqoo_i2302: normalize(PHONE_PRESETS.iqoo_i2302, 'iQOO I2302'),
  redmi_2602: normalize(PHONE_PRESETS.redmi_2602, 'Redmi 2602BRNA4I'),
  android: normalize(DEMO_ANDROID, 'Android preview'),
  ios: normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'iPhone preview'),
  manual: normalize({ src: 'manual', days: 7, totalSecs: 21 * 3600, apps: [] }, 'Manual preview'),
  night: normalize({ src: 'demo', days: 7, daily: Array(7).fill(21000), apps: [], hourly: [3600, 9000, 3900, 3600, 3600, ...Array(19).fill(2500)] }, 'Night owl preview'),
};

export function Debug() {
  const preset = new URLSearchParams(location.search).get('profile');
  const [profile, setProfile] = useState(Object.hasOwn(fixtures, preset) ? preset : 'reference');
  const cards = useMemo(() => referenceDeck(redact(fixtures[profile])), [profile]);
  const note = PHONE_PRESET_META[profile]?.note;
  return <div className="ref-site ref-debug">
    <ReferenceNav><Link to="/r/DEMO22">Preview room</Link><Link to="/">Home</Link></ReferenceNav>
    <main className="ref-debug-main">
      <h1>Design preview</h1>
      <label className="ref-slide-picker">Fixture profile <select value={profile} onChange={(e) => setProfile(e.target.value)}>
        <optgroup label="Recorded phone presets">
          {Object.entries(PHONE_PRESET_META).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
        </optgroup>
        <optgroup label="Demo profiles">
          <option value="reference">Full reference · 15 slides</option><option value="android">Android bridge</option><option value="ios">iPhone Shortcut</option>
          <option value="manual">Manual totals</option><option value="night">Night Owl</option>
        </optgroup>
      </select></label>
      {note && <p className="ref-debug-note">{note}</p>}
      <DeckPlayer key={profile} cards={cards} name={`chronic-${profile}`} debug />
    </main>
  </div>;
}
