import {createDrawingSheet,serializeSheet,download,pngBlob,printSheet} from './export.js';
import {MODEL,activateModel} from './model.js';
import {setupUpload} from './upload.js';
import {drawPlan,drawSection,drawElevation} from './drawings.js';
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
  if(MODEL.custom){$('#insight-title').textContent='Your traced model';$('#insight-text').textContent='The section cuts through your traced outside walls. Height and thickness use your entered values; doors, windows and rooms are not inferred.';}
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
let sheet=null;
$('#export').addEventListener('click',()=>{
  // Export the latest geometry even if a slider update is awaiting its frame.
  if(frame){cancelAnimationFrame(frame);render();}
  sheet=createDrawingSheet(state.cut);
  $('#export-preview').replaceChildren(sheet.cloneNode(true));
  $('#export-status').textContent='Choose PNG for easy viewing, SVG for vector editing, or Print to save a PDF.';
  $('#download-fallback').hidden=true;$('#export-dialog').showModal();
});
$('#export-dialog').querySelector('[data-close]').addEventListener('click',()=>$('#export-dialog').close());
for(const format of ['png','svg','print'])$(`#export-${format}`).addEventListener('click',async e=>{
  if(!sheet)return;const button=e.currentTarget;button.disabled=true;
  try{
    if(format==='print'){printSheet(sheet);$('#export-status').textContent='Print window opened. Choose Save as PDF in the print dialog.';}
    else{const blob=format==='png'?await pngBlob(sheet):new Blob([serializeSheet(sheet)],{type:'image/svg+xml;charset=utf-8'});download(blob,`drawing-sheet-${state.cut.toFixed(2)}m.${format}`);$('#export-status').textContent='Download prepared. If it did not start, use the download link below.';}
  }catch(error){$('#export-status').textContent=error.message;}finally{button.disabled=false;}
});
new ResizeObserver(schedule).observe(model);
function switchModel(data){
  activateModel(data);state.cut=MODEL.depth/2;state.yaw=initial.yaw;state.pitch=initial.pitch;state.zoom=1;state.clip=false;
  $('#clip').checked=false;$('#cut').max=String(MODEL.depth);$('#cut').value=String(state.cut);
  $('.range-labels').lastElementChild.textContent=`REAR · ${MODEL.depth.toFixed(2)} m`;
  $('.presets').hidden=MODEL.custom;
  $('.drawing-grid article .drawing-title span').textContent=`+${MODEL.planHeight.toFixed(2)} m`;
  $('.control-panel>p').textContent=MODEL.custom?'Slide the plane through your traced footprint. The model and drawings stay connected.':'Slide the plane from the entrance to the rear wing. The model and drawings stay connected.';
  $('.intro-note .index').textContent=MODEL.custom?'YOUR TRACED MODEL':'01 / PAVILION STUDY';
  $('.intro-note p').textContent=MODEL.custom?`${MODEL.width.toFixed(2)} × ${MODEL.depth.toFixed(2)} m · ${MODEL.height.toFixed(2)} m wall height · traced massing`:'An original L-shaped learning pavilion. 12 × 9 m · single storey · 84 m² footprint';
  schedule();
}
setupUpload(switchModel,()=>switchModel());
render();
