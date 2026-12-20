// Remove the teal backdrop from the supplied illustration using the browser's image decoder.
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=await mkdtemp(path.join(os.tmpdir(),'nn-cutout-'));
const browser=spawn(process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9228','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try{
  let target;
  for(let i=0;i<80;i++){try{target=await (await fetch('http://127.0.0.1:9228/json/new?http://127.0.0.1:3000/landing/net-naija-updated.html',{method:'PUT'})).json();break}catch{await sleep(500)}}
  if(!target)throw Error('Edge is unavailable');
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}};
  function send(method,params){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))})}
  for(let i=0;i<40;i++){const r=await send('Runtime.evaluate',{expression:'location.origin',returnByValue:true});if(r.result.value==='http://127.0.0.1:3000')break;await sleep(250)}
  const expression=`(async()=>{
    const img=new Image();img.src='/landing/images/hero.webp';await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const image=ctx.getImageData(0,0,canvas.width,canvas.height),d=image.data;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      if(g>r*1.35 && b>r*1.15 && g>b*1.12 && b>g*.46 && g>35)d[i+3]=0;
    }
    ctx.putImageData(image,0,0);return canvas.toDataURL('image/png').split(',')[1];
  })()`;
  const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(result.exceptionDetails||!result.result.value)throw Error('Image processing failed');
  const bytes=Buffer.from(result.result.value,'base64');
  await writeFile('../net-naira-prototype/images/hero-cutout.png',bytes);
  console.log('Created transparent hero artwork.');
}finally{ws?.close();browser.kill();await sleep(700);try{await rm(profile,{recursive:true,force:true})}catch{}}
