import React,{useEffect,useRef} from 'react';
const candidates=[[72,12],[12,124],[72,68],[12,12],[128,12]];
const blockers='main :is(h1,h2,h3,h4,p,a,button,input,select,textarea,label,li,td,th,figure,.panel,.mini,.tags,.summary,iframe), .footer-landscape :is(a,button,details,span), .garden-trail :is(button,select,figure,figcaption,input,label), #root> :is(.living-settings,.world-journal), #root button';
export function BackToTop({reduced}){
 const ref=useRef(null);
 useEffect(()=>{
  const button=ref.current;if(!button)return;let frame=0;
  const place=()=>{
   frame=0;
   const hide=()=>{button.style.visibility='hidden';button.style.pointerEvents='none';button.tabIndex=-1};
   if(window.scrollY<180||document.querySelector('dialog[open],.pond-zoom,.living-panel,.world-journal-panel,.sky-explorer')){hide();return}
   const size=44,clear=7,viewW=document.documentElement.clientWidth,viewH=window.innerHeight;
   const style=getComputedStyle(button),safeR=parseFloat(style.getPropertyValue('--return-safe-right'))||0,safeB=parseFloat(style.getPropertyValue('--return-safe-bottom'))||0;
   const boxes=[...document.querySelectorAll(blockers)].filter(el=>el!==button&&!el.contains(button)&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0&&r.bottom>viewH-195&&r.top<viewH&&r.right>viewW-220);
   for(const [right,bottom] of candidates){
    const x=viewW-right-safeR-size,y=viewH-bottom-safeB-size;
    if(x<0||y<0)continue;
    if(boxes.some(r=>r.left<x+size+clear&&r.right>x-clear&&r.top<y+size+clear&&r.bottom>y-clear))continue;
    button.style.right='calc('+right+'px + env(safe-area-inset-right,0px))';
    button.style.bottom='calc('+bottom+'px + env(safe-area-inset-bottom,0px))';
    button.style.visibility='visible';button.style.pointerEvents='auto';button.tabIndex=0;return;
   }
   hide();
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(place)};
  const ro=new ResizeObserver(schedule);ro.observe(document.getElementById('root'));
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);document.addEventListener('click',schedule);
  schedule();return()=>{ro.disconnect();cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);document.removeEventListener('click',schedule)};
 },[]);
 return <button ref={ref} type="button" className="top-arrow floating-top-arrow" aria-label="Back to top" title="Back to top" tabIndex={-1} onClick={()=>window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button>
}
