import {drawPlan,drawSection,drawElevation,el} from './drawings.js';
import {drawWebGL} from './renderer.js';
const $=s=>document.querySelector(s);
const initial={cut:3,yaw:-.65,pitch:.58,zoom:1,clip:true,roof:false,plane:true};
const state={...initial};let frame=0;
function render(){frame=0;drawWebGL($('#model'),state);drawPlan($('#plan'),state);drawSection($('#section'),state);drawElevation($('#elevation'));
  $('#cut-value').replaceChildren(document.createTextNode(`${state.cut.toFixed(2)} `),Object.assign(document.createElement('small'),{textContent:'m'}));
  $('#section-label').textContent=`Y = ${state.cut.toFixed(2)} m`;
  const wing=state.cut>=6;
  $('#insight-title').textContent=wing?'Inside the quiet nook':'Through the main wing';
  $('#insight-text').textContent=wing?'The studio ends at 6 m. Only the narrow rear wing remains in the section—watch the cut shrink to the left.':state.cut>=2&&state.cut<3.2?'The internal doorway interrupts the partition. The section reveals the opening below its lintel.':'The partition separates the reading room and studio. Move through the doorway preset to see the opening appear.';
  for(const b of document.querySelectorAll('[data-cut]'))b.setAttribute('aria-pressed',String(Math.abs(Number(b.dataset.cut)-state.cut)<.015));
}
function schedule(){if(!frame)frame=requestAnimationFrame(render);}
$('#cut').addEventListener('input',e=>{state.cut=Number(e.target.value);schedule();});
for(const b of document.querySelectorAll('[data-cut]'))b.addEventListener('click',()=>{state.cut=Number(b.dataset.cut);$('#cut').value=state.cut;schedule();});
for(const key of ['clip','roof','plane'])$(`#${key}`).addEventListener('change',e=>{state[key]=e.target.checked;schedule();});
for(const [id,amount]of [['orbit-left',-.2],['orbit-right',.2]])$(`#${id}`).addEventListener('click',()=>{state.yaw+=amount;schedule();});
function zoom(amount){state.zoom=Math.max(.65,Math.min(1.45,state.zoom+amount));schedule();}
$('#zoom-in').addEventListener('click',()=>zoom(.1));$('#zoom-out').addEventListener('click',()=>zoom(-.1));
$('#reset').addEventListener('click',()=>{state.yaw=initial.yaw;state.pitch=initial.pitch;state.zoom=initial.zoom;schedule();});
let drag=null;const model=$('#model');
model.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};model.setPointerCapture(e.pointerId);});
model.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;state.yaw-=(e.clientX-drag.x)*.008;state.pitch=Math.max(.2,Math.min(1.1,state.pitch+(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY;schedule();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])model.addEventListener(event,()=>{drag=null;});
model.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();zoom(e.deltaY>0?-.05:.05);},{passive:false});
for(const id of ['help','about']){
  const dialog=$(`#${id}`);$(`#${id}-open`).addEventListener('click',()=>dialog.showModal());
  for(const b of dialog.querySelectorAll('[data-close]'))b.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();});
}
$('#export').addEventListener('click',()=>{
  // Export the latest geometry even if a slider update is awaiting its frame.
  if(frame){cancelAnimationFrame(frame);render();}
  const sheet=el('svg',{xmlns:'http://www.w3.org/2000/svg',viewBox:'0 0 1440 460',width:1440,height:460});
  sheet.append(el('rect',{width:1440,height:460,fill:'#111c27'}));
  sheet.append(el('text',{x:28,y:39,fill:'#e5edf1','font-family':'system-ui','font-size':20},'DRAWING-TO-MODEL LAB / PAVILION STUDY'));
  sheet.append(el('text',{x:28,y:65,fill:'#93a6bc','font-family':'system-ui','font-size':12},`Prakash Saud · Section A–A at Y = ${state.cut.toFixed(2)} m · Units: metres · Not to scale`));
  for(const [i,id]of ['plan','section','elevation'].entries()){const copy=$(`#${id}`).cloneNode(true);copy.setAttribute('x',String(i*480));copy.setAttribute('y','90');copy.setAttribute('width','480');copy.setAttribute('height','320');sheet.append(copy);}
  sheet.append(el('text',{x:28,y:440,fill:'#93a6bc','font-family':'system-ui','font-size':11},'Original demonstration geometry. Concept learning only; not a construction or compliance drawing.'));
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(sheet)],{type:'image/svg+xml;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=`pavilion-section-${state.cut.toFixed(2)}m.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('#announcement').textContent='Drawing sheet exported as SVG.';
});
new ResizeObserver(schedule).observe(model);
render();
