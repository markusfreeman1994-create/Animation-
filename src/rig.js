"use strict";
const D=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const I=[[1,0,0],[0,1,0],[0,0,1]], O=[0,0,0];
const transform=(m,a)=>add(add(mul(m[0],a[0]),mul(m[1],a[1])),mul(m[2],a[2]));
const product=(m,n)=>n.map(a=>transform(m,a));
function rot([x,y,z]){
 const c=t=>Math.cos(D*t),s=t=>Math.sin(D*t);
 return product(product([[1,0,0],[0,c(x),s(x)],[0,-s(x),c(x)]],
 [[c(z),s(z),0],[-s(z),c(z),0],[0,0,1]]),[[c(y),0,-s(y)],[0,1,0],[s(y),0,c(y)]]);
}
const local=(t,v)=>add(t.p,transform(t.m,v));
const child=(t,v,r=O)=>({p:local(t,v),m:product(t.m,rot(r))});
const clone=x=>JSON.parse(JSON.stringify(x));
const names=['Большой','Указательный','Средний','Безымянный','Мизинец'];
const sides=['R','L'], sign=s=>s==='R'?-1:1;
const bones={},chains={};
function define(id,title,parent,v,limits,initial=[0,0,0]){bones[id]={title,parent,v,limits,initial}}
const sym=(a,b,c)=>[[-a,a],[-b,b],[-c,c]];
define('hips','Таз',null,[0,.946,0],sym(65,180,60));
define('chest','Корпус','hips',[0,.12,0],sym(65,80,55));
define('head','Голова','chest',[0,.465,0],sym(55,85,40),[6,10,0]);
for(const s of sides){
 const n=sign(s), right=s==='R', adj=right?'Прав':'Лев';
 define(s+'arm',adj+'ое плечо','chest',[n*.212,.342,0],[[-178,80],[-150,150],[-150,150]],right?[-21,12,-27]:[-15,-8,24]);
 define(s+'fore',adj+'ый локоть',s+'arm',[0,-.303,0],[[-150,0],[0,0],[0,0]],right?[-88,0,0]:[-73,0,0]);
 define(s+'hand',adj+'ая кисть',s+'fore',[0,-.266,0],sym(80,175,55),right?[6,65,8]:[3,-65,-6]);
 define(s+'leg',adj+'ое бедро','hips',[n*.099,-.041,0],[[-130,55],[-85,85],[-60,60]],[-7,-n*6,n*6]);
 define(s+'knee',adj+'ое колено',s+'leg',[0,-.401,0],[[0,150],[0,0],[0,0]],[11,0,0]);
 define(s+'foot',adj+'ая стопа',s+'knee',[0,-.407,0],sym(55,60,35),[-4,0,-6*n]);
 chains[s+'hand']=[s+'arm',s+'fore']; chains[s+'foot']=[s+'leg',s+'knee'];
}
function initialPose(){
 const p={};for(const k in bones)p[k]=bones[k].initial.slice();
 for(const s of sides)for(let f=0;f<5;f++)p[s+f]=[14+f*3,18+f*5,12+f*4];
 return p;
}
function fk(p,only){
 const out={};
 function get(k){
  if(out[k])return out[k]; const b=bones[k];
  return out[k]=child(b.parent?get(b.parent):{p:O,m:I},b.v,p[k]);
 }
 if(only)get(only);else Object.keys(bones).forEach(get);return out;
}
function fingers(p,t,s){
 const n=-sign(s);
 return names.map((_,f)=>{
  const size=[.078,.091,.099,.092,.075][f], a=p[s+f];
  let b=child(t, f?[(f-2.5)*.021*n,-.092,0]:[-n*.041,-.028,.004],
   f?[0,0,n*(f-2.5)*3]:[0,n*52,-n*42]);
  return a.map((v,j)=>{
   const l=size*[.43,.322,.248][j];
   b=child(b,O,[-v,0,f?0:n*v*.33]);const part={...b,l};b=child(b,[0,-l,0]);return part;
  })
 });
}
function range(id,i,limits=true){return !bones[id]?[0,[90,105,82][i]]:limits?bones[id].limits[i]:[-180,180]}
// Damped least squares, solved in task space. The target stays on the drag plane.
function solve(p,id,goal,limits=true){
 const [a,b]=chains[id], vars=[[a,0],[a,2],[a,1],[b,0]];
 const pos=()=>fk(p,id)[id].p;
 let best=Infinity, values;
 if(Math.abs(p[b][0])<1)p[b][0]=id.endsWith('foot')?3:-3;
 for(let it=0;it<32;it++){
  const q=pos(),err=sub(goal,q), dist=len(err);
  if(dist<best){best=dist;values=vars.map(([k,i])=>p[k][i])}
  if(dist<.0004)break;
  const J=vars.map(([k,i])=>{let v=p[k][i];p[k][i]=v+.05;let h=mul(sub(pos(),q),1/(D*.05));p[k][i]=v;return h});
  const [u,v,w]=I.map((axis,i)=>J.reduce((s,j)=>add(s,mul(j,j[i])),mul(axis,.0025)));
  const det=dot(u,cross(v,w)),y=mul([dot(err,cross(v,w)),dot(err,cross(w,u)),dot(err,cross(u,v))],1/det);
  vars.forEach(([k,i],j)=>p[k][i]=clamp(p[k][i]+clamp(dot(J[j],y)/D,-12,12),...range(k,i,limits)));
 }
 vars.forEach(([k,i],j)=>p[k][i]=values[j]);return best;
}
function mirrored(p,s){
 const t=s==='R'?'L':'R';
 for(const id in p)if(id[0]===s){let [x,y,z]=p[id];p[t+id.slice(1)]=bones[id]?[x,-y,-z]:[x,y,z]}
}
// Integer ticks preserve key times, including keys between frames at a new rate.
const rates=[12,15,24,25,30,48,50,60,120], ticksPerSecond=1200, endTick=2*ticksPerSecond;
const stepFor=fps=>ticksPerSecond/fps;
const playbackTick=(start,elapsedMs,fps)=>{
 const step=stepFor(fps);
 const frame=Math.floor(start/step+Math.max(0,elapsedMs)*fps/1000);
 return frame*step%endTick;
};
// Weighted harmonic mean of neighbouring slopes (monotone cubic Hermite).
// A hold or direction change gets a horizontal tangent; uneven key spacing
// is measured in project ticks rather than rendered frames.
function tangent(left,right,h0,h1){
 if(left*right<=0)return 0;
 const w0=2*h1+h0,w1=h1+2*h0;
 return (w0+w1)/(w0/left+w1/right)
}
function sample(keys,t,smoothing=100,stopAtKeys=false){
 if(Object.hasOwn(keys,t))return clone(keys[t]);
 const times=Object.keys(keys).map(Number).sort((a,b)=>a-b);
 const j=times.findIndex(n=>n>t);
 if(j<=0)return clone(keys[j===0?times[0]:times[times.length-1]]);
 const a=times[j-1],b=times[j],h=b-a,u=(t-a)/h;
 const before=times[j-2],after=times[j+1],amount=smoothing/100;
 const ease=u*u*(3-2*u),start=u*(1-u)*(1-u),end=-u*u*(1-u);
 const p=clone(keys[a]);
 for(const k in p)p[k]=p[k].map((x,i)=>{
  const y=keys[b][k][i];
  if(x===y)return x;
  const linear=x+(y-x)*u;
  if(!amount)return linear;
  const slope=(y-x)/h;
  let m0=0,m1=0;
  if(!stopAtKeys&&before!==undefined){
   const h0=a-before;
   m0=tangent((x-keys[before][k][i])/h0,slope,h0,h)
  }
  if(!stopAtKeys&&after!==undefined){
   const h1=after-b;
   m1=tangent(slope,(keys[after][k][i]-y)/h1,h,h1)
  }
  const smooth=x+(y-x)*ease+h*(m0*start+m1*end);
  return clamp(linear+(smooth-linear)*amount,Math.min(x,y),Math.max(x,y))
 });
 return p
}
function validate(data){
 const legacy=data.format==='FPS-Studio/0.1';
 const previous=legacy||data.format==='FPS-Studio/0.1.1';
 if(!previous&&data.format!=='FPS-Studio/0.1.2')throw Error();
 const smoothing=previous?100:data.smoothing,stopAtKeys=previous?true:data.stopAtKeys;
 if(!Number.isInteger(smoothing)||smoothing<0||smoothing>100||typeof stopAtKeys!=='boolean')throw Error();
 const fps=legacy?30:data.fps,scale=legacy?stepFor(30):1;
 const position=legacy?data.frame:data.cursor;
 if(!rates.includes(fps)||!Number.isInteger(position)||position<0||position*scale>endTick||
    typeof data.limits!=='boolean'||!data.keys||typeof data.keys!=='object'||
    !Object.hasOwn(data.keys,0)||Array.isArray(data.keys))throw Error();
 const ref=initialPose(),keys={};
 for(const [t,p] of Object.entries(data.keys)){
  if(!/^(0|[1-9]\d{0,3})$/.test(t)||+t*scale>endTick||!p||Object.keys(p).length!==Object.keys(ref).length)throw Error();
  for(const k in ref)if(!Array.isArray(p[k])||p[k].length!==3||p[k].some((x,i)=>{let [a,b]=range(k,i,data.limits);return !Number.isFinite(x)||x<a||x>b}))throw Error();
  keys[t*scale]=p;
 }
 return {format:'FPS-Studio/0.1.2',smoothing,stopAtKeys,fps,cursor:position*scale,keys,limits:data.limits};
}
