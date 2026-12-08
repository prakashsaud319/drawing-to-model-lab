import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTracedModel,polygonArea} from './tracing.js';
import {activateModel,MODEL,sectionAt,project} from './model.js';
const rect=[[0,0],[100,0],[100,80],[0,80]];
test('calibration makes a 10 × 8 metre model with entered height',()=>{
  const data=createTracedModel(rect,.1,4,.2);
  assert.equal(data.model.width,10);assert.equal(data.model.depth,8);assert.equal(data.model.height,4);
  assert.equal(polygonArea(data.footprint),80);assert.equal(data.solids.filter(b=>b.kind==='wall').length,4);
});
test('concave footprint slab preserves its exact area and courtyard notch',()=>{
  const points=[[0,0],[120,0],[120,60],[40,60],[40,90],[0,90]],data=createTracedModel(points,.1,3.2,.24);
  const area=data.solids.filter(b=>b.kind==='floor').reduce((s,b)=>s+(b.x1-b.x0)*(b.y1-b.y0),0);
  assert.equal(area,84);assert.equal(polygonArea(data.footprint),84);
  assert.ok(data.solids.filter(b=>b.kind==='floor').every(b=>b.y0<6||b.x1<=4));
});
test('reversing outline direction does not move walls outside bounds',()=>{
  for(const points of [rect,[...rect].reverse()]){
    const data=createTracedModel(points,.1,3,.2);
    assert.ok(data.solids.every(b=>b.x0>=0&&b.y0>=0&&b.x1<=10&&b.y1<=8));
  }
});
test('rejects bad scales, heights, thickness, diagonal closure and self crossing',()=>{
  for(const args of [[rect,0,3,.2],[rect,NaN,3,.2],[rect,.1,0,.2],[rect,.1,3,-1],[[[0,0],[100,0],[100,80],[20,80]],.1,3,.2],[[[0,0],[100,0],[100,60],[40,60],[40,-20],[0,-20]],.1,3,.2]])assert.throws(()=>createTracedModel(...args));
});
test('switching models updates cuts and camera centre, then restores demo',()=>{
  try{activateModel(createTracedModel(rect,.1,4,.2));assert.equal(MODEL.depth,8);assert.ok(sectionAt(8).length);assert.throws(()=>sectionAt(9));assert.deepEqual(project([5,4,0],0,.5),[0,-0,0]);}
  finally{activateModel();}
  assert.equal(MODEL.width,12);assert.equal(MODEL.custom,false);
});
