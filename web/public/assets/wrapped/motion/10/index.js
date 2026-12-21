import { cleanPlate } from '../print-art.js';
const ns='http://www.w3.org/2000/svg';
const asset=n=>new URL('./assets/'+n,import.meta.url).href;
const defaults={title:'EARLIEST RECORDED INSTALL',app:'WhatsApp',since:'Since',year:'2021',autoplay:true};
let serial=0;
const loadedFonts=new WeakMap();
function loadFonts(doc){
 if(!loadedFonts.has(doc)){
  const ff=doc.defaultView.FontFace;
  loadedFonts.set(doc,ff?Promise.all([['Chronic10Display','Pixelta.ttf'],['Chronic10Light','BodegaGeometric.ttf']].map(([n,f])=>new ff(n,'url("'+asset(f)+'") format("truetype")').load().then(face=>doc.fonts.add(face),()=>null))):Promise.resolve());
 }
 return loadedFonts.get(doc);
}
export function mount(host,input={}){
 if(!host||host.nodeType!==1)throw new TypeError('mount expects an element');
 const doc=host.ownerDocument,view=doc.defaultView,cfg={...defaults,...input},media=view.matchMedia('(prefers-reduced-motion: reduce)'),u='chronic10-'+(++serial);
 const n=(kind,attrs={})=>{const el=doc.createElementNS(ns,kind); for(const k in attrs)el.setAttribute(k,String(attrs[k]));return el};
 const svg=n('svg',{viewBox:'0 0 716 1268',role:'img',preserveAspectRatio:'xMidYMid meet',class:'chronic-slide10'});
 svg.style.cssText='display:block;width:100%;height:auto;overflow:hidden;aspect-ratio:716 / 1268';
 const photo=(f,x,y,w,h)=>n('image',{x,y,width:w,height:h,href:asset(f),preserveAspectRatio:'none'});
 const text=(x,y,attrs)=>n('text',{x,y,'text-anchor':'middle',...attrs});
 const defs=n('defs'),clip=n('clipPath',{id:u,clipPathUnits:'userSpaceOnUse'});
 clip.append(n('path',{d:'M116 324H578V694L429 835H266L116 692Z'}));defs.append(clip);
 const back=photo('pocket-and-fixed-scene.png',0,0,716,1268),opening=n('g',{'clip-path':'url(#'+u+')'});
 const paper=n('g',{class:'chronic-slide10__paper'}),blank=photo('blank-note.png',115,376,466,472),wa=photo('whatsapp-mark.png',473,557,56,55);
 const title=text(347,470,{'font-family':'Arial,sans-serif','font-size':16,'font-weight':700,'letter-spacing':3.1,fill:'#45283d',class:'chronic-slide10__note-title'});
 const app=text(347,610,{'font-family':'Chronic10Display,Georgia,serif','font-size':76,fill:'#41263e',class:'chronic-slide10__app'});
 const since=text(347,696,{'font-family':'Chronic10Light,Arial,sans-serif','font-size':39,fill:'#503548',class:'chronic-slide10__year'});
 paper.append(blank,title,app,wa,since);opening.append(paper);
 const wax=photo('wax-front.png',285,789,118,116);
 svg.append(defs,back);
 if(cfg.guides===false)svg.append(cleanPlate(back,716,1268,[[24,92,668,7,0,-8],[580,34,115,42,0,-67],[24,1197,668,8,-2,-7],[24,1216,318,29,-13,-30]]));
 svg.append(opening,wax);host.append(svg);
 const initial='translateY(477px)';
 if(cfg.autoplay!==false&&!media.matches)paper.style.transform=initial;
 let anim=null,alive=true;
 const v=x=>x==null?'':String(x);
 function fit(el,max,min,normal){
  el.setAttribute('font-size',normal);
  if(!el.textContent)return;
  let len=el.getComputedTextLength();
  if(len>max)el.setAttribute('font-size',Math.max(min,normal*max/len).toFixed(2));
  if(el.getComputedTextLength()>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}
 }
 function refresh(){
  for(const el of [title,app,since]){el.removeAttribute('textLength');el.removeAttribute('lengthAdjust')}
  title.textContent=v(cfg.title);app.textContent=v(cfg.app);since.textContent=[v(cfg.since),v(cfg.year)].filter(Boolean).join(' ');
  const showMark=cfg.showBrandMark!==false&&app.textContent.trim().toLowerCase()==='whatsapp';
  wa.style.display=showMark?'':'none';
  app.setAttribute('x',showMark?311:347);
  fit(title,378,7.8,16);fit(app,showMark?282:397,20,76);fit(since,383,13,39);
  svg.setAttribute('aria-label',['Still on your phone.',title.textContent,app.textContent,since.textContent].filter(Boolean).join(' '));
 }
 function stop(){
  if(anim){anim.cancel();anim=null}
  paper.style.transform='translateY(0px)';
 }
 function replay(){
  if(!alive)return;
  stop();
  if(media.matches||typeof paper.animate!=='function')return;
  anim=paper.animate([{transform:initial,offset:0},{transform:initial,offset:.243,easing:'cubic-bezier(.19,.57,.24,1)'},{transform:'translateY(0px)',offset:1}],{duration:2770,fill:'both'});
  const run=anim;run.finished.then(()=>{if(anim===run)stop()},()=>{});
 }
 const preference=()=>{if(media.matches)stop()};
 media.addEventListener('change',preference);
 refresh();
 const ready=Promise.all([loadFonts(doc),...[back,blank,wax,wa].map(i=>new Promise(resolve=>{const j=new view.Image();j.onload=j.onerror=resolve;j.src=i.getAttribute('href')}))]).then(()=>{
  if(alive){refresh();if(cfg.autoplay!==false)replay()}
 });
 function update(next={}){
  if(!alive)return;
  Object.assign(cfg,next);refresh();
  if(next.replay===true)replay();
 }
 function destroy(){if(!alive)return;alive=false;stop();media.removeEventListener('change',preference);svg.remove()}
 return {svg,ready,replay,update,destroy};
}

