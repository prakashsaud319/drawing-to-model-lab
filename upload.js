import {createTracedModel,polygonArea} from './tracing.js';
import {el} from './drawings.js';
export function setupUpload(onBuild,onDemo){
  const panel=document.createElement('section');panel.className='upload-panel panel';panel.setAttribute('aria-labelledby','upload-heading');
  panel.innerHTML=`<div class="panel-head"><div><span class="eyebrow">BUILD FROM YOUR DRAWING</span><h2 id="upload-heading">Your plan. Your model.</h2></div><button id="toggle-upload" aria-expanded="false" aria-controls="upload-body">Upload drawings +</button></div>
  <div id="upload-body" hidden><p class="upload-explain">Upload a plan, set its scale, and trace the outside wall boundary. Add an elevation as a visual reference and enter its wall height. This builds single-storey, flat-roof massing; it does not automatically read dimensions, rooms, doors, windows, or roof shapes from an image.</p>
  <div class="upload-fields"><label>1 · Floor plan<input id="plan-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Elevation reference (optional)<input id="elevation-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Known distance (m)<input id="known-distance" type="number" min="0.01" max="100" step="any" value="10"></label><label>Wall height from elevation (m)<input id="wall-height" type="number" min="1" max="20" step="any" value="3.2"></label><label>Wall thickness (m)<input id="wall-thickness" type="number" min="0.05" max="1" step="any" value="0.24"></label></div>
  <p class="upload-hint">PNG, JPEG or WebP · up to 15 MB / 24 megapixels · files stay in your browser. Convert a PDF page to an image first.</p>
  <div class="trace-actions"><button id="calibrate" disabled>2 · Mark scale endpoints</button><button id="trace" disabled>3 · Trace outside corners</button><button id="undo-trace" disabled>Undo corner</button><button id="clear-trace" disabled>Clear outline</button><button id="build-trace" disabled>4 · Build traced model</button><button id="restore-demo">Restore demo</button></div>
  <p id="trace-status" role="status">Start by choosing a floor-plan image.</p><div class="trace-layout"><svg id="trace-canvas" role="img" aria-label="Plan tracing surface" tabindex="0"><title>Upload a plan to start tracing</title></svg><div id="elevation-reference" hidden><p>Elevation reference</p><img id="elevation-image" alt="Your uploaded elevation reference"><p>Read the wall height from this drawing and enter it above. The image is not automatically interpreted.</p></div></div><p class="upload-hint">Click outer corners in order. Each edge snaps horizontal or vertical. The final corner must align with the first. This version supports orthogonal footprints without holes. All generated drawings reflect only the traced boundary and entered height. Drafts reset on refresh.</p></div>`;
  document.getElementById('workspace').before(panel);
  const $=s=>panel.querySelector(s),svg=$('#trace-canvas');
  let image=null,imageUrl=null,elevationUrl=null,scale=null,scalePoints=[],points=[],mode='scale';
  const status=value=>{$('#trace-status').textContent=value;};
  function refresh(){
    svg.replaceChildren(el('title',{},'Trace the outside boundary of your plan'));
    if(!image)return;
    svg.setAttribute('viewBox',`0 0 ${image.width} ${image.height}`);svg.append(el('image',{href:imageUrl,width:image.width,height:image.height}));
    const unit=Math.max(image.width,image.height)/500;
    if(scalePoints.length){svg.append(el('polyline',{points:scalePoints.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#fd661c','stroke-width':3*unit}));for(const [x,y]of scalePoints)svg.append(el('circle',{cx:x,cy:y,r:5*unit,fill:'#fd661c'}));}
    if(points.length){svg.append(el('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#008d7b','stroke-width':3*unit}));for(const [i,[x,y]]of points.entries()){svg.append(el('circle',{cx:x,cy:y,r:5*unit,fill:'#008d7b'}),el('text',{x:x+7*unit,y:y-7*unit,fill:'#002d26','font-size':14*unit,'font-family':'Arial','paint-order':'stroke',stroke:'#fff','stroke-width':2*unit},String(i+1)));}}
    $('#build-trace').disabled=!(scale&&points.length>=4);$('#undo-trace').disabled=!points.length;$('#clear-trace').disabled=!points.length;
  }
  async function decodeFile(file){
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Choose a PNG, JPEG or WebP image.');
    if(file.size>15*1024*1024)throw new Error('Image must be 15 MB or smaller.');
    const url=URL.createObjectURL(file),img=new Image();img.src=url;
    try{await img.decode();if(img.naturalWidth*img.naturalHeight>24000000)throw new Error('Image must be 24 megapixels or smaller.');return {url,image:img};}catch(e){URL.revokeObjectURL(url);throw new Error(e.message||'Unable to read this image.');}
  }
  $('#toggle-upload').addEventListener('click',()=>{const body=$('#upload-body');body.hidden=!body.hidden;$('#toggle-upload').setAttribute('aria-expanded',String(!body.hidden));});
  $('#plan-file').addEventListener('change',async e=>{if(!e.target.files[0])return;try{const loaded=await decodeFile(e.target.files[0]);if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=loaded.url;image={width:loaded.image.naturalWidth,height:loaded.image.naturalHeight};points=[];scalePoints=[];scale=null;mode='scale';$('#calibrate').disabled=false;$('#trace').disabled=true;refresh();status('Click two endpoints of a known distance on the plan, then check the distance field.');}catch(e){status(e.message);}});
  $('#elevation-file').addEventListener('change',async e=>{if(!e.target.files[0])return;try{const loaded=await decodeFile(e.target.files[0]);if(elevationUrl)URL.revokeObjectURL(elevationUrl);elevationUrl=loaded.url;$('#elevation-image').src=elevationUrl;$('#elevation-reference').hidden=false;status('Elevation loaded as a reference. Enter its wall height, then continue tracing the plan.');}catch(e){status(e.message);}});
  function calibrate(){
    const distance=Number($('#known-distance').value),pixels=scalePoints.length===2?Math.hypot(scalePoints[1][0]-scalePoints[0][0],scalePoints[1][1]-scalePoints[0][1]):0;
    if(!Number.isFinite(distance)||distance<=0||distance>100||pixels<2){scale=null;$('#trace').disabled=true;status('Use a distance from 0.01 to 100 m and two distinct endpoints.');refresh();return;}
    scale=distance/pixels;$('#trace').disabled=false;status(`Scale set: ${distance.toFixed(2)} m across ${pixels.toFixed(0)} pixels. Choose “Trace outside corners”.`);refresh();
  }
  $('#known-distance').addEventListener('input',()=>{if(scalePoints.length===2)calibrate();});
  $('#calibrate').addEventListener('click',()=>{scale=null;scalePoints=[];mode='scale';$('#trace').disabled=true;refresh();status('Click two endpoints of the dimension you know. Existing corners remain, but their scale will change.');});
  $('#trace').addEventListener('click',()=>{mode='trace';status('Click outer corners in order. Edges snap horizontal/vertical. The last corner must align with the first; then choose Build traced model.');});
  svg.addEventListener('click',e=>{
    if(!image)return;const matrix=svg.getScreenCTM();if(!matrix)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(matrix.inverse());let point=[q.x,q.y];
    if(q.x<0||q.y<0||q.x>image.width||q.y>image.height)return;
    if(mode==='scale'){if(scalePoints.length===2)scalePoints=[];scalePoints.push(point);if(scalePoints.length===2)calibrate();else status('Now click the other endpoint of the known distance.');}
    else if(scale){if(points.length>=80){status('Maximum 80 corners.');return;}if(points.length){const a=points.at(-1);point=Math.abs(point[0]-a[0])>Math.abs(point[1]-a[1])?[point[0],a[1]]:[a[0],point[1]];}points.push(point);status(`${points.length} corners traced. Undo if a corner snaps to the wrong axis.`);}
    refresh();
  });
  $('#undo-trace').addEventListener('click',()=>{points.pop();refresh();status(`${points.length} corners remain.`);});
  $('#clear-trace').addEventListener('click',()=>{points=[];refresh();status('Outline cleared. Scale preserved.');});
  $('#build-trace').addEventListener('click',()=>{
    try{const data=createTracedModel(points,scale,Number($('#wall-height').value),Number($('#wall-thickness').value));onBuild(data);status(`Model built: ${data.model.width.toFixed(2)} × ${data.model.depth.toFixed(2)} m, ${polygonArea(data.footprint).toFixed(2)} m². Outer walls only; openings and interior layout have not been inferred.`);document.getElementById('workspace').scrollIntoView({behavior:'instant',block:'start'});}catch(e){status(e.message);}
  });
  $('#restore-demo').addEventListener('click',()=>{onDemo();status('Demonstration pavilion restored. Your trace remains available above.');});
}
