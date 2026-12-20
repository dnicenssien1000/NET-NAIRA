import 'server-only';
import {cookies} from 'next/headers';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const cookie='nn_admin';
const secret=()=>process.env.ADMIN_SESSION_SECRET||'';
export const configured=()=>secret().length>=32&&(process.env.ADMIN_PASSWORD||'').length>=12;
function signature(value:string){return createHmac('sha256',secret()).update(value).digest('hex')}
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export function passwordValid(value:string){return configured()&&equal(value,process.env.ADMIN_PASSWORD||'')}
export async function authorised(){
  if(!configured())return false;
  const token=(await cookies()).get(cookie)?.value;if(!token)return false;
  const [expires,sig,...rest]=token.split('.');if(rest.length||!expires||!sig||!/^\d+$/.test(expires))return false;
  return Number(expires)>Date.now()&&equal(sig,signature(expires));
}
export async function setAdminCookie(){
  const expires=String(Date.now()+8*60*60*1000);
  (await cookies()).set(cookie,expires+'.'+signature(expires),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:8*60*60});
}
export async function clearAdminCookie(){(await cookies()).delete(cookie)}
type AdminState={enabled:boolean[];audit:{date:string;action:string;target:string}[]};
const dir=path.join(process.cwd(),'.data'),file=path.join(dir,'admin.json');
export async function readAdmin():Promise<AdminState>{
  try{return JSON.parse(await readFile(file,'utf8')) as AdminState}catch{return {enabled:[true,true,true,true],audit:[]}}
}
let queue=Promise.resolve();
export function updateAdmin(action:string,target:string,toggle?:number){
  const task=queue.then(async()=>{const state=await readAdmin();if(toggle!==undefined&&toggle>=0&&toggle<4)state.enabled[toggle]=!state.enabled[toggle];
    state.audit.unshift({date:new Date().toISOString(),action,target});state.audit=state.audit.slice(0,500);
    await mkdir(dir,{recursive:true});await writeFile(file,JSON.stringify(state,null,2),'utf8');
  });queue=task.catch(()=>{});return task;
}
