import {el} from './drawings.js';
import {MODEL} from './model.js';
export function createDrawingSheet(cut){
  const sheet=el('svg',{viewBox:'0 0 1440 500',width:1440,height:500,role:'img','aria-label':'Architectural drawing sheet'});
  sheet.append(el('rect',{width:1440,height:500,fill:'#fff'}));
  const label=(x,y,size,value)=>el('text',{x,y,fill:'#243747','font-family':'Arial, sans-serif','font-size':size},value);
  sheet.append(label(28,38,20,'DRAWING-TO-MODEL LAB / '+(MODEL.custom?'TRACED PLAN':'PAVILION STUDY')));
  sheet.append(label(28,63,12,`Prakash Saud · Section A–A at Y = ${cut.toFixed(2)} m · Units: metres · Not to scale`));
  const colors={'#142335':'#f5f7f9','#93a6bc':'#43566a','#50667e':'#607182','#5eead4':'#087e70','#09221f':'#fff','#e0e8f1':'#263b4d','#355169':'#aebbc5','#20364b':'#c7e0ee','#91a9c3':'#43566a'};
  for(const [i,id]of ['plan','section','elevation'].entries()){
    const copy=document.getElementById(id).cloneNode(true);copy.setAttribute('x',i*480);copy.setAttribute('y',115);copy.setAttribute('width',480);copy.setAttribute('height',320);
    for(const n of copy.querySelectorAll('*'))for(const attr of ['fill','stroke']){const value=n.getAttribute(attr);if(colors[value])n.setAttribute(attr,colors[value]);}
    sheet.append(label(28+i*480,101,14,['FLOOR PLAN','SECTION A–A','FRONT ELEVATION'][i]),copy);
  }
  sheet.append(label(28,461,11,MODEL.custom?'Model from user-traced outer walls and entered height. Openings and interior walls are not inferred.':'Original demonstration geometry. Concept study only; not a construction or compliance drawing.'));
  sheet.append(label(28,481,11,'Check all dimensions against the original drawings before further use.'));
  return sheet;
}
export function serializeSheet(sheet){return new XMLSerializer().serializeToString(sheet);}
const urls=new Set();
export function download(blob,name){
  const url=URL.createObjectURL(blob);urls.add(url);
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  // Keep a visible fallback link if a browser blocks programmatic downloads.
  const link=document.getElementById('download-fallback');link.href=url;link.download=name;link.hidden=false;link.textContent=`Download ${name}`;
  setTimeout(()=>{if(link.href!==url){URL.revokeObjectURL(url);urls.delete(url);}},120000);
}
export async function pngBlob(sheet){
  const svgUrl=URL.createObjectURL(new Blob([serializeSheet(sheet)],{type:'image/svg+xml;charset=utf-8'}));
  try{
    const image=new Image();image.src=svgUrl;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=2880;canvas.height=1000;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is unavailable in this browser.');
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Unable to generate PNG.')),'image/png'));
  }finally{URL.revokeObjectURL(svgUrl);}
}
export function printSheet(sheet){
  const popup=window.open('','_blank');
  if(!popup)throw new Error('Allow the print window in your browser, or download PNG/SVG instead.');
  popup.document.open();popup.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Drawing sheet</title><style>@page{size:A3 landscape;margin:12mm}body{margin:0;background:white}svg{width:100%;height:auto}button{margin:15px;padding:12px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">Print / Save as PDF</button>'+serializeSheet(sheet)+'</body></html>');popup.document.close();
}
window.addEventListener('pagehide',()=>{for(const url of urls)URL.revokeObjectURL(url);});
