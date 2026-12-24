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
const Tap = ({ children, className = '' }) => { const guide = useContext(Guide); return <span className={`tap ${className}`}>{children}<Avatar name={guide} size={34} /></span>; };
const Lines = ({ n = 2 }) => <span className="ph-lines">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;
const Back = ({ children, end }) => <><div className="ph-bar"><span>←</span>{end}</div><b className="ph-title">{children}</b></>;
const Fish = () => <img className="ph-icon" src="/assets/reference/open-wrap-fish.png" alt="" />;
const App = ({ name = 'Chronic', icon = <Fish />, small }) => <div className="ph-app">{icon}<span>{name}{small && <small>{small}</small>}</span></div>;
const Switch = ({ children }) => <div className="ph-row"><span>{children}</span><Tap className="toggle"><i /></Tap></div>;
const Other = () => <div className="ph-app is-other"><i className="ph-icon" /><Lines n={1} /></div>;

export const AndroidScreens = {
  Download: () => <Phone caption={<>Open <b>chronic.apk</b> when it lands, then tap <b>Settings</b>.</>}><div className="ph-page"><Lines n={4} /></div><div className="ph-dialog"><p>For your security, your phone currently isn’t allowed to install unknown apps from this source.</p><div><span>Cancel</span><Tap>Settings</Tap></div></div></Phone>,
  AllowSource: () => <Phone caption={<>Turn on <b>Allow from this source</b>, then go back.</>}><Back>Install unknown apps</Back><App name="Chrome" icon={<i className="ph-icon ph-browser" />} small="or your browser" /><Switch>Allow from this source</Switch><Lines n={3} /></Phone>,
  Install: () => <Phone caption={<>Tap <b>Install</b>, then <b>Open</b>.</>}><div className="ph-page"><Lines n={4} /></div><div className="ph-dialog is-low"><App /><p>Do you want to install this app?</p><div><span>Cancel</span><Tap>Install</Tap></div></div></Phone>,
  Open: () => <Phone className="ph-chronic" caption={<>In Chronic, tap <b>Open Usage Access</b>.</>}><b className="ph-title">Chronic</b><div className="ph-hero"><b>Your phone has receipts.</b><Fish /></div><Tap className="wide">Open Usage Access</Tap><Lines n={3} /></Phone>,
  List: () => <Phone caption={<>Find <b>Chronic</b> in the list.</>}><Back>Usage access</Back><Other /><Tap className="ph-pick"><App small="Not allowed" /></Tap><Other /><Other /></Phone>,
  Usage: () => <Phone caption={<>Turn on <b>Permit usage access</b>.</>}><Back>Usage access</Back><App /><Switch>Permit usage access</Switch><Lines n={3} /></Phone>,
  Denied: () => <Phone caption={<>Try the switch once and tap <b>OK</b>.</>}><Back>Usage access</Back><App /><div className="ph-dialog"><b>Restricted setting</b><p>For your security, this setting is currently unavailable.</p><div><span>Learn more</span><Tap>OK</Tap></div></div></Phone>,
  Info: () => <Phone caption={<>In Chronic, tap <b>Open App info</b>. Then tap <b>⋮</b>.</>}><Back end={<Tap>⋮</Tap>}>App info</Back><App /><Lines n={5} /></Phone>,
  Restricted: () => <Phone caption={<>Tap <b>Allow restricted settings</b>.</>}><Back>App info</Back><App /><div className="ph-menu"><Tap>Allow restricted settings</Tap><Lines n={1} /></div></Phone>,
  Ready: ({ send }) => <Phone className="ph-chronic" caption={<>Tap <b>{send ? 'Send to my computer' : 'Open on this phone'}</b>.</>}><img className="ph-printer" src="/assets/reference/printer.webp" alt="" />
    <div className="ph-receipt"><b>Ready to unwrap.</b><span>TOP APPS ▒▒▒▒</span><span>UNLOCKS ▒▒▒</span><span>LONGEST ▒▒▒▒▒</span></div><Tap className="wide">{send ? 'Send to my computer' : 'Open on this phone'}</Tap></Phone>,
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
