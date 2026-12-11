import { useEffect, useMemo, useState } from 'react';
import { Nav, Link, QR, go, usePath, store, APK, androidConnect, iosRun, platform, SHORTCUT_ICLOUD, SHORTCUT_NAME, EMOJIS } from './ui.jsx';
import { rawFromHash, normalize, redact, fmt } from './lib/payload.js';
import { CATS } from './lib/categories.js';
import { DEMO_ANDROID, DEMO_IOS_TEXT } from './lib/demo.js';
import { parseIosText } from './lib/payload.js';
import { wrapCards, Story } from './cards.jsx';
import Room from './Room.jsx';
import { Chron, chronOf } from './mascot.jsx';
import { Stepper, AndroidScreens, IosScreens, Action, Phone } from './onboard.jsx';

export default function App() {
  const path = usePath();
  const room = path.match(/^\/r\/([A-Za-z2-9]{6})$/)?.[1]?.toUpperCase();
  if (room) return <Room code={room} />;
  const pages = { '/': Home, '/connect/android': ConnectAndroid, '/connect/ios': ConnectIos, '/connect/manual': Manual, '/import': Import, '/me': Me, '/wrap': Wrap, '/downloads': Downloads, '/demo': Demo };
  const Page = pages[path] || NotFound;
  return <Page />;
}

function Shell({ children }) { return <div className="page"><Nav />{children}</div>; }

function Home() {
  const [code, setCode] = useState('');
  const p = platform();
  const pending = store.pending();
  const primary = p === 'ios' ? ['/connect/ios', 'btn pink', '🍎 connect my iphone'] : ['/connect/android', 'btn lime', '🤖 connect my android'];
  return (
    <Shell>
      <section className="hero">
        <div>
          <span className="sticker lime">screen time wrapped · android + iphone</span>
          <h1 style={{ marginTop: 18 }}>how <em>chronically</em><br />online are<br />you, <span className="strike">actually?</span></h1>
          <p className="lede">connect your phone, get a wrapped-style story of your screen time, then drop a link in the gc and find out who's the most cooked.</p>
          <div className="ctas">
            {p === 'desktop' ? <>
              <Link to="/connect/android" className="btn lime">🤖 android</Link>
              <Link to="/connect/ios" className="btn pink">🍎 iphone</Link>
            </> : <Link to={primary[0]} className={primary[1]}>{primary[2]} →</Link>}
            <Link to="/demo" className="btn ghost">see a demo first</Link>
          </div>
          <p className="note" style={{ marginTop: 12 }}>{p === 'desktop' ? 'pick your phone · ~2 minutes · no login' : `looks like you're on ${p === 'ios' ? 'an iphone' : 'android'} · ~2 minutes · no login · `}{p !== 'desktop' && <Link to={p === 'ios' ? '/connect/android' : '/connect/ios'}>other phone?</Link>}</p>
          {pending && <p className="note" style={{ marginTop: 10 }}>joining room <b>{pending}</b> after you connect ✓</p>}
        </div>
        <div className="hero-cast" aria-hidden>
          <Chron cat="social" level={4} night delay={0.1} dark className="c1" />
          <Chron cat="shortvid" level={5} delay={0.25} dark className="c2" />
          <Chron cat="music" level={1} delay={0.4} dark className="c3" />
          <span className="sticker c-tag" style={{ transform: 'rotate(5deg)' }}>meet chron. it's your phone, gone soft.</span>
        </div>
      </section>
      <ol className="howto">
        {[['connect your phone', 'android helper app or an iphone shortcut. 2 minutes.', 'plain', 1], ['watch your wrap', 'cooked-o-meter, your #1 app, your archetype, ≈ your whole year.', 'browser', 4], ['drag your friends', 'make a room, send the link, find out who\'s more cooked.', 'messaging', 2]].map(([t, d, c, l], i) => (
          <li key={t}><Chron cat={c} level={l} size={64} dark delay={0.2 + i * 0.12} /><div><b><span>{i + 1}</span>{t}</b><p>{d}</p></div></li>))}
      </ol>
      <div className="marquee" aria-hidden><span>{Array(2).fill(['doomscroller', 'group-chat goblin', 'brainrot royalty', 'tab hoarder', 'photo dump curator', 'prompt goblin', 'nocturnal grinder']).flat().flatMap((t, i) => [t, <i key={i}>✦</i>])}</span></div>
      <section className="tiles">
        <Link to="/connect/android" className="tile a"><div><span className="sticker paper">exact 7–10 days + ≈ year</span><h3 style={{ marginTop: 14 }}>android</h3><p>tiny helper app reads usage access, sends it straight to your browser. no internet permission.</p></div><span className="big">🤖</span></Link>
        <Link to="/connect/ios" className="tile b"><div><span className="sticker paper">ios 26+</span><h3 style={{ marginTop: 14 }}>iphone</h3><p>one apple shortcut pulls your screen time and opens your wrap. no app store app.</p></div><span className="big">🍎</span></Link>
        <Link to="/connect/manual" className="tile c"><div><span className="sticker lime">any phone</span><h3 style={{ marginTop: 14 }}>type it in</h3><p>copy your top apps from screen time / digital wellbeing. 60 seconds.</p></div><span className="big">⌨️</span></Link>
      </section>
      <section className="section grid2">
        <div className="panel">
          <h2 style={{ fontSize: 34 }}>got a <em>room code?</em></h2>
          <p className="sub">a friend sent you a code or a QR? join their room and get blended.</p>
          <form className="row" style={{ marginTop: 16 }} onSubmit={(e) => { e.preventDefault(); if (/^[A-Za-z2-9]{6}$/.test(code)) go(`/r/${code.toUpperCase()}`); }}>
            <input className="input mono" style={{ flex: 1, textTransform: 'uppercase', letterSpacing: '.2em' }} maxLength={6} placeholder="ABC234" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Room code" />
            <button className="btn lime">join →</button>
          </form>
        </div>
        <div className="panel">
          <h2 style={{ fontSize: 34 }}>what leaves <em>your phone?</em></h2>
          <p className="sub">your raw usage stays on your device / in this browser. only when you join a room does a summary you approved (daily avg, categories, top apps — with sensitive ones masked or hidden) get uploaded.</p>
          {p === 'desktop' && <div style={{ marginTop: 16 }}><QR text={location.origin} label="on a laptop? scan this with your phone" /></div>}
        </div>
      </section>
    </Shell>
  );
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
      <div className="grid2 section">
        <div className="panel">
          <b>nerd mode: usage inspector</b>
          <p className="sub" style={{ fontSize: 15 }}>the full data probe app we built to see everything android exposes (events, buckets, sessions, network, storage). exports JSON. 11.5 MB.</p>
          <a className="btn sm ghost" style={{ marginTop: 12 }} href={APK.inspector} download>download usage-inspector.apk</a>
        </div>
        <div className="panel">
          <b>no android?</b>
          <p className="sub" style={{ fontSize: 15 }}><Link to="/connect/ios">iphone shortcut</Link> · <Link to="/connect/manual">type it in by hand</Link> · <Link to="/demo">see a demo</Link></p>
        </div>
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
        <a className="btn sm ghost" style={{ marginTop: 10 }} href={`/import#days=7&ios=${encodeURIComponent(DEMO_IOS_TEXT)}`}>try with fake iphone data</a>
        {SHORTCUT_ICLOUD && <details style={{ marginTop: 12 }}><summary className="note">rather build it yourself? the recipe</summary>{recipe}</details>}
      </div>
    </Shell>
  );
}

function Manual() {
  const [rows, setRows] = useState([{ n: '', h: '', m: '' }, { n: '', h: '', m: '' }, { n: '', h: '', m: '' }]);
  const set = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const valid = rows.filter((r) => r.n.trim() && (+r.h || +r.m));
  const submit = () => finishImport({ v: 1, src: 'manual', days: 1, apps: valid.map((r) => ({ n: r.n.trim(), s: (+r.h || 0) * 3600 + (+r.m || 0) * 60 })) });
  return (
    <Shell>
      <span className="sticker lime">any phone</span>
      <h2 style={{ marginTop: 14, fontSize: 'clamp(40px,7vw,72px)', letterSpacing: '-.05em', lineHeight: .9, fontWeight: 800 }}>type in your<br />daily averages.</h2>
      <div className="manual-wrap">
      <div>
      <ol className="mini-steps">
        <li><i>1</i>open <b>Screen Time</b> (iPhone) or <b>Digital Wellbeing</b> (Android)</li>
        <li><i>2</i>switch to the <b>week</b> view</li>
        <li><i>3</i>copy each top app's <b>daily average</b> below</li>
      </ol>
      <div className="manual panel" style={{ marginTop: 18, maxWidth: 620 }}>
        <div className="mr note"><span>app</span><span>hours</span><span>mins</span><span /></div>
        {rows.map((r, i) => (
          <div className="mr" key={i}>
            <input className="input" placeholder={['Instagram', 'YouTube', 'WhatsApp'][i] || 'app'} value={r.n} onChange={(e) => set(i, 'n', e.target.value)} aria-label={`App ${i + 1} name`} />
            <input className="input" inputMode="numeric" value={r.h} onChange={(e) => set(i, 'h', e.target.value.replace(/\D/g, '').slice(0, 2))} aria-label={`App ${i + 1} hours`} />
            <input className="input" inputMode="numeric" value={r.m} onChange={(e) => set(i, 'm', e.target.value.replace(/\D/g, '').slice(0, 2))} aria-label={`App ${i + 1} minutes`} />
            <button className="chip" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label={`Remove app ${i + 1}`}>✕</button>
          </div>
        ))}
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn sm ghost" onClick={() => setRows((r) => [...r, { n: '', h: '', m: '' }])}>+ add app</button>
          <button className="btn lime" disabled={valid.length < 1} onClick={submit}>make my wrap →</button>
        </div>
      </div>
      </div>
      <div className="phones" aria-hidden>
        <Phone caption="week view → daily average" dark>
          <div className="ph-title">Week</div>
          <div className="ph-small" style={{ marginTop: 0 }}>Daily Average</div>
          <div className="ph-h" style={{ fontSize: 26 }}>5h 12m</div>
          <div className="ph-bars">{[50, 72, 40, 88, 64, 96, 58].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
          {[['Instagram', '1h 40m'], ['YouTube', '1h 5m'], ['WhatsApp', '48m']].map(([n, t], i) => <div className={`ph-row ${i === 0 ? 'hl' : ''}`} key={n}><span>{n}</span><span className="mono">{t}</span></div>)}
        </Phone>
      </div>
      </div>
    </Shell>
  );
}

function finishImport(raw, room) {
  const prev = store.me();
  const p = normalize(raw, prev?.name || 'you');
  p.emoji = prev?.emoji || '🫠';
  store.setMe(p);
  if (room && room !== 'NONE') store.setPending(room);
  go('/me', true);
}

function Import() {
  const [err, setErr] = useState(null);
  useEffect(() => {
    try {
      const r = rawFromHash(location.hash);
      if (!r) throw new Error('No data in this link.');
      if (!r.raw.apps?.length) throw new Error('The data came through empty — did Screen Time access get allowed?');
      history.replaceState(null, '', '/import'); // drop the data from the address bar / history
      finishImport(r.raw, r.room);
    } catch (e) { setErr(e.message); }
  }, []);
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
    ...(p.year ? { year: { ...p.year, top: p.year.top.map((t) => (t.name === name ? { ...t, mode } : t)) } } : {}),
  });
  const rows = [...p.apps.slice(0, 15), ...(p.year?.top || []).filter((t) => !p.apps.some((a) => a.name === t.name))];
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
                <div className="nm"><span className="dot" style={{ background: CATS[a.cat].color }} /><b>{a.name}</b><span className="note">{fmt(a.daily)}{p.apps.includes(a) ? '' : ' · year'}</span></div>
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
      const res = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ member: redact(p) }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      store.setRoom(j.code, j.memberId, j.publicId);
      go(`/r/${j.code}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return <>{<button className={className} disabled={busy} onClick={create}>{busy ? 'making it…' : label}</button>}{err && <span className="note" style={{ color: 'var(--orange)' }}>{err}</span>}</>;
}

function Wrap() {
  const p = store.me();
  const cards = useMemo(() => (p ? wrapCards(redact(p)) : []), []);
  useEffect(() => { if (!p) go('/', true); }, []);
  if (!p) return null;
  const pending = store.pending();
  return <Story cards={cards} name={p.name} onClose={() => go('/me')} exit={pending ? <Link to={`/r/${pending}`} className="btn pink sm">join room {pending}</Link> : <CreateRoom p={p} className="btn pink sm" label="start a room →" />} />;
}

function Demo() {
  const [which, setWhich] = useState(null);
  const demo = useMemo(() => {
    const a = normalize(DEMO_ANDROID, 'riya'); a.emoji = '🫠';
    const i = normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'arjun'); i.emoji = '👽';
    return { android: a, ios: i };
  }, []);
  if (which) return <Story cards={wrapCards(redact(demo[which]))} name={`demo-${which}`} onClose={() => setWhich(null)} exit={<Link to="/" className="btn lime sm">do mine →</Link>} />;
  return (
    <Shell>
      <h2 style={{ fontSize: 'clamp(40px,7vw,80px)', letterSpacing: '-.05em', lineHeight: .9, fontWeight: 800 }}>pick a <span style={{ color: 'var(--lime)' }}>demo</span>.</h2>
      <div className="tiles" style={{ marginTop: 26 }}>
        <button className="tile a" style={{ textAlign: 'left' }} onClick={() => setWhich('android')}><div><span className="sticker paper">android · full data</span><h3 style={{ marginTop: 14 }}>riya's wrap</h3><p>hourly clock, unlocks, longest session, ≈ yearly receipt.</p></div><span className="big">🤖</span></button>
        <button className="tile b" style={{ textAlign: 'left' }} onClick={() => setWhich('ios')}><div><span className="sticker paper">iphone · shortcut</span><h3 style={{ marginTop: 14 }}>arjun's wrap</h3><p>what an iOS Shortcut import looks like.</p></div><span className="big">🍎</span></button>
        <Link to="/r/DEMO22" className="tile c"><div><span className="sticker lime">room</span><h3 style={{ marginTop: 14 }}>their blend</h3><p>riya × arjun, battle + blend cards.</p></div><span className="big">🫶</span></Link>
      </div>
    </Shell>
  );
}

function Downloads() {
  return (
    <Shell>
      <h2 style={{ fontSize: 'clamp(40px,7vw,80px)', letterSpacing: '-.05em', lineHeight: .9, fontWeight: 800 }}>the <span style={{ color: 'var(--lime)' }}>apps</span>.</h2>
      <div className="grid2" style={{ marginTop: 26 }}>
        {[[APK.app, 'chronic.apk', 'the wrap bridge', 'reads usage access, opens your wrap in the browser. ~1 MB. no INTERNET permission.'], [APK.inspector, 'usage-inspector.apk', 'usage inspector', 'research probe: every UsageEvents / bucket / network / storage stat android exposes, with JSON export. 11.5 MB.']].map(([href, file, title, desc]) => (
          <div className="panel" key={file} style={{ display: 'grid', gap: 14, justifyItems: 'start' }}>
            <h3 style={{ fontSize: 30, letterSpacing: '-.04em' }}>{title}</h3>
            <p className="sub" style={{ fontSize: 15, marginTop: 0 }}>{desc}</p>
            <QR text={`${location.origin}${href}`} label={`scan to download ${file}`} />
            <a className="btn lime sm" href={href} download>download {file}</a>
          </div>
        ))}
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
