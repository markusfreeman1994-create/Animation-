const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = ['rig','mesh','view'].map(name=>fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8')).join('\n');
const test = new Function('assert',src+`
const p=initialPose(),rest=fk(p);
const doc={format:'FPS-Studio/0.1',limits:true,frame:0,keys:{0:p}};
const upgraded=validate(clone(doc));
assert.equal(upgraded.fps,30);
assert.deepEqual(validate(clone(upgraded)),upgraded);
assert.deepEqual(validate({...doc,frame:30,keys:{0:p,60:p}}).keys[2400],p);
assert.equal(validate({...doc,frame:30}).cursor,1200);
for(const fps of rates){
 assert.equal(playbackTick(0,1000,fps),1200);
 assert.equal(playbackTick(0,2000,fps),0);
 assert.equal(playbackTick(0,1999.99,fps),2400-stepFor(fps));
 assert.equal(playbackTick(1200,500,fps),Math.floor(1.5*fps)*stepFor(fps));
 assert.equal(validate({...upgraded,fps}).fps,fps);
}
for(const bad of [0,null,'30',-30,31,Infinity])assert.throws(()=>validate({...upgraded,fps:bad}));
for(const k of Object.keys(chains)){
 const q=clone(p),target=add(rest[k].p,[.02,.08,.04]);
 solve(q,k,target);
 const current=fk(q);
 assert.ok(len(sub(current[k].p,target))<.003,k+' target miss');
 for(const id in bones)if(bones[id].parent)
  assert.ok(Math.abs(len(sub(current[id].p,current[bones[id].parent].p))-len(bones[id].v))<1e-8);
 solve(q,k,[20,20,20]);validate({...doc,keys:{0:q}});
}
let q=clone(p);mirrored(q,'R');validate({...doc,keys:{0:q}});
for(const k of ['hand','foot']){
 const [x,y,z]=rest['R'+k].p;
 assert.ok(len(sub(fk(q)['L'+k].p,[-x,y,z]))<1e-7)
}
const m=sample({0:p,60:q},30);
assert.equal(m.Lhand[1],(p.Lhand[1]+q.Lhand[1])/2);
for(const bad of [{},null,{...doc,keys:{0:{}}},{...doc,frame:-1},{...doc,keys:{0:p,70:p}}])assert.throws(()=>validate(bad));
for(const s of sides){
 let fingers3d=fingers(p,rest[s+'hand'],s);assert.equal(fingers3d.flat().length,15);
 fingers3d.forEach((f,i)=>f.forEach((b,j)=>rest[s+i+j]=b))
}
// Exact key timing, holds, direction reversals, compatibility and C1 continuity.
const angle=x=>({joint:[x,0,0]});
const curve={0:angle(0),100:angle(20),700:angle(50),1000:angle(50),1320:angle(-10),2200:angle(30)};
const at=(t,amt=100,brake=false)=>sample(curve,t,amt,brake).joint[0];
assert.equal(at(25,0),5);
assert.equal(at(25,100,true),3.125);
assert.equal(at(25,50),(5+at(25))/2);
const eps=.0001,dL=(at(100)-at(100-eps))/eps,dR=(at(100+eps)-at(100))/eps;
assert.ok(dL>0.05&&Math.abs(dL-dR)<.00001);
assert.ok(at(1320+eps)-at(1320)<1e-8);
assert.equal(at(2400),30);
for(const amount of [0,25,75,100]){
 for(const t in curve)assert.deepEqual(sample(curve,+t,amount),curve[t]);
 for(let t=0;t<=2200;t++){
  const v=at(t,amount);
  if(t<=100)assert.ok(v>=0&&v<=20);
  else if(t<=700)assert.ok(v>=20&&v<=50);
  else if(t<=1000)assert.equal(v,50);
  else if(t<=1320)assert.ok(v>=-10&&v<=50);
  else assert.ok(v>=-10&&v<=30);
 }
}
assert.equal(upgraded.stopAtKeys,true);
assert.equal(validate({...upgraded,format:'FPS-Studio/0.1.1'}).smoothing,100);
for(const smoothing of [-1,101,NaN,null,'60',.5])assert.throws(()=>validate({...upgraded,smoothing}));
assert.throws(()=>validate({...upgraded,stopAtKeys:1}));
console.log('OK: continuous slopes, bounds, holds, legacy mode, key fidelity');
const parts=model();let total=0;
for(const a of parts){
 assert.ok(rest[a.k]);assert.ok(a.vertices.every(Number.isFinite));
 assert.ok(Math.max(...a.indices)<a.vertices.length/6);total+=a.vertices.length/6
}
assert.ok(total<65536);
for(const fps of [false,true]){
 const c=camera(720,580,fps,rest,false);
 for(const id of fps?['Lhand','Rhand']:Object.keys(bones)){
  let [x,y,d]=c.project(rest[id].p);assert.ok(x>0&&x<720&&y>0&&y<580&&d>0,id+' clipped in '+fps+' '+x+','+y)
 }
}
console.log('OK: IK, FK, bounds, mirrors, interpolation, JSON, mesh, camera');
`);
test(assert);
