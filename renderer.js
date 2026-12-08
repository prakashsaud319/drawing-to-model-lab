import {MODEL,SOLIDS,clipAt,project} from './model.js';
const cache=new WeakMap();
function init(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false});
  if(!gl)return null;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Unable to compile model renderer');return s;}
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 position; attribute vec4 color; varying vec4 tint; void main(){gl_Position=vec4(position,1.0);tint=color;}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec4 tint; void main(){gl_FragColor=tint;}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Unable to link model renderer');
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,size,offset]of [['position',3,0],['color',4,12]]){const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,28,offset);}
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  return {gl,buffer};
}
export function drawWebGL(canvas,state){
  let ctx=cache.get(canvas);if(ctx===undefined){ctx=init(canvas);cache.set(canvas,ctx);}
  if(!ctx){
    canvas.hidden=true;
    const note=document.getElementById('webgl-note');note.hidden=false;
    return;
  }
  const {gl,buffer}=ctx;
  const ratio=Math.min(devicePixelRatio||1,2),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const fit=Math.min(w/800,h/560);gl.viewport((w-800*fit)/2,(h-560*fit)/2,800*fit,560*fit);
  const extent=Math.max(MODEL.width,MODEL.depth,MODEL.height*2,6),scale=state.zoom*456/extent;
  function point(v,bias=0){const [x,y,d]=project(v,state.yaw,state.pitch);return [x*scale/400,-(y*scale+35)/280,-d/(extent*4)+bias];}
  function vertex(list,v,color,bias=0){list.push(...point(v,bias),...color);}
  const triangles=[],edges=[],grid=[],plane=[];
  const step=Math.max(1,Math.ceil(extent/20));
  for(let x=-2;x<=MODEL.width+2;x+=step){vertex(grid,[x,-2,-.19],[.17,.25,.3,.65]);vertex(grid,[x,MODEL.depth+2,-.19],[.17,.25,.3,.65]);}
  for(let y=-2;y<=MODEL.depth+2;y+=step){vertex(grid,[-2,y,-.19],[.17,.25,.3,.65]);vertex(grid,[MODEL.width+2,y,-.19],[.17,.25,.3,.65]);}
  let solids=state.clip?clipAt(state.cut):SOLIDS;if(!state.roof)solids=solids.filter(b=>b.kind!=='roof');
  const palette={wall:[[.87,.92,.94,1],[.56,.68,.76,1],[.70,.78,.83,1]],floor:[[.29,.4,.46,1],[.19,.3,.37,1],[.24,.35,.42,1]],roof:[[.45,.55,.61,1],[.27,.37,.45,1],[.38,.49,.56,1]]};
  for(const b of solids){
    const {x0:a,x1:c,y0:d,y1:e,z0:f,z1:g}=b;
    const faces=[[[a,d,g],[c,d,g],[c,e,g],[a,e,g]],[[a,d,f],[c,d,f],[c,d,g],[a,d,g]],[[c,d,f],[c,e,f],[c,e,g],[c,d,g]],[[c,e,f],[a,e,f],[a,e,g],[c,e,g]],[[a,e,f],[a,d,f],[a,d,g],[a,e,g]],[[a,d,f],[a,e,f],[c,e,f],[c,d,f]]];
    faces.forEach((v,i)=>{
      const cut=state.clip&&Math.abs(b.y1-state.cut)<1e-7&&i===3;
      const color=cut?[.38,.82,.74,1]:palette[b.kind][i===0?0:i%2?1:2];
      for(const index of [0,1,2,0,2,3])vertex(triangles,v[index],color);
      for(let j=0;j<4;j++){vertex(edges,v[j],[.15,.25,.30,.65],-.00015);vertex(edges,v[(j+1)%4],[.15,.25,.30,.65],-.00015);}
    });
  }
  function draw(data,mode){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(mode,0,data.length/7);}
  gl.depthMask(true);draw(grid,gl.LINES);draw(triangles,gl.TRIANGLES);draw(edges,gl.LINES);
  if(state.plane){
    const q=[[0,state.cut,-.2],[MODEL.width,state.cut,-.2],[MODEL.width,state.cut,MODEL.height+.6],[0,state.cut,MODEL.height+.6]];
    for(const i of [0,1,2,0,2,3])vertex(plane,q[i],[.36,.92,.83,.15],-.0002);
    gl.depthMask(false);draw(plane,gl.TRIANGLES);gl.depthMask(true);
    const border=[];for(let i=0;i<4;i++){vertex(border,q[i],[.36,.92,.83,.9],-.0004);vertex(border,q[(i+1)%4],[.36,.92,.83,.9],-.0004);}draw(border,gl.LINES);
  }
}
