import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, QR, go, usePath, store, Avatar, Hand, APK, androidConnect, iosRun, platform, SHORTCUT_ICLOUD, SHORTCUT_NAME } from './ui.jsx';
import { rawFromHash, normalize, redact, fmt, textToB64url, b64ToText } from './lib/payload.js';
import { SENSITIVE, CATS } from './lib/categories.js';
import { AVATARS, AVATAR_NAMES, avatarOf, randomAvatar } from './lib/avatars.js';
import { ROOM_RE, sanitizeMember } from './lib/sanitize.js';
import { referenceDeck } from './lib/reference-deck.js';
import { ReferenceHome, ReferenceNav } from './reference-home.jsx';
import { ReferenceStory } from './reference-player.jsx';
import Room from './Room.jsx';
import { Scenery } from './scenery.jsx';
import { Stepper, AndroidScreens, IosScreens, Action } from './onboard.jsx';

const Studio = lazy(() => import('./keepsake.jsx'));
const Debug = import.meta.env.DEV ? lazy(() => import('./debug.jsx')) : null;

export default function App() {
  const path = usePath();
  const room = path.match(/^\/r\/([A-Za-z2-9]{6})$/)?.[1]?.toUpperCase();
  if (room) return <Room key={room} code={room} />;
  if (path === '/debug' && Debug) return <Suspense><Debug /></Suspense>;
  const pages = { '/': ReferenceHome, '/start': Start, '/connect/android': ConnectAndroid, '/connect/ios': ConnectIos, '/import': Import, '/me': Me, '/wrap': Wrap, '/keepsake': Keepsake, '/downloads': ConnectAndroid, '/demo': DemoRoom };
  const Page = pages[path] || NotFound;
  return <Page />;
}

function DemoRoom() {
  useEffect(() => go('/r/DEMO22', true), []);
  return null;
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
  </div>;
}

export function Window({ title, className = '', children }) {
  return <section className={`win ${className}`}><header aria-hidden="true"><span>{title}</span><i /><i /><i /></header><div className="win-body">{children}</div></section>;
}

export function AvatarPicker({ value, onChange }) {
  return <fieldset className="avatar-picker"><legend>Pick your face</legend>
    <div>{AVATARS.map((name) => <button key={name} type="button" aria-pressed={value === name} aria-label={AVATAR_NAMES[name]} title={AVATAR_NAMES[name]} onClick={() => onChange(name)}><Avatar name={name} /></button>)}</div>
  </fieldset>;
}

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
        <div className="start-face"><Avatar key={avatar} name={avatar} size={148} /><button type="button" className="link" onClick={() => setAvatar(randomAvatar(avatar))}>Shuffle</button></div>
        <div className="start-fields">
          <label className="field">Your name<input required maxLength={24} autoComplete="given-name" autoFocus={device === 'desktop'} value={name} onChange={(e) => setName(e.target.value)} pattern=".*\S.*" title="Type a name" placeholder="What your friends call you" /></label>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <p className="field">Which phone do you have?</p>
          <div className="start-phones">{phones.map(([value, label, art]) => <button key={value} className="phone-choice" value={value}><img src={`/assets/reference/${art}`} alt="" /><b>{label}</b></button>)}</div>
        </div>
      </form>
    </Window>
  </Shell>;
}

// The name typed on a laptop rides along in the QR code's #fragment, which is never sent to a server.
const handoff = (draft) => (draft ? `#me=${textToB64url(JSON.stringify([draft.name, draft.avatar]))}` : '');
function useHandoff() {
  useState(() => {
    const code = location.hash.match(/^#me=([\w-]+)$/)?.[1];
    if (!code) return;
    try {
      const [name, avatar] = JSON.parse(b64ToText(code));
      store.setDraft({ name: String(name).slice(0, 24), avatar: avatarOf({ avatar, name }) });
    } catch { /* a mangled code just means typing the name again */ }
    history.replaceState(null, '', location.pathname + location.search);
  });
}

function usePending() {
  const [room] = useState(() => {
    const code = new URLSearchParams(location.search).get('room')?.toUpperCase();
    if (ROOM_RE.test(code || '')) store.setPending(code);
    return store.pending();
  });
  return room;
}

function ConnectHead({ phone, other, room }) {
  const draft = store.draft();
  return <div className="connect-head">
    <h1>{draft?.name ? <>{draft.name}, connect<br />your <em>{phone}</em>.</> : <>Connect your<br /><em>{phone}</em>.</>}</h1>
    <p>{room && <>You’ll land in room <b>{room}</b> when you’re done. </>}Not on {phone}? <Link to={other}>Switch to {phone === 'iPhone' ? 'Android' : 'iPhone'}</Link></p>
  </div>;
}

function OnPhone({ path, room, phone }) {
  return <div className="on-phone"><QR text={`${location.origin}${path}${room ? `?room=${room}` : ''}${handoff(store.draft())}`} label={`Scan with your ${phone}`} />
    <p>Your numbers live on your phone, so the rest happens there. Scan this and carry on.</p></div>;
}

function ConnectAndroid() {
  useHandoff();
  const room = usePending();
  const missing = new URLSearchParams(location.search).has('missing');
  const here = platform() === 'android';
  const openApp = here && <a className="btn" href={androidConnect(room)}>Open Chronic</a>;
  const steps = [
    { title: 'Get the Chronic app', short: 'Install', next: 'It’s installed',
      body: <>{!here && <OnPhone path="/connect/android" room={room} phone="Android phone" />}
        <p>Android asks before it installs an app from your browser. Tap <b>Settings</b>, turn on <b>Allow from this source</b>, go back, and tap <b>Install</b>.</p></>,
      action: here && <a className="btn" href={APK.app} download>Download the app</a>,
      phones: <><AndroidScreens.Download /><AndroidScreens.AllowSource /></> },
    { title: 'Let it read your screen time', short: 'Allow', next: 'It’s on',
      body: <><p>Open Chronic and tap <b>Open Usage Access</b>. Find <b>Chronic</b> in the list and turn on <b>Permit usage access</b>.</p>
        <details><summary>Is the switch greyed out?</summary><p>Try the switch once and tap <b>OK</b> on the warning. Then go back to Chronic, tap <b>Open App info</b>, tap <b>⋮</b> at the top right, and choose <b>Allow restricted settings</b>. The switch will work now.</p></details></>,
      action: openApp, phones: <><AndroidScreens.Usage /><AndroidScreens.Restricted /></> },
    { title: 'Print the receipt, open your wrap', short: 'Print',
      body: <p>Go back to Chronic. Your receipt prints by itself. Tap <b>Open my wrap</b> and it brings your numbers here.</p>,
      action: openApp, phones: <AndroidScreens.Ready /> },
  ];
  return <Shell step={1}>
    <ConnectHead phone="Android" other="/connect/ios" room={room} />
    {missing && <p className="notice">Chronic isn’t on this phone yet. Install it first, then tap Open Chronic.</p>}
    <Stepper steps={steps} label="Connect Android" />
  </Shell>;
}

function ConnectIos() {
  useHandoff();
  const room = usePending();
  const site = location.origin;
  const here = platform() === 'ios';
  const recipe = <ol className="sc-list">
    <Action icon="＋" title={<>New shortcut, named <code>{SHORTCUT_NAME}</code></>}>Tap ⓘ. Under Receive choose <b>Text</b>, and set “If there’s no input” to <b>Continue</b>.</Action>
    <Action icon="⏳" title="Get App & Website Data">Range <b>Last 7 Days</b>, type <b>Apps</b>.</Action>
    <Action icon="↻" title="Repeat with Each">Item in <b>Screen Time data</b>.</Action>
    <Action icon="T" title="Text, inside the repeat"><code>[Repeat Item › App]::[Repeat Item › Duration]</code></Action>
    <Action icon="≡" title="Combine Text">Repeat Results, separated by <b>New Lines</b>.</Action>
    <Action icon="%" title="URL Encode">The combined text.</Action>
    <Action icon="T" title="Text"><code>{site}/import#days=7&room=[Shortcut Input]&ios=[URL Encoded Text]</code></Action>
    <Action icon="↗" title="Open URLs">The text above.</Action>
  </ol>;
  const steps = [
    { title: SHORTCUT_ICLOUD ? 'Add the shortcut' : 'Make the shortcut', short: 'Shortcut', next: SHORTCUT_ICLOUD ? 'It’s added' : 'It’s made',
      body: <>{!here && <OnPhone path="/connect/ios" room={room} phone="iPhone" />}
        <p>Apple only lets Shortcuts read Screen Time, so that’s how your numbers get here. You need iOS 26 or later.</p>
        {SHORTCUT_ICLOUD ? <details><summary>Build it yourself instead</summary>{recipe}</details> : <><p>In the Shortcuts app, tap <b>+</b> and add these actions in order. You only do this once.</p>{recipe}</>}</>,
      action: SHORTCUT_ICLOUD && <a className="btn" href={SHORTCUT_ICLOUD}>Add the shortcut</a>,
      phones: <IosScreens.Library name={SHORTCUT_NAME} /> },
    { title: 'Run it and tap Allow', short: 'Run',
      body: <p>The shortcut reads your last 7 days and opens your wrap in Safari. iPhone asks for Screen Time access the first time.</p>,
      action: here && <a className="btn" href={iosRun(room)}>Run the shortcut</a>,
      phones: <><IosScreens.Allow name={SHORTCUT_NAME} /><IosScreens.Ready /></> },
  ];
  return <Shell step={1}>
    <ConnectHead phone="iPhone" other="/connect/android" room={room} />
    <Stepper steps={steps} label="Connect iPhone" />
  </Shell>;
}

function finishImport(raw, room) {
  const known = store.draft() || store.me();
  const p = normalize(raw, known?.name || 'you');
  p.avatar = known ? avatarOf(known) : randomAvatar();
  store.setMe(p);
  if (ROOM_RE.test(room) && room !== 'DEMO22') store.setPending(room);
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
      finishImport(r.raw, r.room);
    } catch (e) { setErr(e instanceof SyntaxError || e.name === 'InvalidCharacterError' ? 'This link was cut short. Open it again from your phone.' : e.message); }
  }, [hash]);
  return <Shell step={1}>{err ? <Window title="oops.exe"><h1>That didn’t open.</h1><p>{err}</p><Link className="btn" to="/start">Start again</Link></Window> : <h1>Reading your receipt…</h1>}</Shell>;
}

const MODES = { show: 'Show', cat: 'Category', hide: 'Hide' };

function Me() {
  const [p, setP] = useState(store.me);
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
  const named = p.name.trim() && p.name !== 'you';
  return <Shell step={2}>
    <h1>{named ? <>{p.name}, it’s<br /><em>wrapped</em>.</> : <>It’s all<br /><em>wrapped</em>.</>}<Hand id="ready" className="beside" /></h1>
    <Window title="your_wrap.exe" className="ready-window">
      <div className="ready">
        <Link to="/wrap" className="ready-play" aria-label="Play my wrap"><img className="ready-closed" src="/assets/reference/folder-closed.png" alt="" /><img className="ready-open" src="/assets/reference/open-wrap-fish.png" alt="" /><span>{referenceDeck(redact(p)).length} slides</span></Link>
        <div className="ready-copy">
          <p>Your numbers are in, and they’re only in this browser. Ready to see what they add up to?</p>
          <Link to="/wrap" className="btn">Play my wrap</Link>
        </div>
      </div>
      <details open={!named}><summary>Change my name or face</summary>
        <div className="me-edit"><label className="field">Your name<input maxLength={24} value={p.name === 'you' ? '' : p.name} placeholder="What your friends call you" onChange={(e) => update({ name: e.target.value || 'you' })} /></label>
          <AvatarPicker value={avatarOf(p)} onChange={(avatar) => update({ avatar })} /></div>
      </details>
      <details><summary>Choose what your cards say</summary>
        <p>Show an app’s name, swap it for its category, or hide it. Hidden time still counts in your total. Dating and money apps start as a category.</p>
        <ul className="app-list">{rows.map((a) => <li key={a.name}><i style={{ background: CATS[a.cat].color }} /><b>{a.name}</b><span>{a.daily == null ? '' : `${fmt(a.daily)} a day`}</span>
          <div role="group" aria-label={a.name}>{Object.entries(MODES).map(([mode, label]) => <button key={mode} aria-pressed={a.mode === mode} onClick={() => setMode(a.name, mode)}>{label}</button>)}</div></li>)}</ul>
      </details>
    </Window>
    <div className="after-wrap"><h2>Then compare with friends.</h2>
      <Friends p={p} label="Start a room" /></div>
  </Shell>;
}

export function CreateRoom({ p, label = 'Start a room', className = 'btn alt' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const create = async () => {
    setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ member: sanitizeMember(redact(p)) }) });
      const j = await res.json();
      if (!res.ok) throw new Error();
      store.setRoom(j.code, j.memberId, j.publicId);
      go(`/r/${j.code}`);
    } catch { setErr('The room couldn’t be made. Check your connection and try again.'); setBusy(false); }
  };
  return <><button className={className} disabled={busy} onClick={create}>{busy ? 'Making the room…' : label}</button>{err && <span role="alert" className="form-error">{err}</span>}</>;
}

function Wrap() {
  const [p] = useState(store.me);
  const cards = useMemo(() => (p ? referenceDeck(redact(p)) : []), [p]);
  useEffect(() => { if (!p) go('/start', true); }, [p]);
  if (!p) return null;
  return <div className="ref-site site-page"><Scenery clouds /><ReferenceStory cards={cards} name={`chronic-${p.name}`} onClose={() => go('/me')}
    exit={<><Link to="/keepsake" className="btn">Make my keepsake</Link><Friends p={p} /></>} /></div>;
}

function Friends({ p, label = 'Compare with friends' }) {
  const pending = store.pending();
  return pending ? <Link to={`/r/${pending}`} className="btn alt">Join room {pending}</Link> : <CreateRoom p={p} label={label} />;
}

function Keepsake() {
  const [p] = useState(store.me);
  return <Shell step={2}>
    <h1>Make it<br /><em>yours</em>.</h1>
    <Window title="keepsake.exe" className="studio-window"><Suspense fallback={<p>Opening the studio…</p>}><Studio exit={p && <Friends p={p} />} /></Suspense></Window>
  </Shell>;
}

function NotFound() {
  return <Shell><Window title="404.exe"><h1>Nothing swims here.</h1><p>That page doesn’t exist.</p><Link className="btn" to="/">Go home</Link></Window></Shell>;
}
