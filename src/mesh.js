"use strict";
// Elliptic cross-sections, in metres. Only the transforms change between frames.
const ceramic=[.83,.865,.93], graphite=[.185,.22,.29], band=[.36,.41,.5], blue=[.29,.50,.99], light=[.49,.89,1.3];
function model(){
 const parts=[];
 function loft(k,color,rows,origin=O,r=O,N=24){
  const vertices=[],indices=[],mat=rot(r);
  for(let i=0;i<rows.length;i++){
   const [y,a,b=a,offset=0]=rows[i],u=rows[Math.max(0,i-1)],v=rows[Math.min(rows.length-1,i+1)];
   for(let j=0;j<N;j++){
    const c=Math.cos(2*Math.PI*j/N),s=Math.sin(2*Math.PI*j/N);
    const normal=unit(cross([(v[1]-u[1])*c,v[0]-u[0],((v[2]??v[1])-(u[2]??u[1]))*s+(v[3]||0)-(u[3]||0)],[-a*s,0,b*c]));
    vertices.push(...add(origin,transform(mat,[a*c,y,b*s+offset])),...transform(mat,normal));
    if(i){const x=i*N+j,z=i*N+(j+1)%N;indices.push(x-N,x,z,z,z-N,x-N)}
   }
  }
  parts.push({k,color,vertices,indices});
 }
 function ball(k,c,pos,w,h=w,d=w,r=O){
  const rows=[];for(let i=0;i<=14;i++){const a=(i/14-.5)*Math.PI;rows.push([h*Math.sin(a),w*Math.cos(a),d*Math.cos(a)])}
  loft(k,c,rows,pos,r,20)
 }
 function shell(k,c,y,h,w,z=w,r=.77){
  loft(k,c,[[0,.0001],[.012*h,w*r*.75,z*r*.75],[.035*h,w*r,z*r],[h*.47,w*.98,z*.98],[h*.79,w,z],[.94*h,w*.91,z*.91],[.99*h,w*.7,z*.7],[h,.0001]],[0,y,0])
 }
 ball('hips',graphite,[0,0,0],.148,.091,.102);
 loft('hips',ceramic,[[-.073,.04,.05],[-.045,.107,.089],[-.008,.16,.114],[.052,.155,.107],[.068,.134,.097],[.069,.01]]);
 loft('chest',graphite,[[-.102,.113,.083],[-.02,.124,.091],[.165,.143,.101]]);
 for(let j=0;j<3;j++)shell('chest',j===0?band:ceramic,-.035+j*.048,.045,.128+j*.009,.098+j*.004,.98);
 loft('chest',ceramic,[[.114,.09,.07],[.13,.14,.104],[.21,.181,.125,.006],[.294,.201,.132,.003],[.354,.189,.108],[.389,.118,.089],[.395,.065,.067]]);
 ball('chest',graphite,[0,.406,0],.064,.09,.061);
 ball('chest',graphite,[0,.293,.133],.028,.028,.004);
 ball('chest',blue,[0,.293,.137],.016,.016,.003);
 loft('head',ceramic,[[-.009,.008,.01,.042],[.004,.047,.07,.033],[.04,.074,.091,.024],[.113,.092,.111,.008],[.16,.093,.106],[.197,.076,.084],[.22,.05,.056],[.229,.0001]]);
 ball('head',graphite,[0,.119,.065],.088,.048,.061);
 ball('head',light,[0,.119,.125],.041,.003,.002);
 for(const s of sides){
  const n=sign(s),a=s+'arm',f=s+'fore',w=s+'hand',l=s+'leg',k=s+'knee',b=s+'foot';
  ball('head',band,[n*.092,.108,0],.009,.033,.034);
  ball(a,graphite,O,.071);ball(a,ceramic,[n*.022,.006,0],.068,.078,.082);
  shell(a,ceramic,-.261,.211,.062,.069,.76);
  ball(f,graphite,O,.053);ball(f,band,[n*.05,0,0],.006,.026,.026);
  shell(f,ceramic,-.225,.19,.058,.06,.65);
  shell(f,band,-.246,.023,.04,.037,.97);
  ball(w,graphite,O,.033);
  loft(w,ceramic,[[-.097,.03,.012],[-.087,.047,.021],[-.05,.05,.024],[-.023,.035,.022],[-.015,.026,.019]]);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
   const id=s+i+j,size=[.078,.091,.099,.092,.075][i]*[.43,.322,.248][j],width=(i===0?.013:i===4?.009:.0106)*(1-.075*j);
   ball(id,graphite,O,width*.92);shell(id,ceramic,-size*(j===2?1.12:.9),size*(j===2?1:.8),width,width,.91);
  }
  ball(l,graphite,O,.081);shell(l,ceramic,-.35,.299,.089,.092,.74);
  ball(k,graphite,O,.068);ball(k,ceramic,[0,0,.043],.058,.061,.041);
  shell(k,ceramic,-.36,.302,.073,.081,.61);
  shell(k,band,-.377,.028,.048,.052,.98);
  ball(b,graphite,O,.053);
  loft(b,ceramic,[[-.09,.064,.136,.068],[-.069,.07,.139,.068],[-.039,.068,.134,.068],[-.013,.061,.082,.022],[.007,.042,.043],[.011,.001]]);
  loft(b,graphite,[[-.104,.001,.001,.068],[-.103,.061,.134,.068],[-.096,.07,.14,.068],[-.079,.07,.139,.068]]);
 }
 return parts;
}
function makeRenderer(canvas,parts){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('Для 3D нужен WebGL. Открой файл в Safari или Chrome с аппаратным ускорением.');
 const program=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 point,normal;
 uniform mat3 joint,cam;
 uniform vec3 center,eye;
 uniform vec2 zoom;
 uniform float nearPlane;
 varying vec3 N,E;
 void main(){
  vec3 p=joint*point+center;
  vec3 q=cam*(p-eye);
  gl_Position=vec4(q.xy*zoom,1.002*q.z-2.002*nearPlane,q.z);
  N=joint*normal; E=eye-p;
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 N,E;
 uniform vec3 color;
 void main(){
  vec3 n=normalize(N),e=normalize(E),l=normalize(vec3(-.5,.87,.55));
  float diff=max(0.,dot(n,l));
  float rim=pow(1.-clamp(dot(n,e),0.,1.),3.);
  vec3 cool=vec3(.57,.74,1.);
  vec3 base=color*(vec3(.42,.46,.54)+diff*.63+.11*n.y);
  vec3 edge=cool*(rim*.23+.38*max(0.,dot(n,normalize(vec3(.8,.3,-.65)))));
  gl_FragColor=vec4(base+edge+vec3(.32)*pow(max(0.,dot(n,normalize(l+e))),38.),1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const loc=n=>gl.getUniformLocation(program,n),u={};
 for(let k of ['joint','cam','center','eye','zoom','color','nearPlane'])u[k]=loc(k);
 const verts=[],inds=[],items=[];
 for(const a of parts){
  items.push({k:a.k,c:a.color,i:inds.length*2,n:a.indices.length});
  const first=verts.length/6;for(const x of a.indices)inds.push(first+x);verts.push(...a.vertices);
 }
 if(verts.length/6>=65536)throw Error('Слишком много вершин');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(inds),gl.STATIC_DRAW);
 for(const [name,off] of [['point',0],['normal',12]]){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,off)}
 return (C,T,sel)=>{
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(u.cam,false,I.map((_,i)=>[C.x[i],C.y[i],C.z[i]]).flat());
  gl.uniform1f(u.nearPlane,C.fps?.015:C.f>2*C.h?.045:.14);gl.uniform3fv(u.eye,C.eye);gl.uniform2f(u.zoom,2*C.f/C.w,2*C.f/C.h);
  for(const a of items){
   if(C.detail&&!(a.k===hand+"hand"||a.k===hand+"fore"||a.k[0]===hand&&/^.[0-9]/.test(a.k)))continue;
   if(C.fps&&!/^[LR](arm|fore|hand|\d)/.test(a.k))continue;
   const t=T[a.k];gl.uniform3fv(u.center,t.p);gl.uniformMatrix3fv(u.joint,false,t.m.flat());
   gl.uniform3fv(u.color,a.c===ceramic&&(a.k===sel||a.k[0]===sel[0]&&sel.endsWith('hand')&&a.k.length===3&&/\d/.test(a.k))?[.48,.67,1]:a.c);
   gl.drawElements(gl.TRIANGLES,a.n,gl.UNSIGNED_SHORT,a.i)
  }
 }
}
