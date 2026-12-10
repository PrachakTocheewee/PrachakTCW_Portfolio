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
  let passed=0;
  for (const [width,height] of sizes) {
    for (const mode of ['focus','normal','explore']) {
      for (const theme of ['light','dark']) {
          await page.setViewportSize({width,height});
          await page.goto('http://127.0.0.1:4179/?qaMode='+mode+'&qaTheme='+theme+'&qaWidth='+width,{waitUntil:'domcontentloaded'});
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
  await context.close();
  assert.equal(passed,66);
  console.log('HERO_LAYOUT_GATE_PASS 66/66 viewport/mode/theme combinations; 132 geometry checks');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
