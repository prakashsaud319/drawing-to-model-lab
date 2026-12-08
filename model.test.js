import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MODEL,SOLIDS,FOOTPRINT,wall,box,sectionAt,clipAt,planAt,project,volume,validateCut} from './model.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
test('L-shaped footprint has 84 square metres of area',()=>{
  const area=Math.abs(FOOTPRINT.reduce((s,[x,y],i)=>{const [xx,yy]=FOOTPRINT[(i+1)%FOOTPRINT.length];return s+x*yy-xx*y;},0))/2;
  assert.equal(area,84);
});
test('wall opening subtracts its exact volume',()=>{
  const blocks=wall('x',0,5,0,[{from:1,to:2,bottom:0,top:2}]);
  close(volume(blocks),5*MODEL.wall*MODEL.height-1*MODEL.wall*2);
});
test('section through internal doorway has lintel and no solid at eye height',()=>{
  const r=sectionAt(2.6).filter(b=>b.kind==='wall'&&Math.abs(b.x-3.76)<1e-8);
  assert.equal(r.length,1);close(r[0].z,2.45);close(r[0].height,.75);
});
test('section outside doorway has a full-height partition',()=>{
  const r=sectionAt(1.8).filter(b=>b.kind==='wall'&&Math.abs(b.x-3.76)<1e-8);
  assert.equal(r.length,1);assert.equal(r[0].z,0);assert.equal(r[0].height,3.2);
});
test('rear-wing section ends at four metres',()=>{
  const r=sectionAt(7.5);assert.ok(r.length>0);
  assert.ok(r.every(b=>b.x+b.width<=4));
});
test('roof and slab stay in sections regardless of display toggles',()=>{
  const r=sectionAt(3);assert.ok(r.some(b=>b.kind==='roof'));assert.ok(r.some(b=>b.kind==='floor'));
});
test('front door is empty at plan cut and has a lintel above',()=>{
  assert.ok(!planAt().some(b=>b.y0===0&&b.x0<=5.9&&b.x1>5.9));
  assert.ok(planAt(2.6).some(b=>b.y0===0&&b.x0<=5.9&&b.x1>5.9));
});
test('cut boundaries are valid and include rear wall at final position',()=>{
  assert.ok(sectionAt(0).length>0);assert.ok(sectionAt(9).some(b=>b.kind==='wall'));
  for(const x of [-.1,9.1,NaN,Infinity])assert.throws(()=>validateCut(x));
});
test('clip bounds and volumes are monotonic throughout slider travel',()=>{
  let previous=0;
  for(let i=0;i<=90;i++){
    const y=i/10,solids=clipAt(y),v=volume(solids);
    assert.ok(solids.every(b=>b.y1<=y&&b.y1>b.y0));assert.ok(v>=previous-1e-8);previous=v;
  }
  close(previous,volume());assert.equal(clipAt(0).length,0);
});
test('section area integrates to solid volume away from boundaries',()=>{
  const step=.01;let sum=0;
  for(let i=0;i<900;i++)sum+=sectionAt((i+.5)*step).reduce((s,b)=>s+b.width*b.height,0)*step;
  close(sum,volume());
});
test('projection preserves distances in three-dimensional camera coordinates',()=>{
  for(const yaw of [-2,-.65,0,1.5])for(const pitch of [.2,.58,1.1]){
    const a=project([1,2,3],yaw,pitch),b=project([4,6,7],yaw,pitch);
    close(Math.hypot(...a.map((v,i)=>v-b[i])),Math.sqrt(41));
  }
});
test('invalid solids and overlapping openings are rejected',()=>{
  assert.throws(()=>box(2,1,0,1,0,1));
  assert.throws(()=>wall('z',0,5,0));
  assert.throws(()=>wall('x',0,5,0,[{from:1,to:6,bottom:0,top:2}]));
  assert.throws(()=>wall('x',0,5,0,[{from:1,to:3,bottom:0,top:2},{from:2,to:4,bottom:1,top:3}]));
  assert.ok(SOLIDS.every(b=>b.x0>=0&&b.x1<=12&&b.y0>=0&&b.y1<=9));
});
