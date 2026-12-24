import { CATS } from './categories.js';
import { avatarOf } from './avatars.js';
import { blend, group, nightShare } from './compare.js';
import { short } from './fit-name.js';
import { fmt } from './payload.js';
import { typeFor } from './reference-deck.js';

const sum = (values) => values.reduce((total, value) => total + value, 0);
const person = (m) => ({ id: m.id, name: m.name, avatar: avatarOf(m) });
const topCat = (m) => Object.entries(m.cats).filter(([key]) => key !== 'other').sort((a, b) => b[1] - a[1])[0]
  ?? Object.entries(m.cats)[0];
const topApp = (m) => [...m.apps].sort((a, b) => b.daily - a.daily)[0];

// Every slide compares daily averages of things both Android and iPhone report, so neither phone starts behind.
/** The five slides two people share. */
export function duoDeck(a, b) {
  const pair = [a, b], total = a.dailySecs + b.dailySecs;
  const byTime = [...pair].sort((x, y) => y.dailySecs - x.dailySecs);
  const cards = [];
  const add = (id, label, color, alt, data) => cards.push({ id, label, color, alt, data: { ...data, period: `${short(a.name, 14)} × ${short(b.name, 14)} · daily averages` } });
  const list = (rows, text) => rows.map(text).join('; ');

  if (total > 0) {
    const slices = byTime.filter((m) => m.dailySecs > 0).map((m) => ({ ...person(m), share: m.dailySecs / total, percent: Math.round(100 * m.dailySecs / total), time: fmt(m.dailySecs) }));
    add('cake', 'Who ate the day', '#a3243f', `Together: ${fmt(total)} a day. ${list(slices, (s) => `${s.name} ${s.percent}%`)}`, { slices, total: fmt(total), biggest: slices[0] });
  }

  const flavours = byTime.filter(topCat).map((m) => {
    const [cat, secs] = topCat(m);
    return { ...person(m), cat, label: CATS[cat].label, time: fmt(secs) };
  });
  if (flavours.length) {
    const mix = {};
    for (const m of pair) for (const [cat, secs] of Object.entries(m.cats)) if (cat !== 'other') mix[cat] = (mix[cat] || 0) + secs;
    const flavour = CATS[Object.entries(mix).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'other'].label;
    add('gumball', 'Your flavour', '#4d9cb4', `Together you run on ${flavour}. ${list(flavours, (f) => `${f.name}: ${f.label}, ${f.time}`)}`, { flavours, flavour });
  }

  const signs = byTime.filter(topApp).map((m) => ({ ...person(m), app: topApp(m).name, time: fmt(topApp(m).daily) }));
  if (signs.length) add('signpost', 'Where to find you', '#2d6f9c', list(signs, (s) => `${s.name}: ${s.app}, ${s.time} a day`), { signs });

  // Something the other one never opens; when everything overlaps, their runner-up app.
  const scoops = byTime.map((m) => {
    const theirs = new Set((m === a ? b : a).apps.map((app) => app.name.toLowerCase()));
    const apps = [...m.apps].sort((x, y) => y.daily - x.daily), solo = apps.filter((app) => !theirs.has(app.name.toLowerCase()));
    const app = solo.find((one) => one !== apps[0]) ?? solo[0] ?? apps[1] ?? apps[0];
    return app && { ...person(m), app: app.name, time: fmt(app.daily) };
  }).filter(Boolean);
  if (scoops.length) add('spill', 'Guilty flavours', '#4b4a46', list(scoops, (s) => `${s.name}: ${s.app}, ${s.time} a day`), { scoops });

  const { score, verdict, shared: [both] } = blend(a, b);
  const pieces = pair.map((m, i) => ({ ...person(m), time: fmt(both ? both[i ? 'b' : 'a'] : m.dailySecs), what: both ? `on ${short(both.name, 30)}` : 'a day' }));
  add('blend', 'Your blend', '#d7d7d2', `${a.name} and ${b.name} are ${score}% alike: ${verdict}. ${both ? `You both use ${both.name}` : 'Not one app in common'}`, { score, verdict, pieces, both: both?.name });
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
    awards.push({ id, title, line, who: person(winner), type: typeFor(winner), value: value(winner), of: able.length === members.length ? null : able.length });
  };
  const lowest = [...members].sort((a, b) => a.dailySecs - b.dailySecs)[0];
  rank('grass', 'Touches grass', 'Least screen time in the room.', (m) => (m === lowest ? 1 : 0), (m) => `${fmt(m.dailySecs)} a day`);
  rank('loyal', 'One-app wonder', 'Biggest share of the day in a single app.',
    (m) => (topApp(m) && m.dailySecs ? topApp(m).daily / m.dailySecs : null), (m) => `${Math.min(100, Math.round(100 * topApp(m).daily / m.dailySecs))}% ${short(topApp(m).name, 20)}`);
  rank('tabs', 'App collector', 'Most apps opened for more than five minutes a day.',
    (m) => m.apps.filter((a) => a.daily >= 300).length, (m) => `${m.apps.filter((a) => a.daily >= 300).length} apps`);
  rank('unlocks', 'Just checking', 'Most unlocks per day.', (m) => m.unlocks ?? null, (m) => `${m.unlocks} unlocks`);
  rank('notifs', 'Popular, apparently', 'Most notifications per day.', (m) => m.notifs ?? null, (m) => `${m.notifs} pings`);
  rank('night', 'Night shift', 'Most of their screen time between midnight and 5 AM.', nightShare, (m) => `${Math.round(100 * nightShare(m))}% after midnight`);
  return awards;
}

/** Everybody gets a page in the yearbook: their awards, the categories they lead, and one thing they're likely to be doing. */
export function yearbook(members) {
  const awards = roomAwards(members), { champions } = group(members);
  return leaderboard(members).map((m) => ({
    ...m, awards: awards.filter(({ who }) => who.id === m.id),
    leads: champions.filter(({ cat, who }) => cat !== 'other' && who.id === m.id).map(({ cat, secs }) => `${CATS[cat].label}, ${fmt(secs)}`),
    likely: m.app ? `Most likely to be on ${short(m.app, 24)}` : 'Most likely to say nothing',
  }));
}

/** Splits a long list into pages of about the same length, so nobody ends up alone on the last one. */
export function pagesOf(list, most) {
  const count = Math.ceil(list.length / most), size = Math.ceil(list.length / count);
  return Array.from({ length: count }, (_, i) => list.slice(i * size, (i + 1) * size));
}

/** The whole group, nine people to a picture. */
export function groupCards(members) {
  const total = fmt(sum(members.map((m) => m.dailySecs)));
  return pagesOf(yearbook(members).map((m, i) => ({ ...m, place: i + 1 })), 9).map((people, i, { length }) => ({
    id: 'class', label: 'The group', color: '#f7f5ee', alt: `Together: ${total} a day. ${people.map((m) => `${m.place}. ${m.name}, ${m.time}`).join('; ')}`,
    data: { people, total, page: length > 1 ? `${i + 1} of ${length}` : null },
  }));
}

export function leaderboard(members) {
  const board = group(members).board;
  const top = board[0]?.dailySecs || 1;
  return board.map((m) => ({
    ...person(m), secs: m.dailySecs, time: fmt(m.dailySecs), width: m.dailySecs / top,
    app: topApp(m)?.name, phone: m.src === 'ios' ? 'iPhone' : m.src === 'android' ? 'Android' : null,
  }));
}

