import { CATS } from './categories.js';
import { isoDate } from './payload.js';

const DAY_MS = 86400000;
const counters = {
  unlocks: 'unlocks', notifications: 'notifs', cellular_mb: 'mobileMB', wifi_mb: 'wifiMB',
  download_mb: 'downloadMB', upload_mb: 'uploadMB', short_checks: 'checks', shares: 'shares',
};

function splitCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const pushRow = () => {
    row.push(field.trim());
    if (row.some(Boolean)) rows.push(row);
    row = [];
    field = '';
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') { row.push(field.trim()); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      pushRow();
    } else field += ch;
  }
  if (quoted) throw new Error('Close the open quote in the CSV.');
  pushRow();
  return rows;
}

export function recapCsv(text) {
  const [headers, ...rows] = splitCsv(text.replace(/^\uFEFF/, ''));
  const names = headers?.map((header) => header.toLowerCase()) ?? [];
  if (new Set(names).size !== names.length || !['date', 'app', 'minutes'].every((name) => names.includes(name)))
    throw new Error('Use date, app, and minutes as the column headers.');
  if (!rows.length || rows.length > 50000) throw new Error('Include between 1 and 50,000 data rows.');
  const columns = new Map(names.map((name, i) => [name, i]));
  const dayTotals = new Map();
  const dataByApp = new Map();
  const apps = new Map();
  const hourly = Array(24).fill(0);
  let allHoursKnown = true;
  const fields = {};
  let oldestApp;

  rows.forEach((row, i) => {
    const read = (name) => row[columns.get(name)] ?? '';
    const numeric = (name, max, integer = false) => {
      const value = read(name);
      if (!value) return undefined;
      const n = Number(value);
      if (!/^\d+(?:\.\d+)?$/.test(value) || n > max || (integer && !Number.isInteger(n)))
        throw new Error(`Check ${name} on data row ${i + 1}.`);
      return n;
    };
    const date = isoDate(read('date'));
    const name = read('app').slice(0, 60);
    const minutes = numeric('minutes', 1440);
    if (!date || !name || minutes == null) throw new Error(`Check date, app, and minutes on data row ${i + 1}.`);
    const key = name.toLowerCase();
    const category = read('category').toLowerCase();
    const cat = Object.hasOwn(CATS, category) ? category : Object.keys(CATS).find((id) => CATS[id].label.toLowerCase() === category);
    const secs = Math.round(minutes * 60);
    dayTotals.set(date, (dayTotals.get(date) || 0) + secs);
    if (dayTotals.get(date) > 86400) throw new Error(`${date} has more than 24 hours. Check for duplicate rows.`);
    const app = apps.get(key) || { n: name, s: 0, cat };
    app.s += secs;
    apps.set(key, app);

    for (const [column, output] of Object.entries(counters)) {
      const value = numeric(column, 1e9, !column.endsWith('_mb'));
      if (value == null) continue;
      fields[output] = (fields[output] || 0) + value;
      if (column === 'cellular_mb') dataByApp.set(key, (dataByApp.get(key) || 0) + value);
    }
    const hour = numeric('hour', 23, true);
    if (hour != null) hourly[hour] += secs;
    else if (secs) allHoursKnown = false;
    const install = read('installed_on');
    if (install && (!isoDate(install) || install > date)) throw new Error(`Check installed_on on data row ${i + 1}.`);
    if (install && (!oldestApp || install < oldestApp.date)) oldestApp = { name, date: install };
  });

  const dates = [...dayTotals.keys()].sort();
  const from = dates[0];
  const to = dates.at(-1);
  const days = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
  if (days > 366 || days !== dates.length) throw new Error('Use consecutive dates across at most 366 days. Include a zero-minute row for a day with no use.');
  const totalSecs = [...dayTotals.values()].reduce((sum, value) => sum + value, 0);
  if (!totalSecs) throw new Error('Include at least one positive screen-time entry.');
  const monthly = new Map();
  for (const date of dates) {
    const month = date.slice(0, 7);
    monthly.set(month, (monthly.get(month) || 0) + dayTotals.get(date));
  }
  const peakMonth = [...monthly.keys()].sort((a, b) => monthly.get(b) - monthly.get(a))[0];
  const peakDate = monthly.size > 1
    ? dates.filter((date) => date.startsWith(peakMonth)).sort((a, b) => dayTotals.get(b) - dayTotals.get(a))[0]
    : undefined;
  const best = [...dataByApp.entries()].sort((a, b) => b[1] - a[1])[0];
  const topDataApp = best?.[1] > 0 ? { name: apps.get(best[0]).n, mb: best[1] } : undefined;
  return {
    src: 'manual', days, from, to, totalSecs, apps: [...apps.values()], peakDate, oldestApp, topDataApp,
    ...(allHoursKnown ? { hourly } : {}), ...fields,
  };
}

export function recapManual(form) {
  const days = Number(form.get('days'));
  const hours = Number(form.get('hours'));
  const minutes = Number(form.get('minutes'));
  if (!Number.isInteger(days) || days < 1 || days > 366 || !Number.isInteger(hours) || hours < 0 || !Number.isInteger(minutes) || minutes < 0 || minutes > 59)
    throw new Error('Check days, hours, and minutes.');
  const apps = String(form.get('apps') || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const split = line.lastIndexOf(',');
    const n = line.slice(0, split).trim().slice(0, 60);
    const value = line.slice(split + 1).trim();
    if (split < 1 || !n || !/^\d+(?:\.\d+)?$/.test(value) || !(Number(value) > 0))
      throw new Error('Use one line per app with its name and total minutes, separated by a comma.');
    return { n, s: Math.round(Number(value) * 60) };
  });
  const entered = (hours * 3600 + minutes * 60) * (form.get('basis') === 'total' ? 1 : days);
  const appTotal = apps.reduce((sum, app) => sum + app.s, 0);
  const totalSecs = entered || appTotal;
  if (totalSecs <= 0 || totalSecs > 86400 * days || appTotal > totalSecs)
    throw new Error('Enter screen time up to 24 hours per day, with app minutes that fit within the total.');
  const result = { src: 'manual', days, totalSecs, apps };
  for (const [key, max] of [['unlocks', 1e6], ['notifs', 1e7]]) {
    const value = form.get(key);
    if (!value) continue;
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 0 || n > max) throw new Error('Check the optional unlock and notification counts.');
    result[key] = n;
  }
  return result;
}
