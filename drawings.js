import {MODEL,FOOTPRINT,ROOMS,SOLIDS,sectionAt,planAt} from './model.js';
const N='http://www.w3.org/2000/svg';
export function el(tag,attrs={},text){const n=document.createElementNS(N,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;}
function line(svg,x1,y1,x2,y2,attrs={}){svg.append(el('line',{x1,y1,x2,y2,...attrs}));}
function text(svg,x,y,value,attrs={}){svg.append(el('text',{x,y,'font-size':10,fill:'#93a6bc','font-family':'system-ui',...attrs},value));}
function setup(svg,label){svg.replaceChildren(el('title',{},label));svg.setAttribute('viewBox','0 0 480 320');}
function dim(svg,x1,y1,x2,y2,label){line(svg,x1,y1,x2,y2,{stroke:'#65788f','stroke-width':.7});for(const [x,y]of [[x1,y1],[x2,y2]])line(svg,x-3,y-4,x+3,y+4,{stroke:'#65788f'});text(svg,(x1+x2)/2,(y1+y2)/2-6,label,{'text-anchor':'middle','font-size':9});}
function hatch(svg,id){const defs=el('defs'),p=el('pattern',{id,width:6,height:6,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});p.append(el('rect',{width:6,height:6,fill:'#c5d0dc'}),el('line',{x1:0,y1:0,x2:0,y2:6,stroke:'#62758b','stroke-width':1}));defs.append(p);svg.append(defs);}
export function drawPlan(svg,state){
  setup(svg,`Floor plan at ${MODEL.planHeight.toFixed(2)} metres, section A–A at ${state.cut.toFixed(2)} metres`);
  const s=Math.min(336/MODEL.width,248/MODEL.depth),ox=(480-MODEL.width*s)/2,oy=28;const pt=([x,y])=>`${ox+x*s},${oy+y*s}`;
  svg.append(el('polygon',{points:FOOTPRINT.map(pt).join(' '),fill:'#142335',stroke:'#71859b','stroke-width':1.5}));
  for(const b of planAt())svg.append(el('rect',{x:ox+b.x0*s,y:oy+b.y0*s,width:(b.x1-b.x0)*s,height:(b.y1-b.y0)*s,fill:'#ced8e3'}));
  for(const r of ROOMS){text(svg,ox+r.x*s,oy+r.y*s,r.name,{'font-size':8,'text-anchor':'middle'});}
  const y=oy+state.cut*s;
  line(svg,ox-22,y,ox+MODEL.width*s+22,y,{stroke:'#5eead4','stroke-width':1.5,'stroke-dasharray':'7 4'});
  for(const x of [ox-24,ox+MODEL.width*s+24]){svg.append(el('circle',{cx:x,cy:y,r:10,fill:'#5eead4'}));text(svg,x,y+3,'A',{fill:'#09221f','font-size':10,'text-anchor':'middle','font-weight':700});}
  dim(svg,ox,oy+MODEL.depth*s+20,ox+MODEL.width*s,oy+MODEL.depth*s+20,`${MODEL.width.toFixed(2)} m`);
  if(!MODEL.custom)text(svg,ox+9*s,oy+7.8*s,'OPEN COURT',{'font-size':9,fill:'#50667e'});
  text(svg,ox,16,'FRONT / ENTRY',{'font-size':8,'letter-spacing':1.5});
}
export function drawSection(svg,state){
  setup(svg,`Section A–A, ${state.cut.toFixed(2)} metres from front`);hatch(svg,'section-hatch');
  const s=Math.min(360/MODEL.width,135/(MODEL.height+MODEL.roof)),ox=(480-MODEL.width*s)/2,base=238;
  line(svg,38,base+MODEL.slab*s,442,base+MODEL.slab*s,{stroke:'#61768d'});
  for(const b of sectionAt(state.cut))svg.append(el('rect',{x:ox+b.x*s,y:base-(b.z+b.height)*s,width:b.width*s,height:b.height*s,fill:'url(#section-hatch)',stroke:'#e0e8f1','stroke-width':1}));
  dim(svg,ox,270,ox+MODEL.width*s,270,`${MODEL.width.toFixed(2)} m overall`);
  line(svg,38,base-MODEL.height*s,442,base-MODEL.height*s,{stroke:'#355169','stroke-dasharray':'4 5'});
  text(svg,442,base-MODEL.height*s-7,`+${MODEL.height.toFixed(2)}`,{'text-anchor':'end','font-size':9});text(svg,442,base-7,'±0.00',{'text-anchor':'end','font-size':9});
  text(svg,60,56,`A–A / Y = ${state.cut.toFixed(2)} m`,{fill:'#5eead4','font-size':11,'letter-spacing':1});
  text(svg,60,78,MODEL.custom?'User-traced footprint · entered wall height':state.cut>6?'Rear wing · quiet nook':'Main wing · reading room & studio',{'font-size':10});
}
export function drawElevation(svg){
  setup(svg,'Front elevation of demonstration pavilion');
  const s=Math.min(360/MODEL.width,135/(MODEL.height+MODEL.roof)),ox=(480-MODEL.width*s)/2,base=234;
  if(MODEL.custom){
    for(const b of SOLIDS.filter(b=>b.kind!=='floor').sort((a,b)=>b.y0-a.y0))svg.append(el('rect',{x:ox+b.x0*s,y:base-b.z1*s,width:(b.x1-b.x0)*s,height:(b.z1-b.z0)*s,fill:b.kind==='roof'?'#8093a8':'#c0ccd9',stroke:'#71859b','stroke-width':.5}));
    dim(svg,ox,270,ox+MODEL.width*s,270,`${MODEL.width.toFixed(2)} m`);text(svg,60,65,'FRONT ELEVATION',{'font-size':11,fill:'#91a9c3'});text(svg,60,86,'Generated massing · openings not traced',{'font-size':10});return;
  }
  svg.append(el('rect',{x:ox,y:base-3.38*s,width:12*s,height:3.38*s,fill:'#20364b',stroke:'#71859b'}));
  // Front-face solids only: openings remain visibly unfilled.
  for(const b of SOLIDS.filter(b=>b.kind==='wall'&&b.y0===0))svg.append(el('rect',{x:ox+b.x0*s,y:base-b.z1*s,width:(b.x1-b.x0)*s,height:(b.z1-b.z0)*s,fill:'#c0ccd9',stroke:'#a3b4c5','stroke-width':.4}));
  svg.append(el('rect',{x:ox,y:base-3.38*s,width:12*s,height:.18*s,fill:'#8093a8'}));
  for(const [a,b]of [[1,3.3],[8,11]]){line(svg,ox+(a+b)/2*s,base-2.5*s,ox+(a+b)/2*s,base-.9*s,{stroke:'#648eb1'});}
  line(svg,36,base,444,base,{stroke:'#6a7e93'});dim(svg,ox,270,ox+12*s,270,'12.00 m');
  text(svg,60,65,'FRONT ELEVATION',{'font-size':11,'letter-spacing':1,fill:'#91a9c3'});
  text(svg,60,86,'Reference view · looking towards the entry',{'font-size':10});
}
