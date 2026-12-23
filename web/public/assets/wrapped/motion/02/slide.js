const W=716,H=1268, FW=1090,FH=825;
const art=(name)=>new URL('./art/'+name,import.meta.url);
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const clamp=(z,a=0,b=1)=>Math.max(a,Math.min(b,z));
const ease=(x)=>{x=clamp(x);return x*x*(3-2*x);};
const interpolate=(a,b,u)=>a+(b-a)*u;
const image=(file)=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Could not load '+file));im.src=art(file);});
const json=(file)=>fetch(art(file)).then(r=>{if(!r.ok)throw new Error('Could not load '+file);return r.json();});
let fonts;
const loads={};
// The pages stop at the peak month, so later ones are never fetched.
function loadAssets(month){
 return loads[month]??=Promise.all([json('palette.json'),json('projection.json'),image('binder-and-shadow.webp'),image('rings.png'),image('white-back.jpg'),
  Promise.all(months.slice(0,month).map((_,i)=>image('page-'+String(i+1).padStart(2,'0')+'.jpg'))),
  image('paper-'+String(month).padStart(2,'0')+'.jpg'),loadFonts()]);
}
function loadFonts(){
 if(!document.fonts||typeof FontFace==='undefined')return Promise.resolve();
 return fonts??=Promise.all([
  ['Chronic Calendar Pixel','Pixelta.otf','400'],['Chronic Calendar Sans','../../../../fonts/dm-sans-400.woff2','400','93%'],
  ['Chronic Calendar Sans','../../../../fonts/dm-sans-700.woff2','700','90%'],['Chronic Calendar Mono','../../../../fonts/share-tech-mono.woff2','400','106%'],
 ].map(async ([family,url,weight,sizeAdjust='100%'])=>{try{const font=await new FontFace(family,'url("'+art(url).href+'")',{weight,sizeAdjust}).load();document.fonts.add(font);}catch {}}));
}
function surface(width,height){const v=document.createElement('canvas');v.width=width;v.height=height;return v;}
function photoPlane(q,u,v){
 // Projective interpolation of a planar trapezoid, not just linear corners.
 const [a,b,c,d]=q;
 const m1=b[0]-c[0],m2=d[0]-c[0],m3=a[0]-b[0]+c[0]-d[0];
 const n1=b[1]-c[1],n2=d[1]-c[1],n3=a[1]-b[1]+c[1]-d[1],det=m1*n2-m2*n1;
 const g=(m3*n2-m2*n3)/det,h=(m1*n3-m3*n1)/det,k=1+g*u+h*v;
 return [(a[0]+(b[0]-a[0]+g*b[0])*u+(d[0]-a[0]+h*d[0])*v)/k,
         (a[1]+(b[1]-a[1]+g*b[1])*u+(d[1]-a[1]+h*d[1])*v)/k];
}
function polygon(ctx,pts,overlap=0){
 const center=pts.reduce((acc,p)=>[acc[0]+p[0]/pts.length,acc[1]+p[1]/pts.length],[0,0]);
 ctx.beginPath();pts.forEach((p,i)=>{let [x,y]=p;if(overlap){const dx=x-center[0],dy=y-center[1],norm=Math.hypot(dx,dy)||1;x+=dx/norm*overlap;y+=dy/norm*overlap;}i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();
}
function triangle(ctx,img,s,t){
 let [f,g,h]=s,[q,r,p]=t;const a=g[0]-f[0],b=g[1]-f[1],c=h[0]-f[0],d=h[1]-f[1],det=a*d-b*c;
 const u=r[0]-q[0],v=r[1]-q[1],w=p[0]-q[0],z=p[1]-q[1];
 if(Math.abs(u*z-v*w)<.001)return;
 const A=(u*d-w*b)/det,B=(v*d-z*b)/det,C=(w*a-u*c)/det,D=(z*a-v*c)/det;
 ctx.save();polygon(ctx,t,.48);ctx.clip();ctx.transform(A,B,C,D,q[0]-A*f[0]-C*f[1],q[1]-B*f[0]-D*f[1]);ctx.drawImage(img,0,0);ctx.restore();
}
function strip(ctx,im,point,v,w,n=7){
 const width=im.width,height=im.height;
 for(let i=0;i<n;i++){
  const u=i/n,k=(i+1)/n, t=[point(u,v),point(k,v),point(k,w),point(u,w)];
  const s=[[u*width,v*height],[k*width,v*height],[k*width,w*height],[u*width,w*height]];
  triangle(ctx,im,[s[0],s[1],s[2]],[t[0],t[1],t[2]]);
  triangle(ctx,im,[s[0],s[2],s[3]],[t[0],t[2],t[3]]);
 }
}
function staticLeaf(p,q){
 // A single exact inverse homography for the resting face avoids triangle joins.
 const v=surface(W,H),c=v.getContext('2d'),[a,b,f,d]=q;
 const m1=b[0]-f[0],m2=d[0]-f[0],m3=a[0]-b[0]+f[0]-d[0];
 const n1=b[1]-f[1],n2=d[1]-f[1],n3=a[1]-b[1]+f[1]-d[1],det=m1*n2-m2*n1;
 const g=(m3*n2-m2*n3)/det,h=(m1*n3-m3*n1)/det;
 const A=b[0]-a[0]+g*b[0],B=d[0]-a[0]+h*d[0],C=a[0];
 const D=b[1]-a[1]+g*b[1],E=d[1]-a[1]+h*d[1],F=a[1];
 const inv=[E-F*h,C*h-B,B*F-C*E,F*g-D,A-C*g,C*D-A*F,D*h-E*g,B*g-A*h,A*E-B*D];
 const minX=Math.max(0,Math.floor(Math.min(...q.map(x=>x[0])))-1),maxX=Math.min(W,Math.ceil(Math.max(...q.map(x=>x[0])))+1);
 const minY=Math.max(0,Math.floor(Math.min(...q.map(x=>x[1])))-1),maxY=Math.min(H,Math.ceil(Math.max(...q.map(x=>x[1])))+1);
 const pix=c.createImageData(maxX-minX,maxY-minY), out=pix.data;
 const src=p.getContext('2d').getImageData(0,0,p.width,p.height).data;
 for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
  const xx=x+.5,yy=y+.5,den=inv[6]*xx+inv[7]*yy+inv[8];
  const u=(inv[0]*xx+inv[1]*yy+inv[2])/den,t=(inv[3]*xx+inv[4]*yy+inv[5])/den;
  if(u<0||u>1||t<0||t>1)continue;
  const sx=u*(p.width-1),sy=t*(p.height-1),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
  const i0=4*(iy*p.width+ix),i1=4*(iy*p.width+Math.min(ix+1,p.width-1));
  const i2=4*(Math.min(iy+1,p.height-1)*p.width+ix),i3=i2+i1-i0;
  const o=4*((y-minY)*(maxX-minX)+x-minX);
  for(let n=0;n<3;n++)out[o+n]=(1-fy)*((1-fx)*src[i0+n]+fx*src[i1+n])+fy*((1-fx)*src[i2+n]+fx*src[i3+n]);
  out[o+3]=255*clamp(Math.min(u,1-u,t,1-t)*600);
 }
 c.putImageData(pix,minX,minY);return v;
}
function geometry(q,phase){
 const theta=ease(phase)*4.72, swell=Math.sin(Math.PI*phase);
 const hinge=(u,v)=>{
  const p=photoPlane(q,u,v),a=photoPlane(q,u,0);
  const rot=theta-.25*swell*v+.065*swell*(u-.5)*v, sn=Math.sin(rot),co=Math.cos(rot), fo=co<0?.34*co:co;
  return [a[0]+((p[0]-a[0])*fo+(17-18*u)*sn*v)*(1+sn*.048*v),
          a[1]+((p[1]-a[1])*fo-122*sn*v)*(1+sn*.048*v)-5*swell*v];
 };
 return {theta,hinge};
}
function movingLeaf(context,front,back,phase,q){
 const v=surface(W,H),c=v.getContext('2d'),{theta,hinge:pt}=geometry(q,phase);
 const edges=[];
 for(let i=0;i<=22;i++)edges.push([0,i/22]);
 for(let i=1;i<=14;i++)edges.push([i/14,1]);
 for(let i=21;i>=0;i--)edges.push([1,i/22]);
 for(let i=1;i<edges.length;i++){
  const [u,j]=edges[i-1],[w,k]=edges[i],a=pt(u,j),b=pt(w,k);
  const depth=t=>[1.8*Math.sin(theta-.18*t),-5*Math.cos(theta-.18*t)+2.2*Math.sin(theta-.18*t)];
  const da=depth(j),db=depth(k);
  const s=(a,d,n)=>[a[0]+n*d[0],a[1]+n*d[1]];
  polygon(c,[a,b,s(b,db,1),s(a,da,1)]);c.fillStyle='#8d7553';c.fill();
  polygon(c,[s(a,da,.12),s(b,db,.12),s(b,db,.54),s(a,da,.54)]);c.fillStyle='#dcc79e';c.fill();
 }
 const outline=edges.map(([u,v])=>pt(u,v));
 const p0=pt(0,0),r0=pt(1,0),s0=pt(0,1);
 const reverseMain=(r0[0]-p0[0])*(s0[1]-p0[1])-(r0[1]-p0[1])*(s0[0]-p0[0])<0;
 if(reverseMain){
  // A solid card under the textured mesh joins the verso without bright strip-edge seams.
  polygon(c,outline);c.fillStyle='#edeae3';c.fill();
 }
 for(let j=0;j<20;j++){
  const a=j/20,b=(j+1)/20, p=pt(0,a),r=pt(1,a),s=pt(0,b),u=pt(1,b);
  const reverse=(r[0]-p[0])*(s[1]-p[1])-(r[1]-p[1])*(s[0]-p[0])<0;
  c.save();polygon(c,[p,r,u,s],.5);c.clip();
  strip(c,reverse?back:front,pt,a,b,7);c.restore();
 }
 // Grade the full moving leaf once so neighboring mesh triangles don't accumulate shadows.
 const angle=theta-.11*Math.sin(Math.PI*phase)-(reverseMain?Math.PI:0);
 c.save();polygon(c,outline);c.clip();c.globalCompositeOperation='source-atop';
 c.fillStyle='rgba(32,20,18,'+((reverseMain?.15:.22)*(1-Math.max(0,Math.cos(angle-.2))))+')';c.fillRect(0,0,W,H);
 const g=c.createLinearGradient(185+phase*160,0,625-phase*60,0);
 const gl=.18*Math.exp(-(((angle-.64)/.7)**2));g.addColorStop(0,'transparent');g.addColorStop(.53,'rgba(255,248,220,'+gl+')');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.restore();
 if(theta>Math.PI){
  c.globalCompositeOperation='destination-out';
  polygon(c,[[54,875],[70,637],[148,586],[561,437],[578,442],[581,449],[596,447],[599,457],[613,459],[617,481],[662,841],[196,1058],[154,922],[120,917],[107,901],[89,907],[85,879]]);
  c.fill();
 }
 context.drawImage(v,0,0);
}
function monthOf(d){
 let v=d.month??d.selectedMonth??d.peakMonth;
 if(v instanceof Date) return v.getMonth()+1;
 if(typeof v==='string'){
  const ix=months.findIndex(n=>n.toLowerCase()===v.trim().toLowerCase());if(ix>=0)return ix+1;
  if(/^\d{4}-\d{2}/.test(v))v=v.slice(5,7);
 }
 if(v==null && d.peakDate){const m=String(d.peakDate).match(/^\d{4}-(\d{2})-/);if(m)v=m[1];}
 const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=12?n:10;
}
function text(ctx,value,x,y,size,font,color,align='left',base='top',bold=400){
 ctx.textAlign=align;ctx.textBaseline=base;ctx.font=bold+' '+size+'px "'+font+'", sans-serif';ctx.fillStyle=color;ctx.fillText(value,x,y);
}
const SAN='Chronic Calendar Sans',PIX='Chronic Calendar Pixel',MON='Chronic Calendar Mono';
function typography(c,d,season,idx,peak,year,isSample){
 const month=months[idx-1],color=d.chromeColor||season.chrome;
 if(d.guides!==false){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(26,95.5);c.lineTo(688,95.5);c.stroke();}
 text(c,d.eyebrow??'PEAK MONTH',43,139,20,MON,color);
 const headline=String(d.headline??month);let size=94;
 c.font='94px "'+PIX+'"';const w=c.measureText(headline).width;if(w>633)size=94*633/w;
 text(c,headline,39,186,size,PIX,color);
 text(c,d.subtitle??'Your highest screen time of the year.',44,303,34,SAN,color);
 if(d.guides!==false){c.strokeStyle=color;c.setLineDash([5,5]);c.beginPath();c.moveTo(26,1201.5);c.lineTo(688,1201.5);c.stroke();c.setLineDash([]);}
 const footer=peak?month+' '+peak+' / peak day':month+' / peak month';
 text(c,d.footer??(footer+(isSample?' · sample':'')),26,1222,20,SAN,color,'left','top',700);
}
function printLeaf(img,season,i,year,peak){
 const v=surface(FW,FH),ctx=v.getContext('2d');ctx.drawImage(img,0,0,FW,FH);
 const x=218,y=112,w=817/7,step=108,offset=(new Date(Date.UTC(year,i-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(year,i,0)).getUTCDate(),nrows=Math.ceil((offset+days)/7);
 for(let c=0;c<7;c++){
  ctx.lineWidth=2;ctx.strokeStyle=season.rule;ctx.beginPath();ctx.moveTo(x+c*w,y-23);ctx.lineTo(x+c*w,y+(nrows-1)*step+82);ctx.stroke();
  text(ctx,weekdays[c],x+(c+.5)*w,y,23,SAN,season.ink,'center','middle');
 }
 for(let day=1;day<=days;day++){
  const n=offset+day-1,col=n%7,row=Math.floor(n/7),xx=x+(col+.5)*w,yy=y+78+row*step;
  if(day===peak){
   const pts=Array.from({length:16},(_,k)=>[xx+(k%2===0?48:34)*Math.cos(k*Math.PI/8-Math.PI/2),yy+(k%2===0?48:34)*Math.sin(k*Math.PI/8-Math.PI/2)]);
   polygon(ctx,pts);ctx.fillStyle=season.star;ctx.fill();
  }
  text(ctx,String(day).padStart(2,'0'),xx,yy,58,SAN,i===10?'#1c210d':season.ink,'center','middle',700);
 }
 text(ctx,String(year),1014,762,55,PIX,season.ink,'right','middle');
 ctx.save();ctx.translate(68,741);ctx.rotate(-Math.PI/2);text(ctx,months[i-1],0,0,i===10?112:105,PIX,season.side,'left','middle');ctx.restore();
 return v;
}
function shadow(c,q){
 c.save();polygon(c,q);c.clip();c.fillStyle='rgba(42,26,18,.19)';c.fillRect(0,0,W,H);c.restore();
}
function params(d){
 const month=monthOf(d);
 const yearStr=String(d.peakDate??'').match(/^(\d{4})-/)?.[1];
 const number=Number(d.year??yearStr??2026),year=Number.isInteger(number)&&number>=100&&number<=9999?number:2026;
 const defaultPeak=d.sample!==false&&d.month==null&&d.selectedMonth==null&&d.peakMonth==null&&d.peakDate==null?27:null;
 const date=String(d.peakDate??'').match(/^\d{4}-\d{2}-(\d{2})/)?.[1];
 const day=Number(d.peakDay??date??defaultPeak),max=new Date(Date.UTC(year,month,0)).getUTCDate();
 return {month,year,peak:Number.isInteger(day)&&day>=1&&day<=max?day:null,sample:d.sample??(defaultPeak===27)};
}
/** Mount the native calendar render on any HTMLElement. */
export function mount(host,data={}){
 let cfg={...data},version=0,removed=false,raf=0,curr=1,loaded=null,staticCache=new Map(),printCache=new Map(),playing=false,stage='loading';
 const shell=document.createElement('div'),canvas=surface(W,H),controls=document.createElement('div'),button=document.createElement('button'),snd=document.createElement('button');
 shell.className='chronic-peak-calendar';shell.style.cssText='width:100%;color:#271824';
 canvas.style.cssText='display:block;width:100%;height:auto;aspect-ratio:716/1268;background:#592947';canvas.role='img';
 controls.style.cssText='display:flex;gap:8px;padding:8px;justify-content:center;flex-wrap:wrap';
 button.type=snd.type='button';button.textContent='Replay';snd.textContent='Play with sound';
 controls.append(button,snd);shell.append(canvas);if(cfg.controls!==false)shell.append(controls);host.append(shell);
 button.disabled=snd.disabled=true;
 const ctx=canvas.getContext('2d'), mq=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let audioContext, decoded, resolvePlayback;
 const arm=async()=>{try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audioContext??=new Audio();const resume=audioContext.resume();decoded??=fetch(art('paper-turn.wav')).then(r=>r.arrayBuffer()).then(b=>audioContext.decodeAudioData(b)).catch(()=>null);await resume;}catch{}};
 const foley=()=>{if(!audioContext||audioContext.state!=='running'||!decoded)return;decoded.then(b=>{if(!b||removed)return;const node=audioContext.createBufferSource(),vol=audioContext.createGain();node.buffer=b;vol.gain.value=.85;node.connect(vol).connect(audioContext.destination);node.start();}).catch(()=>{});};
 const reduced=()=>cfg.reducedMotion??Boolean(mq?.matches);
 const describe=(month)=>{const p=params(cfg);canvas.setAttribute('aria-label',(cfg.headline??months[month-1])+', '+p.year+(month===p.month&&p.peak?', peak day '+p.peak:'')+'. '+(cfg.subtitle??'Your highest screen time of the year.'));};
 const leaf=(i)=>{
  if(!printCache.has(i)){const p=params(cfg);printCache.set(i,printLeaf(loaded[5][i-1],loaded[0][i-1],i,p.year,i===p.month?p.peak:null));}
  return printCache.get(i);
 };
 const staticArt=(i)=>{if(!staticCache.has(i))staticCache.set(i,staticLeaf(leaf(i),loaded[1].quad));return staticCache.get(i);};
 const paint=(i,next,phase=0)=>{
  const p=params(cfg),theme=loaded[0][p.month-1],q=loaded[1].quad;
  ctx.drawImage(loaded[6],0,0,W,H);ctx.drawImage(loaded[2],0,0);
  if(next){ctx.drawImage(staticArt(next),0,0);if(phase){ctx.globalAlpha=Math.sin(Math.PI*phase)*.8;shadow(ctx,q);ctx.globalAlpha=1;}movingLeaf(ctx,leaf(i),loaded[4],phase,q);}
  else ctx.drawImage(staticArt(i),0,0);
  ctx.drawImage(loaded[3],0,0);
  typography(ctx,cfg,theme,i,p.peak&&i===p.month?p.peak:null,p.year,p.sample);
  curr=i;canvas.dataset.month=months[i-1];canvas.dataset.phase=String(phase.toFixed(3));canvas.dataset.status=stage;
 };
 const stop=()=>{version++;cancelAnimationFrame(raf);playing=false;resolvePlayback?.();resolvePlayback=null;};
 const jump=()=>{if(!loaded)return;stage='settled';const {month}=params(cfg);paint(month);describe(month);};
 function replay({sound=false}={}){
  if(removed)return Promise.resolve();
  if(sound)arm();
  if(!loaded)return ready.then(()=>replay({sound}));
  stop();const run=version,p=params(cfg);describe(p.month);
  if(reduced()||p.month===1){jump();return Promise.resolve();}
  playing=true;stage='turning';paint(1);
  let start=0,previous=-1;
  const lead=175,period=clamp(Number(cfg.flipMs)||322,190,650),motion=period*.84;
  return new Promise((resolve)=>{
   resolvePlayback=resolve;
   function tick(now){
    if(removed||run!==version){resolve();return;}
    if(!start)start=now;
    const t=now-start-lead;
    if(t<0){raf=requestAnimationFrame(tick);return;}
    const step=Math.floor(t/period);
    if(step>=p.month-1){playing=false;jump();resolve();resolvePlayback=null;return;}
    const u=(t-step*period)/motion;
    if(step!==previous){previous=step;if(sound)foley();}
    if(u<1)paint(step+1,step+2,clamp(u));else paint(step+2);
    raf=requestAnimationFrame(tick);
   }
   raf=requestAnimationFrame(tick);
  });
 }
 button.addEventListener('click',()=>void replay());snd.addEventListener('click',()=>void replay({sound:true}));
 const ready=loadAssets(params(cfg).month).then(a=>{if(removed)return;loaded=a;button.disabled=snd.disabled=false;describe(params(cfg).month);if(cfg.autoplay===false)jump();else void replay();}).catch(err=>{canvas.setAttribute('aria-label','Calendar artwork unavailable');shell.dataset.error=String(err.message);throw err;});
 return {element:shell,canvas,ready,replay,update(next={}){cfg={...cfg,...next};printCache.clear();staticCache.clear();if(loaded){/* shortcut: art is loaded for the first month only; reload it here if a caller ever changes month. */if(next.animate===true)return replay({sound:next.sound===true});stop();jump();}return ready;},destroy(){removed=true;stop();shell.remove();audioContext?.close().catch(()=>{});},get month(){return curr;},get playing(){return playing;}};
}
export default mount;
