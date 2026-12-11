import React,{useEffect,useId,useRef,useState} from 'react';
const NS='http://www.w3.org/2000/svg',num=/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},nums=s=>Array.from((s||'').matchAll(num),m=>+m[0]),unit=(x,y)=>{const l=Math.hypot(x,y)||1;return [x/l,y/l]},fmt=x=>Math.round(x*10)/10;
const colors={kohaku:'#ffae8d',sanke:'#ffae75',shiro:'#d2dfff',asagi:'#80dbff',butterfly:'#ffe19b',platinum:'#e5ffff',gold:'#ffcb50',silver:'#bfdfff'};
function track(origin){
 const a=origin.a||0,knots=[[origin.x-Math.cos(a)*55,origin.y-Math.sin(a)*55],[origin.x,origin.y],[mix(origin.x,400,.55),Math.max(64,mix(origin.y,80,.55))],[400,42],[400,-47],[470,-20],[565,78],[584,177],[465,232],[278,205],[232,105],[338,52],[512,100],[608,24],[690,-105],[765,-285],[865,-475]];
 const points=[],d=[0],marks=[];for(let i=0;i<knots.length-1;i++){marks.push(points.length);const p=knots[Math.max(0,i-1)],q=knots[i],r=knots[i+1],s=knots[Math.min(knots.length-1,i+2)];for(let j=0;j<32;j++){const t=j/32;points.push([0,1].map(k=>.5*(2*q[k]+(-p[k]+r[k])*t+(2*p[k]-5*q[k]+4*r[k]-s[k])*t*t+(-p[k]+3*q[k]-3*r[k]+s[k])*t*t*t)))}}
 points.push(knots.at(-1));marks.push(points.length-1);for(let i=1;i<points.length;i++)d.push(d[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 function at(v){let lo=0,hi=d.length-1;if(v<=0)hi=1;else if(v>=d.at(-1))lo=hi-1;else while(hi-lo>1){const m=(lo+hi)>>1;if(d[m]<v)lo=m;else hi=m}const t=(v-d[lo])/(d[hi]-d[lo]||1);return [mix(points[lo][0],points[hi][0],t),mix(points[lo][1],points[hi][1],t)]}
 const times=[0,0,2.2,4.1,5.6,7.6,10,12.2,14.5,17.1,19.3,21.6,24,26.2,28.5,31,34];return{at,d,marks,times};
}
function position(tr,t){let i=tr.times.findIndex((v,i)=>i>1&&v>=t);if(i<0)i=tr.times.length-1;const a=i-1,b=i,k=clamp((t-tr.times[a])/(tr.times[b]-tr.times[a]||1));return mix(tr.d[tr.marks[a]],tr.d[tr.marks[b]],k)+(t>34?(t-34)*90:0)}
function prepare(svg,uid){
 // Keep original V8 artwork; remove the rejected two-pose SMIL interpolation.
 svg.querySelectorAll('animate,animateTransform').forEach(el=>el.remove());
 const outline=nums(svg.querySelector('#pose-body path').getAttribute('d')),n=outline.length/4;
 if(n!==321)throw Error('Unexpected V8 body geometry '+n);
 const spine=Array.from({length:n},(_,i)=>[(outline[2*i]+outline[outline.length-2-2*i])/2,(outline[2*i+1]+outline[outline.length-1-2*i])/2]);
 const axes=spine.map((q,i)=>unit(spine[Math.min(n-1,i+1)][0]-spine[Math.max(0,i-1)][0],spine[Math.min(n-1,i+1)][1]-spine[Math.max(0,i-1)][1]));
 const length=spine.reduce((v,q,i)=>i?v+Math.hypot(q[0]-spine[i-1][0],q[1]-spine[i-1][1]):0,0), head=svg.querySelector('#approved-head'),mane=svg.querySelector('#neck-mane');
 const scale=el=>{let p=el;while(p&&p!==svg){const t=p.getAttribute('transform')||'';if(t.startsWith('scale('))return Math.abs(nums(t)[0]);if(t.includes('scale('))return Math.abs(nums(t).at(-1));p=p.parentElement}return .73};
 const hs=scale(head);svg.append(mane,head);mane.removeAttribute('transform');head.removeAttribute('transform');
 const aura=svg.querySelector('#aura');aura?.remove();
 const pathEntries=[],circleEntries=[],gradientEntries=[],locks=Array.from(mane.children).filter(e=>e.localName!=='defs');
 const bind=(x,y,fixed)=>{let i=fixed??0;if(fixed==null){let best=Infinity;for(let j=0;j<n;j+=2){const q=spine[j],dd=(x-q[0])**2+(y-q[1])**2;if(dd<best){best=dd;i=j}}}const q=spine[i],a=axes[i],dx=x-q[0],dy=y-q[1];return [i,dx*a[0]+dy*a[1],-dx*a[1]+dy*a[0]]};
 for(const el of svg.querySelectorAll('path,circle,linearGradient')){
  if(head.contains(el)||mane.contains(el))continue;
  const id=el.id||'',leg=el.closest('[data-joint]'),tail=el.closest('#tail'),clip=el.closest('clipPath'),fixed=leg?Math.round(+leg.dataset.joint*320):tail?320:/^(front|hind)/.test(clip?.id||id)?Math.round(((clip?.id||id).startsWith('front')?.2:.59)*320):null;
  if(el.localName==='path'){const d=el.getAttribute('d');if(!d||/[a-z]/.test(d.replace(/[eE][-+]?\d+/g,'')))continue;const vals=nums(d);if(vals.length%2)continue;const parts=d.split(num);const b=[];for(let j=0;j<vals.length;j+=2)b.push(bind(vals[j],vals[j+1],fixed));pathEntries.push({el,parts,b});}
  else if(el.localName==='circle'&&el.hasAttribute('cx'))circleEntries.push({el,b:bind(+el.getAttribute('cx'),+el.getAttribute('cy'),fixed)});
  else if(el.getAttribute('gradientUnits')==='userSpaceOnUse'&&el.hasAttribute('x1')){const v=['x1','y1','x2','y2'].map(k=>+el.getAttribute(k));if(v.every(Number.isFinite))gradientEntries.push({el,a:bind(v[0],v[1],fixed),b:bind(v[2],v[3],fixed)})}
 }
 const idmap={};svg.querySelectorAll('[id]').forEach(el=>{idmap[el.id]=uid+'-'+el.id;el.id=idmap[el.id]});svg.querySelectorAll('*').forEach(el=>{for(const at of [...el.attributes]){let v=at.value.replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#'+(idmap[id]||id)+')');if(v!==at.value)el.setAttribute(at.name,v)}});
 const g=document.createElementNS(NS,'g');while(svg.firstChild)g.append(svg.firstChild);return{g,n,length,head,mane,hs,locks,pathEntries,circleEntries,gradientEntries};
}
function paint(rig,tr,t,special){
 const {n,length,head,mane,hs,locks,pathEntries,circleEntries,gradientEntries}=rig,m=smooth((t-5.6)/5.5),factor=special?.36:.50,dist=position(tr,t),bodyLength=mix(40,length*factor,m),width=mix(.22,1,m);
 const pts=Array.from({length:n},(_,i)=>{const u=i/(n-1),v=dist-bodyLength*u,q=tr.at(v),a=tr.at(v-2),b=tr.at(v+2),ax=unit(b[0]-a[0],b[1]-a[1]),w=Math.sin(u*13-t*3.1)*Math.sin(Math.PI*u)*10*m;return [(q[0]-ax[1]*w)/factor,(q[1]+ax[0]*w)/factor]});
 const frames=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];return unit(b[0]-a[0],b[1]-a[1])});
 const map=b=>{const [i,x,y]=b,p=pts[i],a=frames[i];return [fmt(p[0]+(x*a[0]-y*a[1])*width),fmt(p[1]+(x*a[1]+y*a[0])*width)]};
 for(const {el,parts,b} of pathEntries){let d=parts[0];for(let i=0;i<b.length;i++){const [x,y]=map(b[i]);d+=x+(parts[i*2+1]||' ')+y+(parts[i*2+2]||' ')}el.setAttribute('d',d)}
 for(const {el,b} of circleEntries){const [x,y]=map(b);el.setAttribute('cx',x);el.setAttribute('cy',y)}
 for(const {el,a,b} of gradientEntries){const [x,y]=map(a),[xx,yy]=map(b);el.setAttribute('x1',x);el.setAttribute('y1',y);el.setAttribute('x2',xx);el.setAttribute('y2',yy)}
 const p=pts[0],a=frames[0],angle=Math.atan2(-a[1],-a[0])*180/Math.PI,sc=hs*width,transform='translate('+p.join(' ')+') rotate('+angle+') scale('+sc+')';head.setAttribute('transform',transform);mane.setAttribute('transform',transform);
 locks.forEach((el,i)=>el.setAttribute('transform','rotate('+(Math.sin(t*3-i*.36)*5+Math.sin(t*1.7-i*.21)*3)+' -19 '+(-22+i*5)+')'));
 rig.g.setAttribute('transform','scale('+factor+')');rig.g.setAttribute('opacity',smooth((t-5.5)/2.5)*(1-smooth((t-34)/5)));
 return{m,dist,p:tr.at(dist),angle};
}
export function DragonV8Flight({origin,paused,onComplete,fishNode}){
 const key=origin.id==='golden'||origin.id==='dragon'?'gold':origin.id,uid='v8'+useId().replace(/[^a-z0-9]/gi,''),special=key==='gold'||key==='silver',root=useRef(null),fish=useRef(null),art=useRef(null),halo=useRef(null),rig=useRef(null),time=useRef(0),cb=useRef(onComplete),[ready,R]=useState(false),[error,E]=useState(false);cb.current=onComplete;
 useEffect(()=>{let live=true;const abort=new AbortController();time.current=0;R(false);E(false);if(fishNode){const f=fishNode.cloneNode(true);f.removeAttribute('transform');f.removeAttribute('class');f.removeAttribute('style');f.removeAttribute('opacity');f.removeAttribute('data-koi-index');const ids={};f.querySelectorAll('[id]').forEach(el=>{ids[el.id]=uid+'-fish-'+el.id;el.id=ids[el.id]});f.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes]){const v=a.value.replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#'+(ids[id]||id)+')');if(v!==a.value)el.setAttribute(a.name,v)}});fish.current.replaceChildren(f)}
 fetch(import.meta.env.BASE_URL+'dragon-v8/'+key+'.gz.b64',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error('V8 asset '+r.status);return r.text()}).then(async s=>new Response(new Blob([Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()).then(s=>{if(!live)return;const svg=new DOMParser().parseFromString(s,'image/svg+xml').documentElement;rig.current=prepare(svg,uid);art.current.replaceChildren(rig.current.g);R(true)}).catch(e=>{if(live&&e.name!=='AbortError'){console.error(e);E(true)}});return()=>{live=false;abort.abort()}},[key,uid,fishNode]);
 useEffect(()=>{if(error){cb.current?.();return}if(!ready||paused)return;let last=null,raf,painted=0;const tr=track(origin);function tick(now){if(last!==null&&!document.hidden)time.current+=Math.min(.12,(now-last)/1000);last=now;const t=time.current;if(now-painted>42){painted=now;const m=smooth((t-5.6)/5.5),v=position(tr,t),p=tr.at(v),a=tr.at(v-2),b=tr.at(v+2),angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;fish.current.setAttribute('transform','translate('+p.join(' ')+') rotate('+angle+') scale('+(1+.65*m)+' '+(1-.3*m)+')');fish.current.setAttribute('opacity',1-smooth((t-5.6)/3.5));if(t>=5.4)paint(rig.current,tr,t,special);else rig.current.g.setAttribute('opacity',0);halo.current.setAttribute('transform','translate('+p.join(' ')+')');halo.current.setAttribute('opacity',(special?.9:.62)*Math.sin(Math.PI*clamp((t-4)/13)));root.current.setAttribute('data-stage',t<4.1?'upstream':t<5.6?'gate':t<11?'morph':t<24?'coil':t<34?'flight':'exit');root.current.setAttribute('data-dragon-elapsed',Math.round(t*1000));}if(t>=39){cb.current?.();return}raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[ready,error,paused,origin,special]);
 return <g ref={root} data-dragon-v8={key} pointerEvents="none"><defs><radialGradient id={uid+'halo'}><stop stopColor={colors[key]} stopOpacity=".8"/><stop offset="1" stopColor={colors[key]} stopOpacity="0"/></radialGradient></defs><g ref={halo} opacity="0"><circle r="100" fill={'url(#'+uid+'halo)'}/></g><g ref={fish}/><g ref={art}/></g>
}
