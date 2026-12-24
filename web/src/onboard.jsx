// A small stepper, and drawings of the exact screens people will see on their phone. Their own avatar does the pointing.
import { createContext, useContext, useState } from 'react';
import { Avatar, Icon, TitleBar } from './ui.jsx';

const Guide = createContext(null);

export function Stepper({ steps, label, guide }) {
  const [{ index: i, back }, setStep] = useState({ index: 0, back: false });
  const setI = (index) => setStep({ index, back: index < i });
  const s = steps[i];
  return <Guide value={guide}><section className="win stepper" aria-label={label}>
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
  </section></Guide>;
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
/** The thing to press, with their avatar pointing at it. */
const Tap = ({ children, className = '', style }) => { const guide = useContext(Guide); return <span className={`tap ${className}`} style={style}>{children}<Avatar name={guide} size={34} /></span>; };
const Lines = ({ n = 2 }) => <span className="ph-lines">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;

/** A real screen, with private parts blurred. `at` is what to press: left, top, width and height in %. */
const Shot = ({ src, at: [left, top, width, height], children }) => <Phone className="is-shot" caption={children}><div><img src={`/assets/guide/android-${src}.webp`} alt="" loading="lazy" />
  <Tap className="spot" style={{ left: left + '%', top: top + '%', width: width + '%', height: height + '%' }} /></div></Phone>;

export const AndroidScreens = {
  Download: () => <Shot src="settings" at={[66, 78, 20, 5]}>Open <b>chronic.apk</b> when it lands, then tap <b>Settings</b>.</Shot>,
  AllowSource: () => <Shot src="source" at={[82, 35, 13, 6]}>Turn on <b>Allow from this source</b>, then go back.</Shot>,
  Install: () => <Shot src="install" at={[64.5, 71, 22.5, 7]}>Tap <b>Install</b>, then <b>Open</b>.</Shot>,
  Open: () => <Shot src="open" at={[3.5, 36, 93, 8]}>In Chronic, tap <b>Open Usage Access</b>.</Shot>,
  Usage: () => <Shot src="on" at={[82, 35, 13, 6]}>Turn the switch on. If you see a list of apps first, pick <b>Chronic</b>.</Shot>,
  Locked: () => <Shot src="locked" at={[3, 33.5, 94, 12]}>Tap the greyed-out switch anyway.</Shot>,
  Denied: () => <Shot src="denied" at={[70, 79.5, 18, 7]}>It says <b>App was denied access</b>. That’s what you want. Tap <b>Close</b>.</Shot>,
  Restricted: () => <Shot src="restricted" at={[54, 10.5, 44, 5.5]}>In Chronic, tap <b>Open App info</b>. Then <b>⋮</b> at the top right, and <b>Allow restricted settings</b>.</Shot>,
  Ready: ({ send }) => <Shot src="ready" at={send ? [3.5, 40.5, 93, 8] : [3.5, 32, 93, 8]}>Tap <b>{send ? 'Send to my computer' : 'Open on this phone'}</b>.</Shot>,
  Code: () => <Shot src="code" at={[4.5, 54.5, 41, 6]}>If your phone shows a code, type it at the top of this page.</Shot>,
};

export const IosScreens = {
  Add: () => <Phone className="is-ios" caption={<>Open <b>Shortcuts</b> and tap <b>+</b>.</>}><div className="ph-bar"><span /><Tap>＋</Tap></div><b className="ph-title">Shortcuts</b><div className="ph-tiles"><span /><span /><span /><span /></div></Phone>,
  Build: ({ name }) => <Phone className="is-ios" caption="Add the actions in this order.">
    <b className="ph-title is-small">{name}</b><ol className="ph-actions">{['Get App & Website Data', 'Repeat with Each', 'Text', 'Combine Text', 'URL Encode', 'Text', 'Open URLs'].map((action, i) => <li key={i} className={i === 2 ? 'is-inside' : ''}>{action}</li>)}</ol></Phone>,
  Library: ({ name }) => <Phone className="is-ios" caption={<>Tap <b>{name}</b>.</>}><b className="ph-title">Shortcuts</b><div className="ph-tiles"><Tap>{name}</Tap><span /><span /><span /></div></Phone>,
  Allow: ({ name }) => <Phone className="is-ios" caption={<>iPhone asks once. Tap <b>Allow</b>.</>}><div className="ph-page"><Lines n={4} /></div><div className="ph-dialog"><b>“{name}” would like to use your Screen Time data</b><div><span>Don’t Allow</span><Tap>Allow</Tap></div></div></Phone>,
  Ready: () => <Phone className="is-ios ph-chronic" caption="Your wrap opens in Safari."><img className="ph-folder" src="/assets/reference/open-wrap-fish.png" alt="" /><b className="ph-title">It’s wrapped.</b><Tap className="wide">Play my wrap</Tap></Phone>,
};

export const Action = ({ icon, title, children }) => <li><span aria-hidden="true">{icon}</span><div><b>{title}</b><p>{children}</p></div></li>;
