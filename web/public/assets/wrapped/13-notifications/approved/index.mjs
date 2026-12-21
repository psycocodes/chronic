export function notificationStats(data={}){
 const safe=n=>Number.isFinite(n)&&n>=0;
 const total=safe(data.notificationCount)?Math.round(data.notificationCount):2260;
 const daily=safe(data.notificationsPerDay)?Math.round(data.notificationsPerDay):(safe(data.sampleDays)&&data.sampleDays>0?Math.round(total/data.sampleDays):10);
 return {total,daily};
}
export async function mount(host,data={}){
 const res=await fetch(new URL('./13-artwork.svg',import.meta.url));
 if(!res.ok)throw new Error('Could not load puzzle artwork');
 const art=new DOMParser().parseFromString(await res.text(),'image/svg+xml').documentElement;
 if(art.tagName!=='svg')throw new Error('Puzzle artwork is not SVG');
 art.style.cssText='display:block;max-width:100%;height:auto';
 const total=art.querySelector('#notification-total'),daily=art.querySelector('#daily-average');
 const number=new Intl.NumberFormat('en-US');
 function update(next={}){data={...data,...next};const s=notificationStats(data);art.querySelector('#notification-stats')?.setAttribute('display',data.showStats===false?'none':'inline'); total.textContent=number.format(s.total);daily.textContent=number.format(s.daily);total.setAttribute('font-size',s.total>=10000?'48':'61');art.setAttribute('aria-label',data.showStats!==false?`Notification magnet. ${number.format(s.total)} notifications. ${number.format(s.daily)} notifications per day.`:'Notification magnet. Green puzzle, dark red plaid, and Christmas lights.')}
 host.append(art);update();
 return {update,destroy(){art.remove()}};
}
