import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { freemem, totalmem } from 'node:os';
const engine=process.env.QA_ENGINE==='webkit'?webkit:chromium;
const mobile=process.env.QA_DEVICE==='mobile';
const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
const capture=process.env.QA_CAPTURE==='video';
const evidence='review-evidence/dragon-v8';
function memory(label){try{console.log('V8 memory',label,JSON.stringify({freeMiB:Math.round(freemem()/1048576),totalMiB:Math.round(totalmem()/1048576),nodeMiB:Math.round(process.memoryUsage().rss/1048576)}));if(process.platform==='linux')console.log(execFileSync('ps',['-eo','pid,comm,rss','--sort=-rss'],{encoding:'utf8'}).split('\n').slice(0,10).join('\n'));if(process.platform==='darwin'){const lines=execFileSync('ps',['-axo','pid,rss,comm'],{encoding:'utf8'}).trim().split('\n').slice(1).sort((a,b)=>Number(b.trim().split(/\s+/)[1])-Number(a.trim().split(/\s+/)[1]));console.log('Top RSS processes',lines.slice(0,12).join('\n'));console.log('VM state',execFileSync('vm_stat',{encoding:'utf8'}));}}catch(e){console.warn('memory diagnostics unavailable',String(e))}}
await mkdir(evidence,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
const base='http://127.0.0.1:4173';
const ids=['kohaku','sanke','shiro','asagi','butterfly','platinum','gold','silver'];
const choices=process.env.QA_CHOICE?[process.env.QA_CHOICE]:[...ids,'dragon'];
assert.ok(choices.every(id=>[...ids,'dragon'].includes(id)),'Invalid QA_CHOICE');
const themes=process.env.QA_THEME?[process.env.QA_THEME]:['light','dark'];
assert.ok(themes.every(t=>['light','dark'].includes(t)),'Invalid QA_THEME');
const failures=[];
let browser;
try {
 let online=false;
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok){online=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}
 assert.ok(online,'preview did not start');
 for(const theme of themes)for(const choiceId of choices){
  const bonus=choiceId==='dragon',id=bonus?(theme==='dark'?'silver':'gold'):choiceId;
  // Isolate each playback so a WebKit crash cannot stop the remaining variants.
  memory(theme+' '+id+' before');
  browser=await engine.launch({headless:true});
  const context=await browser.newContext({viewport,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:bonus?'reduce':'no-preference',timezoneId:'Asia/Bangkok',...(capture?{recordVideo:{dir:evidence,size:mobile?{width:320,height:692}:{width:960,height:600}}}:{})});
  browser.on('disconnected',()=>console.log('V8 browser disconnected',theme,id));
  try{
   await context.addInitScript(bonus=>{localStorage.setItem('portfolio-experience-v2','focus');localStorage.setItem('garden-motion',bonus?'auto':'on');localStorage.setItem('garden-performance-v1','balanced')},bonus);
   const page=await context.newPage();page.setDefaultTimeout(15000);
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>{errors.push('page crashed');console.error('V8 PAGE CRASH',theme,id);memory(theme+' '+id+' crash')});page.on('close',()=>console.log('V8 page closed',theme,id));
   // Fix only Date, not timers or animation frames. Test actual theme rendering independently of the calendar UI.
   await page.addInitScript(({start})=>{const RealDate=Date,offset=start-RealDate.now();function GardenDate(...args){if(!new.target)return new RealDate(RealDate.now()+offset).toString();return Reflect.construct(RealDate,args.length?args:[RealDate.now()+offset],new.target)}Object.setPrototypeOf(GardenDate,RealDate);GardenDate.prototype=RealDate.prototype;GardenDate.now=()=>RealDate.now()+offset;window.Date=GardenDate},{start:Date.parse('2026-12-25T'+(theme==='light'?'12:30':'20:30')+':00+07:00')});
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Enter Garden Experience',exact:true}).click();

   await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
   const pond=page.locator('#koi-garden'),fish=pond.locator('.koi-swimmer');
   await pond.scrollIntoViewIfNeeded();
   if(!bonus)await page.waitForFunction(()=>!document.querySelector('#koi-garden')?.classList.contains('koi-still'));else assert.ok(await pond.evaluate(el=>el.classList.contains('koi-still')),'reduced-motion default not respected');
   const count=await fish.count();assert.equal(count,6,'existing garden koi count changed');
   const feed=pond.getByRole('button',{name:'Feed koi',exact:true});
   // Wait for React to acknowledge each actual click. WebKit may swallow a
   // click while Explore is settling; do not pretend three clicks were received.
   for(let i=0;i<3;i++){
     const before=Number(await pond.getAttribute('data-feed-count'));
     await feed.scrollIntoViewIfNeeded();
     for(let attempt=0;attempt<3;attempt++){
       await feed.click();
       try{await page.waitForFunction(before=>Number(document.querySelector('#koi-garden')?.dataset.feedCount)>before,before,{timeout:2500});break}
       catch(e){if(attempt===2)throw new Error('Feed click not acknowledged after three attempts; count '+before,{cause:e})}
     }
   }
   assert.ok(Number(await pond.getAttribute('data-feed-count'))>=3,'unlock requires three acknowledged feeds');
   const gate=pond.getByRole('button',{name:'Dragon Gate ✧',exact:true});
   const choice=pond.getByRole('combobox',{name:'Choose koi dragon'});
    try{
     await choice.waitFor({state:'visible',timeout:30000});await choice.selectOption(choiceId);assert.equal(await choice.inputValue(),choiceId);await page.waitForFunction(id=>document.querySelector('#koi-garden select[aria-label="Choose koi dragon"]')?.value===id,choiceId);
     await gate.click();await pond.scrollIntoViewIfNeeded();
     const v8=pond.locator('[data-dragon-v8="'+id+'"]');
     await v8.waitFor({state:'attached',timeout:30000});assert.equal(await pond.locator('.dragon-gate-creature').count(),0,'legacy dragon must never replace explicit V8 playback');
     const stage=async name=>{console.log('V8 awaiting stage',theme,id,name);if(name==='flight'||name==='exit')memory(theme+' '+id+' '+name);await page.waitForFunction(({id,name})=>document.querySelector('[data-dragon-v8="'+id+'"]')?.dataset.stage===name,{id,name},{timeout:90000})};
     await stage('upstream');await stage('gate');await stage('morph');
     await page.waitForFunction(id=>{const e=document.querySelector('[data-dragon-v8="'+id+'"]');return Number(e?.dataset.dragonElapsed)>8500&&Number(e?.dataset.morphCurl)>.92},id,{timeout:90000});
     const morph=await v8.evaluate(el=>{
       const path=el.querySelector('[id$="-pose-body"] path'),v=path?.getAttribute('d')?.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)?.map(Number)||[],n=v.length/4,pts=[];
       for(let i=0;i<n;i+=8)pts.push([(v[2*i]+v[v.length-2-2*i])/2,(v[2*i+1]+v[v.length-1-2*i])/2]);
       let sweep=0,prev=null;
       for(let i=1;i<pts.length;i++){const a=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);if(prev!==null)sweep+=Math.atan2(Math.sin(a-prev),Math.cos(a-prev));prev=a}
       return {sweep:Math.abs(sweep),profile:el.querySelector('[data-v8-profile]')?.getAttribute('data-v8-profile'),ribbons:el.querySelectorAll('[data-ribbon]').length};
     });
     assert.ok(morph.sweep>Math.PI,'dragon spine must curl beyond 180 degrees during the actual transformation '+JSON.stringify(morph));
     assert.equal(morph.profile,'redesigned-'+id,'new dragon head profile not loaded');
     assert.ok(morph.ribbons>=8,'deforming mane ribbons missing');
     await page.screenshot({path:evidence+'/'+theme+'-'+choiceId+'-morph.png'});
     await stage('coil');
     // Sample live waterfall and body together before taking screenshots, which
     // can trigger viewport scroll/repaint on mobile WebKit.
     const waterfall=await page.evaluate(()=>new Promise(resolve=>{
       const start=performance.now(),initial=[...document.querySelectorAll('#koi-garden [data-flow-tier]')].map(e=>e.getAttribute('transform'));
       const sample=()=>{const elements=[...document.querySelectorAll('#koi-garden [data-flow-tier]')],current=elements.map(e=>e.getAttribute('transform')),active=!!document.querySelector('#koi-garden [data-dragon-v8]');
       if(initial.length===3&&current.length===3&&current.every((v,i)=>v!==initial[i])&&active)return resolve({ok:true,initial,current});
       if(performance.now()-start>3000)return resolve({ok:false,initial,current,active});requestAnimationFrame(sample)};requestAnimationFrame(sample)
     }));
     assert.ok(waterfall.ok,'waterfall not moving while dragon active: '+JSON.stringify(waterfall));
     const body=v8.locator('[id$="-pose-body"] path').first(); // path data only, not screen bounds
     const legBinding=await v8.evaluate(el=>{
       const joints=[...el.querySelectorAll('[data-joint]')];
       return joints.map(j=>{
         const clipId=j.id.replace('-leg-','-')+'-clip';
         const clip=el.querySelector('[id="'+clipId+'"] path'),outline=j.querySelector('path');
         const nums=s=>(s||'').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)?.map(Number)||[];
         const a=nums(clip?.getAttribute('d')),b=nums(outline?.getAttribute('d'));
         return {id:j.id,valid:!!clip&&!!outline&&a.length>0&&a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<.15)};
       });
     });
     assert.equal(legBinding.length,4,'four legs must be present');
     assert.ok(legBinding.every(j=>j.valid),'limb texture clip does not follow the anatomical outline: '+JSON.stringify(legBinding));
     // Verify actual outline vertices remain on the ventral side through motion,
     // not merely that a limb exists or its clip matches.
     const anatomy=await v8.evaluate(async el=>{
       const nums=s=>(s||'').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)?.map(Number)||[];
       const sample=()=>[...el.querySelectorAll('[data-joint]')].map(j=>{
         const root=nums(j.dataset.anatomyRoot),center=nums(j.dataset.anatomyCenter),dorsal=nums(j.dataset.anatomyDorsal),vertices=nums(j.querySelector('path')?.getAttribute('d'));
         const dot=(x,y)=>(x-center[0])*dorsal[0]+(y-center[1])*dorsal[1];
         const projected=[];for(let k=0;k+1<vertices.length;k+=2)projected.push(dot(vertices[k],vertices[k+1]));
         return {id:j.id,valid:root.length===2&&center.length===2&&dorsal.length===2&&projected.length>0&&dot(...root)<0&&projected.every(v=>v<=.25),root:dot(...root),max:Math.max(...projected)};
       });
       const frames=[sample()];for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,160));frames.push(sample())}return frames;
     });
     assert.ok(anatomy.every(frame=>frame.length===4&&frame.every(j=>j.valid)),'leg crossed dorsal side or lost belly anchor: '+JSON.stringify(anatomy));
     const d=await body.getAttribute('d');
     const motion=await v8.evaluate(async el=>{
       const sample=()=>[...el.querySelectorAll('[data-joint]')].map(j=>{
         const v=(j.querySelector('path')?.getAttribute('d')||'').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)?.map(Number)||[];
         const points=[];for(let k=0;k<v.length/2;k+=Math.max(1,Math.floor(v.length/24)))points.push([v[k*2],v[k*2+1]]);
         const distances=[];for(let k=1;k<points.length;k++)distances.push(Math.hypot(points[k][0]-points[0][0],points[k][1]-points[0][1]));
         return {id:j.id,distances,elbow:Number(j.dataset.elbowFlex),wrist:Number(j.dataset.wristFlex)};
       });
       const frames=[sample()];for(let i=0;i<3;i++){await new Promise(r=>setTimeout(r,240));frames.push(sample())}
       return frames[0].map((j,k)=>({id:j.id,flex:Math.max(...frames.map(f=>Math.abs(f[k].elbow-j.elbow))),wrist:Math.max(...frames.map(f=>Math.abs(f[k].wrist-j.wrist))),deform:Math.max(...frames.flatMap(f=>f[k].distances.map((d,i)=>Math.abs(d-j.distances[i]))))}));
     });
     assert.equal(motion.length,4);
     assert.ok(motion.every(j=>j.flex>.05&&j.wrist>.03&&j.deform>.5),'limb must articulate rather than move as a rigid shape: '+JSON.stringify(motion));
     assert.ok(Number.isFinite(Number(await v8.getAttribute('data-dorsal-roll'))),'anatomical roll missing');
     assert.notEqual(await body.getAttribute('d'),d,'dragon body did not deform');
     const frames=await v8.evaluate(el=>new Promise(resolve=>{const values=[];let start;function tick(t){start??=t;values.push(el.dataset.dragonElapsed);if(t-start<1800){requestAnimationFrame(tick);return}resolve({painted:new Set(values).size,seconds:(t-start)/1000})}requestAnimationFrame(tick)}));
     console.log('V8 pacing (informational only)',theme,id,JSON.stringify({...frames,fps:frames.painted/frames.seconds}));assert.ok(frames.painted>1,'V8 animation did not advance');
     const head=await v8.evaluate(el=>{const h=el.querySelector('[id$="-approved-head"]');return h?.getCTM()?.d});assert.ok(Number.isFinite(head)&&head>0,'dragon head turned upside-down');
     await page.screenshot({path:evidence+'/'+theme+'-'+choiceId+'-coil.png'});
     // A clipPath is not a rendered element: Chromium may return a zero client rect.
     // Project the live, absolute outline coordinates through the actual art matrix instead.
     const bounds=await v8.evaluate(el=>{
       const art=el.querySelector('[data-v8-art]'),silhouette=el.querySelector('[id$="-pose-body"] path'),svg=el.ownerSVGElement,head=el.querySelector('[id$="-approved-head"]');
       if(!art||!silhouette||!svg||!head)return null;
       const m=art.getScreenCTM(),v=svg.getBoundingClientRect(),values=(silhouette.getAttribute('d')||'').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)?.map(Number);
       if(!m||!values||values.length<4||values.length%2)return null;
       let l=Infinity,r=-Infinity,t=Infinity,bottom=-Infinity;
       for(let i=0;i<values.length;i+=2){const x=values[i],y=values[i+1],px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f;l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);bottom=Math.max(bottom,py)}
       const painted=head.getBoundingClientRect();
       return {left:l-v.left,right:v.right-r,top:t-v.top,bottom:v.bottom-bottom,width:r-l,height:bottom-t,headWidth:painted.width,headHeight:painted.height,points:values.length/2};
     });
     assert.ok(bounds&&bounds.points===642&&bounds.width>0&&bounds.height>0&&bounds.headWidth>0&&bounds.headHeight>0&&Math.min(bounds.left,bounds.right,bounds.top,bounds.bottom)>=-3,'body clipped during coil '+JSON.stringify(bounds));

     await stage('flight');await stage('exit');await v8.waitFor({state:'detached',timeout:90000});
     assert.equal(await fish.count(),count);assert.equal(await gate.isEnabled(),true);
     await page.waitForFunction(count=>{const nodes=[...document.querySelectorAll('#koi-garden .koi-swimmer')];return nodes.length===count&&nodes.every(n=>Number(getComputedStyle(n).opacity)>.98)},count,{timeout:10000});
     assert.equal(await pond.locator('.v8-new-fish').count(),1,'replacement koi not created');
     const arrived=pond.locator('.v8-new-fish');const startPose=await arrived.getAttribute('transform');await page.waitForTimeout(500);assert.notEqual(await arrived.getAttribute('transform'),startPose,'replacement koi not swimming');
     assert.deepEqual(errors,[]);console.log('V8 PASS',theme,choiceId);
    }catch(e){failures.push(theme+' '+id+': '+e.message);console.error('V8 FAIL',theme,id,e);await page.screenshot({path:evidence+'/'+theme+'-'+choiceId+'-failure.png'}).catch(()=>{});}
  }catch(e){failures.push(theme+' '+id+' setup: '+e.message);console.error('V8 SESSION FAIL',theme,id,e)}finally{await context.close().catch(()=>{});await browser.close().catch(()=>{});browser=null;memory(theme+' '+id+' after');}
 }
}finally{await browser?.close();server.kill()}
assert.deepEqual(failures,[],'Dragon V8 playback failures');
