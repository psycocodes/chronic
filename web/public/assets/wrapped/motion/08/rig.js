import atlas from './atlas.js';
 const SVG='http://www.w3.org/2000/svg', DUR=4700;
 const asset=(f)=>new URL('assets/'+f,import.meta.url).href;
 const yarnSrc=asset('chronic-eight-youtube-mohair.webp');
 const spriteAtlas={...atlas,src:asset(atlas.src),tiles:{...atlas.tiles,snapchat:{...atlas.tiles.snapchat,src:asset(atlas.tiles.snapchat.src)}}};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const ease=t=>t*t*(3-2*t);
 const clamp=t=>Math.max(0,Math.min(1,t));
 const segment=(ms,inMs,outMs)=>ease(clamp((ms-inMs)/(outMs-inMs)));
 const svgNode=(name,attrs)=>{const e=document.createElementNS(SVG,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
 function material(svg){
  const defs=svg.querySelector('defs'); if(defs.querySelector('#cme-wool-soft-volume'))return;
  let seed=2871;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const keys={'#c34168':'instagram','#16a866':'whatsapp','#202023':'tiktok','#18a956':'spotify','#d71935':'pinterest','#2099c4':'telegram','#2774d8':'facebook','#8263df':'messenger','#7848cb':'twitch','#e9bb24':'snapchat'};
  const crops=['88 170 394 650','1100 161 401 647','104 296 388 629','1090 253 408 641','1125 155 395 655'];
  const assets={
   '#c34168':['#c7256b','M19 27Q19 19 27 19H43Q51 19 51 27V43Q51 51 43 51H27Q19 51 19 43ZM22.6 27V43Q22.6 47.4 27 47.4H43Q47.4 47.4 47.4 43V27Q47.4 22.6 43 22.6H27Q22.6 22.6 22.6 27ZM25.5 35A9.5 9.5 0 1 1 44.5 35A9.5 9.5 0 1 1 25.5 35ZM29 35A6 6 0 1 0 41 35A6 6 0 1 0 29 35ZM42 26a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
   '#16a866':['#159d60','M20 50L22.5 42A16 16 0 1 1 27.5 47.5ZM25 43.5l-1.1 3.2 3.7-1.8a13 13 0 1 0-2.6-1.4ZM28 26c1.2-1.1 2.4-.8 3 .1l1.9 4-1.6 2.2c1 2.5 4.1 5.3 6.7 6.2l1.7-1.4 3.9 1.8c1 .6.9 1.9-.1 3-1.7 1.5-4.9 1.1-7.8-.5-5.2-2.8-9.4-7.5-9.1-11.6.1-1.6.4-2.8 1.4-3.8Z'],
   '#202023':['#25283a','M34 18H40Q40 27 48 29V35Q43 34 40 32V43A10 10 0 1 1 30.5 33V39Q25.7 38 25.7 42.8Q25.7 47 30 47Q34 47 34 42Z'],
   '#18a956':['#13a153','M21 27Q36 22 50 29Q52 30 50 33Q49 34 47 33Q35 27 21 32Q18 32 18 30Q18 28 21 27ZM23 35Q36 31 47 37Q49 38 48 40Q47 41 45 40Q35 35 23 39Q21 39 21 37ZM26 43Q36 40 44 45Q46 47 44 48Q43 48 42 47Q34 43 26 46Q24 46 24 45Z'],
   '#d71935':['#bd1535','M25 43c-5-2-7-6-7-11c0-9 7-15 17-15c9 0 15 6 15 13c0 9-5.5 15-12 15c-2.5 0-5-1-6-2.5l-2 8c-.8 3-2.8 6-4.8 8l-.3-4.8 4.8-21c-1-2.3-.8-5.6.4-7.5c2.1-3.4 6.9-3 7 1.3c0 2-.7 4.1-1.3 6.3c-.9 3.4.7 5 2.8 5c4.4 0 6.4-5.6 6.4-9.8c0-5.3-3.7-8.2-9.6-8.2c-7 0-11.7 4.4-11.7 10.6c0 2.3.8 4.4 2.4 5.7Z'],
   '#2099c4':['#087fb7','M18 34l32-13q2-.8 1.2 1.9l-5.3 25q-.5 1.8-2.4.6l-9.4-7.2-4.8 4.3-1.8-8.2 17.8-11.6-14.4 13-10-3.2q-3.2-1-.9-1.6Z'],
   '#2774d8':['#1e58b4','M32 52V38h-5v-5h5v-5c0-7 4-10 10-10h3v5h-3c-3 0-4 1-4 5v5h7l-1 5h-6v14Z'],
   '#8263df':['#684bb3','M19 38l8-13q2.5-3.4 5.4-1.5l6 4.5 9.6-7q1.8-1.3 2.7.4l-8 13q-2.5 3.5-5.3 1.5l-6.1-4.3-10 7Q18.6 40 19 38Z'],
   '#7848cb':['#7140ae','M20 22h30v19l-9 8h-6l-6 5v-5h-9ZM23 25v21h8v4l5-4h5l6-6V25ZM31 30h3v9h-3ZM39 30h3v9h-3Z'],
   '#e9bb24':['#e6b923','M35 16C29 16 25 20 25 25C25 27 26 30 24 31C22 32 19 30 18 32C17 34 20 34.8 22 36C24 37 22 40 20 42C18 44 14.5 44.5 15 46C15.5 48 20 47 21 49C22 51 24 49.8 27 50.5C30 51.5 30.5 54 35 54C39.5 54 40 51.5 43 50.5C46 49.8 48 51 49 49C50 47 54.5 48 55 46C55.5 44.5 52 44 50 42C48 40 46 37 48 36C50 34.8 53 34 52 32C51 30 48 32 46 31C44 30 45 27 45 25C45 20 41 16 35 16Z']
  };
  const image=(viewBox,w,h,filter)=>{const box=svgNode('svg',{x:0,y:0,width:w,height:h,viewBox,preserveAspectRatio:'none'});box.append(svgNode('image',{href:yarnSrc,width:1556,height:1011,filter}));return box;};
  const insertEdge=svgNode('filter',{id:'cme-wool-insert-edge',x:'-10%',y:'-10%',width:'120%',height:'120%'});
  insertEdge.append(svgNode('feTurbulence',{type:'fractalNoise',baseFrequency:'.36 .42',numOctaves:2,seed:12,result:'fiber'}),svgNode('feDisplacementMap',{in:'SourceGraphic',in2:'fiber',scale:2.35,xChannelSelector:'R',yChannelSelector:'G'}),svgNode('feGaussianBlur',{stdDeviation:'.15'}));
  const bevel=svgNode('radialGradient',{id:'cme-wool-soft-volume',cx:'33%',cy:'23%',r:'84%'});
  [[0,'#fff0d6',.075],[.51,'#000',0],[1,'#190910',.22]].forEach(([offset,color,alpha])=>bevel.append(svgNode('stop',{offset,'stop-color':color,'stop-opacity':alpha})));
  defs.append(insertEdge,bevel);
  svg.querySelectorAll('.arcade-cushion').forEach((c,i)=>{
   if(c.querySelector('path[fill="#fffdf7"]')){
    c.classList.add('cme-real-youtube');
    c.replaceChildren(svgNode('image',{href:yarnSrc,x:-.5,y:-.85,width:71,height:47.7,preserveAspectRatio:'none'}));
    return;
   }
   const old=c.querySelector(':scope > path[fill]'),rim=c.querySelector('.pillow-outline');
   if(!old||!rim)return;
   const key=old.getAttribute('fill')?.toLowerCase(),isSnap=key==='#e9bb24';
   const tile=spriteAtlas?.tiles?.[keys[key]];
   if(tile)c.dataset.appKey=keys[key];
   if(tile&&spriteAtlas?.src){
    const {src,width,height,bounds}=Array.isArray(tile)?{...spriteAtlas,bounds:tile}:tile;
    const holder=svgNode('svg',{x:-1.3,y:-1.1,width:72.6,height:70.1,viewBox:bounds.join(' '),preserveAspectRatio:'none',class:'cme-photo-pile-button'});
    holder.append(svgNode('image',{href:src,width,height}));
    c.replaceChildren(holder);
    return;
   }
   const item=assets[key]||[key,'M24 24h22v22H24Z'];
   const [tint,mark]=item,shape=old.getAttribute('d');
   const color=tint.match(/[a-f0-9]{2}/g).map(s=>parseInt(s,16)/255);
   const cast='cme-fur-tint-'+i,clip='cme-fur-clip-'+i,patch='cme-emblem-mask-'+i;
   const lut=svgNode('filter',{id:cast,'color-interpolation-filters':'sRGB'});
   const co=color.map(v=>{const slope=.80*v+.04;return [slope,0,0,0,v-.69*slope].map(v=>v.toFixed(4)).join(' ');});
   lut.append(svgNode('feColorMatrix',{type:'matrix',values:co.join(' ')+' 0 0 0 1 0'}));
   const cuts=svgNode('clipPath',{id:clip});cuts.append(svgNode('path',{d:shape}));
   const mask=svgNode('mask',{id:patch,x:0,y:0,width:70,height:68,maskUnits:'userSpaceOnUse',style:'mask-type:alpha'});
   mask.append(svgNode('path',{d:mark,fill:'#fff','fill-rule':'evenodd',filter:'url(#cme-wool-insert-edge)'}));
   defs.append(lut,cuts,mask);
   const edge=svgNode('g',{'aria-hidden':'true','pointer-events':'none'});
   const len=rim.getTotalLength(),box=rim.getBBox(),cx=box.x+box.width/2,cy=box.y+box.height/2,brow=[[],[],[]];
   for(let q=0;q<len;q+=.25+rand()*.38){
    const p=rim.getPointAtLength(q),od=Math.atan2(p.y-cy,p.x-cx),a=od+(rand()-.5)*2.4,f=.35+Math.pow(rand(),1.65)*3.65;
    const ox=Math.cos(od)*(.30-rand()),oy=Math.sin(od)*(.30-rand()),dx=Math.cos(a)*f,dy=Math.sin(a)*f;
    brow[Math.floor(rand()*3)].push('M'+(p.x+ox).toFixed(2)+' '+(p.y+oy).toFixed(2)+'q'+(dx*.52-dy*.37).toFixed(2)+' '+(dy*.52+dx*.37).toFixed(2)+' '+dx.toFixed(2)+' '+dy.toFixed(2));
   }
   brow.forEach((d,n)=>edge.append(svgNode('path',{d:d.join(''),fill:'none',stroke:tint,opacity:[.67,.32,.21][n],'stroke-width':[.48,.36,.28][n],'stroke-linecap':'round'})));
   const cloth=svgNode('g',{'clip-path':'url(#'+clip+')'});
   cloth.append(svgNode('path',{d:shape,fill:tint}),image(crops[i%5],70,68,'url(#'+cast+')'));
   if(!isSnap)cloth.append(svgNode('path',{d:shape,fill:'url(#cme-wool-soft-volume)'}));
   const emblem=svgNode('g',{mask:'url(#'+patch+')'});
   emblem.append(svgNode('rect',{width:70,height:68,fill:'#f7e9c7'}),image('614 447 196 130',70,68,'none'));
   cloth.append(emblem);
   c.replaceChildren(edge,cloth);
  });
 }
 function rig(stage,{autoplay=true}={}){
  if(stage._cme)return stage._cme;
  const svg=stage.querySelector('.arcade-glass'),hoist=svg?.querySelector('.arcade-hoist'),target=svg?.querySelector('.arcade-target'),cable=svg?.querySelector('.arcade-cable'),trolley=svg?.querySelector('.arcade-trolley'),left=svg?.querySelector('.actual-jaw-left'),right=svg?.querySelector('.actual-jaw-right'),btn=stage.querySelector('.arcade-replay');
  if(!hoist||!target||!cable||!trolley||!left||!right)return null;
  stage.classList.add('cme-motion');
  [hoist,target,cable,trolley,left,right].forEach(e=>{e.style.animation='none';e.style.transform='none';});
  [left,right].forEach(e=>e.style.transformOrigin='0 0');
  material(svg);
  const pile=svg.querySelector('.arcade-back-pile');
  const shadow=svgNode('ellipse',{cx:165,cy:347,rx:36,ry:5,fill:'#20232d',opacity:'.22'});
  pile.after(shadow);
  let raf=0,clock=0;
  function seek(ms){
   cancelAnimationFrame(raf);
   paint(Math.max(0,Math.min(ms,DUR)));
  }
  function paint(ms){
   const horiz=lerp(-51,0,segment(ms,270,1030)),drop=segment(ms,1110,2170),grip=segment(ms,2180,2580),lift=segment(ms,2720,4040);
   const brake=ms>=4040?Math.sin((ms-4040)/110)*Math.exp(-(ms-4040)/175)*2:0;
   const y=9+128*drop-119*lift+brake;
   const dx=ms>=2720 ? Math.sin((ms-2720)/230)*Math.exp(-(ms-2720)/680)*3*segment(ms,2720,2970) : 0;
   const jawL=lerp(25,12,grip),jawR=lerp(-26,-12,grip);
   function translate(e,x,y){e.style.transform='translate('+x+'px,'+y+'px)';}
   translate(trolley,horiz,0);translate(hoist,horiz,y);
   cable.setAttribute('d','M165 43 L165 '+(30+y));cable.setAttribute('stroke','#282d31');cable.setAttribute('stroke-width','2.35');
   left.style.transformOrigin='207px 342px';left.style.transform='rotate('+jawL+'deg)';
   right.style.transformOrigin='409px 343px';right.style.transform='rotate('+jawR+'deg)';
   // In the approach and while either jaw is still moving (until 2580 ms),
   // the target stays at its exact base scale. Compression begins only on a firm grip.
   const pressure=segment(ms,2600,2700);
   const squish=.061*pressure*(1-.43*lift);
   target.style.transformOrigin='120px 324px';
   target.style.transform='translate('+(44+dx)+'px,'+(3-119*lift+brake)+'px) rotate('+(dx*.8)+'deg) scale('+(1+squish*.38)+','+(1-squish)+')';
   shadow.setAttribute('opacity',(.26*(1-lift)).toFixed(2));
   stage.dataset.cmePressure=pressure.toFixed(5);
   stage.dataset.cmePhase=ms<1110?'align':ms<2170?'lower':ms<2720?'grip':ms<4040?'lift':'hold';
  }
  function play(){
   cancelAnimationFrame(raf);
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(DUR);return;}
   clock=0;
   const tick=ts=>{if(!clock)clock=ts;const t=ts-clock;paint(Math.min(t,DUR));if(t<DUR&&stage.isConnected)raf=requestAnimationFrame(tick);};
   seek(0);raf=requestAnimationFrame(tick);
  }
  if(btn)btn.addEventListener('click',play);
  stage._cme={seek,play,duration:DUR,destroy(){cancelAnimationFrame(raf);btn?.removeEventListener("click",play);}};
  if(autoplay)play();else seek(0);
  return stage._cme;
 }

export {rig,asset,spriteAtlas,svgNode,DUR};
