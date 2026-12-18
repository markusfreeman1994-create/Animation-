// Logic smoke test with small in-memory DOM and canvas doubles. No external packages.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../FPS-Animation-Studio.html','utf8');
const els={}, noop=()=>{}, pass=()=>true;
const gl=new Proxy({getShaderParameter:pass,getProgramParameter:pass,createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop});
class Element{
 constructor(){this.style={setProperty:noop};this.children=[];this.classList={toggle:noop,add:noop};this.clientWidth=720;this.clientHeight=580;this.dataset={}}
 set id(v){els[v]=this}
 set innerHTML(v){this.children=[];for(let m of v.matchAll(/id="(\w+)"/g))els[m[1]]=new Element()}
 append(...a){this.children.push(...a)}
 getContext(){return gl}
 querySelectorAll(s){return s==='canvas'?[new Element(),new Element(),new Element()]:this.children}
 setAttribute(){}
 insertAdjacentHTML(){}
 scrollIntoView(){}
 blur(){}
 click(){if(!this.disabled)this.onclick()}
 getBoundingClientRect(){return {left:0,top:0,width:720}}
 setPointerCapture(){}
}
for(let m of html.matchAll(/id="(\w+)"/g))els[m[1]]=new Element();
const document={getElementById:k=>els[k],querySelectorAll:()=>[],createElement:()=>new Element(),addEventListener:noop};
const ctx={performance:{now:()=>0},requestAnimationFrame:fn=>{ctx.callback=fn;return 1},document,window:{devicePixelRatio:1},console:{log:console.log,error:e=>{throw e}},ResizeObserver:class{observe(){}},assert,cancelAnimationFrame:noop,clearTimeout:noop,setTimeout:noop};
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+`
assert.equal(selected,'Rhand');
assert.equal(handles.length,15);
const h=handles.find(b=>b.k==='Rhand');
area.onpointerdown({clientX:h.x,clientY:h.y,pointerId:1});
area.onpointermove({clientX:h.x+20,clientY:h.y-12,pointerId:1});area.onpointerup();
assert.notEqual(pose.Rarm[0],initialPose().Rarm[0]);
$('undo').click();assert.equal(pose.Rarm[0],initialPose().Rarm[0]);
$('redo').click();assert.notEqual(pose.Rarm[0],initialPose().Rarm[0]);
$('wrist').click();assert.equal(mode,'wrist');
$('bLhand').click();assert.equal(hand,'L');
go(30);
$('props').children[1].children[5].children[1].click();
assert.equal(pose.L1[1],96);
go(15);assert.ok(pose.L1[1]>23&&pose.L1[1]<96);
$('fps').click();assert.ok(activeCam.fps);
$('expand').click();assert.equal(mode,'body');
validate(JSON.parse(JSON.stringify(project)));
go(30);$('remove').click();assert.equal(Object.keys(project.keys).length,1);
$('undo').click();assert.equal(Object.keys(project.keys).length,2);
function setRate(value){$('rate').value=String(value);$('rate').onchange()}
assert.equal(project.fps,30);
setRate(60);assert.equal(frame(),60);assert.equal(project.cursor,1200);
go(61);change(()=>pose.R1[0]=42);
const preserved=JSON.stringify(project.keys);
setRate(30);assert.equal(frame(),30.5);
assert.equal(pose.R1[0],42);
$('undo').click();assert.equal(project.fps,60);
$('redo').click();assert.equal(project.fps,30);
for(const fps of rates){
 setRate(fps);assert.equal(JSON.stringify(project.keys),preserved);
 assert.equal(validate(JSON.parse(JSON.stringify(project))).fps,fps);
 $('end').click();assert.equal(frame(),fps*2);
 $('play').click();callback(1000);assert.equal(frame(),fps);
 callback(2000);assert.equal(frame(),0);stop()
}
setRate(60);play();callback(500);setRate(30);assert.equal(playing,true);
assert.equal(frame(),15);stop();
setRate(60);go(61);assert.equal(pose.R1[0],42);
assert.equal(project.smoothing,100);
assert.equal(project.stopAtKeys,false);
go(15);
const snapshots=undo.length;
const original=pose.L1[1];
function smoothInput(n){$('smoothing').value=String(n);$('smoothing').oninput()}
smoothInput(53);smoothInput(0);$('smoothing').onchange();
assert.equal(undo.length,snapshots+1);
assert.notEqual(original,pose.L1[1]);
assert.equal($('stopKeys').disabled,true);
assert.equal(JSON.stringify(project.keys),preserved);
$('undo').click();assert.equal(project.smoothing,100);assert.equal(pose.L1[1],original);
$('redo').click();assert.equal(project.smoothing,0);
play();smoothInput(70);$('smoothing').onchange();assert.equal(playing,true);
$('stopKeys').checked=true;$('stopKeys').onchange();callback(200);
assert.equal(playing,true);stop();
const restored=validate(JSON.parse(JSON.stringify(project)));
assert.equal(restored.smoothing,70);assert.equal(restored.stopAtKeys,true);
assert.equal(JSON.stringify(restored.keys),preserved);
console.log('OK: live smoothing, single undo, redo, save and reload');
`,ctx);
console.log('OK: editor startup, drag, undo/redo, hand pose, FPS, timeline, round trip');
