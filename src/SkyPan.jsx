import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import './SkyPan.css';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=n=>((n%360)+360)%360;
const angleValue=n=>n===360?360:wrap(n);
const initial=()=>({roll:0,tilt:0});
const emptyTarget=e=>e instanceof Element&&e.matches('html,body,#root,main,.wrap,.hero-bg,.hero,.section,.footer-landscape,.garden-canvas,.garden-canvas canvas')&&!e.closest('button,a,input,select,textarea,summary,dialog,[role=dialog],.panel,.living-settings,.world-journal,.sky-pan');
const orbitFromDrag=(start,dx,dy,width=innerWidth)=>({roll:wrap(start.roll+dx*360/Math.max(120,width)),tilt:clamp(start.tilt+dy*.2,-45,45)});
export function SkyPan({paused,focus,theme,explore}){
 const [pos,P]=useState(initial),[available,A]=useState(true),drag=useRef(null),latest=useRef(pos),raf=useRef(0);
 const enabled=explore&&!focus,body=theme==='dark'?'Moon':'Sun';
 const update=(roll,tilt)=>{const n={roll:angleValue(roll),tilt:clamp(tilt,-45,45)};latest.current=n;P(n)};
 useLayoutEffect(()=>{
  if(!enabled)return;
  const root=document.documentElement;
  root.dataset.skyOrbit='enabled';
  const measure=()=>{
   const anchor=document.querySelector(theme==='dark'?'.sky-scene .night-sky .moon':'.sky-scene .day-sky .sun');
   const rect=anchor?.getBoundingClientRect();
   const visible=!!rect&&rect.width>0&&rect.height>0; A(visible);root.dataset.orbitAnchor=visible?'visible':'hidden';
   if(!visible){root.style.setProperty('--sky-orbit-x','50%');root.style.setProperty('--sky-orbit-y','30%');return}
   root.style.setProperty('--sky-orbit-size',Math.min(rect.width,rect.height)+'px');
   root.style.setProperty('--sky-orbit-x',rect.left+rect.width/2+'px');
   root.style.setProperty('--sky-orbit-y',rect.top+rect.height/2+'px');
  };
  measure();window.addEventListener('resize',measure);
  const tick=setInterval(measure,1000);
  return()=>{clearInterval(tick);window.removeEventListener('resize',measure);delete root.dataset.skyOrbit;delete root.dataset.orbitAnchor;['--sky-orbit-x','--sky-orbit-y','--sky-orbit-size'].forEach(k=>root.style.removeProperty(k))};
 },[enabled,theme]);
 useLayoutEffect(()=>{
  const root=document.documentElement;
  if(enabled&&available){root.style.setProperty('--sky-orbit-roll',pos.roll+'deg');root.style.setProperty('--sky-orbit-tilt',pos.tilt+'deg')}
  else{root.style.removeProperty('--sky-orbit-roll');root.style.removeProperty('--sky-orbit-tilt')}
  window.dispatchEvent(new Event('portfolio-orbit-change'));
  return()=>{root.style.removeProperty('--sky-orbit-roll');root.style.removeProperty('--sky-orbit-tilt')};
 },[enabled,available,pos]);
 useEffect(()=>{
  if(!enabled){update(0,0);return}
  const root=document.documentElement;root.dataset.skyPan='enabled';
  const down=e=>{if(!available||!e.isPrimary||e.button!==0||!emptyTarget(e.target))return;if(e.pointerType==='mouse')e.preventDefault();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:latest.current,moved:false}};
  const move=e=>{const d=drag.current;if(!d||d.pad||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<7)return;if(e.pointerType==='touch'&&!d.moved&&Math.abs(dy)>Math.abs(dx)){drag.current=null;return}d.moved=true;root.dataset.skyDragging='true';if(e.cancelable)e.preventDefault();cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{const n=orbitFromDrag(d.start,dx,dy);update(n.roll,n.tilt)})};
  const up=e=>{if(drag.current?.id!==e.pointerId)return;const d=drag.current;drag.current=null;delete root.dataset.skyDragging;
   if(!d.moved&&e.type==='pointerup'){const anchor=document.querySelector(theme==='dark'?'.sky-scene .moon':'.sky-scene .sun'),r=anchor?.getBoundingClientRect();if(r&&r.width>0&&Math.hypot((e.clientX-r.left-r.width/2)/(r.width/2),(e.clientY-r.top-r.height/2)/(r.height/2))<=1){cancelAnimationFrame(raf.current);update(0,0)}}};
  const reset=()=>{cancelAnimationFrame(raf.current);drag.current=null;delete root.dataset.skyDragging;update(0,0)};
  window.addEventListener('portfolio-orbit-reset',reset);
  window.addEventListener('pointerdown',down);window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  return()=>{window.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('portfolio-orbit-reset',reset);cancelAnimationFrame(raf.current);drag.current=null;delete root.dataset.skyPan;delete root.dataset.skyDragging};
 },[enabled,available,theme]);
 useEffect(()=>{
  if(focus||paused||enabled)return;
  let frame=0;const root=document.documentElement;
  const scroll=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;root.style.setProperty('--sky-parallax-y',clamp(-scrollY*.035,-85,0)+'px')})};
  scroll();window.addEventListener('scroll',scroll,{passive:true});
  return()=>{window.removeEventListener('scroll',scroll);cancelAnimationFrame(frame);root.style.removeProperty('--sky-parallax-y')};
 },[focus,paused,enabled]);
 const canMove=enabled&&available;
 return <section className="sky-pan" aria-label="Celestial orbit controls">
 <div className="sky-pan-head"><strong>Celestial Orbit · {body}</strong><button type="button" onClick={()=>update(0,0)}>Reset view</button></div>
 <div className={'sky-pan-pad '+theme} role="slider" tabIndex={canMove?0:-1} aria-disabled={!canMove} aria-label={'Orbit around the '+body} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(pos.roll)} aria-valuetext={Math.round(pos.roll)+' degrees; tilt '+Math.round(pos.tilt)+' degrees'}
 onKeyDown={e=>{if(!canMove)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')update(0,0);else update(e.key==='End'?360:pos.roll+(e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0),pos.tilt+(e.key==='ArrowUp'?-5:e.key==='ArrowDown'?5:0))}}}
 onPointerDown={e=>{if(!canMove||e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:latest.current,pad:true};e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{const d=drag.current;if(d?.pad&&d.id===e.pointerId){const n=orbitFromDrag(d.start,e.clientX-d.x,e.clientY-d.y,e.currentTarget.clientWidth);update(n.roll,n.tilt)}}}
 onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}><span className="orbit-hint"><strong>Drag to orbit the {body}</strong><span>0–360° · unlimited continuous rotation</span></span></div>
 <label>Orbit angle · {Math.round(pos.roll)}° <input disabled={!canMove} aria-label="Orbit angle" type="range" min="0" max="360" value={pos.roll} onChange={e=>update(+e.target.value,pos.tilt)}/></label>
 <label>Tilt · {Math.round(pos.tilt)}° <input disabled={!canMove} aria-label="Orbit tilt" type="range" min="-45" max="45" value={pos.tilt} onChange={e=>update(pos.roll,+e.target.value)}/></label>
 <button type="button" onClick={()=>window.dispatchEvent(new Event(theme==='dark'?'portfolio-open-sky':'portfolio-open-sun'))}>{theme==='dark'?'Open star map · names & lines':'Open Sun & Nature Explorer'}</button>
 {explore&&<button type="button" onClick={()=>window.dispatchEvent(new Event('portfolio-open-panorama'))}>Open 360° panoramic sky</button>}
 <small>{!enabled?'Enter Explore Mode to orbit the sky.':!available?'The celestial body is hidden by the current sky or weather. Adjust the garden clock or season to explore.':'The '+body+' is the fixed pivot. Drag repeatedly for unlimited turns, use the pad or arrow keys. Click the '+body+' to reset the view. Vertical page scrolling remains available on touch.'} This is an artistic perspective view; the astronomical explorer retains its real coordinates.</small>
 </section>
}
