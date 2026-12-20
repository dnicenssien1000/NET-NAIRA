import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=path.resolve('.data/audit'),profile=await mkdtemp(path.join(os.tmpdir(),'nn-audit-'));
await mkdir(out,{recursive:true});
const edge=process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser=spawn(edge,['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9227','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try{
  let target;
  for(let i=0;i<80;i++){try{target=await (await fetch('http://127.0.0.1:9227/json/new?about:blank',{method:'PUT'})).json();break}catch{await sleep(500)}}
  if(!target)throw Error('Edge debugging endpoint unavailable');
  ws=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const pending=new Map(),exceptions=[];
  ws.onmessage=e=>{const msg=JSON.parse(e.data);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);if(msg.error)p?.reject(msg.error);else p?.resolve(msg.result)}else if(msg.method==='Runtime.exceptionThrown'){const d=msg.params.exceptionDetails;exceptions.push({text:d.text,description:d.exception?.description,url:d.url})}};
  function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))})}
  async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
  async function waitFor(expression){for(let i=0;i<180;i++){try{if(await evaluate(expression))return}catch{}await sleep(500)}throw Error('Timed out: '+expression)}
  async function navigate(route){await send('Page.navigate',{url:'http://127.0.0.1:3000'+route});await waitFor('document.readyState==="complete" && location.pathname==='+JSON.stringify(route.split('?')[0])+' && !!document.body.innerText.trim()');await sleep(700)}
  async function shot(name){if(process.env.AUDIT_QUICK&&!['mobile-overview','mobile-scenarios','desktop-overview','desktop-activity-drawer','desktop-admin-authenticated'].includes(name))return;const {data}=await send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(out,name+'.png'),Buffer.from(data,'base64'))}
  await send('Page.enable');await send('Runtime.enable');
  const routes=['/landing/net-naija-updated.html','/workspace/overview','/workspace/account','/workspace/activity','/workspace/scenarios','/workspace/referrals','/workspace/learn','/workspace/reports','/workspace/settings','/workspace/help','/admin'];
  const findings=[];
  for(const [width,height,label] of [[1440,900,'desktop'],[390,844,'mobile']]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    for(const route of routes){
      await navigate(route);
      if(route.startsWith('/workspace'))await waitFor('!!document.querySelector(".app-shell")');
      const info=await evaluate('({title:document.title,heading:document.querySelector("h1,h2")?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,width:document.documentElement.scrollWidth})');
      findings.push({label,route,...info});
      await shot(label+'-'+route.split('/').filter(Boolean).pop().replace('.html',''));
    }
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await navigate('/landing/net-naija-updated.html');
  await evaluate('document.querySelector(".hero a.btn").click()');await waitFor('!!document.querySelector("dialog[open]")');
  await evaluate('document.querySelector(".close-dialog").click()');await waitFor('!document.querySelector("dialog[open]")');
  await evaluate('document.querySelector(".hero a.btn").click()');await waitFor('!!document.querySelector("dialog[open]")');
  await evaluate('document.querySelector("#local-join input[type=text]").value="Audit participant";document.querySelector("#local-join input[type=checkbox]").click();document.querySelector("#local-join").requestSubmit()');
  await waitFor('location.pathname==="/workspace/overview" && !!document.querySelector(".app-shell")');
  await navigate('/workspace/scenarios');await waitFor('!!document.querySelector(".options")');
  await evaluate('document.querySelector(".options input").click();document.querySelector(".scenario-body .primary-button").click()');
  await navigate('/workspace/activity');await waitFor('!!document.querySelector(".data-table")');
  await evaluate('document.querySelector(".row-open").click()');await waitFor('!!document.querySelector(".detail-drawer")');
  await shot('desktop-activity-drawer');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await waitFor('!document.querySelector(".detail-drawer")');
  await evaluate('document.querySelector(".search-field input").focus()');
  await send('Input.insertText',{text:'no matching record'});await waitFor('!!document.querySelector(".empty-state")');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await evaluate('document.querySelector(".menu-toggle").click()');await waitFor('!!document.querySelector(".app-sidebar.is-open")');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await waitFor('!document.querySelector(".app-sidebar.is-open")');
  const auditPassword=process.env.AUDIT_ADMIN_PASSWORD||process.env.ADMIN_PASSWORD;
  if(auditPassword){
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    await navigate('/admin');await waitFor('!!document.querySelector("input[name=password]")');
    await evaluate('document.querySelector("input[name=password]").value='+JSON.stringify(auditPassword)+';document.querySelector("input[name=password]").form.requestSubmit()');
    await waitFor('!!document.querySelector(".admin-sidebar")');
    await shot('desktop-admin-authenticated');
    const exported=await evaluate('fetch("/api/admin/export").then(async r=>({status:r.status,csv:await r.text()}))');
    if(exported.status!==200||!exported.csv.includes('Fictional points'))throw Error('Admin export failed');
    await evaluate('document.querySelector(".admin-sidebar a[href*=scenarios]").click()');
    await waitFor('document.body.innerText.includes("Scenario availability")');
    await evaluate('document.querySelector(".report-list form button").click()');
    await waitFor('document.querySelector(".report-list").innerText.includes("Disabled")');
    await evaluate('document.querySelector(".report-list form button").click()');
    await waitFor('document.querySelector(".report-list").innerText.includes("Enabled")');
    await evaluate('document.querySelector(".admin-sidebar a[href*=audit]").click()');
    await waitFor('document.body.innerText.includes("Administrator audit log")');
    await evaluate('document.querySelector(".admin-sidebar form button").click()');
    await waitFor('!!document.querySelector("input[name=password]")');
    if(await evaluate('fetch("/api/admin/export").then(r=>r.status)')!==401)throw Error('Unauthorised export was not blocked');
  }
  await writeFile(path.join(out,'report.json'),JSON.stringify({findings,exceptions},null,2));
  console.log(JSON.stringify({pages:findings.length,overflow:findings.filter(x=>x.overflow),exceptions,output:out},null,2));
}finally{ws?.close();browser.kill();await sleep(700);try{await rm(profile,{recursive:true,force:true})}catch{}}
