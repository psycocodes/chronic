// Development only: App.jsx loads this behind import.meta.env.DEV, so recorded phones never reach the public bundle.
import { useMemo, useState } from 'react';
import { ReferenceNav } from './reference-home.jsx';
import { DeckPlayer } from './reference-player.jsx';
import { DEMO_ANDROID, DEMO_IOS_TEXT, sampleProfile } from './lib/demo.js';
import { normalize, parseIosText, redact } from './lib/payload.js';
import { PHONE_PRESETS, PHONE_PRESET_META } from './lib/phone-presets.js';
import { referenceDeck } from './lib/reference-deck.js';

const fixtures = {
  sample: sampleProfile,
  ...Object.fromEntries(Object.keys(PHONE_PRESETS).map((key) => [key, normalize(PHONE_PRESETS[key], PHONE_PRESET_META[key].label)])),
  android: normalize(DEMO_ANDROID, 'Android'),
  ios: normalize({ src: 'ios', days: 7, apps: parseIosText(DEMO_IOS_TEXT) }, 'iPhone'),
  night: normalize({ src: 'demo', days: 7, daily: Array(7).fill(21000), apps: [], hourly: [3600, 9000, 3900, 3600, 3600, ...Array(19).fill(2500)] }, 'Night owl'),
};

export default function Debug() {
  const preset = new URLSearchParams(location.search).get('profile');
  const [profile, setProfile] = useState(Object.hasOwn(fixtures, preset) ? preset : 'sample');
  const cards = useMemo(() => referenceDeck(redact(fixtures[profile])), [profile]);
  return <div className="ref-site ref-debug">
    <ReferenceNav />
    <main className="ref-debug-main">
      <label className="ref-slide-picker">Profile <select value={profile} onChange={(e) => setProfile(e.target.value)}>{Object.keys(fixtures).map((key) => <option key={key}>{key}</option>)}</select></label>
      <DeckPlayer key={profile} cards={cards} name={`chronic-${profile}`} debug />
    </main>
  </div>;
}
