import { cleanPlate } from '../print-art.js';
const A=n=>new URL('./assets/'+n,import.meta.url).href;
const ns='http://www.w3.org/2000/svg',duration=4200;
let seq=0;
const styleText='@font-face{font-family:CdrPixel;src:url('+A('pixelta.ttf')+') format("truetype");font-display:swap}'+
'.cdr9{margin:0 auto;width:min(100%,460px);container-type:inline-size;display:grid;gap:10px;justify-items:center}.cdr9>.art{position:relative;isolation:isolate;overflow:hidden;width:100%;aspect-ratio:768/1360;background:#43392c}.cdr9 .art img,.cdr9 .art svg{display:block;position:absolute;left:0;width:100%;pointer-events:none;user-select:none}.cdr9 .ground,.cdr9 .desktop,.cdr9 .drawer>img,.cdr9 .drawer>svg{top:0}.cdr9 .footer{bottom:0}.cdr9 .opening{position:absolute;inset:13.01470588% 0 0;overflow:hidden}.cdr9 .drawer{position:absolute;inset:0 0 auto;aspect-ratio:768/1065;filter:drop-shadow(1.44cqw 2.48cqw 2.05cqw #110809a8) drop-shadow(.65cqw .91cqw .61cqw #11080965)}.cdr9 .ink{fill:#181c19;font:760 12px "Calibri Light",Calibri,Carlito,"Arial Narrow",Arial,sans-serif}.cdr9 .mult{font:400 63px CdrPixel,Georgia,serif;letter-spacing:-.045em}.cdr9 button{font:600 14px system-ui;min-height:40px;padding:4px 16px;border:1px solid #bdca9c;border-radius:4px;color:#1a2d22;background:#e1edc9;cursor:pointer}.cdr9 button:focus-visible{outline:3px solid #6e9b56;outline-offset:2px}.cdr9 button[hidden]{display:none}';
const el=(n,c)=>{const e=document.createElement(n);if(c)e.className=c;return e;};
const sv=(n,p={},t)=>{const e=document.createElementNS(ns,n);for(const[k,v]of Object.entries(p))e.setAttribute(k,v);if(t!==undefined)e.textContent=t;return e;};
const img=(name,cls)=>{const e=el('img',cls);e.src=A(name);e.alt='';e.decoding='async';e.draggable=false;return e;};
const mb=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
const N=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const label=n=>n>=1e6?N.format(n/1e6)+' TB':n>=1e3?N.format(n/1e3)+' GB':N.format(n)+' MB';
export function mount(host,data={}){
 if(!(host instanceof Element))throw new TypeError('mount expects a DOM element');
 let info={downloadMB:4e6,uploadMB:1e5,autoplay:true,showReplay:true,...data};
 const pid='cdr9Mat'+(++seq),sty=el('style');sty.textContent=styleText;
 const wrap=el('figure','cdr9'),art=el('div','art'),opening=el('div','opening'),drawer=el('div','drawer'),button=el('button');
 art.setAttribute('role','img');
 const report=sv('svg',{viewBox:'0 0 768 1065',preserveAspectRatio:'none','aria-hidden':'true',class:'ink'});
 const defs=sv('defs'),dot=sv('pattern',{id:pid,width:2.55,height:2.55,patternUnits:'userSpaceOnUse'});
 dot.append(sv('rect',{x:.3,y:.3,width:1.25,height:1.25,fill:'#303a36',opacity:.87}));defs.append(dot);
 const ink=sv('g',{transform:'matrix(2.08941179 0 0 2.22363250 29.36470588 -193.82748894)'});
 const txt=(t,x,y,props={})=>sv('text',{x,y,...props},t);
 const headline=txt('',68,185,{'font-size':14}),mult=txt('',68,263,{class:'mult'}),note=txt('',69,285,{'font-size':11,'font-weight':660});
 ink.append(txt('TRANSFER REPORT',68,156,{'font-size':10,'letter-spacing':1.6}),headline,mult,note);
 function row(title,y){
  const val=txt('',258,y,{'text-anchor':'end'}),bar=sv('rect',{x:68,y:y+8,width:0,height:14,fill:'#171918'});
  ink.append(txt(title,68,y,{'letter-spacing':.3}),val,sv('rect',{x:68,y:y+8,width:190,height:14,fill:'url(#'+pid+')'}),bar);
  return {val,bar};
 }
 const down=row('DOWNLOADED',310),up=row('UPLOADED',360);
 report.append(defs,ink);drawer.append(img('drawer.webp','shell'),report);opening.append(drawer);
 const foot=img('footer.webp','footer'),customFoot=sv('svg',{viewBox:'0 0 768 78',class:'footer','aria-hidden':'true'});
 if(info.guides!==false)customFoot.append(sv('path',{d:'M26 10H742',fill:'none',stroke:'#faf7ee','stroke-width':2,'stroke-dasharray':'7 5'}));
 const footText=txt('',26,44,{fill:'#faf7ee','font-size':19,'font-family':'system-ui',lengthAdjust:'spacingAndGlyphs'});customFoot.append(footText);
 const desktop=img('top.webp','desktop');
 art.append(img('floor.webp','ground'),opening,desktop);
 if(info.guides===false){
  const clean=cleanPlate(desktop,768,196,[[24,93,720,5,0,-5],[631,42,103,25,0,-25]]);
  clean.classList.add('desktop');clean.style.height='auto';art.append(clean);
 }
 art.append(foot,customFoot);
 button.type='button';button.textContent='Replay drawer';wrap.append(art,button);host.append(sty,wrap);
 const media=matchMedia('(prefers-reduced-motion: reduce)');let raf=null,alive=true,played=false;
 function update(fields={}){
  info={...info,...fields};
  const d=mb(info.downloadMB),u=mb(info.uploadMB),max=Math.max(1,d,u),ratio=u>0?d/u:null;
  headline.textContent=d>u?'Taking in more than you sent':d<u?'Sending more than you took in':'Even in, even out';
  mult.textContent=ratio===null?label(d):N.format(ratio)+'×';note.textContent=ratio===null?'downloaded':'downloaded vs. uploaded';
  if(mult.textContent.length>7){mult.setAttribute('textLength','190');mult.setAttribute('lengthAdjust','spacingAndGlyphs');}else mult.removeAttribute('textLength');
  [down,up].forEach((r,i)=>{const n=i?u:d;r.val.textContent=label(n);r.bar.setAttribute('width',n?Math.max(1,190*n/max):0);});
  const caption=typeof info.windowLabel==='string'?info.windowLabel.trim():'';
  art.setAttribute('aria-label',headline.textContent+'. Downloaded '+label(d)+'. Uploaded '+label(u)+(caption?'. '+caption:'')+'.');
  foot.style.display=caption?'none':'block';customFoot.style.display=caption?'block':'none';footText.textContent=caption;
  if(caption.length>60)footText.setAttribute('textLength','700');else footText.removeAttribute('textLength');
  button.hidden=!info.showReplay||media.matches;
  return api;
 }
 function present(ms){
  const f=Math.max(0,Math.min(1,(ms-460)/1820)),dy=-944*Math.pow(1-f,3);
  drawer.style.transform='translateY('+(100*dy/1065)+'%)';
 }
 function seek(ms){
  played=true;
  if(raf!==null)cancelAnimationFrame(raf);raf=null;
  present(Number.isFinite(ms)?Math.max(0,Math.min(duration,ms)):duration);
 }
 function replay(){
  if(!alive)return;played=true;seek(media.matches?duration:0);
  if(media.matches)return;
  const start=performance.now();
  const frame=t=>{if(!alive)return;const elapsed=t-start;present(elapsed);raf=elapsed<duration?requestAnimationFrame(frame):null;};
  raf=requestAnimationFrame(frame);
 }
 function reduced(){button.hidden=!info.showReplay||media.matches;if(media.matches)seek(duration);}
 function destroy(){if(!alive)return;alive=false;if(raf!==null)cancelAnimationFrame(raf);raf=null;media.removeEventListener('change',reduced);wrap.remove();sty.remove();}
 const ready=Promise.allSettled([...art.querySelectorAll('img')].map(i=>i.decode())).then(()=>{if(alive&&info.autoplay&&!played)replay();return api;});
 const api={update,replay,seek,destroy,ready,element:wrap,duration};
 media.addEventListener('change',reduced);button.addEventListener('click',replay);
 update();present(info.autoplay&&!media.matches?0:duration);
 return api;
}
