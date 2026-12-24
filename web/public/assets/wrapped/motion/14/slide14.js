const asset = (n) => new URL('./assets/'+n,import.meta.url).href;
const stylesheet = new URL('./slide14.css',import.meta.url).href;
const fonts=new WeakMap();
const controlsSvg = `<figure class="frame">
<svg viewBox="0 0 768 1360" class="stage" role="img" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="ground"><stop stop-color="#262a00" stop-opacity=".62"/><stop offset="1" stop-color="#262a00" stop-opacity="0"/></radialGradient><clipPath id="slot"><rect width="768" height="860"/></clipPath></defs>
<image class="wall" width="768" height="830" preserveAspectRatio="none"/>
<image class="wall" width="768" height="830" preserveAspectRatio="none" transform="matrix(1 0 0 -1 0 1658)"/>
<ellipse cx="384" cy="1122" rx="400" ry="42" fill="url(#ground)"/>
<g class="slide"><image class="carriage" x="2" y="536.8" width="765.44" height="166.4"/></g>
<g clip-path="url(#slot)"><g class="paper-mover"><g class="sheet">
 <image class="paper" x="169" y="251" width="449" height="646" preserveAspectRatio="none"/>
 <g class="ink" pointer-events="none">
  <text class="title" x="217" y="347"></text>
  <text class="value" x="214" y="463"></text>
  <text class="detail a" x="217" y="520"></text>
  <text class="detail b" x="217" y="550"></text>
 </g>
</g></g></g>
<g class="slide"><image class="bail" x="2" y="606.5" width="765.44" height="31.2"/></g>
<image class="body" x="2" y="620" width="765.44" height="520"/>
<svg class="key" display="none" overflow="hidden" width="33" height="37"><image class="body" x="2" y="620" width="765.44" height="520"/></svg>
</svg>
<div class="controls">
<button type="button" class="replay">Replay typing</button>
<button type="button" class="sound" aria-pressed="false">Sound off</button>
</div>
</figure>`;
// Left edge and top of each letter key on the stage.
const keyCaps=[
 [770,[138,182,226,269,312.5,355.5,401,445,489,532,576]],
 [810,[145,190.5,235,279,322.5,367,410,454,499,543,586]],
 [851,[163,207.5,252.5,296,341,385,435,477,521.5,566.5]],
].flatMap(([y,xs])=>xs.map(x=>[2+x*1.04,100+y*1.04]));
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
const blend=(a,b,t)=>a+(b-a)*smooth(t);
function timeline(lines) {
 let current=420;let seq=0;
 return lines.map((line,i)=>{
  const chars=Array.from(line||'');
  const start=current;
  const every=i===1?110:Math.max(25,Math.min(56,860/Math.max(1,chars.length)));
  const events=chars.map((c,j)=>({at:start+j*every, sound:!/^\s$/.test(c), key:seq++}));
  const end=events.at(-1)?.at??start;
  current=end+(i===3?260:320);
  return {start,end,until:current,events};
 });
}
function click(ctx, softer=false){
 if(!ctx||ctx.state!=='running')return;
 const n=Math.floor(ctx.sampleRate*(softer?.072:.023));
 const buf=ctx.createBuffer(1,n,ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<n;i++){
  const t=i/ctx.sampleRate;
  const noise=Math.random()*2-1;
  a[i]=(noise*.72+Math.sin(2*Math.PI*(softer?268:927)*t)*.28)*Math.exp(-t*(softer?45:205))*(softer?.07:.14);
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
 temp.innerHTML=controlsSvg.replace('id="ground"',`id="${id}ground"`).replace('url(#ground)',`url(#${id}ground)`).replace('id="slot"',`id="${id}slot"`).replace('url(#slot)',`url(#${id}slot)`);
 root.append(link,temp.content.cloneNode(true));
 const $=(s)=>root.querySelector(s);
 const svg=$('.stage'),stage=$('.paper-mover'),sliding=root.querySelectorAll('.slide'),key=$('.key'),replayBtn=$('.replay'),soundBtn=$('.sound');
 const notes=Array.from(root.querySelectorAll('.ink text'));
 const files={wall:'wall.webp',carriage:'carriage.webp',paper:'paper.webp',bail:'bail.webp',body:'body.webp'};
 for(const [cls,path] of Object.entries(files)) for(const image of root.querySelectorAll('.'+cls)) image.setAttribute('href',asset(path));
 const mq=w.matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,ctx,muted=true,soundBusy=false,disposed=false,ready=false,renderedFinal=true, values, schedule, mode, endTime;
 function final(){
  cancel(); $('.sheet').classList.remove('idle'); stage.removeAttribute('transform');sliding.forEach(g=>g.removeAttribute('transform')); key.setAttribute('display','none');
  values.forEach((t,i)=>notes[i].textContent=t);
  renderedFinal=true; fitting();
 }
 function fitting(){
  values.forEach((t,i)=>{
   const n=notes[i];n.removeAttribute('textLength');n.removeAttribute('lengthAdjust');
   n.style.fontSize='';
   const width=n.getComputedTextLength();
   if(width>350){
    n.style.fontSize=((i===0?32:i===1?86:24)*350/width).toFixed(2)+'px';
   }
  });
 }
 function cancel(){if(raf)w.cancelAnimationFrame(raf);raf=0;}
 function update(next={}) {
  mode={...data,...next};data=mode;
  values=normalize(mode);schedule=timeline(values);endTime=schedule.at(-1).until;
  svg.setAttribute('aria-label',mode.ariaLabel||`Shares. ${values.filter(Boolean).join('. ')}`);
  $('.controls').hidden=mode.controls===false;
  final();
 }
 function draw(ms, previous) {
  const offsets=[295,179,122,92];let dx=0,dy=410,last=null;
  for(let i=0;i<schedule.length;i++){
   const row=schedule[i],chars=Array.from(values[i]);
   const hits=row.events.filter(e=>e.at<=ms);
   notes[i].textContent=chars.slice(0,hits.length).join('');
   for(const e of hits) if(e.sound&&e.at>previous&&e.at>ms-100){last=e;if(!muted)click(ctx);}
  }
  if(ms<schedule[0].start){dy=blend(410,offsets[0],ms/schedule[0].start)}
  else {
   const i=schedule.findLastIndex(r=>ms>=r.start);
   const row=schedule[i];
   const hits=row.events.filter(e=>e.at<=ms).length;
   const step=Math.min(32,hits*2.15);
   if(ms<=row.end){
    dx=-step;dy=offsets[i]-hits*.12;
   }else{
    const t=(ms-row.end)/(row.until-row.end);
    dx=blend(-step,0,t);
    dy=blend(offsets[i]-hits*.12,offsets[i+1]??0,t);
    if(!muted&&i<3&&ms>=row.end+36&&previous<row.end+36)click(ctx,true);
   }
  }
  stage.setAttribute('transform',`translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
  sliding.forEach(g=>g.setAttribute('transform',`translate(${dx.toFixed(1)} 0)`));
  if(last){
   const [kx,ky]=keyCaps[(last.key*7+last.key*last.key)%keyCaps.length];
   key.setAttribute('display','block');
   key.setAttribute('x',kx-1);key.setAttribute('y',ky-1);
   key.setAttribute('viewBox',`${kx-1} ${ky-5} 33 37`);
  }else{key.setAttribute('display','none');}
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
   if(ms>=endTime){final();$('.sheet').classList.add('idle');return;}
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
