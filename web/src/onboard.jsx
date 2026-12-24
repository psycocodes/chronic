// A small stepper, and the exact screens people will see on their phone.
import { useState } from 'react';
import { Icon, TitleBar } from './ui.jsx';

export function Stepper({ steps, label }) {
  const [{ index: i, back }, setStep] = useState({ index: 0, back: false });
  const setI = (index) => setStep({ index, back: index < i });
  const s = steps[i];
  return <section className="win stepper" aria-label={label}>
    <TitleBar>setup.exe</TitleBar>
    <ol className="step-tabs">{steps.map((st, j) => <li key={st.title}><button onClick={() => setI(j)} aria-current={j === i ? 'step' : undefined}><b>{j < i ? '✓' : j + 1}</b>{st.short}</button></li>)}</ol>
    <div className="step-body" key={i} style={{ '--step-enter': back ? '-18px' : '18px' }}>
      <div className="step-text">
        <h2>{s.title}</h2>
        {s.body}
        <div className="step-actions">
          {s.action}
          {i < steps.length - 1 && <button className={s.action ? 'btn quiet' : 'btn'} onClick={() => setI(i + 1)}>{s.next}<Icon name="next" /></button>}
          {i > 0 && <button className="link" onClick={() => setI(i - 1)}><Icon name="back" />Back</button>}
        </div>
      </div>
      <Phones>{s.phones}</Phones>
      {s.stuck && <div className="step-stuck">{s.stuck}</div>}
    </div>
  </section>;
}

/** Screens in order. The captions say what to do, so the drawings themselves stay out of screen readers. */
export const Phones = ({ children }) => <ol className="phones">{children}</ol>;

/** Something to paste elsewhere, with a button that copies it. */
export function CopyText({ text, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the text can still be selected by hand */ } };
  return <div className="copy-text"><textarea readOnly value={text} rows="5" aria-label={label} onFocus={(e) => e.target.select()} /><button type="button" className="btn quiet" onClick={copy}><span role="status">{copied ? 'Copied' : 'Copy'}</span><Icon name="copy" /></button></div>;
}

const Phone = ({ children, caption, className = '' }) => <li className="phone-fig">
  <div className={`phone ${className}`} aria-hidden="true"><div className="ph-status"><span>9:41</span><i /></div>{children}</div><p><span>{caption}</span></p>
</li>;
/** The thing to press, with an arrow on it. */
const Tap = ({ children, className = '', style }) => <span className={`tap ${className}`} style={style}>{children}</span>;
const Lines = ({ n = 2 }) => <span className="ph-lines">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;

/** A real screen, with private parts blurred. `at` is what to press: left, top, width and height in %. */
const Shot = ({ src, at: [left, top, width, height], ios, children }) => <Phone className={ios ? 'is-shot is-ios' : 'is-shot'} caption={children}><div><img src={`/assets/guide/${src}.webp`} alt="" loading="lazy" />
  <Tap className="spot" style={{ left: left + '%', top: top + '%', width: width + '%', height: height + '%' }} /></div></Phone>;

export const AndroidScreens = {
  Download: () => <Shot src="android-settings" at={[66, 78, 20, 5]}>Open <b>chronic.apk</b> when it lands, then tap <b>Settings</b>.</Shot>,
  AllowSource: () => <Shot src="android-source" at={[82, 35, 13, 6]}>Turn on <b>Allow from this source</b>, then go back.</Shot>,
  Install: () => <Shot src="android-install" at={[64.5, 71, 22.5, 7]}>Tap <b>Install</b>, then <b>Open</b>.</Shot>,
  Open: () => <Shot src="android-open" at={[3.5, 36, 93, 8]}>In Chronic, tap <b>Open Usage Access</b>.</Shot>,
  Usage: () => <Shot src="android-on" at={[82, 35, 13, 6]}>Turn the switch on. If you see a list of apps first, pick <b>Chronic</b>.</Shot>,
  Locked: () => <Shot src="android-locked" at={[3, 33.5, 94, 12]}>Tap the greyed-out switch anyway.</Shot>,
  Denied: () => <Shot src="android-denied" at={[70, 79.5, 18, 7]}>It says <b>App was denied access</b>. That’s what you want. Tap <b>Close</b>.</Shot>,
  Restricted: () => <Shot src="android-restricted" at={[54, 10.5, 44, 5.5]}>In Chronic, tap <b>Open App info</b>. Then <b>⋮</b> at the top right, and <b>Allow restricted settings</b>.</Shot>,
  Ready: ({ send }) => <Shot src="android-ready" at={send ? [3.5, 40.5, 93, 8] : [3.5, 32, 93, 8]}>Tap <b>{send ? 'Send to my computer' : 'Open on this phone'}</b>.</Shot>,
  Code: () => <Shot src="android-code" at={[4.5, 54.5, 41, 6]}>If your phone shows a code, type it at the top of this page.</Shot>,
};

export const IosScreens = {
  Get: ({ name }) => <Phone className="is-ios ph-get" caption={<>Shortcuts opens. Tap <b>Add Shortcut</b>.</>}><div className="ph-bar"><span>✕</span></div><b className="ph-tile">{name}</b><Lines n={3} /><Tap className="wide">＋ Add Shortcut</Tap></Phone>,
  Add: () => <Phone className="is-ios" caption={<>Open <b>Shortcuts</b> and tap <b>+</b>.</>}><div className="ph-bar"><span /><Tap>＋</Tap></div><b className="ph-title">Shortcuts</b><div className="ph-tiles"><span /><span /><span /><span /></div></Phone>,
  Build: ({ name }) => <Phone className="is-ios" caption="Add the actions in this order.">
    <b className="ph-title is-small">{name}</b><ol className="ph-actions">{['Get App & Website Activity', 'Repeat with Each', 'Text', 'Combine Text', 'URL Encode', 'Text', 'Open URLs'].map((action, i) => <li key={i} className={i === 2 ? 'is-inside' : ''}>{action}</li>)}</ol></Phone>,
  LastWeek: () => <Shot ios src="ios-actions" at={[15.5, 43, 37, 5]}>Tap <b>Today</b> and change it to <b>Last week</b>.</Shot>,
  Library: ({ name }) => <Shot ios src="ios-library" at={[4, 20.2, 44.5, 17.6]}>Tap <b>{name}</b>.</Shot>,
  Edit: ({ name }) => <Shot ios src="ios-menu" at={[8, 43.6, 56, 6]}>Hold <b>{name}</b> and tap <b>Edit</b>.</Shot>,
  Allow: ({ name }) => <Phone className="is-ios" caption={<>iPhone asks once. Tap <b>Allow</b>.</>}><div className="ph-page"><Lines n={4} /></div><div className="ph-dialog"><b>“{name}” would like to use your Screen Time data</b><div><span>Don’t Allow</span><Tap>Allow</Tap></div></div></Phone>,
  Ready: () => <Phone className="is-ios ph-chronic" caption="Your wrap opens in Safari."><img className="ph-folder" src="/assets/reference/open-wrap-fish.png" alt="" /><b className="ph-title">It’s wrapped.</b><Tap className="wide">Play my wrap</Tap></Phone>,
};

export const Action = ({ icon, title, children }) => <li><span aria-hidden="true">{icon}</span><div><b>{title}</b><p>{children}</p></div></li>;
