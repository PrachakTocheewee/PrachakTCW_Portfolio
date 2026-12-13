import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import serverless from '@sparticuz/chromium';

const sizes = [[1920,1080],[1650,900],[1440,900],[1280,720],[1024,768],[820,1180],[768,1024],[430,932],[390,844],[375,667],[320,568]];
const server = await preview({preview:{host:'127.0.0.1',port:4179,strictPort:true}});
let browser;
try {
  browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || await serverless.executablePath(),args:serverless.args});
  const context=await browser.newContext({reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.addInitScript(()=>{
    const params=new URLSearchParams(location.search);
    if(params.has('qaMode')){
      localStorage.setItem('portfolio-experience-v2',params.get('qaMode'));
      localStorage.setItem('portfolio-theme-choice-v2',params.get('qaTheme'));
      localStorage.setItem('garden-motion','off');
    }
  });
  await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:4179'?route.continue():route.abort());
  // The public homepage always starts in Focus, even with saved Explore.
  // Exercise the real UI to enter each mode; do not fake mode via localStorage.
  async function enterMode(mode){
    await page.waitForFunction(()=>document.documentElement.dataset.focus==='on');
    if(mode==='focus')return;
    await page.locator('.hero .experience-shortcut').click();
    const panel=page.locator('#living-experience-panel');
    await panel.locator('select').first().selectOption(mode);
    await panel.getByRole('button',{name:'Close experience settings'}).click();
    await page.waitForFunction(mode=>document.documentElement.dataset.focus==='off'&&localStorage.getItem('portfolio-experience-v2')===mode,mode);
  }
  await page.goto('http://127.0.0.1:4179/portfolio-research-and-follow-up.html',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#orig-region').inputValue(),'national');
  assert.equal(await page.locator('#orig-period').inputValue(),'all');
  assert.equal(await page.locator('#orig-legend input:checked').count(),5);
  assert.match(await page.locator('#orig-highlight').innerText(),/Training MAPE 1\.5660%/);
  const labels=await page.locator('#orig-chart text').allTextContents();
  assert(labels.includes('2002-01')&&labels.includes('2019-12'),'Full original-study range is required by default');
  await page.locator('#orig-period').selectOption('2019');
  assert(!(await page.locator('#orig-chart text').allTextContents()).includes('2002-01'));
  await page.locator('#orig-period').selectOption('all');
  assert((await page.locator('#orig-chart text').allTextContents()).includes('2002-01'));
  console.log('RESEARCH_DEFAULT_GATE_PASS Nationwide 2002–2019, five series, published 1.5660% MAPE');
  // The new standalone review is part of the exact deploy output.
  await page.setViewportSize({width:1440,height:900});
  const dragonErrors=[];const collectDragonError=e=>dragonErrors.push(e.message);
  page.on('pageerror',collectDragonError);
  await page.goto('http://127.0.0.1:4179/dragon-design-lab.html',{waitUntil:'domcontentloaded'});
  await page.locator('#newGallery .design-card').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#newGallery .design-card').count(),12);
  assert.equal(await page.locator('#oldGallery .design-card').count(),15);
  assert.equal(await page.locator('#fGallery .design-card').count(),5);
  assert.equal(await page.locator('#altGallery .design-card').count(),6);
  for(let i=0;i<38;i++){
    await page.locator('#headChoice').selectOption(String(i));
    await page.locator('#seek').evaluate(el=>{el.value='19';el.dispatchEvent(new Event('input'))});
    assert((await page.locator('#body').getAttribute('d')).length>100);
    assert.equal(await page.locator('#head').getAttribute('opacity'),'1');
  }
  await page.locator('#newGallery .design-card').first().click();
  assert.equal(await page.locator('#headChoice').inputValue(),'15');
  const initialHead=await page.locator('#head').getAttribute('transform');
  await page.locator('#headSize').evaluate(el=>{el.value='80';el.dispatchEvent(new Event('input'))});
  assert.notEqual(await page.locator('#head').getAttribute('transform'),initialHead);
  for(const t of [0,6,9,13,19,30,38,46,48]){
    await page.locator('#seek').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input'))},t);
    const vals=await page.evaluate(()=>({body:document.querySelector('#body').getAttribute('d'),head:document.querySelector('#head').getAttribute('transform'),fish:document.querySelector('#otherFish').lastElementChild.getAttribute('opacity')}));
    assert(!/NaN|Infinity/.test(vals.body+vals.head));
    if(t===48)assert.equal(vals.fish,'1');
  }
  const orientation=await page.evaluate(()=>{
    const seek=document.querySelector('#seek'),head=document.querySelector('#head');
    const samples=[];
    for(let t=13;t<=46;t+=.25){seek.value=String(t);seek.dispatchEvent(new Event('input'));const m=head.transform.baseVal.consolidate().matrix;samples.push({t,a:m.a,b:m.b,c:m.c,d:m.d,det:m.a*m.d-m.b*m.c})}
    return samples;
  });
  assert(orientation.some(m=>m.a<-.1)&&orientation.some(m=>m.a>.1),'Both left and right flight directions required');
  assert(orientation.every(m=>m.d>=-.00001),'Head vertical axis must never invert');
  assert(orientation.every(m=>Math.abs(m.det)>0.001),'Head cannot collapse');
  await page.locator('#seek').evaluate(el=>{el.value='19';el.dispatchEvent(new Event('input'))});
  for(const mode of ['gold','jade','moon','flame','cloud','off']){
    await page.locator('#auraMode').selectOption(mode);
    const opacity=Number(await page.locator('#divineAura').getAttribute('opacity'));
    assert(mode==='off'?opacity===0:opacity>.1,'Aura switch failed '+mode);
  }
  await page.locator('#auraMode').selectOption('gold');
  await page.locator('#auraPower').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input'))});
  assert.equal(Number(await page.locator('#divineAura').getAttribute('opacity')),0);
  console.log('DRAGON_UPRIGHT_AURA_GATE_PASS '+orientation.length+' flight samples, six aura settings');
  assert.equal(dragonErrors.length,0,dragonErrors.join('\n'));
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(150);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Dragon studio mobile overflow');
  page.off('pageerror',collectDragonError);
  console.log('DRAGON_DESIGN_GATE_PASS 38 choices, proportion adjustment, stages, replacement fish, mobile');
  // Real garden comparison uses the original KoiPond, not a mock backdrop.
  await page.setViewportSize({width:1440,height:900});
  const bodyErrors=[];const recordBodyError=e=>bodyErrors.push(e.message);
  page.on('pageerror',recordBodyError);
  await page.goto('http://127.0.0.1:4179/?dragon-review=2',{waitUntil:'domcontentloaded'});
  await page.locator('#koi-garden svg [data-f-body-art]').waitFor({state:'visible'});
  assert.equal(await page.locator('#koi-garden [data-cascade-impact]').count(),1);
  assert.equal(await page.locator('.body-review-grid button').count(),3);
  assert.equal(await page.locator('.horn-review-grid button').count(),4);
  assert.equal(await page.locator('#koi-garden [data-jade-head]').count(),1);
  assert.equal(await page.locator('#koi-garden [data-crest-flow]').count(),1);
  await page.getByLabel('รูปทรงหัว',{exact:true}).selectOption('fang');
  assert.equal(await page.locator('#koi-garden [data-jade-head]').count(),0);
  await page.getByLabel('รูปทรงหัว',{exact:true}).selectOption('jade');
  assert.equal(await page.locator('#koi-garden [data-jade-head]').count(),1);
  console.log('JADE_HEAD_GATE_PASS original F retained, new head and flowing crest rendered');
  const checkPondArt=()=>page.evaluate(()=>{
    const svg=document.querySelector('#koi-garden svg'),art=svg.querySelector('[data-f-body-art]'),inv=svg.getCTM().inverse();let maximum=0,count=0;
    for(const el of art.querySelectorAll('path,circle,ellipse')){
      if(el.closest('defs,[data-f-aura]'))continue;
      let visible=true;for(let p=el;p&&p!==art;p=p.parentElement){if(Number(p.getAttribute('opacity')??1)<.015){visible=false;break}}
      if(!visible||typeof el.getTotalLength!=='function')continue;
      const len=el.getTotalLength(),m=inv.multiply(el.getCTM()),n=Math.min(40,Math.max(5,Math.ceil(len/7)));
      for(let i=0;i<=n;i++){const q=el.getPointAtLength(len*i/n),v=new DOMPoint(q.x,q.y).matrixTransform(m);maximum=Math.max(maximum,Math.hypot((v.x-400)/347,(v.y-184)/146));count++}
    }
    return {maximum,count,neck:!!art.querySelector('[data-neck-flow]'),tail:!!art.querySelector('[data-tail-flow]')};
  });
  for(const b of ['B1','B2','B3']){
    await page.locator('.body-review-grid button').filter({hasText:b}).click();
    assert.equal(await page.locator('.body-review-grid button[aria-pressed=true]').count(),1);
    assert.equal(await page.locator('#koi-garden [data-f-body-art]').count(),1);
    const bounds=await checkPondArt();assert(bounds.count>100&&bounds.neck&&bounds.tail&&bounds.maximum<=1.015,'Coiled '+b+' extends outside pond: '+JSON.stringify(bounds));
  }
  for(const h of ['H0','H1','H2','H3']){
    await page.locator('.horn-review-grid button').filter({hasText:h}).click();
    assert.equal(await page.locator('.horn-review-grid button[aria-pressed=true]').count(),1);
  }
  await page.getByLabel('สีมังกร',{exact:true}).selectOption('jade');
  await page.getByLabel('ความเข้มออร่า').evaluate(el=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'0');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))});
  await page.getByRole('button',{name:'กลางคืน',exact:true}).click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.getByRole('button',{name:'Play transformation · Storm Fang F',exact:true}).click();
  await page.locator('#koi-garden [data-f-flight]').waitFor({state:'visible'});
  await page.locator('#koi-garden svg').scrollIntoViewIfNeeded();
  await page.locator('#koi-garden [data-stage=morph]').waitFor({state:'visible',timeout:18000});
  await page.waitForFunction(()=>Number(document.querySelector('#koi-garden [data-f-body-art]')?.dataset.morph)>.88,{},{timeout:30000});
  const morphBounds=await checkPondArt();assert(morphBounds.count>100&&morphBounds.maximum<=1.015,'Morph crosses pond edge: '+JSON.stringify(morphBounds));
  console.log('POND_COIL_GATE_PASS 3 body poses and late morph, connected neck and tail, geometry sampled within pond');
  await page.locator('#koi-garden [data-stage=rise]').waitFor({state:'visible',timeout:20000});

  assert.equal(bodyErrors.length,0,bodyErrors.join('\n'));
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(150);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Real garden comparison mobile overflow');
  page.off('pageerror',recordBodyError);
  console.log('REAL_GARDEN_BODY_GATE_PASS 3 bodies, 4 antlers, actual pond, color, night mode, flight start, mobile');
  let passed=0;
  for (const [width,height] of sizes) {
    for (const mode of ['focus','normal','explore']) {
      for (const theme of ['light','dark']) {
          await page.setViewportSize({width,height});
          await page.goto('http://127.0.0.1:4179/?qaMode='+mode+'&qaTheme='+theme+'&qaWidth='+width,{waitUntil:'domcontentloaded'});
          await enterMode(mode);
          await page.locator('.hero .portrait-wrap > .mini').waitFor({state:'visible',timeout:15000});
          await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
          const geometry=()=>page.evaluate(()=>{
            const wrapper=document.querySelector('.hero .portrait-wrap');
            const a=wrapper.querySelector(':scope > .portrait.panel');
            const b=wrapper.querySelector(':scope > .mini');
            const r=a.getBoundingClientRect(),s=b.getBoundingClientRect(),w=wrapper.getBoundingClientRect();
            return {gap:s.top-r.bottom,position:getComputedStyle(b).position,within:s.left>=w.left-1&&s.right<=w.right+1&&r.left>=w.left-1&&r.right<=w.right+1,onscreen:s.left>=-1&&s.right<=innerWidth+1&&r.left>=-1&&r.right<=innerWidth+1};
          });
          for(const scroll of [false,true]){
            if(scroll){await page.locator('.hero .portrait-wrap > .mini').scrollIntoViewIfNeeded();}
            const result=await geometry();
            const label=JSON.stringify({width,height,mode,theme,scroll,result});
            assert(result.gap>=10,'Card overlap or insufficient gap: '+label);
            assert.equal(result.position,'static','Card must be in normal flow: '+label);
            assert(result.within&&result.onscreen,'Card overflow: '+label);
          }
          passed++;
          console.log('PASS hero cards',width,height,mode,theme);
      }
    }
  }
  for(const theme of ['light','dark']){
    await page.setViewportSize({width:1440,height:900});
    await page.goto('http://127.0.0.1:4179/?qaMode=explore&qaTheme='+theme,{waitUntil:'domcontentloaded'});
    await enterMode('explore');
     await page.waitForFunction(()=>document.documentElement.dataset.skyOrbit==='enabled'&&document.documentElement.dataset.orbitAnchor==='visible');
    const canvas=page.locator('.'+(theme==='dark'?'night-sky':'day-sky')+' .orbit-atmosphere');
    await canvas.waitFor({state:'visible'});
    const slider=page.getByRole('slider',{name:'Orbit angle',exact:true});
    for(const angle of [0,90,180,270,359,360]){
      await slider.evaluate((el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(v));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},angle);
      await page.waitForFunction(v=>parseFloat(document.documentElement.style.getPropertyValue('--sky-orbit-roll'))===v,angle);
      const pixels=await canvas.evaluate(el=>{const c=el.getContext('2d'),w=el.width,h=el.height,arr=c.getImageData(0,0,w,h).data;let n=0;for(let i=3;i<arr.length;i+=4)if(arr[i]>15)n++;return n});
      assert(pixels>40,'Empty celestial field at '+theme+' '+angle);
      if(theme==='dark')assert(Number(await canvas.getAttribute('data-five-point-count'))>=3,'Five-point stars must remain visible at '+angle);
    }
    const pad=page.locator('.sky-pan-pad');
    await pad.focus();
    await pad.press('ArrowRight');
    await page.waitForFunction(()=>parseFloat(document.documentElement.style.getPropertyValue('--sky-orbit-roll'))===10);
    await pad.press('ArrowLeft');
    await pad.press('ArrowLeft');
    await page.waitForFunction(()=>parseFloat(document.documentElement.style.getPropertyValue('--sky-orbit-roll'))===350);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    const reset=page.locator(theme==='dark'?'.moon-wish-trigger':'.sun-orbit-reset');
    await page.waitForFunction(()=>scrollY<5);
    await reset.waitFor({state:'visible'});
    await reset.click({timeout:20000});
    await page.waitForFunction(()=>parseFloat(document.documentElement.style.getPropertyValue('--sky-orbit-roll'))===0);
    console.log('PASS celestial orbit coverage and disc reset',theme);
  }
  console.log('CELESTIAL_ORBIT_GATE_PASS');
  for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    await page.setViewportSize({width,height});
    await page.goto('http://127.0.0.1:4179/?qaMode=explore&qaTheme=dark',{waitUntil:'domcontentloaded'});
    await enterMode('explore');
     assert.equal(await page.locator('.header .top-arrow').count(),0);
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    const arrow=page.locator('.floating-top-arrow');
    await arrow.waitFor({state:'visible',timeout:10000});
    const rect=await arrow.boundingBox();
    assert(rect.y>height-190&&rect.x>width-190,'Back to top must be near bottom-right');
    await arrow.click();
    await page.waitForFunction(()=>window.scrollY<5);
    console.log('PASS bottom return button',width,height);
  }
  await context.close();
  assert.equal(passed,66);
  console.log('HERO_LAYOUT_GATE_PASS 66/66 viewport/mode/theme combinations; 132 geometry checks');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
