const base=new URL('./',import.meta.url);
const slot=[
 [222,581,106,122,25,-5,12],
 [531,636,91,114,24,4,10],
 [131,878,68,72,20,-1,7],
 [350,906,69,79,20,2,8],
 [597,920,67,84,19,5,8]
];
const defaults=[
 {label:'Chat',percentage:43},{label:'Doomscroll',percentage:22},{label:'Video',percentage:19},{label:'Other',percentage:12},{label:'Productivity',percentage:4}
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
export function resolveCategories(categories=defaults) {
 return categories.slice(0,5).map(c=>({label:String(c.label),percentage:Number.isFinite(c.percentage)?Math.min(100,Math.max(0,c.percentage)):0}));
}
export function render({categories=defaults,sample=true}={}, {image=new URL('translucent-bunch.png',base).href,font=new URL('pixelta.ttf',base).href,prefix='four',positions=slot, darkInk=[]}={}) {
 const rows=resolveCategories(categories);const marks=rows.map((r,i)=>{const [x,y,isize,w,labelSize,angle,bow]=positions[i],p=prefix+i;const ink=darkInk.includes(i)?'url(#'+prefix+'darkInk)':'url(#'+prefix+'ink)';
 const light=!darkInk.includes(i);
 return `<defs>
  <path id="${p}num" d="M${-w} 1 Q0 ${-bow*2.12} ${w} 0" fill="none"/>
  <path id="${p}label" d="M${-w} ${labelSize+13} Q0 ${labelSize+13-bow*1.55} ${w} ${labelSize+12}" fill="none"/>
  <mask id="${p}print" x="0" y="0" width="736" height="1308" maskUnits="userSpaceOnUse" mask-type="alpha">
   <g transform="translate(${x} ${y}) rotate(${angle}) scale(1 .94)" fill="white">
    <text font-family="Pixelta,serif" font-size="${isize}" letter-spacing="-1.6"><textPath href="#${p}num" xlink:href="#${p}num" startOffset="50%" text-anchor="middle">${r.percentage}%</textPath></text>
    <text font-family="sans-serif" font-size="${Math.min(labelSize,Math.floor(2*w/(1+.61*r.label.length)))}" font-weight="700" letter-spacing=".08"><textPath href="#${p}label" xlink:href="#${p}label" startOffset="50%" text-anchor="middle">${esc(r.label)}</textPath></text>
   </g>
  </mask>
  <linearGradient id="${p}sheen" gradientUnits="userSpaceOnUse" x1="${x-w}" x2="${x+w}" y1="${y-52}" y2="${y+37}">
   <stop stop-color="#fff" stop-opacity=".98"/>
   <stop offset=".44" stop-color="#fffdf9" stop-opacity=".96"/>
   <stop offset="1" stop-color="#f5f7fa" stop-opacity=".87"/>
  </linearGradient>
 </defs>
 <g mask="url(#${p}print)">
  <rect width="736" height="1308" fill="url(#${p}sheen)"/>
  <use href="#${prefix}plate" xlink:href="#${prefix}plate" opacity=".125"/>
  <use href="#${prefix}plate" xlink:href="#${prefix}plate" filter="url(#${prefix}reflectedLight)" opacity=".62"/>
 </g>`;}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="736" height="1308" viewBox="0 0 736 1308" role="img" aria-label="Pure yapping: ${esc(rows.map(r=>r.label+' '+r.percentage+' percent').join(', '))}">
 <defs><filter id="${prefix}reflectedLight" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .54 1.8 .18 0 -.98"/></filter><style>@font-face{font-family:Pixelta;src:url('${font}') format('truetype')}</style><linearGradient id="${prefix}ink" x1="15%" y1="15%" x2="92%" y2="100%"><stop stop-color="#fff9e9"/><stop offset=".48" stop-color="#ffeed9"/><stop offset="1" stop-color="#ed9d8e"/></linearGradient><linearGradient id="\${prefix}darkInk" x1="0%" y1="0%" x2="65%" y2="100%"><stop stop-color="#22233b"/><stop offset="1" stop-color="#41303d"/></linearGradient><linearGradient id="${prefix}darkInk" x1="0%" y1="0%" x2="65%" y2="100%"><stop stop-color="#22233b"/><stop offset="1" stop-color="#41303d"/></linearGradient></defs>
 <image id="${prefix}plate" xlink:href="${image}" width="736" height="1308" preserveAspectRatio="xMidYMid slice"/>
 <g fill="#fff7df" stroke="none">
  <text x="36" y="59" font-family="monospace" font-size="20" font-weight="700" letter-spacing="2">04 / TOP CATEGORY</text>
  ${sample?'<text x="700" y="59" font-family="monospace" font-size="17" font-weight="700" letter-spacing="1.8" text-anchor="end">SAMPLE</text>':''}
  <path d="M36 82H700" stroke="#fff7df" opacity=".65"/>
  <text x="39" y="152" font-family="monospace" font-size="18" letter-spacing="2.65">CATEGORY SPLIT</text>
  <text x="32" y="258" font-family="Pixelta,serif" font-size="115" letter-spacing="-4">Pure yapping</text>
  <text x="41" y="311" font-family="sans-serif" font-size="27">Where your categorized screen time went.</text>
  <path d="M38 1238H700" stroke="#fff7df" opacity=".55" stroke-dasharray="4 5"/>
  <text x="40" y="1270" font-family="monospace" font-size="15">${sample?'Illustrative breakdown':'Category split'}</text>
 </g>${marks}</svg>`;
}
let seq=0;
export function mount(host, data={}){let d={...data};const prefix='balloon'+(++seq);const draw=()=>host.innerHTML=render(d,{prefix});draw();return {update(patch){d={...d,...patch};draw()},destroy(){host.replaceChildren()}}}
