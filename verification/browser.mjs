import {spawn} from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','03_solution');
const capture=process.argv.includes('--capture');
const out=path.resolve(root,'..','02_inputs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(b);});
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'motion-chrome-'));
const chrome=spawn(process.env.CHROME||'google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
let ws;
try{
 let port;
 for(let i=0;i<100;i++){
   try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{await sleep(100);}
 }
 if(!port)throw Error('Chrome did not start');
 const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{
   const m=JSON.parse(e.data);
   if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));
   if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(JSON.stringify(m.params.args));
   if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry.text);
 };
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{
   const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
   if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
   return r.result.value;
 };
 const wait=async(expression,timeout=6000)=>{
   const start=Date.now();
   while(Date.now()-start<timeout){if(await ev(expression))return;await sleep(25);}
   throw Error('Timeout: '+expression+' state='+JSON.stringify(await ev('window.motionDemo?.snapshot()')));
 };
 const snap=()=>ev('motionDemo.snapshot()');
 const key=async k=>{
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k,windowsVirtualKeyCode:k==='Escape'?27:k==='Enter'?13:9,...(k==='Enter'?{text:'\r'}:{})});
   await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:k,windowsVirtualKeyCode:k==='Escape'?27:k==='Enter'?13:9});
 };
 const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
 const click=async sel=>{
   const r=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
   await mouse('mousePressed',r.x,r.y);await mouse('mouseReleased',r.x,r.y);
 };
 const shot=async name=>{
   if(!capture)return;
   const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
   fs.writeFileSync(path.join(out,name),Buffer.from(r.data,'base64'));
 };
 const setSpeed=v=>ev(`document.querySelector('#speed').value='${v}'`);
 const pass=s=>console.log('PASS',s);
 await send('Page.enable');await send('Runtime.enable');await send('Log.enable');
 console.log('Browser:',(await send('Browser.getVersion')).product,'Node:',process.version);

 for(const [name,width,height] of [['desktop',1280,1200],['mobile',390,844]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:name==='mobile'});
   await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
   await send('Page.navigate',{url});
   await wait("!!window.motionDemo && document.querySelectorAll('.card').length===6");
   await ev("Promise.all([...document.querySelectorAll('#grid img')].map(i=>i.decode())).then(()=>document.fonts.ready).then(()=>true)");
   await sleep(850);
   assert.equal(await ev('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),true);
   const ratios=await ev(`[...document.querySelectorAll('.card img')].map(i=>{const r=i.getBoundingClientRect();return +(r.width/r.height).toFixed(3)})`);
   console.log(name,'card image ratios',JSON.stringify(ratios));
   await shot(`${name}-01-gallery.png`);
   pass(`${name}: six cards, images loaded, no horizontal overflow`);

   await click('[data-filter="自然"]');
   assert.equal(await ev("document.querySelectorAll('.card').length"),2);
   await click('[data-filter="全部"]');
   assert.equal(await ev("document.querySelectorAll('.card').length"),6);
   await sleep(800);
   pass(`${name}: category filtering`);

   await setSpeed(.25);
   await click('.card');
   await wait('motionDemo.snapshot().progress>.2');
   const mid=await snap();
   assert.ok(mid.progress>0&&mid.progress<1);
   await shot(`${name}-02-transition.png`);
   pass(`${name}: intermediate shared-element transition (progress ${mid.progress.toFixed(3)})`);

   // Interrupt and immediately reverse within the same turn to check continuity.
   const continuity=await ev(`(()=>{const a=motionDemo.snapshot();document.querySelector('#close').click();const b=motionDemo.snapshot();return {a,b}})()`);
   assert.equal(continuity.b.state,'closing');
   assert.equal(continuity.a.progress,continuity.b.progress);
   assert.equal(continuity.a.velocity,continuity.b.velocity);
   await wait("motionDemo.snapshot().state==='closed'");
   assert.equal(await ev("document.activeElement.dataset.id"),'tide');
   pass(`${name}: mid-transition close preserves position and velocity; focus restored`);

   await setSpeed(1);
   await key('Enter');
   await wait("motionDemo.snapshot().state==='open'");
   assert.equal(await ev("document.querySelector('#page').inert"),true);
   assert.equal(await ev("document.activeElement.id"),'close');
   await sleep(100);
   await shot(`${name}-03-detail.png`);
   const alignment=await ev(`(()=>{const a=document.querySelector('#shared-art').getBoundingClientRect(),b=document.querySelector('#art-slot').getBoundingClientRect();return Math.max(...['left','top','width','height'].map(k=>Math.abs(a[k]-b[k])))})()`);
   assert.ok(alignment<1,`alignment ${alignment}`);
   assert.equal(await ev(`(()=>{const d=document.querySelector('#dialog').getBoundingClientRect();return d.left>=0&&d.top>=0&&d.right<=innerWidth&&d.bottom<=innerHeight})()`),true);
   pass(`${name}: keyboard open, modal isolation, final artwork alignment`);

   await key('Tab');
   assert.equal(await ev('document.activeElement.id'),'close');

   const point=await ev(`(()=>{const r=document.querySelector('#shared-art').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+30}})()`);
   await mouse('mousePressed',point.x,point.y);
   await mouse('mouseMoved',point.x,point.y+20);
   await sleep(160);
   await mouse('mouseMoved',point.x,point.y+45);
   await sleep(160);
   assert.ok((await snap()).progress<1);
   await mouse('mouseReleased',point.x,point.y+45);
   await wait("motionDemo.snapshot().state==='open'");
   pass(`${name}: short drag returns to open detail`);

   await mouse('mousePressed',point.x,point.y);
   await mouse('mouseMoved',point.x,point.y+20);
   await mouse('mouseMoved',point.x,point.y+140);
   await mouse('mouseReleased',point.x,point.y+140);
   await wait("motionDemo.snapshot().state==='closed'");
   pass(`${name}: long drag dismisses detail`);

   await click('.card');
   await wait("motionDemo.snapshot().state==='open'");
   await key('Escape');
   await wait("motionDemo.snapshot().state==='closed'");
   pass(`${name}: Escape closes detail`);

   await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   await wait('motionDemo.snapshot().reduced');
   const immediate=await ev(`(()=>{document.querySelector('.card:last-child').click();return motionDemo.snapshot()})()`);
   assert.equal(immediate.state,'open');assert.equal(immediate.progress,1);
   if((await snap()).state!=='closed'){await mouse('mousePressed',3,3);await mouse('mouseReleased',3,3);}
   await wait("motionDemo.snapshot().state==='closed'");
   pass(`${name}: system reduced motion and backdrop close`);
 }
 // Measure normal-speed animation frames on desktop.
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 await send('Page.navigate',{url});
 await wait("!!window.motionDemo");
 await sleep(800);
 const perf=await ev(`new Promise(resolve=>{
   const times=[];document.querySelector('.card').click();
   function f(t){times.push(t);if(motionDemo.snapshot().state!=='open')requestAnimationFrame(f);else{const ds=times.slice(1).map((v,i)=>v-times[i]);ds.sort((a,b)=>a-b);resolve({frames:times.length,durationMs:Math.round(times.at(-1)-times[0]),medianMs:+ds[Math.floor(ds.length/2)].toFixed(2),p95Ms:+ds[Math.floor(ds.length*.95)].toFixed(2)});}}
   requestAnimationFrame(f);
 })`);
 console.log('FRAME TIMING (headless, informational):',JSON.stringify(perf));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await sleep(200);
 assert.ok(await ev(`(()=>{const a=document.querySelector('#shared-art').getBoundingClientRect(),b=document.querySelector('#art-slot').getBoundingClientRect();return Math.abs(a.left-b.left)<1&&Math.abs(a.width-b.width)<1})()`));
 await key('Escape');await wait("motionDemo.snapshot().state==='closed'");
 assert.equal(await ev("!document.querySelector('#page').inert && document.body.style.overflow===''"),true);
 pass('resize while open realigns artwork and restores page');
 assert.deepEqual(errors,[]);
 pass('no browser errors');
}finally{
 if(ws)ws.close();
 chrome.kill('SIGTERM');
 server.close();
 await sleep(200);
 fs.rmSync(profile,{recursive:true,force:true});
}
