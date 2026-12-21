import { useEffect, useMemo, useState } from 'react';
import { Link, QR, go, usePath, store, APK, androidConnect, iosRun, platform, SHORTCUT_ICLOUD, SHORTCUT_NAME, EMOJIS } from './ui.jsx';
import { rawFromHash, normalize, redact, fmt } from './lib/payload.js';
import { CATS, SENSITIVE } from './lib/categories.js';
import { ROOM_RE, sanitizeMember } from './lib/sanitize.js';
import { referenceDeck } from './lib/reference-deck.js';
import { Debug, ReferenceHome, ReferenceNav } from './reference-home.jsx';
import { ReferenceStory } from './reference-player.jsx';
import { Manual } from './reference-import.jsx';
import Room from './Room.jsx';
import { Chron, chronOf } from './mascot.jsx';
import { Stepper, AndroidScreens, IosScreens, Action } from './onboard.jsx';

export default function App() {
  const path = usePath();
  const room = path.match(/^\/r\/([A-Za-z2-9]{6})$/)?.[1]?.toUpperCase();
  if (room) return <Room key={room} code={room} />;
  if (path === '/' || path === '/connect/manual') return <ReferenceHome>
    {path === '/connect/manual' && <Manual onImport={finishImport} />}
  </ReferenceHome>;
  const pages = { '/connect/android': ConnectAndroid, '/connect/ios': ConnectIos, '/import': Import, '/me': Me, '/wrap': Wrap, '/downloads': Downloads, '/demo': Debug, '/debug': Debug };
  const Page = pages[path] || NotFound;
  return <Page />;
}

function Shell({ children }) {
  return <div className="ref-site ref-setup-page">
    <ReferenceNav><a href="/#setup">Setup</a><Link to="/debug">Design preview</Link></ReferenceNav>
    <main className="page ref-setup-content">{children}</main>
  </div>;
}

function ConnectAndroid() {
  const q = new URLSearchParams(location.search);
  const room = q.get('room') || store.pending();
  const missing = q.get('missing');
  const onAndroid = platform() === 'android';
  const openApp = onAndroid && <a className="btn pink" href={androidConnect(room)}>open chronic →</a>;
  const steps = [
    { title: 'get the chronic app', short: 'get app', next: onAndroid ? 'installed' : 'scanned & installed',
      body: <>
        <p>{onAndroid ? 'download it (≈1 MB, no internet permission).' : 'scan the QR with your android phone to download it (≈1 MB, no internet permission).'}</p>
        <p>android will warn about installing from your browser — that's normal. tap <b>settings</b> → turn on <b>allow from this source</b> → go back → <b>install</b>.</p>
        {!onAndroid && <div style={{ marginTop: 14 }}><QR text={`${location.origin}${APK.app}`} label="scan to download chronic.apk" /></div>}
      </>,
      action: onAndroid && <a className="btn lime" href={APK.app} download>download chronic.apk</a>,
      phones: <><AndroidScreens.download /><AndroidScreens.allowSource /></> },
    { title: 'open chronic, tap "open usage access →"', short: 'usage access',
      body: <p>open the app. it jumps you to the right settings page — find <b>Chronic</b> in the list if it isn't already open.</p>,
      action: openApp, phones: AndroidScreens.chronic('usage') },
    { title: 'flip "Permit usage access" on', short: 'flip switch',
      body: <>
        <p>turn on <b>Permit usage access</b> / <b>Allow usage tracking</b>. android will warn you — that's how every screen-time app works.</p>
        <p className="warn" style={{ marginTop: 12 }}><b>switch greyed out / "restricted setting"? 🔒</b> android 13+ blocks this for apps installed from a browser. in chronic tap <b>open app info →</b> → <b>⋮</b> (top-right) → <b>Allow restricted settings</b> → confirm with your PIN. then flip the switch again.</p>
      </>,
      phones: <><AndroidScreens.usage /><AndroidScreens.restricted /></> },
    { title: 'press back, tap "see my wrap →"', short: 'see wrap',
      body: <>
        <p>back in chronic the screen updates by itself. tap <b>see my wrap →</b> — it opens this site with your stats tucked inside the link (the app never uploads anything).</p>
        <p className="note" style={{ marginTop: 10 }}>why a whole year? android keeps ≈ rolling yearly buckets per app (approximate, uninstalled apps missing), but the exact per-day detail only goes back ~7–10 days. you get both.</p>
      </>,
      action: openApp, phones: AndroidScreens.chronic('wrap') },
  ];
  return (
    <Shell>
      <div className="connect-head">
        <div>
          <span className="sticker lime">android · 4 steps · ~2 min</span>
          <h2 className="page-h">connect your<br /><span style={{ color: 'var(--lime)' }}>android.</span></h2>
        </div>
        <Chron cat="plain" level={2} pose="cheer" dark size={110} label="Chron, the mascot, cheering you on" />
      </div>
      {missing && <p className="warn" style={{ marginTop: 18 }}>looks like the chronic app isn't installed yet. do step 1, then come back and tap "open chronic".</p>}
      {onAndroid && !missing && <p className="note" style={{ marginTop: 10 }}>already installed? <a href={androidConnect(room)}>open chronic →</a></p>}
      {room && <p className="note" style={{ marginTop: 10 }}>you'll land in room <b>{room}</b> afterwards ✓</p>}
      <Stepper steps={steps} label="Connect Android in 4 steps" />
      <div className="panel section">
        <b>no android?</b>
        <p className="sub" style={{ fontSize: 15 }}><Link to="/connect/ios">iphone shortcut</Link> · <Link to="/connect/manual">type it in by hand</Link> · <Link to="/demo">see a demo</Link></p>
      </div>
    </Shell>
  );
}

function ConnectIos() {
  const room = new URLSearchParams(location.search).get('room') || store.pending();
  const site = location.origin;
  const onIos = platform() === 'ios';
  const recipe = (
    <ol className="sc-list" id="recipe">
      <Action icon="⚙︎" color="#8e8e93" title={<>new shortcut → name it <code>{SHORTCUT_NAME}</code></>}>open <b>Shortcuts</b> → <b>+</b>. tap ⓘ → <b>Receive: Text</b>, <b>If there's no input: Continue</b> (this carries your room code).</Action>
      <Action icon="⏳" color="#5e5ce6" title="Get App & Website Data">Screen Time · range <b>Last 7 Days</b> · type <b>Apps</b>. allow access when asked.</Action>
      <Action icon="🔁" color="#8e8e93" title="Repeat with Each">item in <b>Screen Time data</b></Action>
      <Action icon="📝" color="#ff9f0a" title="Text (inside the repeat)"><code>[Repeat Item › App]::[Repeat Item › Duration]</code><br />pick the app name and the duration in seconds from the variable menu.</Action>
      <Action icon="🧩" color="#ff9f0a" title="Combine Text">Repeat Results · separator <b>New Lines</b></Action>
      <Action icon="🔗" color="#0a84ff" title="URL Encode">the Combined Text</Action>
      <Action icon="📝" color="#ff9f0a" title="Text"><code>{site}/import#days=7&room=[Shortcut Input]&ios=[URL Encoded Text]</code></Action>
      <Action icon="🧭" color="#0a84ff" title="Open URLs">done — run it. 🎉</Action>
    </ol>
  );
  const steps = [
    { title: SHORTCUT_ICLOUD ? 'add the shortcut' : 'build the shortcut (once, ~2 min)', short: 'shortcut',
      body: SHORTCUT_ICLOUD ? <p>one tap adds <b>{SHORTCUT_NAME}</b> to your Shortcuts app. apple doesn't let websites or apps export screen time — but a Shortcut can.</p>
        : <><p>apple doesn't let websites or apps export screen time — but a Shortcut can. build these 8 actions in the Shortcuts app:</p>{recipe}</>,
      action: SHORTCUT_ICLOUD ? <a className="btn pink" href={SHORTCUT_ICLOUD}>add the shortcut</a> : null,
      next: SHORTCUT_ICLOUD ? 'added' : 'built it',
      phones: IosScreens.library(SHORTCUT_NAME) },
    { title: 'run it, tap Allow', short: 'run it',
      body: <><p>it reads your last 7 days and opens this site with the numbers in the link (never sent to a server). the first time, iOS asks for Screen Time access — tap <b>Allow</b>.</p>
        {!onIos && <div style={{ marginTop: 14 }}><QR text={`${site}/connect/ios${room ? `?room=${room}` : ''}`} label="open this page on your iphone" /></div>}</>,
      action: <a className="btn pink" href={iosRun(room)}>run it →</a>,
      phones: IosScreens.allow(SHORTCUT_NAME) },
    { title: 'your wrap opens', short: 'wrap',
      body: <><p>safari opens with your stats. pick a name + face, choose what friends can see, hit play.</p>
        <p className="note" style={{ marginTop: 10 }}>durations can be seconds or "1h 12m" — we parse both. older iOS? use <Link to="/connect/manual">type it in</Link>.</p></>,
      action: onIos && <a className="btn lime" href={iosRun(room)}>run it again →</a>,
      phones: IosScreens.wrap() },
  ];
  return (
    <Shell>
      <div className="connect-head">
        <div>
          <span className="sticker">iphone · ios 26+ · 3 steps</span>
          <h2 className="page-h">connect your<br /><span style={{ color: 'var(--pink)' }}>iphone.</span></h2>
        </div>
        <Chron cat="plain" level={2} pose="cheer" dark size={110} label="Chron, the mascot, cheering you on" />
      </div>
      {room && <p className="note" style={{ marginTop: 10 }}>you'll land in room <b>{room}</b> afterwards ✓</p>}
      <Stepper steps={steps} label="Connect iPhone in 3 steps" />
      <div className="panel section">
        <b>what the link looks like</b>
        <p className="note" style={{ marginTop: 8, wordBreak: 'break-all' }}>{site}/import#days=7&ios=Instagram%3A%3A27300%0ATikTok%3A%3A…</p>
        <Link className="btn sm ghost" style={{ marginTop: 10 }} to="/debug?profile=ios">Preview iPhone cards</Link>
        {SHORTCUT_ICLOUD && <details style={{ marginTop: 12 }}><summary className="note">rather build it yourself? the recipe</summary>{recipe}</details>}
      </div>
    </Shell>
  );
}

function finishImport(raw, room) {
  const prev = store.me();
  const p = normalize(raw, prev?.name || 'you');
  p.emoji = prev?.emoji || '🫠';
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
      if (!r) throw new Error('No data in this link.');
      if (!r.raw.apps?.length) throw new Error('The data came through empty. Check that Screen Time access is allowed.');
      finishImport(r.raw, r.room);
    } catch (e) { setErr(e.message); }
  }, [hash]);
  return <Shell>{err ? <div className="warn">couldn't read that link: {err} <Link to="/">go home</Link></div> : <h2>reading your data…</h2>}</Shell>;
}

function Me() {
  const [p, setP] = useState(store.me);
  const pending = store.pending();
  useEffect(() => { if (!p) go('/', true); }, [p]);
  if (!p) return null;
  const update = (patch) => { const n = { ...p, ...patch }; setP(n); store.setMe(n); };
  // One visibility choice per app name, applied to both the 7-day list and the year list.
  const setMode = (name, mode) => update({
    apps: p.apps.map((a) => (a.name === name ? { ...a, mode } : a)),
    ...(p.topDataApp?.name === name ? { topDataApp: { ...p.topDataApp, mode } } : {}),
    ...(p.oldestApp?.name === name ? { oldestApp: { ...p.oldestApp, mode } } : {}),
    ...(p.year ? { year: { ...p.year, top: p.year.top.map((t) => (t.name === name ? { ...t, mode } : t)) } } : {}),
  });
  const longest = redact(p).longest;
  const rows = [...p.apps.slice(0, 15), ...(p.year?.top || []).filter((t) => !p.apps.some((a) => a.name === t.name))];
  for (const app of [p.topDataApp, p.oldestApp]) {
    if (app && !rows.some((row) => row.name === app.name)) rows.push({ ...app, mode: app.mode || (SENSITIVE.has(app.cat) ? 'cat' : 'show') });
  }
  return (
    <Shell>
      <ol className="progress" aria-label="Progress">
        <li className="done"><b>✓</b>phone connected</li>
        <li className="on" aria-current="step"><b>2</b>vibe check</li>
        <li><b>3</b>play your wrap</li>
        <li><b>4</b>drag friends in</li>
      </ol>
      <div className="connect-head">
        <div>
          <span className="sticker cyan">{p.src} · {p.days} day{p.days > 1 ? 's' : ''} · {fmt(p.dailySecs)}/day{p.year ? ' · ≈ year too' : ''}</span>
          <h2 className="page-h">got it. <span style={{ color: 'var(--lime)' }}>quick vibe check</span> before the reveal.</h2>
        </div>
        <figure className="me-chron"><Chron cat="plain" level={chronOf(p).level} night={chronOf(p).night} dark size={120} label="Your Chron, waiting to get dressed" /><figcaption className="note">your chron is getting dressed…<br />(archetype revealed in the wrap)</figcaption></figure>
      </div>
      <div className="grid2" style={{ marginTop: 26 }}>
        <div className="panel" style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <label className="field"><span>what should your friends call you?</span><input className="input" maxLength={24} value={p.name} onChange={(e) => update({ name: e.target.value })} /></label>
          <div className="field"><span>pick your face</span><div className="emojis">{EMOJIS.map((e) => <button key={e} aria-pressed={p.emoji === e} onClick={() => update({ emoji: e })} aria-label={`Emoji ${e}`}>{e}</button>)}</div></div>
          {longest && <p className="note">Longest recorded session: {longest.name} · {fmt(longest.secs)}</p>}
          <div className="row" style={{ marginTop: 6 }}>
            <Link to="/wrap" className="btn lime big-cta">▶ play my wrap</Link>
            {pending ? <Link to={`/r/${pending}`} className="btn pink">join room {pending} →</Link> : <CreateRoom p={p} />}
          </div>
        </div>
        <div className="panel">
          <b style={{ fontSize: 20 }}>what's on your card</b>
          <p className="note" style={{ margin: '6px 0 14px' }}>show the name, swap it for its category ("a dating app"), or hide it from shared cards. hidden time still counts in your total. dating & money apps start masked.</p>
          <div className="applist">
            {rows.map((a) => (
              <div className="approw" key={a.name}>
                <div className="nm"><span className="dot" style={{ background: CATS[a.cat].color }} /><b>{a.name}</b><span className="note">{a.daily == null ? ' · recorded' : fmt(a.daily) + (p.apps.includes(a) ? '' : ' · yearly bucket')}</span></div>
                <div className="seg" role="group" aria-label={`Visibility for ${a.name}`}>{['show', 'cat', 'hide'].map((m) => <button key={m} aria-pressed={a.mode === m} onClick={() => setMode(a.name, m)}>{m === 'cat' ? 'category' : m}</button>)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function CreateRoom({ p, label = 'start a room →', className = 'btn pink' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const create = async () => {
    setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ member: sanitizeMember(redact(p)) }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      store.setRoom(j.code, j.memberId, j.publicId);
      go(`/r/${j.code}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return <>{<button className={className} disabled={busy} onClick={create}>{busy ? 'making it…' : label}</button>}{err && <span className="note" style={{ color: 'var(--orange)' }}>{err}</span>}</>;
}

function Wrap() {
  const [p] = useState(store.me);
  const cards = useMemo(() => (p ? referenceDeck(redact(p)) : []), [p]);
  useEffect(() => { if (!p) go('/', true); }, [p]);
  if (!p) return null;
  const pending = store.pending();
  return <div className="ref-site"><ReferenceStory cards={cards} name={p.name} onClose={() => go('/me')} exit={pending ? <Link to={`/r/${pending}`} className="btn pink sm">join room {pending}</Link> : <CreateRoom p={p} className="btn pink sm" label="start a room →" />} /></div>;
}

function Downloads() {
  return (
    <Shell>
      <h2 style={{ fontSize: 'clamp(40px,7vw,80px)', letterSpacing: '-.05em', lineHeight: .9, fontWeight: 800 }}>the <span style={{ color: 'var(--lime)' }}>app</span>.</h2>
      <div className="grid2" style={{ marginTop: 26 }}>
        <div className="panel" style={{ display: 'grid', gap: 14, justifyItems: 'start' }}>
          <h3 style={{ fontSize: 30, letterSpacing: '-.04em' }}>the wrap bridge</h3>
          <p className="sub" style={{ fontSize: 15, marginTop: 0 }}>reads usage access, opens your wrap in the browser. ~1 MB. no INTERNET permission.</p>
          <QR text={`${location.origin}${APK.app}`} label="scan to download chronic.apk" />
          <a className="btn lime sm" href={APK.app} download>download chronic.apk</a>
        </div>
      </div>
      <p className="warn" style={{ marginTop: 20 }}>sideloaded apps hit android's <b>restricted settings</b> wall when you enable usage access. fix: settings → apps → (the app) → ⋮ → <b>allow restricted settings</b>, then enable usage access again.</p>
      <div className="section panel">
        <h3 style={{ fontSize: 28, letterSpacing: '-.04em' }}>iphone? 🍎</h3>
        <p className="sub">no app needed — it's an Apple Shortcut. <Link to="/connect/ios">get the shortcut →</Link></p>
      </div>
    </Shell>
  );
}

function NotFound() { return <Shell><h2>404 — touch grass? <Link to="/">go home</Link></h2></Shell>; }
