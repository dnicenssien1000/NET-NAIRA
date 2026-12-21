import 'server-only';
import {cookies} from 'next/headers';
type AuthResult={access_token:string;refresh_token:string;expires_in:number;user?:{id:string;user_metadata?:Record<string,unknown>;app_metadata?:Record<string,unknown>}};
export const live=()=>Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY);
const base=()=>process.env.SUPABASE_URL!.replace(/\/$/,'');
export async function supa(path:string,options:RequestInit={},token?:string){
  if(!live())throw new Error('Supabase is not configured');
  return fetch(base()+path,{...options,cache:'no-store',headers:{apikey:process.env.SUPABASE_ANON_KEY!,...(token?{Authorization:'Bearer '+token}:{}), 'Content-Type':'application/json',...options.headers}});
}
export async function authCall(path:string,body:unknown,token?:string){
  const r=await supa('/auth/v1/'+path,{method:'POST',body:JSON.stringify(body)},token);
  const data=await r.json();if(!r.ok)throw new Error('Authentication failed');return data as AuthResult;
}
export async function storeTokens(data:AuthResult){
  const c=await cookies(),opts={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
  c.set('nn_access',data.access_token,{...opts,maxAge:data.expires_in||3600});
  c.set('nn_refresh',data.refresh_token,{...opts,maxAge:60*60*24*30});
}
export async function clearTokens(){const c=await cookies();c.delete('nn_access');c.delete('nn_refresh')}
export async function accessToken(refresh=false):Promise<string|undefined>{
  const c=await cookies(),access=c.get('nn_access')?.value;
  if(access)return access;
  if(!refresh)return undefined;
  const token=c.get('nn_refresh')?.value;if(!token)return undefined;
  try{const data=await authCall('token?grant_type=refresh_token',{refresh_token:token});await storeTokens(data);return data.access_token}catch{await clearTokens();return undefined}
}
export async function currentUser(token?:string){
  if(!token)return null;const r=await supa('/auth/v1/user',{},token);return r.ok?await r.json() as {id:string;user_metadata?:Record<string,unknown>;app_metadata?:Record<string,unknown>}:null;
}
export class DatabaseError extends Error { constructor(public status:number,public code:string){super('Database request failed')} }
export async function rest(path:string,token:string,body?:unknown){
  const r=await supa('/rest/v1/'+path,body===undefined?{}:{method:'POST',body:JSON.stringify(body)},token);
  if(!r.ok){let code='';try{const detail=await r.json();if(typeof detail.code==='string')code=detail.code}catch{};throw new DatabaseError(r.status,code)}
  const text=await r.text();return text?JSON.parse(text):null;
}
export async function enrol(token:string,name:string){
  const result=await rest('rpc/enrol_simulation',token,{p_name:name,p_consent:true,p_version:'pilot-v1'});
  const jar=await cookies(),user=await currentUser(token);
  const meta=user?.user_metadata||{};
  const amb=jar.get('nn_amb')?.value||meta.ambassador_code;
  const code=jar.get('nn_invite')?.value||meta.referral_code;
  // Attribution is checked by the database after email confirmation and profile creation.
  if(typeof amb==='string'&&/^NET-AMB-[A-F0-9]{32}$/.test(amb)){
    try{await rest('rpc/claim_ambassador',token,{p_code:amb});jar.delete('nn_amb')}catch{console.error('Ambassador attribution unavailable.')}
  }else if(typeof code==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)){
    try{await rest('rpc/claim_network_referral',token,{p_code:code});jar.delete('nn_invite')}catch{console.error('Referral attribution unavailable.')}
  }
  return result;
}
