const asset = (n) => new URL('./assets/'+n,import.meta.url).href;
const stylesheet = new URL('./slide14.css',import.meta.url).href;
const fonts=new WeakMap();
const controlsSvg = `<figure class="frame">
<svg viewBox="0 0 768 1360" class="stage" role="img" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="ground"><stop stop-color="#262a00" stop-opacity=".62"/><stop offset="1" stop-color="#262a00" stop-opacity="0"/></radialGradient><clipPath id="slot"><rect width="768" height="661"/></clipPath><clipPath id="basket"><rect width="768" height="724"/></clipPath></defs>
<image class="wall" width="768" height="830" preserveAspectRatio="none"/>
<image class="wall" width="768" height="830" preserveAspectRatio="none" transform="matrix(1 0 0 -1 0 1658)"/>
<ellipse cx="384" cy="1122" rx="400" ry="42" fill="url(#ground)"/>
<image class="carriage" x="2" y="536.8" width="765.44" height="166.4"/>
<g clip-path="url(#slot)"><g class="paper-mover">
 <image class="paper" x="169" y="251" width="449" height="646" preserveAspectRatio="none"/>
 <g class="ink" pointer-events="none">
  <text class="title" x="217" y="347"></text>
  <text class="value" x="214" y="463"></text>
  <text class="detail a" x="217" y="520"></text>
  <text class="detail b" x="217" y="550"></text>
 </g>
</g></g>
<image class="bail" x="2" y="606.5" width="765.44" height="31.2"/>
<image class="body" x="2" y="620" width="765.44" height="520"/>
${['key','shift','space'].map((name)=>`<svg class="${name}" display="none" overflow="hidden"><image class="body" x="2" y="620" width="765.44" height="520"/></svg>`).join('')}
<g clip-path="url(#basket)"><g class="bar" display="none"><path class="arm" fill="none" stroke="#1d1c1a" stroke-width="5" stroke-linecap="round"/><path class="shine" fill="none" stroke="#a9a69c" stroke-width="1.6" stroke-linecap="round"/><rect class="slug" x="-6.5" y="-5" width="13" height="10" rx="1.5" fill="#c9c6bb" stroke="#24231f" stroke-width="1.5"/></g></g>
</svg>
<div class="controls">
<button type="button" class="replay">Replay typing</button>
<button type="button" class="sound" aria-pressed="false">Sound off</button>
</div>
</figure>`;
// Left edge and top of every key on the stage, by what it types. The machine is German: Z and Y have changed places.
const keyCaps=Object.fromEntries([
 [728,122,42.7,'1234567890'],
 [770,[138,182,226,269,312.5,355.5,401,445,489,532,576],'QWERTZUIOPÜ'],
 [810,[145,190.5,235,279,322.5,367,410,454,499,543,586],'ASDFGHJKLÖÄ'],
 [851,[163,207.5,252.5,296,341,385,435,477,521.5,566.5],'YXCVBNM,.-'],
].flatMap((row)=>{
 const letters=row.at(-1),xs=Array.isArray(row[1])?row[1]:Array.from(letters,(_,i)=>row[1]+i*row[2]);
 return Array.from(letters,(c,i)=>[c,[2+xs[i]*1.04,100+row[0]*1.04]]);
}));
const plain={'?':',','!':'.',':':'.',';':',','’':'-',"'":'-','"':'2','%':'5','&':'6','(':'8',')':'9','/':'7','+':'1','…':'.','–':'-','—':'-'};
/** The key a character sits on, and whether Shift has to be held for it. */
function keyFor(c){
 const up=c.toUpperCase(),cap=keyCaps[up]??keyCaps[plain[c]]??keyCaps[up.normalize('NFD')[0]]??keyCaps['-'];
 return {cap,shift:c!==c.toLowerCase()||'?!:;"%&()/'.includes(c)};
}
function loadFont(doc) {
 if (!fonts.has(doc)) {
  const face = new doc.defaultView.FontFace('ChronicTypewriter14',`url("${asset('typewriter.woff2')}")`);
  fonts.set(doc,face.load().then((ready)=>{doc.fonts.add(ready);return true;}).catch(()=>false));
 }
 return fonts.get(doc);
}
const clean=(s,f,max=150)=>String(s??f).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
function captionLines(input) {
 if(Array.isArray(input))return [clean(input[0],'',65),clean(input[1],'',65)];
 if(input==null)return ['Shares counted across','the observed window.'];
 const words=clean(input,'',124).split(/\s+/); let line=''; let i=0;
 while(i<words.length&&(line.length===0||line.length+words[i].length<33)){line+=(line?' ':'')+words[i++];}
 return [line,words.slice(i).join(' ')];
}
function normalize(d) {
 const fallback=52;
 const count=d.shares??d.value??fallback;
 const value=typeof count==='number'&&Number.isFinite(count)?new Intl.NumberFormat(d.locale||'en',{maximumFractionDigits:0}).format(count):clean(count,fallback,40);
 return [clean(d.title,'What you sent out',65),value,...captionLines(d.captionLines??d.caption)];
}
let mountSerial=0;
const smooth=(x)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const between=(ms,from,to)=>smooth((ms-from)/(to-from));
// Feeding the sheet in, a carriage return, and rolling the finished page up. deck/cues.js keeps the same times for the sounds.
const FEED=620,RETURN=430,ROLL=760;
// Everything is typed at one place, just over the type guide. The carriage brings the paper to it.
const POINT=398,LINE=652;
const lineY=[347,463,520,550];
function timeline(lines) {
 let current=FEED+140;
 const rows=lines.map((line,i)=>({line,i,chars:Array.from(line||'')})).filter((row)=>row.chars.length);
 return rows.map(({i,chars})=>{
  const start=current,every=i===1?140:Math.max(40,Math.min(72,1250/chars.length));
  const events=chars.map((c,j)=>({at:start+j*every,j,space:/^\s$/.test(c),...keyFor(c)}));
  const end=events.at(-1).at;
  current=end+RETURN;
  return {i,every,events,start,end};
 });
}
function click(ctx){
 if(!ctx||ctx.state!=='running')return;
 const n=Math.floor(ctx.sampleRate*.023);
 const buf=ctx.createBuffer(1,n,ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<n;i++){
  const t=i/ctx.sampleRate;
  const noise=Math.random()*2-1;
  a[i]=(noise*.72+Math.sin(2*Math.PI*927*t)*.28)*Math.exp(-t*205)*.14;
 }
 const sound=ctx.createBufferSource();
 sound.buffer=buf;sound.connect(ctx.destination);sound.start();
}
export function mount(host,data={}) {
 if(!host||host.nodeType!==1)throw new TypeError('Pass a DOM element to mount slide 14');
 const doc=host.ownerDocument,w=doc.defaultView;
 const container=doc.createElement('div');
 host.append(container);
 const root=container.attachShadow({mode:'open'});
 const link=doc.createElement('link');link.rel='stylesheet';link.href=stylesheet;
 const temp=doc.createElement('template');
 const id='chronic-14-'+(++mountSerial)+'-';
 temp.innerHTML=controlsSvg.replace('id="ground"',`id="${id}ground"`).replace('url(#ground)',`url(#${id}ground)`).replace('id="slot"',`id="${id}slot"`).replace('url(#slot)',`url(#${id}slot)`).replace('id="basket"',`id="${id}basket"`).replace('url(#basket)',`url(#${id}basket)`);
 root.append(link,temp.content.cloneNode(true));
 const $=(s)=>root.querySelector(s);
 const svg=$('.stage'),stage=$('.paper-mover'),riding=[$('.carriage'),$('.bail')],bar=$('.bar'),
  presses={key:$('.key'),shift:$('.shift'),space:$('.space')},replayBtn=$('.replay'),soundBtn=$('.sound');
 const notes=Array.from(root.querySelectorAll('.ink text'));
 const files={wall:'wall.webp',carriage:'carriage.webp',paper:'paper.webp',bail:'bail.webp',body:'body.webp'};
 for(const [cls,path] of Object.entries(files)) for(const image of root.querySelectorAll('.'+cls)) image.setAttribute('href',asset(path));
 const mq=w.matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,places=[],ctx,muted=true,soundBusy=false,disposed=false,ready=false,renderedFinal=true, values, schedule, mode, endTime;
 function final(){
  cancel(); for(const part of [stage,...riding])part.removeAttribute('transform');
  for(const part of [bar,...Object.values(presses)])part.setAttribute('display','none');
  values.forEach((t,i)=>notes[i].textContent=t);
  renderedFinal=true; fitting();
 }
 function fitting(){
  values.forEach((t,i)=>{
   const n=notes[i];n.style.fontSize='';
   const width=n.getComputedTextLength();
   if(width>350){
    n.style.fontSize=((i===0?32:i===1?86:24)*350/width).toFixed(2)+'px';
   }
  });
  // Where the middle of every letter ends up on the sheet, and the place after the last one.
  places=values.map((t,i)=>{
   const n=notes[i],x=Number(n.getAttribute('x')),edges=[x];
   for(let k=0;k<t.length;k++)edges.push(n.getEndPositionOfChar(k).x);
   return edges.map((edge,k)=>k<t.length?(edge+edges[k+1])/2:edge+8);
  });
 }
 function cancel(){if(raf)w.cancelAnimationFrame(raf);raf=0;}
 function update(next={}) {
  mode={...data,...next};data=mode;
  values=normalize(mode);schedule=timeline(values);endTime=(schedule.at(-1)?.end??FEED)+ROLL;
  svg.setAttribute('aria-label',mode.ariaLabel||`Shares. ${values.filter(Boolean).join('. ')}`);
  $('.controls').hidden=mode.controls===false;
  final();
 }
 // One part of the picture of the machine, a few pixels lower than it stands.
 function press(part,on,[x,y],[width,height],drop){
  part.setAttribute('display',on?'block':'none');
  if(!on)return;
  for(const [name,value] of Object.entries({x,y,width,height,viewBox:`${x} ${y-drop} ${width} ${height}`}))part.setAttribute(name,value);
 }
 function draw(ms, previous) {
  let last=null,next=null,dx=0,dy=410;
  const sideways=(row,j)=>POINT-(places[row.i]?.[j]??POINT);
  notes.forEach(n=>{n.textContent='';});
  schedule.forEach((row,n)=>{
   const {i,events,every,start,end}=row,hits=events.filter(e=>e.at<=ms).length;
   notes[i].textContent=Array.from(values[i]).slice(0,hits).join('');
   for(const e of events){
    if(e.at<=ms){last=e;if(e.at>previous&&!muted)click(ctx);}
    else if(!next)next=e;
   }
   const before=schedule[n-1],from=before?before.end+110:0;
   if(ms<from)return;
   // The lever first turns the paper up a line, then the carriage runs back to the margin. The first line comes with the sheet.
   dy+=(LINE-lineY[i]-dy)*between(ms,from,before?from+130:FEED);
   dx+=(sideways(row,0)-dx)*between(ms,before?from+60:200,start-70);
   // Every letter moves it on by one place, just after the strike.
   if(hits)dx=sideways(row,hits-1)+(sideways(row,hits)-sideways(row,hits-1))*between(ms,events[hits-1].at+every*.2,events[hits-1].at+every*.75);
   if(n===schedule.length-1&&ms>end+160){const up=between(ms,end+160,end+ROLL-40);dx*=1-up;dy*=1-up;}
  });
  stage.setAttribute('transform',`translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
  for(const part of riding)part.setAttribute('transform',`translate(${dx.toFixed(1)} 0)`);
  // The key is down from just before its letter lands until just after.
  const e=next&&next.at-ms<34?next:last&&ms-last.at<62?last:null,[kx,ky]=e?.cap??[0,0];
  press(presses.key,e&&!e.space,[kx-1,ky-1],[33,37],4);
  press(presses.shift,e?.shift,[117,982],[44,40],4);
  press(presses.space,e?.space,[176,1029],[430,30],3);
  // Its typebar swings up out of the basket, strikes, and drops back.
  const swing=!e||e.space?0:e===next?1-(next.at-ms)/34:1-(ms-last.at)/62;
  bar.setAttribute('display',swing>.05?'block':'none');
  if(swing>.05){
   const side=(kx+16-384)*.36,up=Math.sin(Math.min(1,swing)*Math.PI/2),x=POINT+side*(1-up),y=738-(738-LINE+7)*up,path=`M${(POINT+side*.45).toFixed(1)} 744L${x.toFixed(1)} ${y.toFixed(1)}`;
   root.querySelector('.arm').setAttribute('d',path);root.querySelector('.shine').setAttribute('d',path);
   root.querySelector('.slug').setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(side*.35*(1-up)).toFixed(1)})`);
  }
 }
 function replay(){
  cancel();
  if(!ready||disposed||mq.matches){final();return;}
  renderedFinal=false;
  let start,previous=-1;
  const tick=(now)=>{
   if(disposed)return;
   start??=now;
   const ms=now-start;
   if(ms>=endTime){final();return;}
   draw(ms,previous);previous=ms;
   raf=w.requestAnimationFrame(tick);
  };
  raf=w.requestAnimationFrame(tick);
 }
 replayBtn.addEventListener('click',replay);
 soundBtn.addEventListener('click',async()=>{
  if(soundBusy)return;
  soundBusy=true;
  try{
   if(muted){
    const Audio=w.AudioContext||w.webkitAudioContext;
    if(!Audio)return;
    ctx??=new Audio();
    await ctx.resume();
    if(disposed)return;
    if(ctx.state!=='running')return;
    muted=false;
   }else muted=true;
   soundBtn.textContent=muted?'Sound off':'Sound on';
   soundBtn.setAttribute('aria-pressed',String(!muted));
  }catch {/* leave sound off when audio is unavailable */}
  finally{soundBusy=false;}
 });
 const onReduced=()=>{if(mq.matches)final();};
 mq.addEventListener('change',onReduced);
 update(data);
 const decoding=Object.values(files).map(name=>{
  const img=new w.Image();img.src=asset(name);
  return img.decode().catch(()=>{});
 });
 const assetsReady=Promise.all([loadFont(doc),...decoding]).then(()=>{
  if(disposed)return;
  ready=true;
  if(renderedFinal)fitting();
  if(mode.autoplay!==false&&!mq.matches)replay();
 });
 return {ready:assetsReady,replay,update,destroy(){
  if(disposed)return;
  disposed=true;cancel();
  mq.removeEventListener('change',onReduced);
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  container.remove();
 }};
}
