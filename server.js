import http from 'node:http';
import {readFile} from 'node:fs/promises';
const files={'/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/model.js':'model.js','/drawings.js':'drawings.js','/renderer.js':'renderer.js','/export.js':'export.js','/upload.js':'upload.js','/tracing.js':'tracing.js','/builder.html':'builder.html','/builder.css':'builder.css','/builder.js':'builder.js','/builder-core.js':'builder-core.js'};
const types={html:'text/html',js:'text/javascript',css:'text/css'};
const port=Number(process.env.PORT||8021);
http.createServer(async(req,res)=>{
  const file=files[new URL(req.url,'http://localhost').pathname];
  if(!file){res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');return;}
  try{const body=await readFile(new URL(file,import.meta.url));res.writeHead(200,{'Content-Type':`${types[file.split('.').pop()]}; charset=utf-8`,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(body);}catch{res.writeHead(500);res.end('Unable to load application');}
}).listen(port,'127.0.0.1',()=>console.log(`Drawing-to-Model Lab → http://127.0.0.1:${port}`));
