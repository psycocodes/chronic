import scene from "./scene.js";
import css from "./scene-style.js";
import {rig,asset,spriteAtlas,svgNode,DUR} from "./rig.js";
const demo={app:"YouTube",usage:"400 GB",usageNote:"of mobile data from this app",label:"SAMPLE",subtitle:"The claw goes for your biggest data user.",footer:"Mobile data by app · sample window",autoplay:true};
let fontInstalled;
function loadPixelFont(){
 if(!fontInstalled&&typeof FontFace!=="undefined"){
   const font=new FontFace("ChronicPixels", "url("+asset("Pixelta.otf")+")");
   fontInstalled=font.load().then(f=>document.fonts.add(f)).catch(()=>{});
 }
}
const names={youtube:"YouTube",twitch:"Twitch",telegram:"Telegram",pinterest:"Pinterest",spotify:"Spotify",tiktok:"TikTok",messenger:"Messenger",facebook:"Facebook",whatsapp:"WhatsApp",instagram:"Instagram",snapchat:"Snapchat"};
export function mount(host,data={}){
 loadPixelFont();
 const d={...demo,...data};
 const key=String(d.appKey||d.app).toLowerCase().replace(/[^a-z0-9]/g,"");
 const shadow=host.shadowRoot||host.attachShadow({mode:"open"});
 const style=document.createElement("style");style.textContent=css+(d.guides===false?" .print-cap, footer{border:0!important}":"");
 const card=document.createElement("article");card.className="card08";
 card.innerHTML=scene.replace(/__LAYER__\/([\w.-]+)/g,(_,f)=>asset(f));
 shadow.replaceChildren(style,card);
 const write=(s,v)=>{card.querySelector(s).textContent=String(v);};
 write(".print-copy h2",d.app);write(".print-copy p",d.subtitle);write(".arcade-usage",d.usage);
 write(".arcade-usage-note",d.usageNote);write(".print-cap span:last-child",d.label);write("footer",d.footer);
 if(String(d.app).length>13)card.querySelector("h2").dataset.long="";
 const stage=card.querySelector(".arcade-stage"), machine=stage.querySelector(".arcade-glass");
 machine.setAttribute("aria-label","Claw machine picks up a "+d.app+" pillow");
 const motion=rig(stage,{autoplay:false});
 const target=stage.querySelector(".arcade-target .cme-real-youtube");
 const tile=spriteAtlas.tiles[key];
 if(tile){
  const {src,width,height,bounds}=Array.isArray(tile)?{...spriteAtlas,bounds:tile}:tile;
  const size=Math.min(71/bounds[2],57/bounds[3]),h=bounds[3]*size;
  const box=svgNode("svg",{x:-.5,y:47.7-h,width:71,height:h,viewBox:bounds.join(" "),preserveAspectRatio:"none"});
  box.append(svgNode("image",{href:src,width,height}));target.replaceChildren(box);
  const former=machine.querySelector('[data-app-key="'+key+'"]');
  if(former)former.replaceChildren(svgNode("image",{href:asset("chronic-eight-youtube-mohair.webp"),x:0,y:12,width:70,height:47.7,preserveAspectRatio:"none"}));
 } else if(key!=="youtube"){
  target.replaceChildren(svgNode("rect",{x:1,y:1,width:69,height:45,rx:11,fill:"#89355c",stroke:"#d893a4","stroke-width":1.3}));
  const text=svgNode("text",{x:35,y:30,fill:"#fff4db","text-anchor":"middle","font-size":19,"font-family":"system-ui","font-weight":750});
  text.textContent=(String(d.app).trim()||"?").slice(0,2).toUpperCase();target.append(text);
 }
 const mq=matchMedia("(prefers-reduced-motion: reduce)");
 if(mq.matches||d.reducedMotion)motion.seek(DUR);
 else if(d.autoplay!==false)motion.play();
 return {replay(){if(d.reducedMotion)motion.seek(DUR);else motion.play();},seek:motion.seek,destroy(){motion.destroy();card.remove();}};
}
export const supportedApps=Object.values(names);
