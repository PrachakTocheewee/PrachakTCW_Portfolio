// All launch coordinates are viewport CSS pixels, not meadow-local pixels.
const rnd=i=>{const n=Math.sin(i*132.63+2.6)*43758.54;return n-Math.floor(n)};
export const SEED_COUNT=18, SEED_MAX=36, SEED_LIFETIME=9600;
export function seedFlight(x,y,width,height,serial=0){
 if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0)return [];
 const direction=rnd(serial+22)<.5?-1:1;
 return Array.from({length:SEED_COUNT},(_,i)=>{
 const a=i*2.39996,spread=3+rnd(i+serial*19)*8;
 const drift=direction*(width*.16+width*.35*rnd(i+serial*31+8))+(rnd(i+7)-.5)*width*.23;
 const lift=Math.max(y+50,height*.62)+rnd(i+19)*height*.18;
 return {id:serial+'-'+i,x:x+Math.cos(a)*spread,y:y+Math.sin(a)*spread,dx:drift,dy:-lift,delay:i*22,duration:6100+Math.round(rnd(i+serial*13+44)*2800),rotation:direction*(60+rnd(i+45)*230),size:.65+rnd(i+32)*.65};
 });
}
// Plants occupy both side banks; reserve the centre path and the controls.
export function meadowWildflowers(count=76){return Array.from({length:count},(_,i)=>{
 const side=i%2, depth=.32+.64*rnd(i+88), x=side?570+302*rnd(i+17):28+302*rnd(i+17);
 return {x,y:depth*280,scale:.65+depth*.6+rnd(i+8)*.32,kind:i%5===0?'yellow':i%7===0?'pink':'white',tilt:(rnd(i+44)-.5)*19};
})}
