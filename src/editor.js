"use strict";
const icons={
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6m5-6H10q-7 0-7 8',
 plus:'M12 5v14M5 12h14',folder:'M3 19V5h7l3 3h8v11zM3 11h18',save:'M4 20V4h12l4 4v12zM8 4v6h7V4M8 20v-6h8v6',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17v.2',
 rig:'M12 8v8m0-4-7 5m7-5 7 5M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 bone:'M7 19a2.8 2.8 0 1 1-4-4q1-1 3-1l8-8q0-5 4-4 2 .3 2 3 5 2 1 5l-3 .2-8 8q0 5-3 4-2 0-2-2',
 expand:'M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7',body:'M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M3 8h18M12 8v6l-5 7M12 14l5 7',
 hand:'M6 13V6a1.6 1.6 0 0 1 3 0v5-8a1.6 1.6 0 0 1 3 0v8-7a1.6 1.6 0 0 1 3 0v7-5a1.6 1.6 0 0 1 3 0v10q0 6-6 6-4 0-6-4l-4-6q1-3 4 1Z',
 cam:'M3 6h12v12H3zM15 10l6-4v12l-6-4',grid:'M4 4h16v16H4zM4 12h16M12 4v16',
 focus:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 reset:'M4 4v6h6M4 10a8.6 8.6 0 1 1 1 7',play:'M7 4v16l12-8z',pause:'M8 5v14M16 5v14',
 start:'M5 5v14M19 5 9 12l10 7z',end:'M19 5v14M5 5l10 7-10 7z',key:'M12 2l10 10-10 10L2 12zM12 9v6M9 12h6',
 trash:'M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',close:'M5 5l14 14M5 19 19 5'
};
function icon(k){return '<svg width="17" height="17" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>{if(b.textContent)b.classList.add('label');else b.setAttribute('aria-label',b.title||'Закрыть');b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon))});
const on=(id,fn)=>$(id).onclick=fn;
const blank=()=>({format:'FPS-Studio/0.1.2',smoothing:100,stopAtKeys:false,fps:30,limits:true,cursor:0,keys:{0:initialPose()}});
let project=blank(),pose=sample(project.keys,0),undo=[],redo=[],playing=false,anim,noticeTimer,tab=-1,widgets=[],dirty=false;
function toast(message){
 clearTimeout(noticeTimer);$('toast').textContent=message;$('toast').style.display='block';
 noticeTimer=setTimeout(()=>$('toast').style.display='none',2300)
}
function pushHistory(){undo.push(clone(project));if(undo.length>80)undo.shift();redo=[]}
function checkpoint(){stop();pushHistory()}
function currentPose(){return sample(project.keys,project.cursor,project.smoothing,project.stopAtKeys)}
function sync(){
 pose=currentPose();$('limits').checked=project.limits;
 properties();render()
}
function restore(from,to){
 if(!from.length)return;editingSmooth=false;stop();to.push(project);project=from.pop();dirty=true;sync()
}
on('undo',()=>restore(undo,redo));on('redo',()=>restore(redo,undo));
function apply(){project.keys[project.cursor]=clone(pose);dirty=true;render()}
function change(fn){checkpoint();fn();apply()}
const step=()=>stepFor(project.fps);
const frame=()=>project.cursor/step();
const frameText=()=>String(+frame().toFixed(3)).replace('.',',');
function seek(ticks){
 project.cursor=clamp(Math.round(ticks),0,endTick);
 pose=currentPose();render()
}
function go(t){seek(Math.round(t)*step())}
function stop(){playing=false;cancelAnimationFrame(anim);$('play').innerHTML=icon('play')}
function play(){
 if(playing)return stop();
 playing=true;$('play').innerHTML=icon('pause');
 const base=performance.now(), start=project.cursor;
 function tick(time){
  if(!playing)return;
  const t=playbackTick(start,time-base,project.fps);
  if(t!==project.cursor)seek(t);
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
}
// A continuous drag is a single undo action and does not interrupt playback.
let editingSmooth=false;
const smoothControl=$('smoothing');
function updateCurve(field,value){
 if(project[field]===value)return;
 if(!editingSmooth)pushHistory();
 editingSmooth=field==='smoothing';
 project[field]=value;dirty=true;pose=currentPose();render()
}
smoothControl.oninput=()=>updateCurve('smoothing',Number(smoothControl.value));
smoothControl.onchange=smoothControl.onblur=smoothControl.onpointercancel=()=>{editingSmooth=false};
$('stopKeys').onchange=()=>{editingSmooth=false;updateCurve('stopAtKeys',$('stopKeys').checked)};
for(const rate of rates){
 const option=document.createElement('option');
 option.value=String(rate);option.textContent=rate+' FPS';$('rate').append(option)
}
$('rate').onchange=()=>{
 const fps=Number($('rate').value);$('rate').blur();
 if(!rates.includes(fps)||fps===project.fps)return;
 const resume=playing;checkpoint();project.fps=fps;dirty=true;render();
 if(resume)play()
};
on('play',play);on('start',()=>{stop();seek(0)});on('end',()=>{stop();seek(endTick)});
on('key',()=>{change(()=>{});toast('Ключ сохранён · кадр '+frameText())});
on('remove',()=>{if(project.cursor&&project.keys[project.cursor]){checkpoint();delete project.keys[project.cursor];dirty=true;seek(project.cursor)}});
function ruler(){
 const last=endTick/step();
 const w=$('strip').clientWidth,h=$('strip').clientHeight,g=context($('ruler'),w,h),x=t=>16+t*(w-32)/last;
 const major=[1,2,3,4,5,6,8,10,12,15,20,24,25,30,40,50,60].find(n=>last%n===0&&n*(w-32)/last>=42)||last;
 g.font='11px ui-monospace,monospace';g.textAlign='center';
 g.fillStyle='#212631';g.fillRect(0,23,w,h-26);
 for(let t=0;t<=last;t++){
  if(t%major===0){g.fillStyle='#9ca5b5';g.fillText(t,x(t),11)}
  line(g,[x(t),t%major?18:15],[x(t),t%major?22:h-3],'#353b49')
 }
 for(const t in project.keys){g.save();g.translate(x(t/step()),(h+20)/2);g.rotate(Math.PI/4);g.fillStyle=+t===project.cursor?'#dce8ff':'#83a3ff';g.fillRect(-4,-4,8,8);g.restore()}
 const xx=x(frame());line(g,[xx,15],[xx,h],'#779aff',2);
 g.beginPath();g.moveTo(xx-5,15);g.lineTo(xx+5,15);g.lineTo(xx,23);g.fillStyle='#779aff';g.fill()
}
function scrub(e){
 const r=$('strip').getBoundingClientRect(),width=r.width-32;
 const t=(e.clientX-r.left-16)*endTick/width;
 if(e.clientY-r.top>=23){
  const nearest=Object.keys(project.keys).map(Number).sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0];
  if(Math.abs(nearest-t)*width/endTick<=5)return seek(nearest)
 }
 go(t/step())
}
$('strip').onpointerdown=e=>{stop();$('strip').setPointerCapture(e.pointerId);scrub(e)};
$('strip').onpointermove=e=>{if($('strip').hasPointerCapture(e.pointerId))scrub(e)};
function render(){
 display(pose);ruler();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('counter').textContent=frameText().padStart(2,'0')+' / '+endTick/step();
 $('rate').value=String(project.fps);
 if(+smoothControl.value!==project.smoothing)smoothControl.value=String(project.smoothing);
 smoothControl.style.setProperty('--v',project.smoothing+'%');
 smoothControl.setAttribute('aria-valuetext',project.smoothing+'%');
 $('smoothValue').textContent=project.smoothing+'%';
 $('stopKeys').checked=project.stopAtKeys;
 $('stopKeys').disabled=project.smoothing===0;
 $('seconds').textContent=(project.cursor/ticksPerSecond).toFixed(3).replace('.',',')+' / 2 с';
 $('remove').disabled=!project.cursor||!project.keys[project.cursor];
 $('key').disabled=!!project.keys[project.cursor];
 for(const w of widgets)w()
}
function tree(){
 for(let [title,ids] of [['Центр',['head','chest','hips']],['Руки',['Rarm','Rfore','Rhand','Larm','Lfore','Lhand']],['Ноги',['Rleg','Rknee','Rfoot','Lleg','Lknee','Lfoot']]]){
  const h=document.createElement('div');h.className='group';h.textContent=title;$('tree').append(h);
  for(const k of ids){
   const b=document.createElement('button');b.id='b'+k;b.className='label';b.innerHTML=icon(k.endsWith('hand')?'hand':k==='chest'?'body':'bone')+bones[k].title;
   b.onclick=()=>{if(mode==='wrist'&&!k.endsWith('hand'))switchView('body');choose(k)};$('tree').append(b)
  }
 }
}
function choose(k){
 selected=k;if(k[0]==='R'||k[0]==='L')hand=k[0];tab=-1;
 for(const id in bones)$('b'+id).classList.toggle('on',id===k);
 if(mode==='wrist')yaw=sign(hand)*1.05;$('props').scrollTop=0;properties();render()
}
function slider(root,title,min,max,get,set,axis,click,unit='°'){
 const el=document.createElement('div');el.className='slider'+(axis===undefined?' long':'');
 const tag=document.createElement(click?'button':'span');tag.textContent=title;
 if(click){tag.onclick=click;tag.className='pick'+(tab===names.indexOf(title)?' active':'');tag.title='Настроить фаланги'}
 if(axis!==undefined){tag.className='axis';tag.style.color=['#f28990','#74d5ab','#81abff'][axis]}
 const r=document.createElement('input'),n=document.createElement('input');r.type='range';n.type='number';
 for(const x of [r,n]){x.min=min;x.max=max;x.step=1;x.setAttribute('aria-label',title+' '+unit)}
 let transaction=false;
 r.oninput=()=>{if(!transaction){checkpoint();transaction=true}set(+r.value);apply()};
 r.onchange=r.onblur=()=>transaction=false;
 n.onkeydown=e=>{if(e.key==='Enter')n.blur()};
 n.onchange=()=>{if(n.value!=='')change(()=>set(clamp(Math.round(+n.value),min,max)));n.value=Math.round(get())};
 el.append(tag,r,n);root.append(el);
 widgets.push(()=>{const v=Math.round(get());r.value=v;r.style.setProperty('--v',(v-min)/(max-min)*100+'%');if(document.activeElement!==n)n.value=v})
}
function properties(){
 const k=selected,b=bones[k],s=k[0],root=$('props');widgets=[];root.innerHTML='';
 const group=html=>{const el=document.createElement('section');el.innerHTML=html;root.append(el);return el};
 const top=group('<div class="name">'+b.title+'</div><h3>Вращение, °</h3>');
 for(let i=0;i<3;i++){const [a,z]=range(k,i,project.limits);if(a!==z)slider(top,'XYZ'[i],a,z,()=>pose[k][i],v=>pose[k][i]=v,i)}
 if(k.endsWith('hand')){
  const finger=group('<div class="row"><h3>Сгибание пальцев, %</h3></div>');
  const bend=(f,v)=>pose[s+f]=[.85*v,v,.78*v];
  names.forEach((name,f)=>slider(finger,name,0,100,()=>Math.min(100,pose[s+f].reduce((a,v)=>a+v,0)/2.63),v=>bend(f,v),undefined,()=>{tab=tab===f?-1:f;properties();render();if(tab>=0)root.querySelectorAll('section')[2].scrollIntoView({block:'nearest'})},'%'));
  const actions=document.createElement('div');actions.className='act';finger.append(actions);
  for(let [label,v] of [['Раскрыть',0],['Кулак',96]]){
   const bt=document.createElement('button');bt.textContent=label;bt.onclick=()=>change(()=>names.forEach((_,f)=>bend(f,v)));actions.append(bt)
  }
  if(tab>=0){
   const joint=group('<h3>'+names[tab]+' · фаланги, °</h3>');
   
   for(let i=0;i<3;i++)slider(joint,['Основание','Середина','Кончик'][i],...range(s+tab,i),()=>pose[s+tab][i],v=>pose[s+tab][i]=v);
  }else{const tip=document.createElement('small');tip.style.cssText='display:block;margin-top:12px';tip.textContent='Нажми на название пальца, чтобы настроить фаланги.';finger.append(tip)}
 }
 if(sides.includes(s)){
  group('<button class="tint" id="mirror" style="width:100%">Отразить '+(s==='R'?'справа налево':'слева направо')+'</button>');
  $('mirror').title='Скопировать руку и ногу на другую сторону';
  on('mirror',()=>change(()=>mirrored(pose,s)))
 }
}
$('limits').onchange=()=>{
 checkpoint();project.limits=$('limits').checked;
 if(project.limits)for(const p of Object.values(project.keys))for(const k in bones)p[k]=p[k].map((x,i)=>clamp(x,...range(k,i)));
 dirty=true;sync()
};
on('reset',()=>change(()=>{pose[selected]=O.slice();if(selected.endsWith('hand'))names.forEach((_,i)=>pose[hand+i]=O.slice())}));
function focusView(){yaw=mode==='wrist'?sign(hand)*1.05:-.20;pitch=mode==='wrist'?.35:.15;zoom=zoomFPS=1;pan=O;render()}
function switchView(m){
 mode=m;for(const k of ['body','wrist','fps'])$(k).classList.toggle('on',m===k);
 $('previewName').textContent=m==='fps'?'Всё тело':'От первого лица';
 $('hint').textContent=m==='fps'?'Тяни фон для поворота головы':m==='wrist'?'Тяни фон для вращения · Масштаб двумя пальцами':'Тяни за сустав · Фон вращает камеру · Shift для сдвига';
 if(m==='wrist')choose(hand+'hand');focusView()
}
for(const k of ['body','wrist','fps'])on(k,()=>switchView(k));
on('focus',focusView);on('expand',()=>switchView(mode==='fps'?'body':'fps'));on('mini',$('expand').onclick);
on('dots',()=>{$('dots').classList.toggle('on',showDots=!showDots);render()});
on('grid',()=>{$('grid').classList.toggle('on',showGrid=!showGrid);render()});
on('skeleton',()=>{$('skeleton').classList.toggle('on',showLines=!showLines);render()});
const area=$('mainView');
function hit(e){
 const r=area.getBoundingClientRect();
 return handles.map(h=>({...h,dist:Math.hypot(e.clientX-r.left-h.x,e.clientY-r.top-h.y)})).filter(h=>h.dist<16).sort((a,b)=>a.dist-b.dist)[0]
}
area.onpointerdown=e=>{
 if(drag)return;stop();const h=hit(e);area.setPointerCapture(e.pointerId);
 if(h&&h.k!==selected)choose(h.k);
 const k=h?.k||(mode==='fps'?'head':null);
 if(!h&&mode==='fps'&&selected!==k)choose(k);
 drag={k,x:e.clientX,y:e.clientY,id:e.pointerId,cam:activeCam,start:clone(pose),yaw,pitch,pan,shift:e.shiftKey||e.button===2,p:k&&fk(pose,k)[k].p}
};
area.oncontextmenu=e=>e.preventDefault();
area.onpointermove=e=>{
 if(!drag){area.style.cursor=hit(e)?'move':'grab';return}
 if(e.pointerId!==drag.id)return;
 const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y,C=d.cam,k=d.k;
 if(!d.moved&&Math.hypot(dx,dy)<2)return;
 const offset=depth=>mul(sub(mul(C.x,dx),mul(C.y,dy)),depth/C.f);
 if(!k){
  if(d.shift)pan=sub(d.pan,offset(radius()));
  else{yaw=d.yaw-dx*.008;pitch=clamp(d.pitch+dy*.008,-1.47,1.47)}
  render();return
 }
 if(!d.moved){checkpoint();d.moved=true}
 if(chains[k]&&mode!=='wrist'){
  const depth=C.project(d.p)[2];
  solve(pose,k,add(d.p,d.shift?mul(C.z,-dy*depth/C.f):offset(depth)),project.limits);
 }else{
  const i=k.endsWith('fore')||k.endsWith('knee')?0:d.shift?2:1;
  pose[k][0]=clamp(d.start[k][0]+dy*.55,...range(k,0,project.limits));
  if(i)pose[k][i]=clamp(d.start[k][i]+dx*.55*(C.fps?-1:1),...range(k,i,project.limits))
 }
 apply()
};
area.onlostpointercapture=area.onpointercancel=area.onpointerup=()=>drag=null;
area.onwheel=e=>{e.preventDefault();const factor=Math.exp(-clamp(e.deltaY,-150,150)*(e.ctrlKey?.012:.002));
 if(mode==='fps')zoomFPS=clamp(zoomFPS*factor,.48,2.4);else zoom=clamp(zoom*factor,.35,7);render()};
on('fresh',()=>{if(dirty&&!confirm('Начать новый проект? Несохранённые изменения можно отменить через ⌘Z.'))return;checkpoint();project=blank();dirty=false;sync();switchView('body');choose('Rhand')});
on('save',()=>{
 stop();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}));
 a.download='FPS-Pose-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast('Проект подготовлен для скачивания')
});
on('open',()=>$('file').click());
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{if(file.size>2e6)throw Error();const data=validate(JSON.parse(await file.text()));checkpoint();project=data;dirty=false;sync();toast('Проект открыт')}
 catch{toast('Нужен корректный JSON из FPS Animation Studio')}
};
on('help',()=>$('guide').showModal());on('closeHelp',()=>$('guide').close());
document.addEventListener('keydown',e=>{
 if($('guide').open||e.target.type==='number'||e.target===$('rate')&&!(e.metaKey||e.ctrlKey))return;
 const mod=e.ctrlKey||e.metaKey;
 const id=mod?({KeyS:'save',KeyO:'open',KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo'})[e.code]:({KeyF:'focus',Space:'play',KeyK:'key'})[e.code];
 if(id){e.preventDefault();if(!e.repeat)$(id).click()}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){if(e.target.type==='range')return;e.preventDefault();stop();go(e.code==='ArrowLeft'?Math.ceil(frame())-1:Math.floor(frame())+1)}
});
try{
 setupViews();tree();$('grid').classList.add('on');$('dots').classList.add('on');choose('Rhand');switchView('body');
 new ResizeObserver(()=>render()).observe(area);
}catch(error){$('hint').textContent=error.message;console.error(error)}
