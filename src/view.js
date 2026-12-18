"use strict";
const $=id=>document.getElementById(id);
let mode='body',selected='Rhand',hand='R',yaw=-.20,pitch=.15,zoom=1,pan=O;
let showDots=true,showGrid=true,showLines=false,activeCam,handles=[],drag=null;
const radius=()=>mode==='wrist'?.47:3.55;
function camera(w,h,fps,T,detail){
 let eye,z,x,y,f;
 if(fps){
  const head=T.head;
  eye=local(head,[0,.12,.099]);z=unit(transform(head.m,[0,-1.16,1]));
  x=unit(cross(z,head.m[1]));y=cross(x,z);f=Math.min(w*.51,h*.86)*zoomFPS;
 }else{
  const c=detail?local(T[hand+'hand'],[0,-.078,0]):[0,.91,0];
  const a=detail?yaw:mode==='fps'?-.20:yaw,b=mode==='fps'?.15:pitch;
  z=[-Math.sin(a)*Math.cos(b),-Math.sin(b),-Math.cos(a)*Math.cos(b)];
  x=unit(cross(z,I[1]));y=cross(x,z);
  const r=detail?.47:3.55;
  eye=sub(add(c,mode==='fps'?O:pan),mul(z,r));
  f=(detail?Math.min(h*1.35,w*1.18):Math.min(h*1.48,w*2.7))*(mode==='fps'?1:zoom);
 }
 return {eye,x,y,z,f,w,h,fps,detail,project(pt){
  const v=sub(pt,eye),d=dot(v,z);
  return [w/2+dot(v,x)*f/d,h/2-dot(v,y)*f/d,d]
 }}
}
let zoomFPS=1;
function sizeCanvas(c,w,h){
 const d=Math.min(window.devicePixelRatio||1,2);
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 return d
}
function context(c,w,h){
 const d=sizeCanvas(c,w,h),g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return g
}
function line(g,a,b,col,l=1){
 g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
}
function circle(g,x,y,r,fill,stroke,width=1){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function floor(g,C,T,detail){
 if(detail||C.fps)return;
 const P=C.project;
 if(showGrid){
  function edge(a,b,color){
   const da=P(a)[2],db=P(b)[2];
   if(da<.1&&db<.1)return;
   if(da<.1)a=add(a,mul(sub(b,a),(.1-da)/(db-da)));
   else if(db<.1)b=add(b,mul(sub(a,b),(.1-db)/(da-db)));
   line(g,P(a),P(b),color,.85)
  }
  for(let i=-40;i<=40;i++){
   const k=i*.25,c=i%4?'#aabde019':'#aabde02c';
   edge([k,0,-10],[k,0,10],i?c:'#6482d788');edge([-10,0,k],[10,0,k],i?c:'#be727066')
  }
 }
 for(const s of ['Rfoot','Lfoot','hips']){
  let [x,,z]=T[s].p;let [u,v,d]=P([x,0,z+.045]);if(d<=0)continue;
  const r=C.f/d*(s==='hips'?.68:.27);
  g.save();g.translate(u,v);g.scale(r,.29*r);
  const shadow=g.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'#070a12aa');shadow.addColorStop(1,'#070a1200');circle(g,0,0,1,shadow);g.restore()
 }
}
function overlay(g,C,T){
 handles=[];
 const P=C.project;
 if(showLines&&!C.detail)for(const k in bones){
  let a=P(T[k].p),b=bones[k].parent&&P(T[bones[k].parent].p);
  if(b&&a[2]>.016&&b[2]>.016)line(g,a,b,'#7ebeffbb',2)
 }
 for(const k in bones){
  const [x,y,d]=P(T[k].p);
  if(d<(C.fps?.015:C.f>2*C.h?.045:.14)||C.fps&&!/^[LR](fore|hand)$/.test(k))continue;
  const chosen=k===selected,ik=!!chains[k];
  if(!showDots)continue;
  if(mode==='wrist'&&k!==hand+'hand')continue;
  handles.push({x,y,d,k});
  if(chosen)circle(g,x,y,14,'#5b87ff40','#87abff',1.5);
  circle(g,x,y,chosen?7:ik?6:4,chosen?'#5c85ff':ik?'#486beb':'#242f44',chosen?'#ffffff':ik?'#c5d6ff':'#bccce3',1.7)
 }
 if(!C.fps){
  const cx=C.w-49,cy=C.h-52;
  I.map((a,i)=>({i,b:dot(a,C.z),x:cx+dot(a,C.x)*28,y:cy-dot(a,C.y)*28})).sort((a,b)=>b.b-a.b).forEach(({x,y,i})=>{
   const col=['#f18387','#72d9a5','#78a4ff'][i];line(g,[cx,cy],[x,y],col,1.8);circle(g,x,y,8,col);
   g.fillStyle='#101828';g.font='bold 10px sans-serif';g.textAlign='center';g.fillText('XYZ'[i],x,y+3.5)
  })
 }
}
function viewport(el,main,parts){
 const [back,canvas,front]=el.querySelectorAll('canvas'),draw=makeRenderer(canvas,parts);
 return T=>{
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  const detail=main&&mode==='wrist',fps=main?mode==='fps':mode!=='fps';
  const C=camera(w,h,fps,T,detail);
  floor(context(back,w,h),C,T,detail);sizeCanvas(canvas,w,h);draw(C,T,main?selected:'');
  const g=context(front,w,h);
  if(main){activeCam=C;overlay(g,C,T)}
  if(fps){
   line(g,[w/2-5,h/2],[w/2+5,h/2],'#eef4ffcc');line(g,[w/2,h/2-5],[w/2,h/2+5],'#eef4ffcc');
  }
 }
}
let mainDraw,miniDraw;
function setupViews(){
 const parts=model();mainDraw=viewport($('mainView'),true,parts);miniDraw=viewport($('mini'),false,parts);
}
function display(p){
 const T=fk(p);
 for(const s of sides)fingers(p,T[s+'hand'],s).forEach((a,i)=>a.forEach((t,j)=>T[s+i+j]=t));
 mainDraw(T);miniDraw(T);
}
