import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, QR, go, usePath, store, Avatar, Hand, Icon, TitleBar, APK, androidConnect, iosRun, platform, SHORTCUT_ICLOUD, SHORTCUT_NAME, Who } from './ui.jsx';
import { rawFromHash, parseHash, normalize, redact, fmt, textToB64url, b64ToText } from './lib/payload.js';
import { newPairCode, newTypedCode, fromTyped, isPairCode, sendWrap, receiveWrap, forgetWrap } from './lib/pair.js';
import { SENSITIVE, CATS } from './lib/categories.js';
import { avatarOf, randomAvatar, randomName } from './lib/avatars.js';
import { isPhoto } from './lib/photo.js';
import { AvatarPicker, ChangeFace } from './face.jsx';
import { MEMBER_RE, ROOM_RE, newMemberId, sanitizeMember } from './lib/sanitize.js';
import { referenceDeck } from './lib/reference-deck.js';
import { FooterNav, ReferenceHome, ReferenceNav } from './reference-home.jsx';
import { ReferenceStory, useWarmDeck } from './reference-player.jsx';
import Room from './Room.jsx';
import { CodeScreen } from './crt.jsx';
import { Gallery } from './gallery.jsx';
import { finaleCard } from './lib/finale.js';
import { placeOf, sound } from './sound.js';
import { Scenery } from './scenery.jsx';
import { Stepper, Phones, CopyText, AndroidScreens, IosScreens, Action } from './onboard.jsx';

const Studio = lazy(() => import('./keepsake.jsx'));
const Debug = import.meta.env.DEV ? lazy(() => import('./debug.jsx')) : null;

export default function App() {
  const path = usePath();
  useEffect(() => { sound.ambience(placeOf(path)); }, [path]);
  const room = path.match(/^\/r\/([A-Za-z2-9]{6})$/)?.[1]?.toUpperCase();
  if (room) return <Room key={room} code={room} />;
  if (path === '/debug' && Debug) return <Suspense><Debug /></Suspense>;
  const pages = { '/': ReferenceHome, '/start': Start, '/connect/android': ConnectAndroid, '/connect/ios': ConnectIos, '/import': Import, '/me': Me, '/wrap': Wrap, '/done': Done, '/keepsake': Keepsake, '/downloads': ConnectAndroid, '/room': RoomDoor, '/pc': PhoneDoor, '/privacy': Privacy };
  const Page = pages[path] || NotFound;
  return <Page />;
}

function RoomDoor() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const me = store.me();
  const join = (event) => {
    event.preventDefault();
    if (ROOM_RE.test(code)) go('/r/' + code);
    else setError('That isn’t a room code. Enter the six characters from your invite.');
  };
  return <Shell>
    <h1>Make it a<br /><em>group</em> problem.</h1>
    <div className="door">
      <form onSubmit={join} className="door-code">
        <CodeScreen code={code} error={!!error} onChange={(value) => { setCode(value); setError(''); }} />
        <button type="submit" className="btn big">Join the room<Icon name="join" /></button>
        {error && <p role="alert" className="form-error">{error}</p>}
      </form>
      <div className="door-new">
        <h2>No code yet?</h2>
        <p>Start a room and send the link. You’ll get a blend with each friend, a yearbook full of awards, and a leaderboard. Android and iPhone play on the same terms.</p>
        <p className="door-friends">{['smug-yellow', 'rainbow-unicorn', 'white-rabbit', 'megamind'].map((name, i) => <span key={name} style={{ '--i': i }}><Avatar name={name} size={62} /></span>)}</p>
        {me && <ChangeFace />}
        <div className="door-actions">{me ? <CreateRoom /> : <Link to="/start" className="btn alt">Make my wrap first<Icon name="next" /></Link>}</div>
      </div>
    </div>
    <MyRooms />
  </Shell>;
}

/** Every room this browser made or joined, newest first. The codes are kept here; who's in them comes from the server. */
function MyRooms() {
  const [rooms, setRooms] = useState(() => Object.entries(store.rooms()).reverse().map(([code, { publicId }]) => ({ code, publicId })));
  useEffect(() => {
    let alive = true;
    for (const { code } of rooms) fetch(`/api/room?code=${code}`).then(async (response) => {
      const patch = response.ok ? { members: (await response.json()).members } : response.status === 404 ? { gone: true } : { failed: true };
      if (alive) setRooms((all) => all.map((room) => (room.code === code ? { ...room, ...patch } : room)));
    }).catch(() => { if (alive) setRooms((all) => all.map((room) => (room.code === code ? { ...room, failed: true } : room))); });
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the rooms known when the page opened
  }, []);
  if (!rooms.length) return null;
  const forget = (code) => { store.forgetRoom(code); setRooms((all) => all.filter((room) => room.code !== code)); };
  return <Window title="my_rooms" className="my-rooms">
    <h2>Your rooms</h2>
    <ul>{rooms.map(({ code, publicId, members, gone, failed }) => {
      const mine = members?.find((m) => m.id === publicId), out = gone || (members && !mine);
      return <li key={code}><Link to={`/r/${code}`}><b>{code}</b>
        <span>{members?.slice(0, 6).map((m) => <Avatar key={m.id} name={avatarOf(m)} size={40} />)}</span>
        <small>{gone ? 'This room is gone.' : failed ? 'Couldn’t check who’s in it.' : !members ? 'Looking…' : !mine ? 'You’re not in this one any more.' : `${members.length === 1 ? 'Just you' : `${members.length} people`}${mine.host ? ' · You’re the host' : ''}`}</small></Link>
        {out && <button type="button" className="link" onClick={() => forget(code)}><Icon name="close" />Take off the list</button>}</li>;
    })}</ul>
    <p>Rooms you made or joined in this browser.</p>
  </Window>;
}

const phoneWords = { label: 'Code from your phone', title: 'PHONE CODE', wrong: 'CHECK YOUR PHONE', ready: 'PRESS OPEN' };

/** Six characters from the phone. The last one opens the wrap; the button is there for a second try. */
function PhoneCode() {
  const [code, setCode] = useState('');
  const [state, setState] = useState('ready');
  const latest = useRef('');
  const open = async (typed) => {
    setState('busy');
    const full = await fromTyped(typed);
    const p = await receiveWrap(full);
    if (latest.current !== typed) return;
    if (p) arrive(p, full); else setState('missing');
  };
  const type = (value) => {
    latest.current = value;
    setCode(value);
    setState('ready');
    if (ROOM_RE.test(value)) open(value);
  };
  return <form onSubmit={(event) => { event.preventDefault(); open(code); }} className="door-code">
    <CodeScreen words={phoneWords} code={code} error={state === 'missing'} onChange={type} />
    <button type="submit" className="btn big" disabled={state === 'busy'}>{state === 'busy' ? 'Opening…' : 'Open my wrap'}<Icon name="open" /></button>
    {state === 'missing' && <p role="alert" className="form-error">Nothing came through under that code. Codes last 30 minutes and work once. Check the code and your connection, or send again from your phone.</p>}
  </form>;
}

function PhoneDoor() {
  return <Shell>
    <h1>Bring it to the<br /><em>big screen</em>.</h1>
    <div className="door">
      <PhoneCode />
      <div className="door-new">
        <h2>Where’s the code?</h2>
        <p>On your phone, tap <b>Send to my computer</b>. You’ll find it in the Chronic app, and next to your wrap on this site. Your phone shows six characters. Type them here.</p>
        <div className="door-actions"><Link to="/start" className="btn alt">I don’t have a wrap yet<Icon name="next" /></Link></div>
      </div>
    </div>
  </Shell>;
}

function Privacy() {
  return <Shell>
    <h1>What leaves<br />your <em>phone</em>?</h1>
    <Window title="privacy.exe" className="privacy">
      <section><Icon name="lock" /><div><h2>On your own, nothing we can read.</h2><p>Your numbers go from your phone’s settings straight to its browser and stay there. There’s no account. Photos you add to a keepsake stay on your device too.</p>
        <p>Want it on a computer? If you tap <b>Send to my computer</b>, your phone locks your wrap and passes it through our server. It takes the code you scanned or typed to unlock it, and that code never reaches us. The wrap is deleted when it arrives, or after 30 minutes. A random ID goes with it, so your friends’ rooms count both devices as one person.</p></div></section>
      <section><Icon name="friends" /><div><h2>In a room, a summary.</h2><p>Starting or joining a room uploads your name and face (your photo, if you picked one), your screen time by app, category, hour and day, your unlocks and notifications, and your longest session. You <Link to="/me">choose which app names show</Link>, and hidden ones aren’t sent.</p>
        <p>Anyone with the room code can see it. A room stays until its host closes it, which deletes everyone’s cards.</p></div></section>
      <section><Icon name="look" /><div><h2>On this site, page counts.</h2><p>We count visits to see which pages people open. Your numbers and room codes are never part of that.</p></div></section>
    </Window>
  </Shell>;
}

const STEPS = ['You', 'Your phone', 'Your wrap', 'Your friends'];

function Shell({ step, children }) {
  return <div className="ref-site site-page">
    <Scenery />
    <ReferenceNav />
    <main className="site-main">
      {step != null && <ol className="site-steps" aria-label="Progress">{STEPS.map((label, i) =>
        <li key={label} className={i < step ? 'done' : i === step ? 'on' : ''} aria-current={i === step ? 'step' : undefined}><b>{i < step ? '✓' : i + 1}</b>{label}</li>)}</ol>}
      {children}
    </main>
    <FooterNav />
  </div>;
}

export function Window({ title, className = '', children }) {
  return <section className={`win ${className}`}><TitleBar>{title}</TitleBar><div className="win-body">{children}</div></section>;
}

const NameIdea = ({ onClick, children = 'Give me one' }) => <button type="button" className="btn quiet" onClick={onClick}><Icon name="shuffle" />{children}</button>;

function Start() {
  const room = new URLSearchParams(location.search).get('room');
  const saved = store.draft() || store.me();
  const [name, setName] = useState(saved?.name && saved.name !== 'you' ? saved.name : '');
  const [avatar, setAvatar] = useState(() => (saved ? avatarOf(saved) : randomAvatar()));
  const device = platform();
  const next = (event) => {
    event.preventDefault();
    const phone = event.nativeEvent.submitter.value;
    store.setDraft({ name: name.trim(), avatar });
    if (ROOM_RE.test(room || '')) store.setPending(room);
    go(`/connect/${phone}`);
  };
  const phones = [['android', 'Android', 'android-phone.png'], ['ios', 'iPhone', 'iphone.webp']];
  if (device === 'ios') phones.reverse();
  return <Shell step={0}>
    <h1>Who’s been<br /><em>online</em>?<Hand id="start" className="beside" /></h1>
    <Window title="hello.exe" className="start-window">
      <form className="start-form" onSubmit={next}>
        <div className="start-face"><Avatar key={avatar} name={avatar} size={148} /><button type="button" className="link" onClick={() => setAvatar(randomAvatar(avatar, saved))}><Icon name="shuffle" />Shuffle</button></div>
        <div className="start-fields">
          <div className="name-field"><label className="field">Your name<input required maxLength={24} autoComplete="given-name" autoFocus={device === 'desktop'} value={name} onChange={(e) => setName(e.target.value)} pattern=".*\S.*" title="Type a name" placeholder="What your friends call you" /></label><NameIdea onClick={() => setName(randomName(name, saved))} /></div>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <p className="field">Which phone do you have?</p>
          <div className="start-phones">{phones.map(([value, label, art]) => <button key={value} className="phone-choice" value={value}><img src={`/assets/reference/${art}`} alt="" /><b>{label}</b></button>)}</div>
        </div>
      </form>
    </Window>
    {device === 'desktop' && <p className="have-code">Wrap already on your phone? <Link to="/pc">Type its code</Link> and open it here.</p>}
  </Shell>;
}

// The name typed on a computer, and the code that brings the wrap back to it, ride along in the QR code's #fragment,
// which is never sent to a server.
// A photo stays out of links, so for that the phone gets no face, and `arrive` puts the photo back.
const handoff = (draft, pair) => `#${draft ? `me=${textToB64url(JSON.stringify([draft.name, isPhoto(draft.avatar) ? null : draft.avatar]))}&` : ''}pc=${pair}`;
function useHandoff() {
  useState(() => {
    const { me, pc } = parseHash(location.hash);
    if (isPairCode(pc)) store.setComputer(pc);
    if (me) {
      try {
        const [name, avatar] = JSON.parse(b64ToText(me)), own = (store.draft() || store.me())?.avatar;
        store.setDraft({ name: String(name).slice(0, 24), avatar: avatarOf({ avatar: avatar ?? (isPhoto(own) ? own : null), name: String(name).slice(0, 24) }) });
      } catch { /* a mangled code just means typing the name again */ }
    }
    if (me || pc) history.replaceState(null, '', location.pathname + location.search);
  });
}

/** A wrap has reached this computer: keep it, clear it off the server and open it. */
function arrive({ who, ...sent }, code) {
  // The app sends bare numbers, and a phone that never asked for a name sends "you". Either way, the name typed here is the right one.
  const known = store.draft() || store.me();
  const p = typeof sent.name !== 'string' ? profileOf(sent) : sent.name === 'you' && known ? { ...sent, name: known.name, avatar: avatarOf(known) } : sent;
  // The phone filled in for a photo it was never given.
  if (isPhoto(known?.avatar) && p.avatar === avatarOf({ name: known.name })) p.avatar = known.avatar;
  store.setMe(p);
  // An older app sends no id. A new one is safer than keeping the id of whoever's wrap was here before.
  store.setWho(MEMBER_RE.test(who) ? who : newMemberId());
  store.setDraft({ name: p.name, avatar: avatarOf(p) });
  forgetWrap(code);
  go('/me', true);
}

// On a computer: show a code, then wait for the phone that scans it to send its wrap here.
function usePair(waiting) {
  const [code] = useState(() => {
    if (!waiting) return null;
    if (!isPairCode(store.pair())) store.setPair(newPairCode());
    return store.pair();
  });
  useEffect(() => {
    if (!code) return;
    const since = Date.now();
    let timer, over = false;
    const check = async () => {
      const p = document.hidden ? null : await receiveWrap(code);
      if (over) return;
      if (p) {
        store.setPair(null);
        arrive(p, code);
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(check, Date.now() - since < 10 * 60e3 ? 3000 : 15000);
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => { over = true; clearTimeout(timer); document.removeEventListener('visibilitychange', check); };
  }, [code]);
  return code;
}

// The computer's side of connecting: type the phone's code, or scan the QR code further down and just wait.
const Waiting = ({ children }) => <Window title="phone_code.exe" className="code-window">
  <PhoneCode />
  <div><h2>{children}</h2><p>Tap <b>Send to my computer</b> on it and type the six characters it shows.</p><p>First time? Follow the steps below.</p>
    <p className="waiting" role="status"><i aria-hidden="true" />Waiting for your phone. Keep this page open.</p></div>
</Window>;

// Set when the person already tapped "Send to my computer" in the Android app, so they don't have to tap it twice.
// Kept in memory, not in the address, so that no link can make a phone send the wrap it holds.
let sendOnArrival = false;

// The phone's way to a bigger screen. It never sends by itself, because a scanned link could have come from anyone.
function SendToComputer({ p }) {
  const [scanned] = useState(store.computer);
  const [state, setState] = useState('ready');
  const [typed, setTyped] = useState(null);
  const note = useRef(null);
  const send = async (code) => {
    setState('busy');
    try {
      const fresh = code ? null : newTypedCode();
      await sendWrap(code || await fromTyped(fresh), { ...p, who: store.who() });
      setTyped(fresh);
      setState('sent');
    } catch { setState('failed'); }
  };
  useEffect(() => { if (state === 'sent') note.current.scrollIntoView({ block: 'nearest' }); }, [state, typed]);
  useEffect(() => {
    if (!sendOnArrival) return;
    sendOnArrival = false;
    send(scanned);
  });
  return <>
    <button className="btn alt" disabled={state === 'busy'} onClick={() => send(typed ? null : scanned)}>{state === 'busy' ? 'Sending…' : state === 'sent' ? (typed ? 'Get a new code' : 'Send again') : 'Send to my computer'}<Icon name="open" /></button>
    <div role="status" className="send-note" ref={note}>
      {state === 'sent' && typed ? <><p>On your computer, open <b>{location.host}/pc</b> and type:</p><strong className="typed-code">{typed}</strong><p>It works once, for 30 minutes. Anyone with it can open your wrap.</p></>
        : state === 'sent' ? <><p><b>Sent. Look at your computer.</b> Your wrap opens there by itself, as long as the page with the code is still open.</p><button className="link" onClick={() => send(null)}>Nothing opened? Get a code to type</button></>
        : state === 'failed' ? <p className="form-error">It didn’t go through. Check your connection and try again.</p>
          : scanned && <p>Only send it if the code you scanned was on your own screen.</p>}
    </div>
  </>;
}

// Someone who already has a wrap on this phone can skip setting it all up again.
const AlreadyWrapped = ({ p }) => <div className="send-back"><h2>Your wrap is already on this phone.</h2><div className="ready-actions"><Link to="/me" className="btn">Open on this phone<Icon name="play" /></Link><SendToComputer p={p} /></div></div>;

function usePending() {
  const [room] = useState(() => {
    const code = new URLSearchParams(location.search).get('room')?.toUpperCase();
    if (ROOM_RE.test(code || '')) store.setPending(code);
    return store.pending();
  });
  return room;
}

function ConnectHead({ phone, other, room }) {
  const [name] = useState(() => { const known = (store.draft() || store.me())?.name?.trim(); return known === 'you' ? '' : known; });
  return <div className="connect-head">
    <h1>{name ? <><Who name={name} />, hand<br />over the <em>{phone}</em>.</> : <>Hand over<br />the <em>{phone}</em>.</>}</h1>
    <p>{room && <>You’ll land in room <b>{room}</b> when you’re done. </>}Not on {phone}? <Link to={other}>Switch to {phone === 'iPhone' ? 'Android' : 'iPhone'}</Link></p>
  </div>;
}

function OnPhone({ path, room, phone, pair }) {
  return <div className="on-phone"><QR text={`${location.origin}${path}${room ? `?room=${room}` : ''}${handoff(store.draft(), pair)}`} label={`Scan with your ${phone}`} />
    <p>Your numbers live on your phone, so the next part happens there. Scan this and carry on. When you’re done, tap <b>Send to my computer</b> and your wrap opens right here.</p></div>;
}

const Help = ({ id, children }) => <p><a href={`https://support.google.com/android/answer/${id}`} target="_blank" rel="noreferrer">{children}</a></p>;
const AskAi = ({ text }) => <details><summary>My phone looks different</summary><p>Menus change from brand to brand. Paste this into Gemini, ChatGPT or Claude and it can guide you on your exact phone.</p><CopyText text={text} label="Question to paste" /></details>;

function ConnectAndroid() {
  useHandoff();
  const room = usePending();
  const missing = new URLSearchParams(location.search).has('missing');
  const here = platform() === 'android';
  const pair = usePair(!here);
  const [me] = useState(store.me);
  const openApp = here && <a className="btn" href={androidConnect(room, store.computer())}>Open Chronic<Icon name="open" /></a>;
  const steps = [
    { title: 'Get the Chronic app', short: 'Install', next: 'It’s installed',
      body: <>{!here && <OnPhone path="/connect/android" room={room} phone="Android phone" pair={pair} />}
        <p>Chronic isn’t on Google Play, so Android checks with you before it installs. You only do this once.</p></>,
      action: here && <a className="btn" href={APK.app} download>Download the app<Icon name="download" /></a>,
      phones: <><AndroidScreens.Download /><AndroidScreens.AllowSource /><AndroidScreens.Install /></>,
      stuck: <><details><summary>I don’t see that Settings button</summary><p>Open <b>Settings › Apps › Special app access › Install unknown apps</b>, choose your browser, and turn on <b>Allow from this source</b>. Then open <b>chronic.apk</b> from your Downloads.</p><Help id="9457058">Google’s page on installing apps from other sources</Help></details>
        <details><summary>It says the developer isn’t verified</summary><p>Some phones now ask for one more setting, and Google makes everyone wait 24 hours after turning it on. It’s under <b>Settings › System › Developer options › Allow apps from unverified developers</b>.</p><Help id="17588095">Google’s steps for unverified developers</Help></details>
        <AskAi text={`I'm installing an Android app called Chronic from ${location.origin}. It isn't on Google Play, so I need to allow my browser to install unknown apps, install chronic.apk, and then turn on Usage Access for Chronic. If the Usage Access switch is greyed out, I need to tap the greyed-out switch once so Android shows "App was denied access", and only then does the ⋮ menu with "Allow restricted settings" appear on its App info page. Ask me which phone and Android version I have, then walk me through it one tap at a time, using the exact menu names on my phone.`} /></> },
    { title: 'Let it read your screen time', short: 'Allow', next: 'It’s on',
      body: <p>Android keeps your app history behind one switch, called Usage access. Chronic takes you to it.</p>,
      action: openApp, phones: <><AndroidScreens.Open /><AndroidScreens.Usage /></>,
      stuck: <><details open><summary>Is the switch greyed out?</summary><p>Android locks it for apps that didn’t come from Google Play. You can unlock it in three taps.</p>
        <Phones><AndroidScreens.Locked /><AndroidScreens.Denied /><AndroidScreens.Restricted /></Phones><p>Your phone says <b>Restricted settings allowed for Chronic</b>. Go back and turn the switch on.</p><p><b>No ⋮ at the top right?</b> It only shows up after your phone has said no once. Tap the greyed-out switch, close the message, then open App info again.</p><Help id="12623953">Google’s page on restricted settings</Help></details>
        <details><summary>I can’t find Usage access</summary><p>Open <b>Settings › Apps › Special app access › Usage access</b>. On Samsung phones, tap <b>⋮</b> at the top right of Apps to find Special access.</p></details></> },
    { title: 'Print the receipt, open your wrap', short: 'Print',
      body: <p>Go back to Chronic. Your receipt prints by itself. Tap {here ? <><b>Open on this phone</b>, or <b>Send to my computer</b> if you started there</> : <><b>Send to my computer</b>. Your wrap opens right here, or your phone shows a code to type at the top of this page</>}.</p>,
      action: openApp, phones: <><AndroidScreens.Ready send={!here} />{!here && <AndroidScreens.Code />}</> },
  ];
  return <Shell step={1}>
    <ConnectHead phone="Android" other="/connect/ios" room={room} />
    {missing && <p className="notice">Chronic isn’t on this phone yet. Install it first, then tap Open Chronic.</p>}
    {here ? me && store.computer() && <AlreadyWrapped p={me} /> : <Waiting>Got the Chronic app already?</Waiting>}
    <Stepper steps={steps} label="Connect Android" />
  </Shell>;
}

function ConnectIos() {
  useHandoff();
  const room = usePending();
  const site = location.origin;
  const here = platform() === 'ios';
  const pair = usePair(!here);
  const [me] = useState(store.me);
  const recipe = <ol className="sc-list">
    <Action icon="＋" title={<>New shortcut, named <code>{SHORTCUT_NAME}</code></>}>Tap ⓘ. Under Receive choose <b>Text</b>, and set “If there’s no input” to <b>Continue</b>.</Action>
    <Action icon="⏳" title="Get App & Website Activity">It starts on <b>Today</b>. Tap that and pick <b>Last week</b>. Then tap <b>›</b> and set the type to <b>Apps</b>.</Action>
    <Action icon="↻" title="Repeat with Each">Item in <b>Activity</b>.</Action>
    <Action icon="T" title="Text, inside the repeat"><code>[Repeat Item › App]::[Repeat Item › Duration]</code></Action>
    <Action icon="≡" title="Combine Text">Repeat Results, separated by <b>New Lines</b>.</Action>
    <Action icon="%" title="URL Encode">The combined text.</Action>
    <Action icon="T" title="Text"><code>{site}/import#days=7&room=[Shortcut Input]&ios=[URL Encoded Text]</code></Action>
    <Action icon="↗" title="Open URLs">The text above.</Action>
  </ol>;
  const describe = `Make a shortcut named "${SHORTCUT_NAME}". It receives text as input, and continues if there is no input.
1. Get App & Website Activity for Last week (not Today), for apps.
2. Repeat with each item in that data: make a text with the app's name, then ::, then its duration in seconds.
3. Combine the repeat results with new lines.
4. URL encode the combined text.
5. Make this text: ${site}/import#days=7&room=[shortcut input]&ios=[URL encoded text]
6. Open that text as a URL.`;
  const steps = [
    { title: 'Add the shortcut', short: 'Shortcut', next: 'It’s added',
      body: <>{!here && <OnPhone path="/connect/ios" room={room} phone="iPhone" pair={pair} />}
        <p>Apple only lets Shortcuts read Screen Time, so that’s how your numbers get here. You need iOS 26 or later, and you only do this once.</p></>,
      action: here && <a className="btn" href={SHORTCUT_ICLOUD}>Add the shortcut<Icon name="plus" /></a>,
      phones: <><IosScreens.Get name={SHORTCUT_NAME} /><IosScreens.Library name={SHORTCUT_NAME} /></>,
      stuck: <><details><summary>Let your iPhone build it</summary><p>On iOS 27, iPhones with Apple Intelligence can make a shortcut from a description. Copy this, open Shortcuts, tap <b>+</b>, and paste it. Check that it’s named <b>{SHORTCUT_NAME}</b> and matches the list below.</p><CopyText text={describe} label="Description of the shortcut" />
        <p><a href="https://support.apple.com/guide/shortcuts/create-a-custom-shortcut-apd84c576f8c/ios" target="_blank" rel="noreferrer">Apple’s page on making a shortcut</a></p></details>
        <details><summary>Build it yourself instead</summary><Phones><IosScreens.Add /><IosScreens.Build name={SHORTCUT_NAME} /><IosScreens.LastWeek /></Phones>{recipe}</details></> },
    { title: 'Run it and tap Allow', short: 'Run',
      body: <p>The shortcut reads your last week and opens your wrap in Safari.{!here && <> Then tap <b>Send to my computer</b>.</>}</p>,
      action: here && <a className="btn" href={iosRun(room)}>Run the shortcut<Icon name="play" /></a>,
      phones: <><IosScreens.Library name={SHORTCUT_NAME} /><IosScreens.Allow name={SHORTCUT_NAME} /><IosScreens.Ready /></>,
      stuck: <details><summary>My numbers look far too small</summary><p>The shortcut is probably reading only today. Open it and change <b>Today</b> to <b>Last week</b>, then run it again.</p><Phones><IosScreens.Edit name={SHORTCUT_NAME} /><IosScreens.LastWeek /></Phones></details> },
  ];
  return <Shell step={1}>
    <ConnectHead phone="iPhone" other="/connect/android" room={room} />
    {here ? me && store.computer() && <AlreadyWrapped p={me} /> : <Waiting>Wrap open on your iPhone?</Waiting>}
    <Stepper steps={steps} label="Connect iPhone" />
  </Shell>;
}

/** The phone's raw numbers, with the name and face picked in this browser. */
function profileOf(raw) {
  const known = store.draft() || store.me();
  return { ...normalize(raw, known?.name || 'you'), avatar: known ? avatarOf(known) : randomAvatar() };
}

function finishImport(raw, room, send) {
  store.setMe(profileOf(raw));
  if (MEMBER_RE.test(raw.who)) store.setWho(raw.who);
  if (ROOM_RE.test(room)) store.setPending(room);
  sendOnArrival = send;
  go('/me', true);
}

function Import() {
  const [err, setErr] = useState(null);
  const [hash] = useState(() => location.hash);
  useEffect(() => {
    try {
      history.replaceState(null, '', '/import');
      const r = rawFromHash(hash);
      if (!r) throw new Error('This link has no screen time in it. Open it again from the app or the shortcut.');
      if (!r.raw.apps?.length) throw new Error('Your phone sent an empty list. Check that Screen Time access is allowed, then try again.');
      const { pc, to } = parseHash(hash);
      if (isPairCode(pc)) store.setComputer(pc);
      finishImport(r.raw, r.room, to === 'pc');
    } catch (e) { setErr(e instanceof SyntaxError || e.name === 'InvalidCharacterError' ? 'This link was cut short. Open it again from your phone.' : e.message); }
  }, [hash]);
  return <Shell step={1}>{err ? <Window title="oops.exe"><h1>That didn’t open.</h1><p>{err}</p><Link className="btn" to="/start">Start again<Icon name="retry" /></Link></Window> : <h1>Reading your receipt…</h1>}</Shell>;
}

const MODES = { show: 'Show', cat: 'Category', hide: 'Hide' };

function Me() {
  const [p, setP] = useState(store.me);
  const cards = useMemo(() => (p ? referenceDeck(redact(p)) : []), [p]);
  const ready = useWarmDeck(cards);
  useEffect(() => { if (!p) go('/start', true); }, [p]);
  if (!p) return null;
  const update = (patch) => {
    const n = { ...p, ...patch };
    setP(n);
    store.setMe(n);
    if ('name' in patch || 'avatar' in patch) store.setDraft({ name: n.name, avatar: avatarOf(n) });
  };
  // One visibility choice per app name, applied to both the 7-day list and the year list.
  const setMode = (name, mode) => update({
    apps: p.apps.map((a) => (a.name === name ? { ...a, mode } : a)),
    ...(p.topDataApp?.name === name ? { topDataApp: { ...p.topDataApp, mode } } : {}),
    ...(p.oldestApp?.name === name ? { oldestApp: { ...p.oldestApp, mode } } : {}),
    ...(p.year ? { year: { ...p.year, top: p.year.top.map((t) => (t.name === name ? { ...t, mode } : t)) } } : {}),
  });
  const rows = [...p.apps.slice(0, 15), ...(p.year?.top || []).filter((t) => !p.apps.some((a) => a.name === t.name))];
  for (const app of [p.topDataApp, p.oldestApp]) {
    if (app && !rows.some((row) => row.name === app.name)) rows.push({ ...app, mode: app.mode || (SENSITIVE.has(app.cat) ? 'cat' : 'show') });
  }
  const onPhone = platform() !== 'desktop';
  const named = p.name.trim() && p.name !== 'you';
  return <Shell step={2}>
    <h1>{named ? <><Who name={p.name} />, it’s<br /><em>wrapped</em>.</> : <>It’s all<br /><em>wrapped</em>.</>}<Hand id="ready" className="beside" /></h1>
    <Window title="your_wrap.exe" className="ready-window">
      <div className="ready">
        <Link to="/wrap" className="ready-play" aria-label="Play my wrap"><img className="ready-closed" src="/assets/reference/folder-closed.png" alt="" /><img className="ready-open" src="/assets/reference/open-wrap-fish.png" alt="" /><span>{ready < cards.length ? `loading ${ready}/${cards.length}` : `${cards.length} slides`}</span></Link>
        <div className="ready-copy">
          <p>{onPhone ? 'Your numbers are in. Where do you want to see what they add up to?' : 'Your numbers are in. Ready to see what they add up to?'}</p>
          <div className="ready-actions"><Link to="/wrap" className="btn">{onPhone ? 'Open on this phone' : 'Play my wrap'}<Icon name="play" /></Link>{onPhone && <SendToComputer p={p} />}</div>
        </div>
      </div>
      {p.src === 'android' && p.sharesTotal == null && <p className="old-app"><b>Some of your slides are missing.</b> The Chronic app on your phone is an old version that doesn’t send everything. <Link to="/connect/android">Get the new one</Link> and make your wrap again.</p>}
      <details open={!named}><summary>Change my name or face</summary>
        <div className="me-edit"><div className="name-field"><label className="field">Your name<input maxLength={24} value={p.name === 'you' ? '' : p.name} placeholder="What your friends call you" onChange={(e) => update({ name: e.target.value || 'you' })} /></label><NameIdea onClick={() => update({ name: randomName(p.name, p), avatar: randomAvatar(avatarOf(p), p) })}>Shuffle both</NameIdea></div>
          <AvatarPicker value={avatarOf(p)} onChange={(avatar) => update({ avatar })} /></div>
      </details>
      <details><summary>Choose what your cards say</summary>
        <p>Show an app’s name, swap it for its category, or hide it. Hidden time still counts in your total. Dating and money apps start as a category.</p>
        <ul className="app-list">{rows.map((a) => <li key={a.name}><i style={{ background: CATS[a.cat].color }} /><b>{a.name}</b><span>{a.daily == null ? '' : `${fmt(a.daily)} a day`}</span>
          <div role="group" aria-label={a.name}>{Object.entries(MODES).map(([mode, label]) => <button key={mode} aria-pressed={a.mode === mode} onClick={() => setMode(a.name, mode)}>{label}</button>)}</div></li>)}</ul>
      </details>
    </Window>
    <div className="after-wrap"><h2>Then compare with friends.</h2>
      <div className="after-wrap-actions"><Friends label="Start a room" /><Link to="/room" className="btn quiet">My rooms<Icon name="join" /></Link></div></div>
    <p className="have-code">Seen it already? <Link to="/done">Save your slides or make the video</Link>.</p>
  </Shell>;
}

/** Uses the wrap as it is when the button is pressed, so a face changed a moment ago counts. */
export function CreateRoom({ label = 'Start a room', className = 'btn alt' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const create = async () => {
    setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ memberId: store.who(), member: sanitizeMember(redact(store.me())) }) });
      const j = await res.json();
      if (!res.ok) throw new Error();
      store.setRoom(j.code, j.memberId, j.publicId);
      go(`/r/${j.code}`);
    } catch { setErr('The room couldn’t be made. Check your connection and try again.'); setBusy(false); }
  };
  return <><button className={className} disabled={busy} onClick={create}>{busy ? 'Making the room…' : label}<Icon name="friends" /></button>{err && <span role="alert" className="form-error">{err}</span>}</>;
}

function Wrap() {
  const [p] = useState(store.me);
  const cards = useMemo(() => { const deck = p ? referenceDeck(redact(p)) : []; return p ? [...deck, finaleCard(deck.at(-1).data.type)] : deck; }, [p]);
  useEffect(() => { if (!p) go('/start', true); }, [p]);
  if (!p) return null;
  return <div className="ref-site site-page"><Scenery clouds /><ReferenceStory cards={cards} name={`chronic-${p.name}`} onClose={() => go('/me')} onEnd={() => go('/done')} /></div>;
}

function Done() {
  const [p] = useState(store.me);
  const cards = useMemo(() => (p ? referenceDeck(redact(p)) : []), [p]);
  useEffect(() => { if (p) sound.play('boot'); else go('/start', true); }, [p]);
  if (!p) return null;
  return <Shell step={2}><h1>That was<br /><em>your {p.year ? 'year' : `${p.days} days`}</em>.</h1><p className="rewatch"><Link to="/wrap" className="btn quiet">Rewatch my wrap<Icon name="retry" /></Link></p><Gallery cards={cards} name={`chronic-${p.name}`} friends={<Friends label="Start a room" />} /></Shell>;
}

function Friends({ label = 'Compare with friends' }) {
  const pending = store.pending();
  return pending ? <Link to={`/r/${pending}`} className="btn alt">Join room {pending}<Icon name="join" /></Link> : <CreateRoom label={label} />;
}

function Keepsake() {
  const [p] = useState(store.me);
  return <Shell step={2}>
    <h1>Make it<br /><em>yours</em>.</h1>
    <Window title="keepsake.exe" className="studio-window"><Suspense fallback={<p>Opening the studio…</p>}><Studio exit={p && <Friends />} /></Suspense></Window>
  </Shell>;
}

function NotFound() {
  return <Shell><Window title="404.exe"><h1>Nothing swims here.</h1><p>That page doesn’t exist.</p><Link className="btn" to="/">Go home<Icon name="home" /></Link></Window></Shell>;
}
