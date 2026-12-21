import {mkdir,copyFile,cp,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const app=path.resolve(here,'..'),src=path.resolve(app,'../net-naira-prototype'),dest=path.join(app,'public/landing');
await mkdir(dest,{recursive:true});
for(const file of ['index.html','net-naija-updated.html','style.css','redesign.css','landing.css','landing.js','theme.css','theme.js'])await copyFile(path.join(src,file),path.join(dest,file));
await cp(path.join(src,'images'),path.join(dest,'images'),{recursive:true});
let js=await readFile(path.join(dest,'landing.js'),'utf8');
js=js.replace('function join(login){',`async function join(login){
    try{const r=await fetch('/api/runtime');const config=await r.json();if(config.live){location.href='/auth?mode='+(login?'login':'signup');return}}catch{}
  `);
js+=`\nfetch('/api/runtime').then(r=>r.json()).then(c=>{if(c.live)document.querySelectorAll('footer a').forEach(a=>{if(['Delete my data','Exit the pilot'].includes(a.textContent.trim()))a.setAttribute('href','/workspace/settings')})}).catch(()=>{});\n`;
js=js.replace(/let saved=\{\};try\{saved=JSON\.parse\(localStorage\.getItem\('netnaira-demo'\)\|\|'\{\}'\)\}catch\{\}\s*saved\.name=name;localStorage\.setItem\('netnaira-demo',JSON\.stringify\(saved\)\);/,
  "let saved={};try{saved=JSON.parse(localStorage.getItem('net-naira-workspace-v1')||'{}')}catch{};if(saved.name!==name||!Array.isArray(saved.responses))saved={name,created:new Date().toISOString(),responses:[],events:[],consent:true};localStorage.setItem('net-naira-workspace-v1',JSON.stringify(saved));");
js=js.replace("location.href='demo.html?view=overview'","location.href='/workspace/overview'").replace("location.href='demo.html?view=report'","location.href='/workspace/reports'").replaceAll("'netnaira-demo'","'net-naira-workspace-v1'");
await writeFile(path.join(dest,'landing.js'),js);
