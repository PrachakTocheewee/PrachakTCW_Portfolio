import React,{useEffect,useId,useRef,useState} from 'react';
const NS='http://www.w3.org/2000/svg',num=/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},nums=s=>Array.from((s||'').matchAll(num),m=>+m[0]),unit=(x,y)=>{const l=Math.hypot(x,y)||1;return [x/l,y/l]},fmt=x=>Math.round(x*10)/10;
const colors={kohaku:'#ffae8d',sanke:'#ffae75',shiro:'#d2dfff',asagi:'#80dbff',butterfly:'#ffe19b',platinum:'#e5ffff',gold:'#ffcb50',silver:'#bfdfff'};
function track(origin){
 const a=origin.a||0,knots=[[origin.x-Math.cos(a)*55,origin.y-Math.sin(a)*55],[origin.x,origin.y],[mix(origin.x,400,.55),Math.max(64,mix(origin.y,80,.55))],[400,42],[400,-47],[430,-65],[475,-32],[505,32],[530,65],[565,48],[590,9],[615,-20],[645,-55],[675,-104],[710,-175],[775,-310],[865,-475]];
 const points=[],d=[0],marks=[];for(let i=0;i<knots.length-1;i++){marks.push(points.length);const p=knots[Math.max(0,i-1)],q=knots[i],r=knots[i+1],s=knots[Math.min(knots.length-1,i+2)];for(let j=0;j<32;j++){const t=j/32;points.push([0,1].map(k=>.5*(2*q[k]+(-p[k]+r[k])*t+(2*p[k]-5*q[k]+4*r[k]-s[k])*t*t+(-p[k]+3*q[k]-3*r[k]+s[k])*t*t*t)))}}
 points.push(knots.at(-1));marks.push(points.length-1);for(let i=1;i<points.length;i++)d.push(d[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 function at(v){let lo=0,hi=d.length-1;if(v<=0)hi=1;else if(v>=d.at(-1))lo=hi-1;else while(hi-lo>1){const m=(lo+hi)>>1;if(d[m]<v)lo=m;else hi=m}const t=(v-d[lo])/(d[hi]-d[lo]||1);return [mix(points[lo][0],points[hi][0],t),mix(points[lo][1],points[hi][1],t)]}
 const times=[0,0,2.2,4.1,5.6,7.6,10,12.2,14.5,17.1,19.3,21.6,24,26.2,28.5,31,34];return{at,d,marks,times};
}
function position(tr,t){let i=tr.times.findIndex((v,i)=>i>1&&v>=t);if(i<0)i=tr.times.length-1;const a=i-1,b=i,k=clamp((t-tr.times[a])/(tr.times[b]-tr.times[a]||1));const da=tr.d[tr.marks[a]],db=tr.d[tr.marks[b]],dt=tr.times[b]-tr.times[a]||1,prev=Math.max(1,a-1),next=Math.min(tr.times.length-1,b+1),va=(db-tr.d[tr.marks[prev]])/(tr.times[b]-tr.times[prev]||1),vb=(tr.d[tr.marks[next]]-da)/(tr.times[next]-tr.times[a]||1),slope=(db-da)/dt,ma=Math.min(va,2*slope)*dt,mb=Math.min(vb,2*slope)*dt;return (2*k*k*k-3*k*k+1)*da+(k*k*k-2*k*k+k)*ma+(-2*k*k*k+3*k*k)*db+(k*k*k-k*k)*mb+(t>34?(t-34)*90+14*(t-34)**2:0)}
// Original vector profiles for the live garden rig. Each has its own palette,
// muzzle proportion, brow silhouette, horns and mane length; no raster art.
const profiles={
 kohaku:{base:'#f7e9d4',shade:'#d69c82',light:'#fff9e9',accent:'#b84536',edge:'#74453c',eye:'#e0a55b',muzzle:77,brow:15,horn:50,mane:111,pattern:'patch'},
 sanke:{base:'#f6e9d6',shade:'#d0b7a2',light:'#fff8ea',accent:'#a83d34',edge:'#393b43',eye:'#c78942',muzzle:68,brow:22,horn:63,mane:106,pattern:'tri'},
 shiro:{base:'#3b4752',shade:'#192f3b',light:'#f1ebdf',accent:'#dbe3dd',edge:'#172933',eye:'#b4d4e2',muzzle:73,brow:25,horn:54,mane:120,pattern:'ink'},
 asagi:{base:'#86adbd',shade:'#496e87',light:'#d9e9e5',accent:'#d08a5f',edge:'#365266',eye:'#edc689',muzzle:82,brow:12,horn:47,mane:110,pattern:'net'},
 butterfly:{base:'#e3b45c',shade:'#b07743',light:'#fff0bf',accent:'#b77d48',edge:'#795b3f',eye:'#e9a95d',muzzle:65,brow:11,horn:41,mane:154,pattern:'fin'},
 platinum:{base:'#d9e8e3',shade:'#9ab4b4',light:'#fcfff3',accent:'#aacbc6',edge:'#587b83',eye:'#8bc6d0',muzzle:80,brow:13,horn:58,mane:132,pattern:'pearl'},
 gold:{base:'#dba54a',shade:'#a96530',light:'#fff0b4',accent:'#ee793b',edge:'#80552e',eye:'#ffe38a',muzzle:87,brow:25,horn:75,mane:180,pattern:'solar'},
 silver:{base:'#a9c5df',shade:'#6384ad',light:'#eff8ff',accent:'#c8def1',edge:'#42617f',eye:'#c8edff',muzzle:85,brow:18,horn:71,mane:185,pattern:'lunar'}
};
function redrawHead(head,mane,key,uid){
 const p=profiles[key]||profiles.kohaku, q=p.muzzle, h=p.horn, b=p.brow, special=key==='gold'||key==='silver';
 const gid=uid+'-profile',ridge=gid+'-ridge',belly=gid+'-jaw';
 const svgPart=(target,markup)=>{const tmp=new DOMParser().parseFromString('<svg xmlns="'+NS+'">'+markup+'</svg>','image/svg+xml').documentElement;target.replaceChildren(...Array.from(tmp.childNodes).map(n=>document.importNode(n,true)))};
 // Mane ribbons are individual flexible paths; animate their free ends independently.
 svgPart(mane,Array.from({length:special?11:8},(_,i)=>'<path data-ribbon="'+i+'" data-length="'+(p.mane*(.64+((i*7)%9)/23))+'" fill="'+(i%3===0?p.accent:i%3===1?p.light:p.base)+'" stroke="'+p.shade+'" stroke-width=".9" stroke-linejoin="round" opacity="'+(i%3===1?.84:.94)+'"/>').join(''));
 const horns=key==='butterfly'?'<path d="M-6-28Q-35-58-63-53Q-40-43-26-24M18-29Q0-69-30-78Q-14-55 2-27" fill="'+p.light+'" stroke="'+p.edge+'" stroke-width="1.7"/>':
 '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-5-27Q-22-47 -36-'+h+'Q-39-'+(h+13)+' -33-'+(h+22)+'M-26-'+(h-8)+'Q-49-'+(h-3)+' -52-'+(h+14)+'M17-27Q5-48 -5-'+(h+8)+'Q-7-'+(h+17)+' 0-'+(h+25)+'M1-'+h+'Q17-'+(h+4)+' 21-'+(h+18)+'" stroke="'+p.edge+'" stroke-width="9"/><path d="M-5-27Q-22-47 -36-'+h+'Q-39-'+(h+13)+' -33-'+(h+22)+'M-26-'+(h-8)+'Q-49-'+(h-3)+' -52-'+(h+14)+'M17-27Q5-48 -5-'+(h+8)+'Q-7-'+(h+17)+' 0-'+(h+25)+'M1-'+h+'Q17-'+(h+4)+' 21-'+(h+18)+'" stroke="'+p.light+'" stroke-width="6"/></g>';
 const marks=p.pattern==='patch'||p.pattern==='tri'?'<path d="M-22-24Q-3-36 13-25Q22-15 6-7Q-6 1-16-10Z" fill="'+p.accent+'"/>'+(p.pattern==='tri'?'<path d="M-23 5Q-7-4 3 8L-2 22-23 20Z" fill="'+p.edge+'"/>':''):p.pattern==='ink'?'<path d="M-22-20Q-8-29 5-16L-3-5-14-4-27 5ZM24 11Q38 5 44 16L31 23Z" fill="'+p.accent+'"/>':'<path d="M-23-13Q-4-24 14-17M-26-4Q-8-15 8-10M-24 6Q-9-2 4 2" stroke="'+p.accent+'" stroke-width="3" fill="none" stroke-linecap="round"/>';
 svgPart(head,'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="'+p.light+'"/><stop offset=".32" stop-color="'+p.base+'"/><stop offset="1" stop-color="'+p.shade+'"/></linearGradient><linearGradient id="'+belly+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+p.light+'"/><stop offset="1" stop-color="'+p.base+'"/></linearGradient><linearGradient id="'+ridge+'" x1="0" y1="0" x2="1" y2=".4"><stop stop-color="'+p.shade+'"/><stop offset=".6" stop-color="'+p.base+'"/><stop offset="1" stop-color="'+p.light+'"/></linearGradient></defs>'+
 horns+'<path d="M-35-17Q-52-31-63-18Q-55-5-37 1M-34 9Q-49 20-56 37Q-30 28-18 17" fill="'+p.accent+'" stroke="'+p.edge+'" stroke-width="1.8"/>'+
 '<path d="M-37-20Q-16-39 12-31L31-'+(b+4)+'Q44-18 54-14Q'+(q-6)+'-13 '+q+'-5L'+(q+6)+' 2Q'+(q+2)+' 12 '+(q-9)+' 13L42 13Q28 20 8 24L-29 21Q-42 7-37-20Z" fill="url(#'+gid+')" stroke="'+p.edge+'" stroke-width="2.1" stroke-linejoin="round"/>'+
 '<path d="M-25 10Q3 8 26 12L'+(q-8)+' 8Q'+(q-7)+' 17 '+(q-19)+' 21Q29 24 17 28Q-12 30-25 17Z" fill="url(#'+belly+')" stroke="'+p.edge+'" stroke-width="1.5"/>'+
 marks+'<path d="M-29-20Q-6-34 15-26Q27-35 39-22L29-15Q17-16 8-10L-3-16Z" fill="url(#'+ridge+')" stroke="'+p.edge+'" stroke-width="1.4"/>'+
 '<path d="M7-13Q21-22 35-13Q24-5 10-7Z" fill="'+p.light+'" stroke="'+p.edge+'" stroke-width="1.6"/><ellipse cx="23" cy="-12" rx="5" ry="4.3" fill="'+p.eye+'"/><ellipse cx="24" cy="-12" rx="2" ry="3.9" fill="#192c35"/><circle cx="25" cy="-14" r="1.1" fill="#fff"/>'+
 '<path d="M5-19Q20-28 36-19" fill="none" stroke="'+p.shade+'" stroke-width="3.3" stroke-linecap="round"/><path d="M38-10Q52-6 '+(q-13)+'-7" stroke="'+p.light+'" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="'+(q-7)+'" cy="-4" rx="3.5" ry="2.3" fill="'+p.edge+'"/>'+
 '<path d="M33 13Q49 15 '+(q-8)+' 10M-21 14Q-6 21 8 17" fill="none" stroke="'+p.edge+'" stroke-width="1.35" stroke-linecap="round"/><path d="M49 14l3 4 4-5" fill="'+p.light+'" stroke="'+p.edge+'" stroke-width=".7"/>'+
 '<path d="M-23 9Q-15 5-7 9M-28 3Q-20-1-11 3M-29-4Q-22-8-14-5" stroke="'+p.shade+'" stroke-width="1.2" fill="none"/>'+
 '<path data-whisker="0" d="M'+(q-9)+' 2Q'+(q+17)+'-12 '+(q+35)+'-26T'+(q+64)+'-21" stroke="'+p.light+'" stroke-width="2.1" fill="none" stroke-linecap="round"/><path data-whisker="1" d="M'+(q-12)+' 10Q'+(q+15)+' 27 '+(q+36)+' 14T'+(q+64)+' 8" stroke="'+p.light+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+
 '<path d="M-9 22Q-17 39-35 49Q-16 47-7 34Q-4 48-19 57Q3 51 10 27" fill="'+p.light+'" stroke="'+p.shade+'" stroke-width="1.1"/>');
 head.setAttribute('data-v8-profile','redesigned-'+key);
}
function ribbonShape(el,i,t,m,bend){
 const L=Number(el.dataset.length),rootX=-21,rootY=-25+i*5.8,w=7+(i%3)*2.4;
 const lag=i*.43,drift=(Math.sin(t*3.0-lag)*15+Math.sin(t*1.6-lag)*7+bend*12)*m;
 const midY=rootY+(i-4)*3.6+Math.sin(t*3.2-lag-.8)*18*m,endY=rootY+(i-4)*8+drift*1.8;
 return 'M'+rootX+' '+(rootY-w*.3)+' C'+(-L*.30)+' '+(rootY-w+drift*.25)+' '+(-L*.58)+' '+(midY-w)+' '+(-L*.73)+' '+(midY-w*.3)+' Q'+(-L*.92)+' '+endY+' '+(-L)+' '+(endY-8)+' Q'+(-L*.8)+' '+(endY+w)+' '+(-L*.65)+' '+(midY+w)+' C'+(-L*.48)+' '+(midY+w*1.5)+' '+(-L*.26)+' '+(rootY+w)+' '+rootX+' '+(rootY+w*.5)+'Z';
}

function prepare(svg,uid,key){
 // Keep original V8 artwork; remove the rejected two-pose SMIL interpolation.
 svg.querySelectorAll('animate,animateTransform').forEach(el=>el.remove());
 const outlineD=svg.querySelector('#pose-body path').getAttribute('d'),outline=nums(outlineD),n=outline.length/4;
 const visibleBody=Array.from(svg.querySelectorAll('path')).find(el=>!el.closest('defs,clipPath,mask')&&el.getAttribute('d')===outlineD)||Array.from(svg.querySelectorAll('[clip-path]')).find(el=>!el.closest('defs,clipPath,mask')&&el.getAttribute('clip-path')==='url(#pose-body)');
 visibleBody?.setAttribute('data-v8-visible-body','');
 if(n!==321)throw Error('Unexpected V8 body geometry '+n);
 const spine=Array.from({length:n},(_,i)=>[(outline[2*i]+outline[outline.length-2-2*i])/2,(outline[2*i+1]+outline[outline.length-1-2*i])/2]);
 const axes=spine.map((q,i)=>unit(spine[Math.min(n-1,i+1)][0]-spine[Math.max(0,i-1)][0],spine[Math.min(n-1,i+1)][1]-spine[Math.max(0,i-1)][1]));
 const length=spine.reduce((v,q,i)=>i?v+Math.hypot(q[0]-spine[i-1][0],q[1]-spine[i-1][1]):0,0), head=svg.querySelector('#approved-head'),mane=svg.querySelector('#neck-mane');
 const scale=el=>{let p=el;while(p&&p!==svg){const t=p.getAttribute('transform')||'';if(t.startsWith('scale('))return Math.abs(nums(t)[0]);if(t.includes('scale('))return Math.abs(nums(t).at(-1));p=p.parentElement}return .73};
 const hs=scale(head);svg.append(mane,head);mane.removeAttribute('transform');head.removeAttribute('transform');
 redrawHead(head,mane,key,uid);
 const aura=svg.querySelector('#aura');aura?.remove();
 const joints=Array.from(svg.querySelectorAll('[data-joint]')).map(el=>({el,opacity:Number(el.getAttribute('opacity')??1)})),tailGroup=svg.querySelector('#tail'),crestGroup=svg.querySelector('#dorsal-crest');
 const legByClip=new Map();for(const {el} of joints){const i=clamp(Math.round(Number(el.dataset.joint)*320),0,320),root=nums(el.dataset.root);const a=axes[i],q=spine[i],dx=root[0]-q[0],dy=root[1]-q[1];const pivot=root.length===2?[dx*a[0]+dy*a[1],-dx*a[1]+dy*a[0]]:[0,0];const local=v=>{const r=nums(v);if(r.length!==2)return null;const x=r[0]-q[0],y=r[1]-q[1];return [x*a[0]+y*a[1],-x*a[1]+y*a[0]]};const chain=[pivot,local(el.dataset.elbow),local(el.dataset.wrist),local(el.dataset.foot)];const info={i,pivot,chain:chain.every(Boolean)?chain:null,far:el.id.endsWith('-far'),hind:el.id.startsWith('hind')};el.__v8Leg=info;legByClip.set(el.id.replace('-leg-','-')+'-clip',info);}
 const pathEntries=[],rigidEntries=[],circleEntries=[],gradientEntries=[],locks=Array.from(mane.children).filter(e=>e.localName!=='defs').map(el=>({el,base:el.getAttribute('transform')||''})),whiskers=Array.from(head.querySelectorAll('[id*="whisker"] path,path[id*="whisker"],[data-whisker]')).filter((el,i,a)=>a.indexOf(el)===i).map(el=>({el,base:el.getAttribute('transform')||''}));
 const bind=(x,y,fixed)=>{let i=fixed??0;if(fixed==null){let best=Infinity;for(let j=0;j<n;j+=2){const q=spine[j],dd=(x-q[0])**2+(y-q[1])**2;if(dd<best){best=dd;i=j}}}const q=spine[i],a=axes[i],dx=x-q[0],dy=y-q[1];return [i,dx*a[0]+dy*a[1],-dx*a[1]+dy*a[0]]};
 // The crest identifies the dorsal side of the original artwork. Use that
 // orientation for the whole body, including belly, scales and attachments.
 let dorsalVote=0;for(const el of [...(crestGroup?.querySelectorAll('path')||[])].slice(0,24)){const v=nums(el.getAttribute('d'));for(let j=0;j+1<v.length;j+=6){const [, ,normal]=bind(v[j],v[j+1]);if(Math.abs(normal)>2)dorsalVote+=Math.sign(normal)*Math.min(25,Math.abs(normal));}}
 const dorsalSign=dorsalVote<0?-1:1;
 // Re-anchor each source limb to the ventral side of the local cross section.
 // All its painted geometry, clipping mask and gradients share this transform.
 for(const {el} of joints){
   const leg=el.__v8Leg,i=leg.i,q=spine[i],a=axes[i];
   const y=(x,v)=>-(x-q[0])*a[1]+(v-q[1])*a[0];
   const belly=-dorsalSign;
   const radius=Math.max(3,belly*y(outline[2*i],outline[2*i+1]),belly*y(outline[outline.length-2-2*i],outline[outline.length-1-2*i]));
   const tip=leg.chain?.[3]||[leg.pivot[0],leg.pivot[1]+belly*radius];
   const outward=Math.abs(tip[1]-leg.pivot[1])>1?Math.sign(tip[1]-leg.pivot[1]):belly;
   leg.belly=belly;leg.radius=radius;leg.anchor=radius*(leg.far?.55:.77);leg.outward=outward;
   el.setAttribute('data-anatomy-belly',String(belly));el.setAttribute('data-anatomy-radius',String(radius));
 }
 for(const el of svg.querySelectorAll('path,circle,linearGradient')){
  if(head.contains(el)||mane.contains(el))continue;
  const id=el.id||'',leg=el.closest('[data-joint]')?.__v8Leg||legByClip.get(el.closest('clipPath')?.id),tail=el.closest('#tail'),clip=el.closest('clipPath');let fixed=leg?leg.i:tail?320:null;if(tail&&!leg){const tuft=el.closest('#tail > g');if(tuft){if(tuft.__v8Anchor==null){const seed=nums(tuft.querySelector('path')?.getAttribute('d'));let best=Infinity,index=320;for(let j=224;j<n;j++){const q=spine[j],d=(seed[0]-q[0])**2+(seed[1]-q[1])**2;if(d<best){best=d;index=j}}tuft.__v8Anchor=index;}fixed=tuft.__v8Anchor;}}
  if(el.localName==='path'){const d=el.getAttribute('d');if(!d||/[a-z]/.test(d.replace(/[eE][-+]?\d+/g,'')))continue;const vals=nums(d);if(vals.length%2)continue;const parts=d.split(num);const b=[];const pairedOutline=d===outlineD;for(let j=0;j<vals.length;j+=2){const k=j/2,i=pairedOutline?(k<n?k:2*n-1-k):fixed;b.push(bind(vals[j],vals[j+1],i));}const flow=leg?3:tail?2:el.closest('[id*="crest"],[id*="dorsal"],[id*="fin"]')?1:0;
   let lo=n,hi=0,total=0;for(const q of b){lo=Math.min(lo,q[0]);hi=Math.max(hi,q[0]);total+=q[0]}
   // Small painted details retain their artwork and move with a local spine frame.
   if(b.length&&hi-lo<=8&&!clip&&!flow&&!el.hasAttribute('transform')&&!el.closest('defs,mask')&&el!==visibleBody&&!String(el.getAttribute('fill')||'').includes('url(')){rigidEntries.push({el,i:fixed??Math.round(total/b.length)});}else pathEntries.push({el,parts,b,flow,leg});}
  else if(el.localName==='circle'&&el.hasAttribute('cx'))circleEntries.push({el,b:bind(+el.getAttribute('cx'),+el.getAttribute('cy'),fixed),leg});
  else if(el.getAttribute('gradientUnits')==='userSpaceOnUse'&&el.hasAttribute('x1')){const v=['x1','y1','x2','y2'].map(k=>+el.getAttribute(k));if(v.every(Number.isFinite))gradientEntries.push({el,a:bind(v[0],v[1],fixed),b:bind(v[2],v[3],fixed),leg})}
 }
 // Batch neighboring scale/detail paths without reordering the painted artwork.
 const batches=[];for(const entry of rigidEntries){const i=Math.min(n-1,Math.round(entry.i/4)*4),last=batches.at(-1);if(last&&last.i===i&&last.el.parentNode===entry.el.parentNode&&last.el.nextElementSibling===entry.el){last.el.append(entry.el)}else{const group=document.createElementNS(NS,'g');entry.el.parentNode.insertBefore(group,entry.el);group.append(entry.el);batches.push({el:group,i})}}
 // Skin every painted limb point and its clipping mask with identical bone weights.
 const skin=(b,leg)=>{if(!leg?.chain)return b;const [i,x,y]=b;let best=Infinity,s=0;for(let k=0;k<3;k++){const p=leg.chain[k],q=leg.chain[k+1],dx=q[0]-p[0],dy=q[1]-p[1],u=clamp(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1)),d=(x-p[0]-u*dx)**2+(y-p[1]-u*dy)**2;if(d<best){best=d;s=k+u}}const e=smooth((s-.72)/.56),w=smooth((s-1.72)/.56);return [...b,1-e,e-w,w]};
 // Pack bindings once: avoid thousands of live point arrays and transient
 // coordinate tuples per frame. All original paths, joint weights and colors remain.
 for(const entry of pathEntries){const count=entry.b.length,packed=new Float32Array(count*8);
 for(let k=0;k<count;k++){const [i,x,y]=entry.b[k],phase=-i*.052-Math.abs(x)*.033,amp=Math.min(entry.flow===2?36:26,Math.hypot(x,y)*(entry.flow===2?.32:.23));packed.set(skin([i,x,y,Math.sin(phase)*amp,Math.cos(phase)*amp],entry.leg),k*8)}
 entry.b=packed;entry.out=new Array(entry.parts.length+count*2-1);
 }
 for(const e of circleEntries)e.b=skin([...e.b,0,0],e.leg);
 for(const e of gradientEntries){e.a=skin([...e.a,0,0],e.leg);e.b=skin([...e.b,0,0],e.leg);}
 const idmap={};svg.querySelectorAll('[id]').forEach(el=>{idmap[el.id]=uid+'-'+el.id;el.id=idmap[el.id]});svg.querySelectorAll('*').forEach(el=>{for(const at of [...el.attributes]){let v=at.value.replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#'+(idmap[id]||id)+')');if(v!==at.value)el.setAttribute(at.name,v)}});
 const g=document.createElementNS(NS,'g');g.setAttribute('data-v8-art','');g.setAttribute('opacity','0');while(svg.firstChild)g.append(svg.firstChild);return{g,n,length,head,mane,hs,locks,whiskers,pathEntries,rigidEntries:batches,circleEntries,gradientEntries,spine,axes,joints,tailGroup,crestGroup,dorsalSign};
}
// Motion_Reference.json.gz supplied by the owner on 2026-12-13.
 // 33 half-second samples of the 41-joint planar spine: unwrapped relative
 // tangent angles (centiradians), at original segment indices 0,4,9,...39.
 // Retarget only the movement, not the unapproved Blender artwork or large
 // baked polygon streams. Preserve the original vector skin and arc lengths.
 const studioAngles=[[0,-11,-24,-37,-50,-63,-76,-89,-102],[0,-12,-30,-46,-57,-69,-84,-103,-120],[0,-12,-35,-71,-96,-108,-120,-141,-170],[0,-25,-46,-81,-134,-173,-195,-218,-249],[0,-38,-78,-111,-156,-212,-259,-298,-337],[0,-40,-90,-139,-188,-237,-288,-338,-387],[0,-40,-90,-140,-190,-240,-290,-340,-390],[0,-40,-90,-140,-190,-240,-290,-340,-390],[0,-40,-90,-140,-190,-240,-290,-340,-390],[0,-39,-86,-131,-176,-227,-280,-326,-371],[0,-35,-82,-122,-151,-181,-233,-288,-325],[0,-20,-63,-110,-143,-150,-158,-207,-258],[0,-6,-19,-64,-115,-146,-131,-122,-164],[0,-17,2,2,-43,-101,-132,-106,-93],[0,-32,-43,2,15,-25,-86,-118,-93],[0,-11,-69,-76,-23,-4,-36,-93,-119],[0,12,-17,-97,-107,-57,-37,-63,-110],[0,-4,23,-19,-114,-131,-92,-77,-100],[0,-30,-21,22,-25,-125,-149,-126,-120],[0,-28,-75,-51,7,-39,-133,-160,-151],[0,-8,-57,-116,-84,-19,-59,-137,-162],[0,2,-8,-72,-144,-110,-48,-81,-139],[0,-8,4,0,-74,-153,-124,-75,-103],[0,-25,-25,0,5,-68,-144,-124,-96],[0,-24,-53,-48,-12,2,-63,-126,-113],[0,-1,-39,-71,-67,-28,-9,-60,-102],[0,10,4,-40,-75,-76,-41,-24,-61],[0,-7,15,9,-35,-71,-78,-51,-44],[0,-21,-23,7,3,-34,-70,-80,-65],[0,-11,-45,-42,-11,-13,-43,-74,-84],[0,2,-21,-63,-62,-36,-37,-61,-86],[0,-4,0,-31,-78,-82,-64,-68,-88],[0,-17,-17,-8,-44,-95,-104,-95,-103]];
 const studioIndices=[0,4,9,14,19,24,29,34,39];
 function studioReferenceTime(t){
   if(t<=11)return clamp((t-5.6)/5.4)*5;
   if(t<=24)return 5+clamp((t-11)/13)*6;
   return 11+clamp((t-24)/10)*5;
 }
 function studioBend(time,u){
   const q=clamp(time*2,0,32),i=Math.min(31,Math.floor(q)),f=q-i;
   const p=clamp(u)*39;let k=0;while(k<7&&studioIndices[k+1]<p)k++;
   const x=(p-studioIndices[k])/(studioIndices[k+1]-studioIndices[k]);
   const cat=(a,b,c,d,t)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
   const at=j=>cat(studioAngles[Math.max(0,i-1)][j],studioAngles[i][j],studioAngles[i+1][j],studioAngles[Math.min(32,i+2)][j],f)/100;
   return mix(at(k),at(k+1),x);
 }
 function paint(rig,tr,t,special,compact){
 if(rig.culled)return {offscreen:true,trail:[]};
 const {n,length,head,mane,hs,locks,whiskers,pathEntries,rigidEntries,circleEntries,gradientEntries,spine,axes,joints,tailGroup,crestGroup,dorsalSign}=rig,m=smooth((t-5.6)/5.5),factor=special?.57:.51,dist=position(tr,t),bodyLength=mix(36,Math.min(length*factor,special?630:540),m),width=mix(.24,special?1:1.10,m);
 // Integrate tangent angles, not unrelated positions: preserve the body's arc
 // length through the coil and release. A traveling bend runs down the spine.
 const lift=smooth((t-24)/5),show=smooth((t-10)/3)*(1-lift),cadence=t*2.45;
 const curl=smooth((t-5.6)/2.7)*(1-smooth((t-10.5)/4.5));
 const headPoint=tr.at(dist),ha=tr.at(dist-4),hb=tr.at(dist+4),headingCurl=unit(hb[0]-ha[0],hb[1]-ha[1]);
 const baseAngle=Math.atan2(-headingCurl[1],-headingCurl[0]),coilTurn=4.35,steps=80,step=bodyLength/steps;
 // Retain a broad C/S curve throughout the display. Release progressively toward the climb.
 const displayBend=(1.55+.34*Math.sin((t-11)*.70))*smooth((t-8.5)/3.2)*(1-lift);
 const knots=[[headPoint[0]/factor,headPoint[1]/factor]];
 for(let i=1;i<=steps;i++){
   const u=(i-.5)/steps,envelope=Math.sin(Math.PI*u*.87)*(.45+.55*u)*m;
   const wave=(Math.sin(u*8.1-cadence)*(.64+.38*show)+Math.sin(u*15.2-cadence*1.38)*.14)*envelope;
   const v=dist-bodyLength*u,pa=tr.at(v-4),pb=tr.at(v+4),pastAngle=Math.atan2(pa[1]-pb[1],pa[0]-pb[0]);
   const follow=Math.atan2(Math.sin(pastAngle-baseAngle),Math.cos(pastAngle-baseAngle));
   const freeAngle=baseAngle-displayBend*u+wave*(1-.48*lift)+follow*lift*.82;
   const coilAngle=baseAngle-coilTurn*(u+.08*Math.sin(Math.PI*2*u)/(Math.PI*2));
   const previousAngle=mix(freeAngle,coilAngle,curl);
   // Preserve the validated scene entrance/exit while applying the measured
   // spine wave during the actual coil, display and ascent. Blend out for exit.
   const weight=.78*smooth((t-5.6)/1.2)*(1-smooth((t-33)/4));
   const referenceAngle=baseAngle+studioBend(studioReferenceTime(t),u);
   const angle=mix(previousAngle,referenceAngle,weight);
   const prev=knots[i-1];knots.push([prev[0]+Math.cos(angle)*step/factor,prev[1]+Math.sin(angle)*step/factor]);
 }
 const pts=Array.from({length:n},(_,i)=>{const u=i*steps/(n-1),j=Math.min(steps-1,Math.floor(u)),s=u-j,p=knots[Math.max(0,j-1)],q=knots[j],r=knots[j+1],z=knots[Math.min(steps,j+2)];return [0,1].map(k=>.5*(2*q[k]+(-p[k]+r[k])*s+(2*p[k]-5*q[k]+4*r[k]-z[k])*s*s+(-p[k]+3*q[k]-3*r[k]+z[k])*s*s*s))});
 // During the display, translate the entire anatomical rig together to keep
 // the silhouette clear of the viewport and pond rim; no stretching or clipping.
 // Blend the correction out during ascent so the flight can leave naturally.
 const keep=smooth((t-10.3)/1.4)*(1-smooth((t-23)/5));
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const p of pts){minX=Math.min(minX,p[0]*factor);maxX=Math.max(maxX,p[0]*factor);minY=Math.min(minY,p[1]*factor);maxY=Math.max(maxY,p[1]*factor)}
 const fit=(lo,hi,a,b)=>hi-lo>b-a?(a+b-lo-hi)/2:Math.max(a-lo,Math.min(0,b-hi));
 const offsetX=fit(minX,maxX,35,760)*keep,offsetY=fit(minY,maxY,-210,310)*keep;
 for(const p of pts){p[0]+=offsetX/factor;p[1]+=offsetY/factor;}
 // Cull only when the complete spine plus a conservative ornament margin has left the scene.
 const trail=pts.filter((_,i)=>i%16===0||i===n-1).map(p=>[fmt(p[0]*factor),fmt(p[1]*factor)]);
 if(t>=34&&pts.every(p=>p[1]*factor < -520)){if(!rig.culled){rig.g.setAttribute('display','none');rig.culled=true;}return {m,dist,p:tr.at(dist),angle:0,trail,offscreen:true};}
 const frames=pts.map((p,i)=>{const a=pts[Math.max(0,i-3)],b=pts[Math.min(n-1,i+3)];return unit(b[0]-a[0],b[1]-a[1])});
 // Preserve one dorsal orientation throughout the entire body. A gentle
 // bank changes its width, never reflecting the cross section through zero.
 const rolls=frames.map((_,i)=>dorsalSign*(.94+.06*Math.cos(t*1.65-i*.022)*(1-curl)));
 const matrices=new Map();for(const {el,i} of rigidEntries){let matrix=matrices.get(i);if(!matrix){const a=frames[i],o=axes[i],q=spine[i],p=pts[i],r=rolls[i],aa=(a[0]*o[0]+r*a[1]*o[1])*width,bb=(a[1]*o[0]-r*a[0]*o[1])*width,cc=(a[0]*o[1]-r*a[1]*o[0])*width,dd=(a[1]*o[1]+r*a[0]*o[0])*width;matrix='matrix('+[aa,bb,cc,dd,p[0]-aa*q[0]-cc*q[1],p[1]-bb*q[0]-dd*q[1]].map(v=>Math.round(v*1000)/1000).join(' ')+')';matrices.set(i,matrix)}if(el.getAttribute('transform')!==matrix)el.setAttribute('transform',matrix)}
 const limbAngles=new Map();
 for(const {el} of joints){const leg=el.__v8Leg;if(!leg)continue;
 const phase=t*3.45-(leg.hind?2.2:0)+(leg.far?Math.PI:0),reach=Math.sin(phase),recover=Math.sin(phase-1.1);
 const shoulder=(reach*(leg.hind?.27:.22)-.15*lift)*m,elbow=(recover*.50+.15*Math.cos(phase*2)-.16*lift)*m,wrist=(Math.sin(phase-2)*.31+.09*lift)*m;
 const ang=[shoulder,shoulder+elbow,shoulder+elbow+wrist],transforms=[];let origin=leg.pivot;
 if(leg.chain){for(let k=0;k<3;k++){const p=leg.chain[k],q=leg.chain[k+1],co=Math.cos(ang[k]),si=Math.sin(ang[k]),tx=origin[0]-co*p[0]+si*p[1],ty=origin[1]-si*p[0]-co*p[1];transforms.push([co,si,tx,ty]);origin=[co*q[0]-si*q[1]+tx,si*q[0]+co*q[1]+ty]}}
 limbAngles.set(leg,{co:Math.cos(shoulder),si:Math.sin(shoulder),transforms});
 const a=frames[leg.i],p=pts[leg.i],r=rolls[leg.i],root=[p[0]-leg.belly*leg.anchor*r*a[1]*width,p[1]+leg.belly*leg.anchor*r*a[0]*width];el.setAttribute('data-anatomy-root',root.map(fmt).join(' '));el.setAttribute('data-anatomy-center',p.map(fmt).join(' '));el.setAttribute('data-anatomy-dorsal',[-a[1]*dorsalSign*r,a[0]*dorsalSign*r].map(v=>v.toFixed(5)).join(' '));
 el.setAttribute('data-elbow-flex',elbow.toFixed(3));el.setAttribute('data-wrist-flex',wrist.toFixed(3));
 }
 const waveSin=Math.sin(t*3.15)*m,waveCos=Math.cos(t*3.15)*m,tailSin=Math.sin(t*2.55-.8)*m,tailCos=Math.cos(t*2.55-.8)*m;
 const mapped=[0,0];const map=(b,flow=0,leg=null,offset=0,result=null)=>{const i=b[offset],x0=b[offset+1],y0=b[offset+2],p=pts[i],a=frames[i];let x=x0,y=y0;if(leg){const pose=limbAngles.get(leg);if(pose?.transforms.length===3&&b.length-offset>=8){x=0;y=0;for(let k=0;k<3;k++){const [co,si,tx,ty]=pose.transforms[k],w=b[offset+5+k];x+=(co*x0-si*y0+tx)*w;y+=(si*x0+co*y0+ty)*w}}else{const {co=1,si=0}=pose||{},[px,py]=leg.pivot,dx=x0-px,dy=y0-py;x=px+dx*co-dy*si;y=py+dx*si+dy*co}x-=leg.pivot[0];const delta=(y-leg.pivot[1])*leg.outward;y=leg.belly*(leg.anchor+Math.max(-leg.radius*.28,delta));}else if(flow)y+=(flow===2?tailSin:waveSin)*b[offset+4]+(flow===2?tailCos:waveCos)*b[offset+3];const r=rolls[i],out=result||[0,0];out[0]=fmt(p[0]+(x*a[0]-y*r*a[1])*width);out[1]=fmt(p[1]+(x*a[1]+y*r*a[0])*width);return out};
 for(const entry of pathEntries){const {el,parts,b,flow,leg,out}=entry;out[0]=parts[0];let j=1;for(let i=0;i<b.length/8;i++){map(b,flow,leg,i*8,mapped);out[j++]=mapped[0];out[j++]=parts[i*2+1]||' ';out[j++]=mapped[1];out[j++]=parts[i*2+2]||' '}const d=out.join('');if(d!==entry.lastD){el.setAttribute('d',d);entry.lastD=d}}
 for(const {el,b,leg} of circleEntries){const [x,y]=map(b,0,leg);if(el.getAttribute('cx')!==String(x))el.setAttribute('cx',x);if(el.getAttribute('cy')!==String(y))el.setAttribute('cy',y)}
 // Gradient coordinate changes invalidate all paths using the paint server. On compact screens update these at 9 Hz while geometry continues at 18 Hz.
 if(!compact||rig.gradientTime==null||t-rig.gradientTime>=1/9){rig.gradientTime=t;for(const {el,a,b,leg} of gradientEntries){const [x,y]=map(a,0,leg),[xx,yy]=map(b,0,leg);for(const [k,v] of [['x1',x],['y1',y],['x2',xx],['y2',yy]])if(el.getAttribute(k)!==String(v))el.setAttribute(k,v)}}
 const p=pts[0],neck=pts[12],heading=unit(p[0]-neck[0],p[1]-neck[1]),angle=Math.atan2(heading[1],heading[0])*180/Math.PI,sc=hs*width;
 // Keep the crown above the jaw. At left/right turns use a brief, eased three-quarter view instead of spinning the face upside-down.
 const tilt=angle,transform='translate('+p.join(' ')+') rotate('+tilt+') scale('+sc+' '+(sc*Math.abs(rolls[0]))+')';head.setAttribute('transform',transform);mane.setAttribute('transform',transform);
 const past=tr.at(dist-31),bend=clamp((heading[0]*(p[1]*factor-past[1])-heading[1]*(p[0]*factor-past[0]))/22,-1,1);
 locks.forEach(({el},i)=>{el.setAttribute('d',ribbonShape(el,i,t,m,bend))});
 whiskers.forEach(({el,base},i)=>{const a=(Math.sin(t*3.0-i*.9)*17+Math.sin(t*1.55-i*.5)*7+bend*12)*m;el.setAttribute('transform','rotate('+a+' 55 0) '+base)});
 const setOpacity=(el,v)=>{if(el&&el.getAttribute('opacity')!==String(v))el.setAttribute('opacity',v)};joints.forEach(({el,opacity},i)=>setOpacity(el,opacity*smooth((t-7-i*.26)/1.9)));setOpacity(tailGroup,smooth((t-8.2)/2.2));setOpacity(crestGroup,smooth((t-6.6)/2.2));setOpacity(mane,smooth((t-6.0)/1.6));
 // The exit is an actual flight out of the clipped scene, not a group fade.
 // A translucent group spanning the entire moving SVG can require a large
 // intermediate compositing surface in WebKit. Keep the normal rig opaque
 // after emergence, and let the accelerating tail clear the viewport.
 if(rig.factor!==factor){rig.g.setAttribute('transform','scale('+factor+')');rig.factor=factor}
 const alpha=smooth((t-5.55)/.55);
 if(alpha!==rig.alpha){rig.g.setAttribute('opacity',String(alpha));rig.alpha=alpha}
 return{m,dist,p:[p[0]*factor,p[1]*factor],angle,trail,curl,roll:rolls[0],dorsalSign};
}
export function DragonV8Flight({origin,paused,onComplete,fishNode}){
 const key=origin.id==='golden'||origin.id==='dragon'?'gold':origin.id,uid='v8'+useId().replace(/[^a-z0-9]/gi,''),special=key==='gold'||key==='silver',root=useRef(null),fish=useRef(null),art=useRef(null),fishClip=useRef(null),halo=useRef(null),ribbon=useRef(null),bodyAura=useRef(null),rig=useRef(null),time=useRef(0),cb=useRef(onComplete),[ready,R]=useState(false),[error,E]=useState(false);cb.current=onComplete;
 useEffect(()=>{let live=true;const abort=new AbortController(),artNode=art.current,fishHost=fish.current;time.current=0;rig.current=null;R(false);E(false);fishHost.removeAttribute('display');fishHost.removeAttribute('opacity');halo.current.removeAttribute('display');if(fishNode){const f=fishNode.cloneNode(true);f.removeAttribute('transform');f.removeAttribute('class');f.removeAttribute('style');f.removeAttribute('opacity');f.removeAttribute('data-koi-index');f.querySelector('[data-koi-depth-shadow]')?.remove();fish.current.setAttribute('transform','translate('+origin.x+' '+origin.y+') rotate('+((origin.a||0)*180/Math.PI)+')');const ids={};f.querySelectorAll('[id]').forEach(el=>{ids[el.id]=uid+'-fish-'+el.id;el.id=ids[el.id]});f.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes]){const v=a.value.replace(/url\(#([^)]*)\)/g,(_,id)=>'url(#'+(ids[id]||id)+')');if(v!==a.value)el.setAttribute(a.name,v)}});fish.current.replaceChildren(f)}
 fetch(import.meta.env.BASE_URL+'dragon-v8/'+key+'.gz.b64',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error('V8 asset '+r.status);return r.text()}).then(async s=>new Response(new Blob([Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()).then(s=>{if(!live)return;// Strip obsolete SMIL before parsing: its multi-pose path strings are several times larger than the live vector geometry. Keep the prepared rig detached until the first actual morph frame.
 const clean=s.replace(/<animate(?:Transform|Motion)?\b[^>]*\/>|<animate(?:Transform|Motion)?\b[^>]*>[\s\S]*?<\/animate(?:Transform|Motion)\s*>|<animate\b[^>]*>[\s\S]*?<\/animate\s*>/gi,'');const svg=new DOMParser().parseFromString(clean,'image/svg+xml').documentElement;if(svg.localName!=='svg'||svg.querySelector('parsererror'))throw Error('Invalid V8 SVG');rig.current=prepare(svg,uid,key);R(true)}).catch(e=>{if(live&&e.name!=='AbortError'){console.error(e);E(true)}});return()=>{live=false;abort.abort();rig.current=null;artNode?.replaceChildren();fishHost?.replaceChildren()}},[key,uid,fishNode]);
 useEffect(()=>{if(error){cb.current?.();return}if(!ready||paused)return;let last=null,raf,painted=-Infinity;const tr=track(origin),compact=window.matchMedia('(max-width: 932px)').matches;let lastStage='';function tick(now){if(last!==null&&!document.hidden)time.current+=Math.min(.20,(now-last)/1000);last=now;const t=time.current;// On smaller screens favor stability over a high SVG update rate; the real-time path and artwork remain unchanged.
 const frameRate=compact&&t>=24?12:compact&&t>=5.55?18:compact?30:45;if(now-painted>=1000/frameRate-3){painted=now;const m=smooth((t-5.6)/5.5),v=position(tr,t),p=tr.at(v),a=tr.at(v-2),b=tr.at(v+2),angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(t<11.1){fish.current.setAttribute('transform','translate('+p.join(' ')+') rotate('+angle+') scale('+(1+.65*m)+' '+(1-.3*m)+')');const reveal=smooth((t-5.6)/5.5),fishScale=origin.fishScale||.7;fishClip.current.setAttribute('x',String(-70*fishScale));fishClip.current.setAttribute('width',String(108*fishScale*(1-reveal)));fish.current.setAttribute('opacity',String(1-smooth((t-10.2)/.9)));const tail=fish.current.querySelector('[data-koi-tail]');if(tail)tail.setAttribute('transform','rotate('+(Math.sin(t*10)*13*(1-reveal))+' -34 0)');for(const fin of fish.current.querySelectorAll('[data-koi-fin]')){const side=Number(fin.dataset.koiFin);fin.setAttribute('transform','scale(1 '+side+') rotate('+((Math.sin(t*5.8+side*.9)*18-6)*(1-reveal))+' 6 8)')}}else if(fish.current.childNodes.length){fish.current.replaceChildren();fish.current.setAttribute('display','none')}if(t>=5.55&&rig.current){const pose=paint(rig.current,tr,t,special,compact);if(!rig.current.g.isConnected&&!pose.offscreen)art.current.replaceChildren(rig.current.g);if(!pose.offscreen){root.current.setAttribute('data-morph-curl',String(Math.round((pose.curl||0)*1000)/1000));root.current.setAttribute('data-dorsal-roll',String(Math.round(pose.roll*1000)/1000));}if(!pose.offscreen){bodyAura.current.setAttribute('d','M'+pose.trail.map(p=>p.join(' ')).join('L'));if(t>=11.1)p.splice(0,2,...pose.p);}bodyAura.current.setAttribute('opacity',pose.offscreen?0:smooth((t-5.6)/1.4)*(1-smooth((t-31)/6))*(special?.30:.22));}else{rig.current?.g.setAttribute('opacity',0);bodyAura.current.setAttribute('opacity',0)}if(t<36&&p[1]>-430){halo.current.setAttribute('transform','translate('+p.join(' ')+')');const aura=smooth((t-4)/1.6)*(1-smooth((t-29)/7)),pulse=1+.14*Math.sin(t*3.6);halo.current.setAttribute('opacity',Math.min(1,(special?.86:.68)*aura*pulse));ribbon.current.setAttribute('transform','rotate('+(t*(special?25:18))+') scale('+(1+.08*Math.sin(t*2.4))+')')}else halo.current.setAttribute('display','none');const stage=t<4.1?'upstream':t<5.6?'gate':t<11?'morph':t<24?'coil':t<34?'flight':'exit';if(stage!==lastStage){root.current.setAttribute('data-stage',stage);lastStage=stage;}root.current.setAttribute('data-dragon-elapsed',Math.round(t*1000));}if(t>=39){cb.current?.();return}raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[ready,error,paused,origin,special]);
 return <g ref={root} data-dragon-v8={key} pointerEvents="none" clipPath={typeof window!=='undefined'&&window.matchMedia('(max-width: 932px)').matches?undefined:'url(#'+uid+'scene)'}><defs><clipPath id={uid+'scene'} clipPathUnits="userSpaceOnUse"><rect x="-30" y="-290" width="860" height="684"/></clipPath><clipPath id={uid+'fishClip'}><rect ref={fishClip} x={-70*(origin.fishScale||.7)} y="-100" width={108*(origin.fishScale||.7)} height="200"/></clipPath><radialGradient id={uid+'halo'}><stop stopColor={colors[key]} stopOpacity=".8"/><stop offset="1" stopColor={colors[key]} stopOpacity="0"/></radialGradient></defs><g ref={halo} opacity="0"><circle r={special?116:90} fill={'url(#'+uid+'halo)'}/><g ref={ribbon} fill="none" stroke={colors[key]} strokeLinecap="round"><path d="M-71 11Q-45-53 30-36T72 8" strokeWidth={special?2.2:1.3} opacity=".7"/><path d="M-58 33Q0 65 63 21" strokeWidth=".9" opacity=".45"/>{Array.from({length:special?9:5},(_,i)=><circle key={i} cx={Math.cos(i*2.4)*68} cy={Math.sin(i*2.4)*41} r={1.2+i%3*.45} fill={colors[key]} stroke="none" opacity={.45+i%3*.15}/>)}</g></g><path ref={bodyAura} fill="none" stroke={colors[key]} strokeWidth={special?25:17} strokeLinecap="round" strokeLinejoin="round" opacity="0"/><g ref={fish} clipPath={'url(#'+uid+'fishClip)'}/><g ref={art}/></g>
}
