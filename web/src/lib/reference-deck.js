import { CATS } from './categories.js';
import { NIGHT_OWL, nightShare, peakHour } from './compare.js';
import { fmt, isoDate } from './payload.js';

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
  return `${approximate ? 'Approx. · ' : ''}${days}-day window`;
};

const labels = { messaging: 'Chat', social: 'Doomscroll', shortvid: 'Short video', video: 'Video', productivity: 'Productivity' };
const palette = [
  '#87977b', '#602238', '#702126', '#216985', '#291e14',
  '#1b1d14', '#60ad9e', '#f1f0e6', '#243e31', '#302536',
  '#362242', '#778d99', '#431c29', '#a3ae0c', '#191517',
];

export function categorySplit(cats) {
  const rows = Object.entries(cats).filter(([key, value]) => Object.hasOwn(CATS, key) && value > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, value]) => sum + value, 0);
  if (!total) return [];
  const named = rows.filter(([key]) => key !== 'other').slice(0, rows.length > 5 || cats.other > 0 ? 4 : 5);
  const other = total - named.reduce((sum, [, value]) => sum + value, 0);
  return [...named, ...(other > 0 ? [['other', other]] : [])]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ label: labels[key] || CATS[key].label, percent: Math.round(100 * value / total) }));
}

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
      subtitle: 'Highest daily average in your available monthly buckets.',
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
      subtitle: 'Your highest recorded day in this window.',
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
    1, 'Screen time', `${number(total / 3600)} recorded hours, about ${dayCount} full days`,
    { total, gridYear, dayCount, period: recorded, approximate: !!year },
    year
      ? `Rolling yearly UsageStats buckets (${recorded}). Excludes uninstalled apps; approximate total.`
      : `Exact total from ${recent}.`,
  );

  const peak = peakSlide(p, recorded, recent);
  if (peak) {
    add(2, peak.label, `${peak.headline}, ${peak.label.toLowerCase()}${peak.day ? ` · day ${peak.day}` : ''}`, {
      month: +peak.iso.slice(5, 7), year: +peak.iso.slice(0, 4), peakDay: peak.day, headline: peak.headline,
      subtitle: peak.subtitle, footer: peak.footer, sample: false, badge: '', guides: false,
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

  const useYearCats = Boolean(year?.cats && Object.keys(year.cats).length);
  const categories = categorySplit(useYearCats ? year.cats : p.cats);
  if (categories.length) {
    const catPeriod = useYearCats ? `${recorded} · top ${year.top.length} apps` : recent;
    add(
      4, 'Top category', categories.map(({ label, percent }) => `${label} ${percent}%`).join(', '),
      { categories, period: catPeriod },
      useYearCats
        ? `Category split from yearly top ${year.top.length} apps (${recorded}). Approximate because OS buckets exclude uninstalled apps.`
        : `Category split from the ${recent} app list.`,
    );
  }

  const yearUnlocks = year?.unlocksTotal != null;
  const unlockTotal = yearUnlocks ? year.unlocksTotal : p.unlocksTotal;
  const unlockDaily = yearUnlocks ? year.unlocksPerDay : (p.unlocks ?? year?.unlocksPerDay);
  if (unlockDaily != null) {
    const period = yearUnlocks || p.unlocks == null ? `Approx. · ${year.unlockDays || year.days}-day unlock window` : recent;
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
    app: p.topDataApp.name, usage: traffic(p.topDataApp.mb), label: '', footer: networkPeriod, guides: false,
  }, hasNetworkRange ? `Top mobile-data UID from NetworkStats (${networkPeriod}).` : netNote);
  if (p.downloadMB != null && p.uploadMB != null) add(9, 'Down / up', `Downloaded ${traffic(p.downloadMB)} and uploaded ${traffic(p.uploadMB)}`, {
    downloadMB: p.downloadMB, uploadMB: p.uploadMB, windowLabel: networkPeriod, guides: false,
  }, hasNetworkRange ? `Device RX vs. TX bytes from NetworkStats (${networkPeriod}).` : netNote);
  if (p.oldestApp) add(10, 'Oldest app', `Earliest recorded install: ${p.oldestApp.name}, ${dateLabel(p.oldestApp.date)}`, {
    app: p.oldestApp.name, year: p.oldestApp.date.slice(0, 4), footer: dateLabel(p.oldestApp.date), guides: false,
  }, 'Oldest surviving launchable user app install date (PackageManager firstInstallTime).');
  if (p.hourly?.some((seconds) => seconds > 0)) {
    const hour = peakHour(p);
    add(11, 'Peak hour', `${clock(hour)}, the busiest hour by recorded screen time`, { hour, hourly: p.hourly, period: recent },
      `Exact ${recent} raw UsageEvents only. Android doesn't retain hourly history for the full year.`);
  }
  if (p.checks != null) add(12, 'Quick checks', `${number(p.checks)} brief phone checks per day`, { count: p.checks, period: recent },
    `Estimated from ${recent}.`);
  if (p.notifs != null) add(13, 'Notifications', `${number(p.notifs)} notifications per day${p.notifsTotal != null ? `, ${number(p.notifsTotal)} total` : ''}`, { count: p.notifsTotal, daily: p.notifs, period: recent },
    `Type-12 NOTIFICATION_INTERRUPTION events from ${recent} only. Android doesn't retain notifications for the year.`);
  if (p.sharesTotal != null) add(14, 'Shares', `${number(p.sharesTotal)} shares in the observed window`, {
    shares: p.sharesTotal, footer: recent, label: '', guides: false,
  }, `CHOOSER_ACTION events from ${recent} only. Android doesn't retain share-sheet history for the year.`);

  const [type, line] = nightShare(p) > NIGHT_OWL
    ? ['Night Owl', 'The internet gets a little quieter after midnight.']
    : (p.checks >= 25 || p.unlocks >= 50)
      ? ['Checker', 'A quick check rarely stays a quick check.']
      : ['Pacer', 'A little screen time, a little breathing room.'];
  add(15, 'Your type', `The ${type}. ${line}`, { type, line },
    `Derived from ${recent} hourly night share and unlock frequency.`);
  return cards;
}
