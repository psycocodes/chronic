// Onboarding building blocks: a 1-2-3-4 stepper and CSS-drawn mini phone mockups that show exactly what the user sees/taps.
// Buttons inside mockups are pictures (aria-hidden), not real controls: a website can't press Android/iOS settings for you.
import { useState } from 'react';
import { Chron } from './mascot.jsx';

export function Stepper({ steps, initial = 0, label }) {
  const [{ index: i, back }, setStep] = useState({ index: initial, back: false });
  const setI = (index) => setStep({ index, back: index < i });
  const s = steps[i];
  return (
    <section className="stepper" aria-label={label}>
      <ol className="stepdots">
        {steps.map((st, j) => (
          <li key={st.title} className={j < i ? 'done' : j === i ? 'on' : ''}>
            <button onClick={() => setI(j)} aria-current={j === i ? 'step' : undefined} aria-label={`Step ${j + 1}: ${st.title}`}>
              <b>{j < i ? '✓' : j + 1}</b><span>{st.short || st.title}</span>
            </button>
          </li>))}
      </ol>
      <div className="stepbar" aria-hidden><i style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      <div className="stepbody" key={i} style={{ '--step-enter': back ? '-12px' : '12px' }}>
        <div className="steptext">
          <span className="note">step {i + 1} of {steps.length}</span>
          <h3>{s.title}</h3>
          <div className="stepdesc">{s.body}</div>
          <div className="row stepact">
            {s.action}
            {i < steps.length - 1 && <button className={s.action ? 'btn ghost sm' : 'btn lime'} onClick={() => setI(i + 1)}>{s.next || 'done, next'} →</button>}
          </div>
          {i > 0 && <button className="chip stepback" onClick={() => setI(i - 1)}>← back</button>}
        </div>
        <div className="phones" aria-hidden>{s.phones}</div>
      </div>
    </section>
  );
}

export const Phone = ({ children, caption, dark }) => (
  <figure className="phonefig">
    <div className={`phone ${dark ? 'dark' : ''}`}><div className="ph-status"><span>9:41</span><span>▲ ▮</span></div><div className="ph-screen">{children}</div></div>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
export const TapBtn = ({ children, className = '' }) => <span className={`ph-btn tap-me ${className}`}>{children}</span>;
export const Toggle = ({ on = true, tap, disabled }) => <span className={`ph-toggle ${on ? 'on' : ''} ${tap ? 'tap-me' : ''} ${disabled ? 'off' : ''}`}><i /></span>;

// ---------- Android mock screens (wording mirrors the Chronic app's own MainActivity) ----------
export const AndroidScreens = {
  download: () => (
    <Phone caption="a · tap settings on the warning">
      <div className="ph-url">chronically-online…/downloads</div>
      <div className="ph-dim" />
      <div className="ph-dialog">
        <b>chronic.apk</b>
        <p>For your security, your phone currently isn't allowed to install unknown apps from this source.</p>
        <div className="ph-dlg-btns"><span>Cancel</span><TapBtn className="txt">Settings</TapBtn></div>
      </div>
    </Phone>),
  allowSource: () => (
    <Phone caption="b · flip it on, go back, install" dark>
      <div className="ph-title">Install unknown apps</div>
      <div className="ph-app"><span className="ph-ic" style={{ background: '#4285f4' }} />Chrome</div>
      <div className="ph-row"><span>Allow from this source</span><Toggle tap /></div>
    </Phone>),
  chronic: (highlight = 'usage', preview) => (
    <Phone caption={highlight === 'wrap' ? 'tap "see my wrap →"' : 'tap "open usage access →"'} dark>
      <span className="ph-logo">chronic</span>
      <div className="ph-h">{highlight === 'wrap' ? 'you\'re in. 🎉' : 'let\'s get your stats'}</div>
      {highlight === 'wrap' ? <>
        <div className="ph-preview mono">{preview || '7h 21m/day · top: Instagram'}</div>
        <TapBtn className="pink big">see my wrap →</TapBtn>
      </> : <>
        <div className="ph-step" style={{ '--c': '#d4ff3a' }}><b>1</b><div>open usage access<TapBtn className="lime">open usage access →</TapBtn></div></div>
        <div className="ph-step" style={{ '--c': '#ff3d8b' }}><b>2</b><div>flip the switch on</div></div>
        <div className="ph-step" style={{ '--c': '#3ddcff' }}><b>3</b><div>come back here</div></div>
      </>}
    </Phone>),
  usage: () => (
    <Phone caption='flip "Permit usage access"' dark>
      <div className="ph-title">Usage access</div>
      <div className="ph-app"><span className="ph-ic" style={{ background: '#d4ff3a' }} />Chronic</div>
      <div className="ph-row"><span>Permit usage access</span><Toggle tap /></div>
      <p className="ph-small">Usage access allows an app to track what other apps you're using and how often…</p>
    </Phone>),
  restricted: () => (
    <Phone caption="greyed out? app info → ⋮ → allow" dark>
      <div className="ph-title">App info<span className="ph-kebab tap-me">⋮</span></div>
      <div className="ph-app"><span className="ph-ic" style={{ background: '#d4ff3a' }} />Chronic</div>
      <div className="ph-menu"><TapBtn className="txt">Allow restricted settings</TapBtn><span>Uninstall</span></div>
      <div className="ph-row muted"><span>Permit usage access 🔒</span><Toggle on={false} disabled /></div>
    </Phone>),
};

// ---------- iOS mock screens ----------
export const IosScreens = {
  library: (name) => (
    <Phone caption={`your new shortcut: "${name}"`}>
      <div className="ph-title light">Shortcuts</div>
      <div className="ph-tiles"><span className="tap-me" style={{ background: '#ff3d8b' }}>📱<b>{name}</b></span><span style={{ background: '#5b8cff' }}>⏰<b>Alarm</b></span><span style={{ background: '#00c78c' }}>🏠<b>Home</b></span><span style={{ background: '#ff9f0a' }}>🎵<b>Playlist</b></span></div>
    </Phone>),
  allow: (name) => (
    <Phone caption="tap Allow (once)">
      <div className="ph-dim" />
      <div className="ph-alert">
        <b>“{name}” would like to access your Screen Time data</b>
        <div className="ph-alert-btns"><span>Don't Allow</span><TapBtn className="txt">Allow</TapBtn></div>
      </div>
    </Phone>),
  wrap: () => (
    <Phone caption="your wrap opens in safari" dark>
      <div className="ph-url">chronically-online…/me</div>
      <div className="ph-mini"><Chron cat="plain" level={3} className="static-pose" style={{ width: '62%' }} /><b>got it. quick vibe check.</b></div>
    </Phone>),
};

// Shortcuts-app-style action block for the iOS recipe
export const Action = ({ icon, color, title, children }) => (
  <li className="sc-action" style={{ '--c': color }}><span className="sc-ic">{icon}</span><div><b>{title}</b>{children && <div className="sc-body">{children}</div>}</div></li>
);
