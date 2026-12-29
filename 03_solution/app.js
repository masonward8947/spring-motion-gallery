import {integrate} from './spring.js';
const $=s=>document.querySelector(s);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;

async function init(){
 const [cards,cfg]=await Promise.all(['data/cards.json','data/motion.json'].map(async u=>{
   const r=await fetch(u); if(!r.ok) throw new Error(`Failed to load ${u}: ${r.status}`); return r.json();
 }));
 const grid=$('#grid'), page=$('#page'), layer=$('#layer'), dialog=$('#dialog');
 const surface=$('#surface'), art=$('#shared-art'), slot=$('#art-slot'), backdrop=$('#backdrop');
 const reveals=[...document.querySelectorAll('.reveal')];
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 let active=null, source=null, state='closed', target=0, raf=0, last=null, geo=null, drag=null;
 let main={x:0,v:0}, elapsed=0;
 let parts=reveals.map(()=>({x:0,v:0}));
 let savedOverflow='';
 const reduced=()=>media.matches||$('#reduced').checked;
 const speed=()=>Number($('#speed').value);
 const rect=r=>({left:r.left,top:r.top,width:r.width,height:r.height});

 function renderGrid(filter='全部'){
   grid.replaceChildren();
   cards.map((c,i)=>({c,i})).filter(({c})=>filter==='全部'||c.category===filter).forEach(({c,i},n)=>{
     const b=document.createElement('button');
     b.type='button'; b.className='card entering'; b.dataset.id=c.id;
     b.style.setProperty('--delay',`${n*55/speed()}ms`);
     b.innerHTML=`<img src="${c.image}" alt="" draggable="false"><span class="card-info"><span><span class="category">${String(i+1).padStart(2,'0')} / ${c.category}</span><span class="card-title">${c.title}</span></span><span class="arrow" aria-hidden="true">↗</span></span>`;
     b.addEventListener('click',()=>open(c,b));
     grid.append(b);
   });
 }
 function measure(){
   // All layout reads precede rendering writes. Transformed layers never affect layout.
   surface.style.transform='none';
   const d=rect(dialog.getBoundingClientRect());
   const a=rect(slot.getBoundingClientRect());
   const s=rect(source.getBoundingClientRect());
   const im=rect(source.querySelector('img').getBoundingClientRect());
   art.style.width=`${a.width}px`; art.style.height=`${a.height}px`;
   geo={d,a,s,im};
 }
 function place(el,from,to,t,d,r1,r2){
   // Blend edges. A small spring overshoot is retained for a natural physical response.
   const x=lerp(from.left,to.left,t)-d.left;
   const y=lerp(from.top,to.top,t)-d.top;
   const w=Math.max(1,lerp(from.width,to.width,t));
   const h=Math.max(1,lerp(from.height,to.height,t));
   const sx=w/to.width, sy=h/to.height;
   el.style.transform=`translate(${x}px,${y}px) scale(${sx},${sy})`;
   const r=lerp(r1,r2,clamp(t));
   el.style.borderRadius=`${r/sx}px / ${r/sy}px`;
 }
 function render(){
   if(!geo)return;
   let p=main.x;
   // Avoid collapsing or reversing the geometry during an extreme flick.
   p=Math.max(0,p);
   place(surface,geo.s,geo.d,p,geo.d,22,28);
   place(art,geo.im,geo.a,p,geo.d,14,18);
   backdrop.style.opacity=String(.58*clamp(p));
   reveals.forEach((el,i)=>{
     const q=parts[i].x;
     el.style.opacity=String(clamp((q-.05)/.95)*clamp((p-.15)/.65));
     el.style.transform=`translateY(${(1-q)*cfg.contentOffsetPx}px)`;
   });
   const controls=clamp((p-.65)/.35);
   for(const el of [$('#close'),$('.hint'),$('.handle')])el.style.opacity=String(controls);
 }
 function finished(){
   const eps=cfg.stagger.settleThreshold, ve=cfg.stagger.velocityThreshold;
   const done=(s,t)=>Math.abs(s.x-t)<eps && Math.abs(s.v)<ve;
   return done(main,target)&&parts.every(s=>done(s,target));
 }
 function finish(){
   cancelAnimationFrame(raf);raf=0;last=null;
   layer.hidden=true;
   state='closed';drag=null;
   page.inert=false;
   document.body.style.overflow=savedOverflow;
   if(source){source.style.visibility='';source.setAttribute('aria-expanded','false');source.focus({preventScroll:true});}
   active=null;source=null;geo=null;
 }
 function settle(){
   if(target===0){finish();return;}
   main={x:1,v:0};parts=parts.map(()=>({x:1,v:0}));
   state='open';render();
   cancelAnimationFrame(raf);raf=0;last=null;
 }
 function tick(now){
   raf=0;
   if(state==='closed'||state==='dragging')return;
   const dt=last===null?0:Math.min(Math.max(0,now-last),100)/1000*speed();
   last=now;
   integrate(main,target,dt,cfg.main);
   parts.forEach((s,i)=>{
     const delay=target===1?cfg.contentDelayMs[i]/1000:0;
     const before=elapsed;
     const activeDt=Math.max(0,before+dt-Math.max(before,delay));
     if(activeDt>0)integrate(s,target,activeDt,cfg.content);
   });
   elapsed+=dt;
   if(finished()){settle();return;}
   render();
   raf=requestAnimationFrame(tick);
 }
 function run(){
   if(reduced()){settle();return;}
   if(!raf){last=null;raf=requestAnimationFrame(tick);}
 }
 function open(c,b){
   if(state!=='closed')return;
   active=c;source=b;
   // End entrance animation before measuring, so the source is stable.
   for(const el of grid.children)el.classList.remove('entering');
   $('#art-image').src=c.image;
   $('#detail-meta').textContent=`${String(cards.indexOf(c)+1).padStart(2,'0')} / ${c.category}`;
   $('#detail-meta').style.color=c.color;
   $('#detail-title').textContent=c.title;
   $('#detail-en').textContent=c.en;
   $('#detail-desc').textContent=c.description;
   savedOverflow=document.body.style.overflow;
   document.body.style.overflow='hidden';
   layer.hidden=false;page.inert=true;
   measure();
   source.style.visibility='hidden';source.setAttribute('aria-expanded','true');
   main={x:0,v:0};parts=parts.map(()=>({x:0,v:0}));elapsed=0;
   target=1;state='opening';
   render();
   $('#close').focus({preventScroll:true});
   run();
 }
 function setTarget(t){
   if(state==='closed')return;
   target=t;state=t?'opening':'closing';
   // Restart content delays only if content has not begun to appear.
   if(t===1 && parts.every(s=>Math.abs(s.x)<.001)) elapsed=0;
   else if(t===1) elapsed=Math.max(elapsed,.26);
   run();
 }
 function close(){
   if(state==='closed')return;
   if(drag){const id=drag.id;drag=null;if(dialog.hasPointerCapture(id))dialog.releasePointerCapture(id);}
   setTarget(0);
 }

 dialog.addEventListener('pointerdown',e=>{
   if(state==='closed'||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
   drag={id:e.pointerId,y:e.clientY,x:e.clientX,start:main.x,moved:false,samples:[{y:e.clientY,t:e.timeStamp}],partStart:parts.map(s=>({...s}))};
   dialog.setPointerCapture(e.pointerId);
 });
 dialog.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dy=e.clientY-drag.y,dx=e.clientX-drag.x;
   if(!drag.moved){
     if(Math.abs(dy)<cfg.drag.startPx || Math.abs(dy)<Math.abs(dx))return;
     drag.moved=true;
     cancelAnimationFrame(raf);raf=0;last=null;state='dragging';
   }
   main={x:clamp(drag.start-Math.max(0,dy)/cfg.drag.distanceRangePx),v:0};
   parts=drag.partStart.map(s=>({x:s.x*clamp(main.x/Math.max(drag.start,.001)),v:0}));
   drag.samples.push({y:e.clientY,t:e.timeStamp});
   while(drag.samples.length>2 && e.timeStamp-drag.samples[0].t>100)drag.samples.shift();
   render();
 });
 function endDrag(e,cancel=false){
   if(!drag||e.pointerId!==drag.id)return;
   const d=drag;drag=null;
   if(dialog.hasPointerCapture(e.pointerId))dialog.releasePointerCapture(e.pointerId);
   if(!d.moved)return;
   const first=d.samples[0],end=d.samples[d.samples.length-1];
   const duration=end.t-first.t;
   const velocity=!cancel && duration>0 && e.timeStamp-end.t<120 ? (end.y-first.y)/duration*1000:0;
   const dy=Math.max(0,e.clientY-d.y);
   const dismiss=!cancel&&(dy>=cfg.drag.distancePx||velocity>=cfg.drag.velocityPxPerSecond);
   main.v=-Math.max(0,velocity)/cfg.drag.distanceRangePx;
   setTarget(dismiss?0:1);
 }
 dialog.addEventListener('pointerup',e=>endDrag(e));
 dialog.addEventListener('pointercancel',e=>endDrag(e,true));
 dialog.addEventListener('lostpointercapture',e=>{if(drag&&e.pointerId===drag.id)endDrag(e,true);});
 $('#close').addEventListener('click',close);
 backdrop.addEventListener('click',close);
 document.addEventListener('keydown',e=>{
   if(state==='closed')return;
   if(e.key==='Escape'){e.preventDefault();close();}
   if(e.key==='Tab'){e.preventDefault();$('#close').focus({preventScroll:true});}
 });
 function motionChange(){
   document.body.classList.toggle('reduce',reduced());
   if(reduced()&&state!=='closed'&&state!=='dragging')settle();
 }
 media.addEventListener('change',motionChange);
 $('#reduced').addEventListener('change',motionChange);
 motionChange();
 window.addEventListener('resize',()=>{
   if(state==='closed')return;
   measure();render();
 });
 for(const b of document.querySelectorAll('[data-filter]')){
   b.addEventListener('click',()=>{
     document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
     renderGrid(b.dataset.filter);
   });
 }
 renderGrid();
 // Read-only-style snapshot interface for deterministic browser verification.
 window.motionDemo=Object.freeze({
   snapshot(){return {state,id:active?.id??null,target,progress:main.x,velocity:main.v,content:parts.map(s=>s.x),reduced:reduced(),speed:speed()};}
 });
}
init().catch(err=>{console.error(err);$('#grid').textContent='展览加载失败，请通过本地 HTTP 服务打开页面。';});
