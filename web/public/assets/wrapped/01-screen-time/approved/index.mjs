const base = new URL('./', import.meta.url);
export function gridData({screenTimeSeconds, screenTimeHours, year=2026, sinceDate}={}) {
  const y = Number.isInteger(year) && year >= 1 && year <= 9999 ? year : 2026;
  const cells = 365 + Number(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
  const raw = screenTimeSeconds == null ? screenTimeHours ?? 2489 : screenTimeSeconds / 3600;
  const hours = Math.max(0, Number.isFinite(raw) ? raw : 0);
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(sinceDate ?? "") ? new Date(sinceDate+"T00:00:00Z") : new Date(screenTimeSeconds==null&&screenTimeHours==null?"2025-12-09T00:00:00Z":"");
  const since = Number.isNaN(iso.getTime()) ? "" : new Intl.DateTimeFormat("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"UTC"}).format(iso);
  return {year:y, cells, hours, since, days:Math.round(hours/24), fill:Math.min(cells,hours/24)};
}
export function render(data={}, {background=new URL('background.png',base).href,font=new URL('pixelta.ttf',base).href}={}) {
  const d=gridData(data);
  const boxes=Array.from({length:d.cells},(_,i)=>{
    const x=40+i%21*31.45, y=421+Math.floor(i/21)*31.45, f=Math.max(0,Math.min(1,d.fill-i)), n=26.1;
    return `<g data-day="${i+1}"><rect x="${x}" y="${y}" width="${n}" height="${n}" rx="2.9" fill="#f9eadc" fill-opacity=".11" stroke="#11110f" stroke-opacity=".92" stroke-width="1.45"/>${f>0?`<rect x="${x}" y="${y}" width="${(n*f).toFixed(3)}" height="${n}" rx="2.5" fill="#ff3381" stroke="#61162e" stroke-width="1.3"/>`:''}</g>`;
  }).join('');
  const number=d.days.toLocaleString('en-US');
  const hrs=d.hours.toLocaleString('en-US',{maximumFractionDigits:1});
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="736" height="1308" viewBox="0 0 736 1308" role="img" aria-label="${number} days of screen time.">
  <defs><style>@font-face{font-family:Pixelta;src:url('${font}') format('truetype')}</style>
  <linearGradient id="ink" x2="0%" y2="100%"><stop offset=".25" stop-color="#15291b" stop-opacity="0"/><stop offset=".48" stop-color="#e5e1b5" stop-opacity="0"/><stop offset=".74" stop-color="#e5e1b5" stop-opacity=".27"/><stop offset="1" stop-color="#e5e1b5" stop-opacity=".46"/></linearGradient></defs>
  <image xlink:href="${background}" width="736" height="1308" preserveAspectRatio="xMidYMid slice"/>
  <rect width="736" height="1308" fill="url(#ink)"/>
  <text x="40" y="63" font-family="monospace" font-size="19" font-weight="700" letter-spacing="2" fill="#11110f">01 / SCREEN TIME</text>
  <path d="M40 79H696" stroke="#11110f" stroke-width="1" stroke-opacity=".48"/>
  <text x="40" y="123" font-size="31" font-weight="700" font-family="sans-serif" fill="#11110f">The hours added up.</text>
  <text x="34" y="288" font-size="218" letter-spacing="-9" font-family="Pixelta, sans-serif" fill="#ff3381" stroke="#6d183c" stroke-width="2.1" paint-order="stroke fill">${number}</text>
  <text x="43" y="343" font-size="43" font-family="Pixelta, sans-serif" fill="#11110f" stroke="#11110f" stroke-width=".35" paint-order="stroke fill">${d.days===1?'day':'days'} of screen time.</text>
  <text x="44" y="381" font-size="22" fill="#11110f" paint-order="stroke fill" font-family="sans-serif">(full 24-hour days)</text>
  <g role="img" aria-label="${d.fill.toFixed(2)} of ${d.cells} day squares filled">${boxes}</g>
  <path d="M40 1014H696" fill="none" stroke="#11110f" stroke-opacity=".48"/>
  <g font-family="sans-serif" font-size="25" fill="#11110f">
  <text x="42" y="1067" font-weight="700">Each square represents one day of the year.</text>
  <text x="42" y="1110">Pink shows what your ${hrs} hours add up to</text>
  <text x="42" y="1144">back-to-back, not the dates you used your screen.</text>
  </g>
  <path d="M40 1203H696" stroke="#11110f" stroke-opacity=".48" stroke-width="1" stroke-dasharray="4 5"/>
  <text x="42" y="1242" font-family="monospace" font-size="19" fill="#11110f">${d.since ? "Since "+d.since : ""}</text></svg>`;
}
export function mount(host, data={}) {let state={...data};const draw=()=>host.innerHTML=render(state);draw();return {update(patch){state={...state,...patch};draw()},destroy(){host.replaceChildren()}}}
