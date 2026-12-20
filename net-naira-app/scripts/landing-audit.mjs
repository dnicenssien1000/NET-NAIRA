import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=await mkdtemp(path.join(os.tmpdir(),'nn-landing-')),out=path.resolve('.data/audit');
await mkdir(out,{recursive:true});
const browser=spawn(process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9235','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try{
 let target;for(let i=0;i<80;i++){try{target=await(await fetch('http://127.0.0.1:9235/json/new?about:blank',{method:'PUT'})).json();break}catch{await sleep(500)}}
 if(!target)throw Error('Browser unavailable');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
 function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);reject(Error('Browser timeout: '+method))},20000);pending.set(n,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});ws.send(JSON.stringify({id:n,method,params}))})}
 async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
 async function shot(name){await sleep(800);const {data}=await send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(out,name+'.png'),Buffer.from(data,'base64'))}
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1366,height:850,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:3000/landing/net-naija-updated.html'});
 for(let i=0;i<100;i++){if(await ev('document.readyState==="complete" && !!document.querySelector("#accounts")'))break;await sleep(500)}
 await shot('editorial-home');
 console.log('Prices',await ev('document.querySelector("#accounts").innerText.match(/₦[0-9,]+/g)'));
 await ev('document.querySelector("[data-plan=Standard]").click()');await shot('editorial-membership');
 console.log('Dialog',await ev('document.querySelector("dialog").open'));
 await ev('document.querySelector(".close").click();document.querySelector("#faq").scrollIntoView()');await shot('editorial-faq');
 await send('Page.navigate',{url:'http://127.0.0.1:3000/workspace/overview'});
 for(let i=0;i<100;i++){if(await ev('!!document.querySelector(".account-feature")'))break;await sleep(500)}
 await shot('editorial-overview');
 console.log('Overview',await ev('document.querySelector("h1")?.textContent'));
 await ev('document.querySelector(".side-link[href*=rankings]").click()');
 for(let i=0;i<80;i++){if(await ev('!!document.querySelector(".ranking-block")'))break;await sleep(500)}
 await ev('document.querySelectorAll(".editorial-tabs button")[1].click()');
 console.log('Network ranking',await ev('document.querySelector(".ranking-block h2").textContent'));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:3000/landing/net-naija-updated.html'});
 for(let i=0;i<80;i++){if(await ev('document.readyState==="complete" && !!document.querySelector(".site-header")'))break;await sleep(500)}
 await shot('editorial-mobile');
 console.log('Mobile overflow',await ev('document.documentElement.scrollWidth>innerWidth'),'Errors',errors);
}finally{ws?.close();browser.kill();await sleep(700);try{await rm(profile,{recursive:true,force:true})}catch{}}

