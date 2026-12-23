// A small stepper, and pictures of the exact screens people will see on their phone.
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
      <div className="phones" aria-hidden="true">{s.phones}</div>
    </div>
  </section>;
}

const Phone = ({ children, caption, dark }) => <figure className="phone-fig">
  <div className={`phone ${dark ? 'dark' : ''}`}>{children}</div><figcaption>{caption}</figcaption>
</figure>;
const Tap = ({ children, className = '' }) => <span className={`tap ${className}`}>{children}</span>;
const Toggle = ({ on = true, className = '' }) => <span className={`toggle ${on ? 'on' : ''} ${className}`}><i /></span>;
const AppRow = () => <div className="ph-app"><img src="/assets/reference/open-wrap-fish.png" alt="" />Chronic</div>;

export const AndroidScreens = {
  Download: () => <Phone caption="Tap Settings"><div className="ph-dialog"><b>chronic.apk</b><p>Your phone isn’t allowed to install unknown apps from this source.</p><div><span>Cancel</span><Tap>Settings</Tap></div></div></Phone>,
  AllowSource: () => <Phone caption="Turn it on, go back, install"><b className="ph-title">Install unknown apps</b><div className="ph-row"><span>Allow from this source</span><Toggle className="tap" /></div></Phone>,
  Usage: () => <Phone caption="Turn this on"><b className="ph-title">Usage access</b><AppRow /><div className="ph-row"><span>Permit usage access</span><Toggle className="tap" /></div></Phone>,
  Restricted: () => <Phone caption="Only if the switch is grey"><b className="ph-title">App info <Tap>⋮</Tap></b><AppRow /><div className="ph-menu"><Tap>Allow restricted settings</Tap><span>Uninstall</span></div></Phone>,
  Ready: ({ send }) => <Phone caption={`Tap ${send ? 'Send to my computer' : 'Open on this phone'}`} dark><img className="ph-printer" src="/assets/reference/printer.webp" alt="" />
    <div className="ph-receipt"><b>Ready to unwrap.</b><span>TOP APPS ▒▒▒▒</span><span>UNLOCKS ▒▒▒</span><span>LONGEST ▒▒▒▒▒</span></div><Tap className="wide">{send ? 'Send to my computer' : 'Open on this phone'}</Tap></Phone>,
};

export const IosScreens = {
  Library: ({ name }) => <Phone caption="Your new shortcut"><b className="ph-title">Shortcuts</b><div className="ph-tiles"><Tap>{name}</Tap><span /><span /><span /></div></Phone>,
  Allow: ({ name }) => <Phone caption="Tap Allow"><div className="ph-dialog ios"><b>“{name}” would like to access your Screen Time data</b><div><span>Don’t Allow</span><Tap>Allow</Tap></div></div></Phone>,
  Ready: () => <Phone caption="Your wrap opens in Safari" dark><img className="ph-folder" src="/assets/reference/open-wrap-fish.png" alt="" /><b className="ph-title">It’s wrapped.</b><Tap className="wide">Play my wrap</Tap></Phone>,
};

export const Action = ({ icon, title, children }) => <li><span aria-hidden="true">{icon}</span><div><b>{title}</b><p>{children}</p></div></li>;
