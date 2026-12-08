import {box} from './model.js';
export function inside([x,y],points){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
export function polygonArea(points){return Math.abs(points.reduce((sum,a,i)=>{const b=points[(i+1)%points.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;}
export function createTracedModel(points,metresPerPixel,height,thickness){
  if(!Number.isFinite(metresPerPixel)||metresPerPixel<=0)throw new Error('Calibrate the drawing scale first.');
  if(!Number.isFinite(height)||height<1||height>20)throw new Error('Enter a wall height between 1 and 20 m.');
  if(!Number.isFinite(thickness)||thickness<.05||thickness>1)throw new Error('Wall thickness must be between 0.05 and 1 m.');
  if(points.length<4||points.length>80||points.some(p=>p.length!==2||!p.every(Number.isFinite)))throw new Error('Trace between 4 and 80 corners.');
  const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1]));
  const footprint=points.map(([x,y])=>[(x-minX)*metresPerPixel,(y-minY)*metresPerPixel]);
  const width=Math.max(...footprint.map(p=>p[0])),depth=Math.max(...footprint.map(p=>p[1]));
  if(width<.5||depth<.5||width>100||depth>100)throw new Error('Calibrated footprint must be between 0.5 and 100 m in each direction. Check the scale.');
  for(let i=0;i<footprint.length;i++){
    const a=footprint[i],b=footprint[(i+1)%footprint.length];
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<thickness*2)throw new Error('Edges must be at least twice the wall thickness. Undo short or repeated corners.');
    if(Math.abs(a[0]-b[0])>1e-7&&Math.abs(a[1]-b[1])>1e-7)throw new Error('The outline must have horizontal and vertical edges, including the closing edge.');
    for(let j=i+1;j<footprint.length;j++){
      if(j===i+1||(i===0&&j===footprint.length-1))continue;
      const c=footprint[j],d=footprint[(j+1)%footprint.length];
      const overlapX=Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))+1e-9;
      const overlapY=Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))+1e-9;
      if(overlapX&&overlapY)throw new Error('The outline crosses or touches itself. Undo and trace a simple boundary.');
    }
  }
  const solids=[],xs=[...new Set(footprint.map(p=>p[0]))].sort((a,b)=>a-b),ys=[...new Set(footprint.map(p=>p[1]))].sort((a,b)=>a-b);
  for(let x=0;x<xs.length-1;x++)for(let y=0;y<ys.length-1;y++)if(inside([(xs[x]+xs[x+1])/2,(ys[y]+ys[y+1])/2],footprint)){
    solids.push(box(xs[x],xs[x+1],ys[y],ys[y+1],-.16,0,'floor'),box(xs[x],xs[x+1],ys[y],ys[y+1],height,height+.18,'roof'));
  }
  for(let i=0;i<footprint.length;i++){
    const a=footprint[i],b=footprint[(i+1)%footprint.length],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    if(Math.abs(a[1]-b[1])<1e-7){const positive=inside([mx,my+1e-6],footprint);solids.push(box(Math.min(a[0],b[0]),Math.max(a[0],b[0]),my+(positive?0:-thickness),my+(positive?thickness:0),0,height));}
    else{const positive=inside([mx+1e-6,my],footprint);solids.push(box(mx+(positive?0:-thickness),mx+(positive?thickness:0),Math.min(a[1],b[1]),Math.max(a[1],b[1]),0,height));}
  }
  return {model:{width,depth,height,wall:thickness,slab:.16,roof:.18,planHeight:Math.min(1.2,height/2),custom:true},footprint,solids,rooms:[]};
}
