import { CATS } from './categories.js';
import { avatarOf } from './avatars.js';
import { group, nightShare } from './compare.js';
import { fmt } from './payload.js';

const sum = (values) => values.reduce((total, value) => total + value, 0);
const person = (m) => ({ id: m.id, name: m.name, avatar: avatarOf(m) });
const topCat = (m) => Object.entries(m.cats).filter(([key]) => key !== 'other').sort((a, b) => b[1] - a[1])[0]
  ?? Object.entries(m.cats)[0];
const topApp = (m) => [...m.apps].sort((a, b) => b.daily - a.daily)[0];

// Every slide compares daily averages of things both Android and iPhone report, so no phone starts behind.
export function roomDeck(members) {
  const total = sum(members.map((m) => m.dailySecs));
  const byTime = [...members].sort((a, b) => b.dailySecs - a.dailySecs);
  const crowd = `${members.length} phones · daily averages`;
  const cards = [];
  const add = (id, label, color, alt, data) => cards.push({ id, label, color, alt, data: { ...data, period: crowd } });
  const list = (rows, text) => rows.map(text).join('; ');

  if (total > 0) {
    const eaters = byTime.filter((m) => m.dailySecs > 0);
    const kept = eaters.slice(0, eaters.length > 7 ? 6 : 7);
    const rest = eaters.slice(kept.length);
    const slices = [
      ...kept.map((m) => ({ ...person(m), secs: m.dailySecs })),
      ...(rest.length ? [{ id: 'rest', name: `${rest.length} more`, secs: sum(rest.map((m) => m.dailySecs)) }] : []),
    ].map((slice) => ({ ...slice, share: slice.secs / total, percent: Math.round(100 * slice.secs / total), time: fmt(slice.secs) }));
    add('cake', 'Who ate the day', '#a3243f', `Together: ${fmt(total)} a day. ${list(slices, (s) => `${s.name} ${s.percent}%`)}`,
      { slices, total: fmt(total), biggest: slices[0] });
  }

  const flavours = byTime.filter((m) => topCat(m)).map((m) => {
    const [cat, secs] = topCat(m);
    return { ...person(m), cat, label: CATS[cat].label, color: CATS[cat].color, time: fmt(secs) };
  });
  if (flavours.length) {
    const mix = {};
    for (const m of members) for (const [cat, secs] of Object.entries(m.cats)) if (cat !== 'other') mix[cat] = (mix[cat] || 0) + secs;
    const flavour = Object.entries(mix).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'other';
    add('gumball', 'Flavour of the group', '#4d9cb4', `The room runs on ${CATS[flavour].label}. ${list(flavours, (f) => `${f.name}: ${f.label}, ${f.time}`)}`,
      { flavours: flavours.slice(0, 6), more: Math.max(0, flavours.length - 6), flavour: CATS[flavour].label });
  }

  const signs = byTime.filter(topApp).map((m) => ({ ...person(m), app: topApp(m).name, time: fmt(topApp(m).daily) }));
  if (signs.length) add('signpost', 'Where to find everyone', '#2d6f9c', list(signs, (s) => `${s.name}: ${s.app}, ${s.time} a day`),
    { signs: signs.slice(0, 6), more: Math.max(0, signs.length - 6) });

  // Something only they use; when everything overlaps, their runner-up app.
  const users = new Map();
  for (const m of members) for (const name of new Set(m.apps.map((a) => a.name.toLowerCase()))) users.set(name, (users.get(name) || 0) + 1);
  const scoops = byTime.map((m) => {
    const apps = [...m.apps].sort((a, b) => b.daily - a.daily);
    const solo = apps.filter((a) => users.get(a.name.toLowerCase()) === 1);
    const app = solo.find((a) => a !== apps[0]) ?? solo[0] ?? apps[1] ?? apps[0];
    return app && { ...person(m), app: app.name, time: fmt(app.daily) };
  }).filter(Boolean);
  if (scoops.length) add('spill', 'Guilty flavours', '#4b4a46', list(scoops, (s) => `${s.name}: ${s.app}, ${s.time} a day`),
    { scoops: scoops.slice(0, 6), more: Math.max(0, scoops.length - 6) });

  if (members.length > 1) {
    const { bestDuo: duo, pairs } = group(members);
    const pieces = byTime.map((m) => {
      const { a, b, score } = pairs.find((pair) => pair.a === m || pair.b === m);
      return { ...person(m), score, twin: (a === m ? b : a).name };
    });
    add('plate', 'Shared plate', '#a9470f', `${duo.a.name} and ${duo.b.name} are the closest match: ${duo.verdict}. ${list(pieces, (x) => `${x.name} is ${x.score}% like ${x.twin}`)}`,
      { verdict: duo.verdict, a: duo.a.name, b: duo.b.name, pieces: pieces.slice(0, 6), more: Math.max(0, pieces.length - 6) });
  }
  return cards;
}

// iPhones share no unlock, notification, or hourly data. Those awards only rank phones that report the number,
// and need two of them, so nobody loses (or wins) by default.
export function roomAwards(members) {
  const awards = [];
  const rank = (id, title, line, score, value) => {
    const able = members.filter((m) => score(m) != null);
    if (able.length < 2) return;
    const winner = able.reduce((best, m) => (score(m) > score(best) ? m : best));
    if (!(score(winner) > 0)) return;
    awards.push({ id, title, line, who: person(winner), value: value(winner), of: able.length === members.length ? null : able.length });
  };
  const lowest = [...members].sort((a, b) => a.dailySecs - b.dailySecs)[0];
  rank('grass', 'Touches grass', 'Least screen time in the room.', (m) => (m === lowest ? 1 : 0), (m) => `${fmt(m.dailySecs)} a day`);
  rank('loyal', 'One-app wonder', 'Biggest share of the day in a single app.',
    (m) => (topApp(m) && m.dailySecs ? topApp(m).daily / m.dailySecs : null), (m) => `${Math.min(100, Math.round(100 * topApp(m).daily / m.dailySecs))}% ${topApp(m).name}`);
  rank('tabs', 'App collector', 'Most apps opened for more than five minutes a day.',
    (m) => m.apps.filter((a) => a.daily >= 300).length, (m) => `${m.apps.filter((a) => a.daily >= 300).length} apps`);
  rank('unlocks', 'Just checking', 'Most unlocks per day.', (m) => m.unlocks ?? null, (m) => `${m.unlocks} unlocks`);
  rank('notifs', 'Popular, apparently', 'Most notifications per day.', (m) => m.notifs ?? null, (m) => `${m.notifs} pings`);
  rank('night', 'Night shift', 'Most of their screen time between midnight and 5 AM.', nightShare, (m) => `${Math.round(100 * nightShare(m))}% after midnight`);
  const champions = group(members).champions.filter(({ cat }) => cat !== 'other')
    .map(({ cat, who, secs }) => ({ cat, label: CATS[cat].label, color: CATS[cat].color, who: person(who), time: fmt(secs) }));
  return { awards, champions };
}

export function leaderboard(members) {
  const board = group(members).board;
  const top = board[0]?.dailySecs || 1;
  return board.map((m) => ({
    ...person(m), secs: m.dailySecs, time: fmt(m.dailySecs), width: m.dailySecs / top,
    app: topApp(m)?.name, phone: m.src === 'ios' ? 'iPhone' : m.src === 'android' ? 'Android' : null,
  }));
}

