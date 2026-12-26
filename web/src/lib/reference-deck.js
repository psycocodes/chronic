import { CATS } from './categories.js';
import { TYPES, typeByApps, typeOf } from './cats.js';
import { nightShare, peakHour } from './compare.js';
import { short } from './fit-name.js';
import { fmt, isoDate, redact } from './payload.js';
import { sanitizeMember } from './sanitize.js';

const DAY = 86400;
const numbers = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
export const number = (n) => numbers.format(n);
export const traffic = (mb, preferGB = false) => mb >= 1e6 && !preferGB
  ? `${number(mb / 1e6)} TB`
  : mb >= 1000 ? `${number(mb / 1000)} GB` : `${number(mb)} MB`;
export const clock = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;

const dates = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const months = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });
export const dateLabel = (iso) => dates.format(new Date(iso));
const windowLabel = ({ from, to, days }, approximate = false) => {
  if (isoDate(from)) return `${approximate ? 'Approx. · ' : ''}${dateLabel(from)}${isoDate(to) ? ` – ${dateLabel(to)}` : ''}`;
  return `${approximate ? 'About the last' : 'Last'} ${days} days`;
};

const labels = { messaging: 'Chat', social: 'Doomscroll', shortvid: 'Short video', video: 'Video', productivity: 'Productivity' };
const headlines = {
  messaging: 'Pure yapping', social: 'Doomscrolling', shortvid: 'One more reel', video: 'Still watching', music: 'On repeat',
  games: 'One more round', browser: '47 open tabs', gallery: 'Photo dump', ai: 'Asked the bot', productivity: 'All business',
  shopping: 'Add to cart', dating: 'Swipe era', finance: 'Money moves', maps: 'Going places', reading: 'Well read', tools: 'Tinkering',
};
const palette = [
  '#141314', '#602238', '#702126', '#216985', '#291e14',
  '#1b1d14', '#60ad9e', '#fafbf5', '#77736c', '#302536',
  '#362242', '#778d99', '#050406', '#a3ae0c', '#191517',
];

export function categorySplit(cats) {
  const rows = Object.entries(cats).filter(([key, value]) => Object.hasOwn(CATS, key) && value > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, value]) => sum + value, 0);
  if (!total) return [];
  const named = rows.filter(([key]) => key !== 'other').slice(0, rows.length > 5 || cats.other > 0 ? 4 : 5);
  const other = total - named.reduce((sum, [, value]) => sum + value, 0);
  return [...named, ...(other > 0 ? [['other', other]] : [])]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, label: labels[key] || CATS[key].label, percent: Math.round(100 * value / total) }));
}

const hasYearCats = (p) => Boolean(p.year?.cats && Object.keys(p.year.cats).length);
const onlyApps = (p) => !p.hourly && p.checks == null && p.unlocks == null;
/** The cat somebody turns out to be. People in a room bring theirs along; cards from before that get it from what the room knows. */
export function typeFor(p) {
  if (p.type) return p.type;
  const top = categorySplit(hasYearCats(p) ? p.year.cats : p.cats)[0]?.key;
  if (onlyApps(p)) return typeByApps({ daily: p.dailySecs, top, lead: p.apps[0]?.daily / p.dailySecs });
  const late = p.hourly ? [2, 3, 4].reduce((sum, h) => sum + p.hourly[h], 0) / (p.hourly.reduce((x, y) => x + y, 0) || 1) : 0;
  return typeOf({ night: nightShare(p), late, top, checks: p.checks, unlocks: p.unlocks });
}
/** What a room gets to see of somebody. The year's average only goes along when the phone kept about a year. */
export const memberOf = (me) => { const p = redact(me); return sanitizeMember({ ...p, type: typeFor(p), yearDaily: p.year?.days >= 300 ? p.year.dailySecs : undefined }); };

// Prefer multi-month buckets when present (no fake peak-day star). Otherwise show the exact Peak date.
function peakSlide(p, recorded, recent) {
  const available = p.year?.months.filter((m) => isoDate(m.from)) ?? [];
  const bestMonth = available.length > 1 ? available.reduce((top, m) => m.daily > top.daily ? m : top) : null;
  if (bestMonth) {
    return {
      iso: bestMonth.from,
      day: null,
      label: 'Peak month',
      headline: months.format(new Date(bestMonth.from)),
      subtitle: 'The month your screen saw you most.',
      footer: recorded,
      approximate: true,
      note: `Ranked by daily average across ${available.length} rolling monthly buckets (${recorded}). No per-day history exists inside those buckets.`,
    };
  }
  const date = isoDate(p.peakDate);
  if (date) {
    return {
      iso: date,
      day: +date.slice(8, 10),
      label: 'Peak date',
      headline: dateLabel(date),
      subtitle: 'The day your screen saw you most.',
      footer: `${dateLabel(date)} · peak day`,
      approximate: false,
      note: `Exact peak day from the ${recent} window. Multi-month buckets aren't available on this profile.`,
    };
  }
  return null;
}

export function referenceDeck(p) {
  const cards = [];
  const add = (id, label, alt, data, note) => cards.push({ id, label, alt, data, note, color: palette[id - 1] });
  const year = p.year;
  const recent = windowLabel(p);
  const recorded = year ? windowLabel(year, true) : recent;
  const networkPeriod = isoDate(p.networkFrom)
    ? windowLabel({ from: p.networkFrom, to: p.networkTo, days: 365 })
    : recent;
  const hasNetworkRange = Boolean(isoDate(p.networkFrom));
  const netNote = hasNetworkRange
    ? `Full NetworkStats window (${networkPeriod}), separate from the ~10-day event replay.`
    : `Uses the ${networkPeriod} window.`;

  const total = year?.totalSecs ?? p.totalSecs ?? p.dailySecs * p.days;
  const gridYear = +(year?.to || p.to || p.peakDate || '').slice(0, 4) || new Date().getFullYear();
  const dayCount = Math.round(total / DAY);
  add(
    1, 'Screen time', `${number(total / 3600)} hours of screen time, about ${dayCount} full days`,
    { total, gridYear, dayCount, daily: p.dailySecs, period: recorded, approximate: !!year },
    year
      ? `Rolling yearly UsageStats buckets (${recorded}). Excludes uninstalled apps; approximate total.`
      : `Exact total from ${recent}.`,
  );

  const peak = peakSlide(p, recorded, recent);
  if (peak) {
    add(2, peak.label, `${peak.headline}, ${peak.label.toLowerCase()}${peak.day ? ` · day ${peak.day}` : ''}`, {
      month: +peak.iso.slice(5, 7), year: +peak.iso.slice(0, 4), peakDay: peak.day, headline: peak.headline,
      subtitle: peak.subtitle, footer: peak.footer, sample: false, guides: false, eyebrow: peak.label.toUpperCase(),
    }, peak.note);
  }

  const ranking = year ? year.top : p.apps;
  if (ranking.length) {
    const rows = [...ranking].sort((a, b) => (b.secs ?? b.daily) - (a.secs ?? a.daily)).slice(0, 10).map((app) => ({ ...app, time: fmt(app.secs ?? app.daily * (year?.days || p.days)) }));
    add(
      3, 'Top apps', `Top apps by screen time: ${rows.map((row) => row.masked ? row.name : `${row.name}, ${row.time}`).join('; ')}`,
      { rows, period: recorded },
      year
        ? `Top ${rows.length} apps from rolling yearly UsageStats buckets (${recorded}). Uninstalled apps are wiped by Android.`
        : `Top ${rows.length} apps from ${recent}.`,
    );
  }

  const useYearCats = hasYearCats(p);
  const categories = categorySplit(useYearCats ? year.cats : p.cats);
  if (categories.length) {
    const catPeriod = useYearCats ? recorded : recent;
    add(
      4, 'Top category', categories.map(({ label, percent }) => `${label} ${percent}%`).join(', '),
      { categories, headline: headlines[categories[0].key] || 'A bit of it all', period: catPeriod },
      useYearCats
        ? `Category split from yearly top ${year.top.length} apps (${recorded}). Approximate because OS buckets exclude uninstalled apps.`
        : `Category split from the ${recent} app list.`,
    );
  }

  const yearUnlocks = year?.unlocksTotal != null;
  const unlockTotal = yearUnlocks ? year.unlocksTotal : p.unlocksTotal;
  const unlockDaily = yearUnlocks ? year.unlocksPerDay : (p.unlocks ?? year?.unlocksPerDay);
  if (unlockDaily != null) {
    const period = yearUnlocks || p.unlocks == null ? `About the last ${year.unlockDays || year.days} days` : recent;
    add(
      5, 'Unlocks', `${number(unlockDaily)} unlocks per day${unlockTotal != null ? `, ${number(unlockTotal)} total` : ''}`,
      { total: unlockTotal, daily: unlockDaily, period },
      yearUnlocks
        ? `KEYGUARD_HIDDEN count from yearly EventStats (${period}).`
        : `Exact KEYGUARD_HIDDEN count from ${recent} raw UsageEvents.`,
    );
  }

  if (p.mobileMB != null) {
    const usage = traffic(p.mobileMB, true);
    add(6, 'Mobile data', `${usage} of mobile data`, { usage, period: networkPeriod }, netNote);
  }
  if (p.mobileMB != null && p.wifiMB != null && p.mobileMB + p.wifiMB > 0) {
    const mobile = 100 * p.mobileMB / (p.mobileMB + p.wifiMB);
    add(7, 'Mobile share', `${number(mobile)}% mobile data and ${number(100 - mobile)}% Wi-Fi`, { mobile, period: networkPeriod }, netNote);
  }
  if (p.topDataApp) add(8, 'Most data', `${p.topDataApp.name} used ${traffic(p.topDataApp.mb)} of mobile data`, {
    app: p.topDataApp.name, usage: traffic(p.topDataApp.mb), footer: networkPeriod,
    pile: [...(year?.top ?? []), ...p.apps].map((app) => app.name).filter((name, i, all) => all.indexOf(name) === i).slice(0, 12),
  }, hasNetworkRange ? `Top mobile-data UID from NetworkStats (${networkPeriod}).` : netNote);
  if (p.downloadMB != null && p.uploadMB != null) add(9, 'Down / up', `Downloaded ${traffic(p.downloadMB)} and uploaded ${traffic(p.uploadMB)}`, {
    downloadMB: p.downloadMB, uploadMB: p.uploadMB, windowLabel: networkPeriod, guides: false,
  }, hasNetworkRange ? `Device RX vs. TX bytes from NetworkStats (${networkPeriod}).` : netNote);
  if (p.oldestApp) add(10, 'Oldest app', `Your oldest app: ${p.oldestApp.name}, since ${dateLabel(p.oldestApp.date)}`, {
    app: p.oldestApp.name, year: p.oldestApp.date.slice(0, 4), footer: dateLabel(p.oldestApp.date),
  }, 'Oldest surviving launchable user app install date (PackageManager firstInstallTime).');
  if (p.hourly?.some((seconds) => seconds > 0)) {
    const hour = peakHour(p);
    add(11, 'Peak hour', `${clock(hour)}, your busiest hour`, { hour, hourly: p.hourly, period: recent },
      `Exact ${recent} raw UsageEvents only. Android doesn't retain hourly history for the full year.`);
  }
  if (p.checks != null) add(12, 'Quick checks', `${number(p.checks)} brief phone checks per day`, { count: p.checks, period: recent },
    `Estimated from ${recent}.`);
  if (p.notifs != null) add(13, 'Notifications', `${number(p.notifs)} notifications per day${p.notifsTotal != null ? `, ${number(p.notifsTotal)} total` : ''}`, { count: p.notifsTotal, daily: p.notifs, period: recent },
    `Type-12 NOTIFICATION_INTERRUPTION events from ${recent} only. Android doesn't retain notifications for the year.`);
  if (p.sharesTotal != null) add(14, 'Shares', `${number(p.sharesTotal)} things shared`, {
    shares: p.sharesTotal, caption: 'Links, photos and posts you just had to pass along.', footer: recent,
  }, `CHOOSER_ACTION events from ${recent} only. Android doesn't retain share-sheet history for the year.`);

  const type = typeFor(p), { line } = TYPES[type];
  add(15, 'Your type', `The ${type}. ${line}`, { type, line },
    onlyApps(p) ? `Derived from ${recent} daily average, top category and top app share. This phone sends no hours or unlocks.` : `Derived from ${recent} hourly night share, top category and unlock frequency.`);
  return cards;
}

/** What the keepsake is made of: the figures from the slides, and the total in days. */
/** The longest app name a keepsake prints. More than this gets too small to read. */
export const KEEPSAKE_NAME = 18;
export function keepsakeData(p, cards = referenceDeck(p)) {
  const stat = (id) => cards.find((card) => card.id === id)?.data;
  const apps = stat(3)?.rows.filter((row) => !row.masked) ?? [];
  const pillow = ({ name, time }) => ({ app: name, value: time, label: short(name, KEEPSAKE_NAME) });
  const items = [
    apps[0] && pillow(apps[0]),
    stat(4) && { art: 'balloon', value: stat(4).categories[0].percent + '%', label: stat(4).categories[0].label },
    stat(5) && { art: 'keyhole', value: number(stat(5).total ?? stat(5).daily), label: stat(5).total == null ? 'unlocks a day' : 'unlocks' },
    stat(11) && { art: 'crt', value: clock(stat(11).hour), label: 'peak hour' },
    stat(6) && { art: 'nokia', value: stat(6).usage, label: 'mobile data' },
    stat(13) && { art: 'puzzle', value: number(stat(13).daily), label: 'pings a day' },
    stat(14) && { art: 'typewriter', value: number(stat(14).shares), label: 'things shared' },
    stat(10) && { art: 'envelope', value: 'Since ' + stat(10).year, label: short(stat(10).app, KEEPSAKE_NAME) },
    stat(12) && { art: 'sign', value: number(stat(12).count), label: 'quick checks a day' },
  ].filter(Boolean);
  // A phone that shares fewer stats still gets a full set.
  items.push(...apps.slice(1, 1 + Math.max(0, 10 - items.length)).map(pillow));
  const { total, dayCount, period } = stat(1), year = p.year, days = total >= 2 * DAY;
  return {
    items, type: stat(15).type, title: year ? 'YOUR YEAR ONLINE' : `YOUR LAST ${p.days} DAYS`,
    amount: days ? `${dayCount} days` : `${number(Math.round(total / 3600))} hours`,
    line: year ? 'online this year' : `online in ${p.days} days`, period,
    // [figure, what it counts, the line under it]: the big words of the photo keepsakes.
    headline: [days ? dayCount : Math.round(total / 3600), days ? 'Days' : 'Hours', year ? 'of screentime this year' : `of screentime in ${p.days} days`],
  };
}
