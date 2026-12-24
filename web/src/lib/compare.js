import { CATS } from './categories.js';

const share = (p) => {
  const tot = Object.values(p.cats).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(p.cats).map(([k, v]) => [k, v / tot]));
};
const appShare = (p) => {
  const tot = p.apps.reduce((t, a) => t + a.daily, 0) || 1;
  return new Map(p.apps.filter((a) => !a.masked).map((a) => [a.name.toLowerCase(), { name: a.name, s: a.daily / tot, daily: a.daily }]));
};

/** Two cards with nearly the same time in every category are probably one person's. With the same name on both, a looser match will do. */
export function looksSame(a, b) {
  const keys = new Set([...Object.keys(a.cats), ...Object.keys(b.cats)]);
  let gap = 0, all = 0;
  for (const k of keys) { const x = a.cats[k] || 0, y = b.cats[k] || 0; gap += Math.abs(x - y); all += Math.max(x, y); }
  return a.src === b.src && all > 0 && gap / all <= (a.name.trim().toLowerCase() === b.name.trim().toLowerCase() ? .3 : .08);
}

// Share of usage between midnight and 5am that counts as a night owl (one threshold for every card/trait).
export const NIGHT_OWL = 0.2;

export function archetype(p) {
  const top = Object.entries(p.cats).sort((a, b) => b[1] - a[1])[0]?.[0] || 'other';
  const nightOwl = p.hourly ? nightShare(p) > NIGHT_OWL : false;
  const map = {
    social: ['The Doomscroller', 'you don\'t use the feed. the feed uses you.'],
    shortvid: ['Brainrot Royalty', 'attention span: one (1) reel.'],
    video: ['The Binge Gremlin', '"one more episode" is a lifestyle.'],
    messaging: ['Group-Chat Goblin', 'left on read? never heard of her.'],
    browser: ['The Tab Hoarder', '47 tabs open and all of them are important.'],
    music: ['Main Character', 'everything has a soundtrack.'],
    games: ['The Grinder', 'touch grass? only in-game.'],
    gallery: ['Photo Dump Curator', '3,000 pics of the same sunset.'],
    ai: ['Prompt Goblin', 'asks the bot before asking google.'],
    tools: ['Settings Tinkerer', 'your phone is a project, not a phone.'],
    productivity: ['Allegedly Productive', 'the grindset is real (supposedly).'],
    shopping: ['Add-to-Cart Menace', 'your bank app is scared of you.'],
    dating: ['Swipe Era', 'down bad but make it efficient.'],
    finance: ['The Market Watcher', 'refreshing the balance like it\'ll change.'],
    maps: ['Side Quest Enjoyer', 'always on the way somewhere.'],
    reading: ['The Doomreader', 'informed. stressed. informed.'],
    other: ['The Enigma', 'nobody knows what you do on there.'],
  };
  const [title, line] = map[top];
  return { title: nightOwl ? `Nocturnal ${title.replace(/^The /, '')}` : title, line, cat: top };
}

export function nightShare(p) {
  if (!p.hourly) return null;
  const tot = p.hourly.reduce((a, b) => a + b, 0) || 1;
  return [0, 1, 2, 3, 4].reduce((t, h) => t + p.hourly[h], 0) / tot;
}
export function peakHour(p) {
  if (!p.hourly) return null;
  return p.hourly.indexOf(Math.max(...p.hourly));
}

export function cookedLevel(dailySecs) {
  const h = dailySecs / 3600;
  if (h < 2) return { level: 1, label: 'suspiciously normal', line: 'do you… go outside?' };
  if (h < 4) return { level: 2, label: 'lightly toasted', line: 'healthy-ish. we\'re proud-ish.' };
  if (h < 6) return { level: 3, label: 'medium cooked', line: 'the algorithm knows your name.' };
  if (h < 8) return { level: 4, label: 'well done', line: 'your thumb has abs.' };
  return { level: 5, label: 'fully cooked', line: 'chronically online. certified.' };
}

const VERDICTS = [
  [80, 'literally the same person', 'are you sharing one phone??'],
  [60, 'same brain cell', 'you two are passing it back and forth.'],
  [40, 'mutuals energy', 'same group chat, different feeds.'],
  [20, 'different algorithms', 'your fyps would not get along.'],
  [0, 'opposite universes', 'how are you even friends.'],
];

export function blend(a, b) {
  const sa = share(a), sb = share(b);
  const catSim = Object.keys(CATS).reduce((t, c) => t + Math.min(sa[c] || 0, sb[c] || 0), 0);
  const aa = appShare(a), ab = appShare(b);
  let appSim = 0;
  const shared = [];
  for (const [k, va] of aa) {
    const vb = ab.get(k);
    if (vb) { appSim += Math.min(va.s, vb.s); shared.push({ name: va.name, a: va.daily, b: vb.daily }); }
  }
  shared.sort((x, y) => y.a + y.b - (x.a + x.b));
  const score = Math.round(100 * (0.6 * catSim + 0.4 * appSim));
  const [, verdict, line] = VERDICTS.find(([min]) => score >= min);
  const onlyA = [...aa.values()].filter((v) => !ab.has(v.name.toLowerCase())).slice(0, 3);
  const onlyB = [...ab.values()].filter((v) => !aa.has(v.name.toLowerCase())).slice(0, 3);
  const battles = Object.keys(CATS)
    .map((c) => ({ cat: c, a: a.cats[c] || 0, b: b.cats[c] || 0 }))
    .filter((x) => Math.max(x.a, x.b) >= 300)
    .sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b))
    .slice(0, 6);
  const diff = a.dailySecs - b.dailySecs;
  return {
    score, verdict, line, shared: shared.slice(0, 5), onlyA, onlyB, battles,
    moreCooked: Math.abs(diff) < 600 ? null : diff > 0 ? 'a' : 'b',
    diff: Math.abs(diff),
  };
}

export function group(members) {
  const board = [...members].sort((x, y) => y.dailySecs - x.dailySecs);
  const pairs = [];
  for (let i = 0; i < members.length; i++)
    for (let j = i + 1; j < members.length; j++) pairs.push({ a: members[i], b: members[j], ...blend(members[i], members[j]) });
  pairs.sort((x, y) => y.score - x.score);
  const champions = Object.keys(CATS)
    .map((c) => {
      const best = [...members].sort((x, y) => (y.cats[c] || 0) - (x.cats[c] || 0))[0];
      return { cat: c, who: best, secs: best?.cats[c] || 0 };
    })
    .filter((x) => x.secs >= 600)
    .sort((x, y) => y.secs - x.secs)
    .slice(0, 6);
  const avgScore = pairs.length ? Math.round(pairs.reduce((t, p) => t + p.score, 0) / pairs.length) : 100;
  return { board, pairs, bestDuo: pairs[0], oddPair: pairs.length > 1 ? pairs[pairs.length - 1] : null, champions, avgScore };
}
