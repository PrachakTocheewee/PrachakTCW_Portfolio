import React,{useEffect,useRef} from 'react';
import {constellationGroups} from './RealSky.jsx';
const TAU=Math.PI*2,rad=Math.PI/180;
function random(seed){return()=>{seed=seed*16807%2147483647;return seed/2147483647}}
const rand=random(71293);
const polar=(r,a)=>({x:r*Math.cos(a),y:r*Math.sin(a)});
const stars=Array.from({length:1800},(_,i)=>({...polar(1.65*Math.sqrt(rand()),TAU*rand()),size:.45+Math.pow(rand(),4)*1.9,alpha:.22+rand()*.74,color:['#eef3ff','#e2ebff','#fff1d7','#cddfff','#f8f7f3'][Math.floor(rand()*5)],phase:TAU*rand(),bright:i%8===0}));
const groups=constellationGroups.map(([name,points,edges],i)=>{
 const center=polar(i<5?.29+.06*(i%2):.64+.09*(i%3),i*2.399963);
 const ra=points[0][0],dec=points.reduce((sum,p)=>sum+p[1],0)/points.length;
 const coords=points.map(([r,d])=>[((r-ra+36)%24-12)*15*Math.cos(dec*rad),-(d-dec)]);
 const extent=Math.max(1,...coords.flat().map(Math.abs));
 return {name,center,edges,points:coords.map(([x,y])=>({x:x/extent*.054,y:y/extent*.054}))}
});
const clouds=Array.from({length:52},(_,i)=>({...polar(1.65*Math.sqrt(rand()),TAU*rand()),size:.10+rand()*.16,alpha:.3+rand()*.5,angle:(rand()-.5)*.32,phase:rand()*TAU,variant:i%4}));
function fivePoint(c,x,y,r,color,alpha){
 c.save();c.translate(x,y);c.globalAlpha=alpha;c.fillStyle=color;
 c.beginPath();
 for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,k=j%2?r*.43:r;const xx=Math.cos(a)*k,yy=Math.sin(a)*k;if(j===0)c.moveTo(xx,yy);else c.lineTo(xx,yy)}
 c.closePath();c.fill();c.restore();
}
function cloudSprite(variant,rain){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=170;const c=canvas.getContext('2d'),r=random(1021+variant*79);
 for(let i=0;i<23;i++){
  const x=48+r()*286,y=70+(r()-.5)*44,rx=22+r()*52,ry=15+r()*32;
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(-.17,-.22,.03,0,0,1);
  g.addColorStop(0,rain?'rgba(110,130,146,.45)':'rgba(255,255,255,.54)');
  g.addColorStop(.43,rain?'rgba(135,151,164,.30)':'rgba(245,250,255,.34)');
  g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 return canvas;
}
export function OrbitAtmosphere({night,active,paused,saver,maximum}){
 const canvas=useRef(null);
 useEffect(()=>{
  if(!active)return;const el=canvas.current,c=el?.getContext('2d');if(!c)return;
  let w=0,h=0,d=1,diagonal=1,frame=0,last=0,elapsed=0,prev=0,sprites=[],season='',lastStaticKey='';
  const resize=()=>{w=el.clientWidth;h=el.clientHeight;if(!w||!h)return;d=Math.min(devicePixelRatio||1,saver?.75:1.5,Math.sqrt((saver?260000:1500000)/Math.max(1,w*h)));diagonal=Math.hypot(w,h);el.width=Math.max(1,Math.round(w*d));el.height=Math.max(1,Math.round(h*d));draw(performance.now(),true)};
  const draw=(now,force=false)=>{
   if(!w||!h)return;
   if(!force&&now-last<(paused?200:saver?120:45))return;last=now;
   const root=document.documentElement,style=root.style,orbit=root.dataset.skyOrbit==='enabled';
   const roll=orbit?(parseFloat(style.getPropertyValue('--sky-orbit-roll'))||0)*rad:0,tilt=orbit?(parseFloat(style.getPropertyValue('--sky-orbit-tilt'))||0)*rad:0;
   const anchor=document.querySelector(night?'.sky-scene .moon':'.sky-scene .sun'),box=anchor?.getBoundingClientRect();
   const visible=box&&box.width>0&&box.height>0;
   const px=visible?box.left+box.width/2:w*.78,py=visible?box.top+box.height/2:h*.23;
   const staticKey=[w,h,roll,tilt,px.toFixed(1),py.toFixed(1),root.dataset.season].join('|');
   if(paused&&!force&&lastStaticKey===staticKey)return;lastStaticKey=staticKey;
   const cos=Math.cos(roll),sin=Math.sin(roll),depth=Math.cos(tilt);
   const project=(x,y)=>[px+diagonal*(x*cos-y*sin),py+diagonal*(x*sin+y*cos)*depth];
   c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
   if(night){
    const n=saver?600:maximum?1800:1300;
    let fiveCount=0;
    for(let i=0;i<n;i++){const s=stars[i],[x,y]=project(s.x,s.y);if(x<-6||x>w+6||y<-6||y>h+6)continue;
     const a=s.alpha*(paused||saver?1:.85+.15*Math.sin(elapsed*.0013+s.phase));c.globalAlpha=a;c.fillStyle=s.color;c.beginPath();c.arc(x,y,s.size,0,TAU);c.fill();
     if(s.bright){fivePoint(c,x,y,3.2+s.size*1.65,s.color,Math.min(1,a+.23));fiveCount++}
    }
    for(const g of groups){const points=g.points.map(p=>project(g.center.x+p.x,g.center.y+p.y));
     c.strokeStyle='#c5d8f4';c.lineWidth=.65;c.globalAlpha=.18;c.beginPath();
     for(const [a,b] of g.edges){c.moveTo(...points[a]);c.lineTo(...points[b])}c.stroke();
     c.fillStyle='#e5edff';for(let i=0;i<points.length;i++){const [x,y]=points[i];if(x<0||x>w||y<0||y>h)continue;fivePoint(c,x,y,2.7+(i%3)*.55,'#e5edff',.66+.12*Math.sin(i+g.center.x*11));fiveCount++}
    }
    el.dataset.fivePointCount=String(fiveCount);
   }else{
    const nextSeason=root.dataset.season||'';if(nextSeason!==season||!sprites.length){season=nextSeason;sprites=Array.from({length:4},(_,i)=>cloudSprite(i,season==='rain'))}
    const density=season==='summer'?.42:season==='rain'?1:.78;
    for(const cloud of clouds){const drift=Math.sin(elapsed*.000025+cloud.phase)*.035,[x,y]=project(cloud.x+drift,cloud.y),size=diagonal*cloud.size;if(x<-size||x>w+size||y<-size||y>h+size)continue;
     c.save();c.translate(x,y);c.rotate(roll+cloud.angle);c.scale(1,depth);c.globalAlpha=cloud.alpha*density;c.drawImage(sprites[cloud.variant],-size/2,-size*.23,size,size*.46);c.restore()}
   }
   c.globalAlpha=1;
  };
  const tick=now=>{if(prev&&!paused&&!document.hidden)elapsed+=Math.min(now-prev,120);prev=now;if(!document.hidden)draw(now);if(!paused)frame=requestAnimationFrame(tick)};
  const refresh=()=>draw(performance.now(),true);resize();if(!paused)frame=requestAnimationFrame(tick);window.addEventListener('resize',resize);window.addEventListener('portfolio-orbit-change',refresh);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('portfolio-orbit-change',refresh);sprites=[];el.width=1;el.height=1;};
 },[night,active,paused,saver,maximum]);
 return active?<canvas ref={canvas} className="orbit-atmosphere" aria-hidden="true"/>:null;
}
