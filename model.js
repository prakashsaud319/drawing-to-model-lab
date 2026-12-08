// Metres throughout. Original demonstration geometry, not a construction design.
export const MODEL = {width:12,depth:9,height:3.2,wall:.24,slab:.16,roof:.18,planHeight:1.2,custom:false};
export const FOOTPRINT = [[0,0],[12,0],[12,6],[4,6],[4,9],[0,9]];
export const ROOMS = [{name:'STUDIO',x:8,y:3,area:'44.0 m²'}, {name:'READING ROOM',x:2,y:3,area:'20.3 m²'}, {name:'QUIET NOOK',x:2,y:7.4,area:'9.6 m²'}];
export function box(x0,x1,y0,y1,z0,z1,kind='wall') {
  if (![x0,x1,y0,y1,z0,z1].every(Number.isFinite) || x1<=x0 || y1<=y0 || z1<=z0) throw new Error('Invalid solid bounds');
  return {x0,x1,y0,y1,z0,z1,kind};
}
// Splitting the wall around opening boundaries gives exact, testable solids.
export function wall(axis,start,end,position,openings=[]) {
  if (!['x','y'].includes(axis) || end<=start) throw new Error('Invalid wall');
  const H=MODEL.height,T=MODEL.wall;
  for(const o of openings) if(o.from<start||o.to>end||o.from>=o.to||o.bottom<0||o.top>H||o.bottom>=o.top)throw new Error('Opening outside wall');
  const cuts=[...new Set([start,end,...openings.flatMap(o=>[o.from,o.to])])].sort((a,b)=>a-b);
  const result=[];
  for(let i=0;i<cuts.length-1;i++){
    const a=cuts[i],b=cuts[i+1],mid=(a+b)/2;
    const holes=openings.filter(o=>mid>o.from&&mid<o.to).sort((a,b)=>a.bottom-b.bottom);
    let z=0;
    for(const o of holes){if(o.bottom<z)throw new Error('Overlapping openings');if(o.bottom>z)add(z,o.bottom);z=o.top;}
    if(z<H)add(z,H);
    function add(lo,hi){result.push(axis==='x'?box(a,b,position,position+T,lo,hi):box(position,position+T,a,b,lo,hi));}
  }
  return result;
}
export function buildModel(){
  const T=MODEL.wall,H=MODEL.height;
  const walls=[
    ...wall('x',0,12,0,[{from:1,to:3.3,bottom:.9,top:2.5},{from:5.2,to:6.6,bottom:0,top:2.45},{from:8,to:11,bottom:.9,top:2.5}]),
    ...wall('y',T,9-T,0,[{from:2,to:4.4,bottom:.9,top:2.5}]),
    ...wall('y',T,6-T,12-T,[{from:1.4,to:4.6,bottom:.9,top:2.5}]),
    ...wall('x',4,12,6-T,[{from:6,to:10,bottom:.9,top:2.5}]),
    ...wall('y',6-T,9-T,4-T),
    ...wall('x',0,4,9-T,[{from:1,to:3,bottom:.9,top:2.5}]),
    ...wall('y',T,6-T,4-T,[{from:2,to:3.2,bottom:0,top:2.45}])
  ];
  return [...walls,box(0,12,0,6,-MODEL.slab,0,'floor'),box(0,4,6,9,-MODEL.slab,0,'floor'),box(0,12,0,6,H,H+MODEL.roof,'roof'),box(0,4,6,9,H,H+MODEL.roof,'roof')];
}
export const SOLIDS=buildModel();
const DEMO={model:{...MODEL},footprint:FOOTPRINT.map(p=>[...p]),rooms:ROOMS.map(r=>({...r})),solids:SOLIDS.map(b=>({...b}))};
export function activateModel(data=DEMO){Object.assign(MODEL,data.model);FOOTPRINT.splice(0,FOOTPRINT.length,...data.footprint);ROOMS.splice(0,ROOMS.length,...(data.rooms||[]));SOLIDS.splice(0,SOLIDS.length,...data.solids);}
export function validateCut(value){if(!Number.isFinite(value)||value<0||value>MODEL.depth)throw new Error(`Cut must be between 0 and ${MODEL.depth} m`);return value;}
export function sectionAt(y,solids=SOLIDS){
  validateCut(y);
  // Half-open intervals avoid counting touching solids twice. At the outer end,
  // sample immediately inside the model so the final wall remains visible.
  const sample=y===MODEL.depth?y-1e-8:y;
  return solids.filter(b=>sample>=b.y0&&sample<b.y1).map(b=>({x:b.x0,z:b.z0,width:b.x1-b.x0,height:b.z1-b.z0,kind:b.kind}));
}
export function clipAt(y,solids=SOLIDS){validateCut(y);return solids.filter(b=>b.y0<y).map(b=>({...b,y1:Math.min(b.y1,y)}));}
export function planAt(z=MODEL.planHeight,solids=SOLIDS){return solids.filter(b=>b.kind==='wall'&&z>=b.z0&&z<b.z1);}
export function project([x,y,z],yaw,pitch){
  const dx=x-MODEL.width/2,dy=y-MODEL.depth/2;
  const u=dx*Math.cos(yaw)-dy*Math.sin(yaw);
  const depth=dx*Math.sin(yaw)+dy*Math.cos(yaw);
  return [u,-depth*Math.sin(pitch)-z*Math.cos(pitch),-depth*Math.cos(pitch)+z*Math.sin(pitch)];
}
export function volume(solids=SOLIDS){return solids.reduce((s,b)=>s+(b.x1-b.x0)*(b.y1-b.y0)*(b.z1-b.z0),0);}
