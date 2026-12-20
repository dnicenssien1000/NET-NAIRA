'use server';
import {redirect} from 'next/navigation';
import {authorised,clearAdminCookie,configured,passwordValid,setAdminCookie,updateAdmin} from '../../lib/admin';
import {accessToken,currentUser,live,supa} from '../../lib/supabase';
const attempts=new Map<string,{count:number;until:number}>();
export async function login(form:FormData){
  if(!configured())redirect('/admin?error=config');
  // A process-wide limit also covers attempts without a trusted client IP.
  const now=Date.now(),a=attempts.get('login')||{count:0,until:now+60000};
  if(now>a.until){a.count=0;a.until=now+60000}
  if(a.count>=10)redirect('/admin?error=rate');
  a.count++;attempts.set('login',a);
  if(!passwordValid(String(form.get('password')||'')))redirect('/admin?error=invalid');
  await setAdminCookie();await updateAdmin('Signed in','Administrator');attempts.delete('login');redirect('/admin');
}
export async function logout(){
  if(await authorised())await updateAdmin('Signed out','Administrator');
  await clearAdminCookie();redirect('/admin');
}
export async function toggleScenario(form:FormData){
  if(live()){
    const token=await accessToken(true),user=await currentUser(token),i=Number(form.get('index'));
    if(!token||user?.app_metadata?.role!=='admin')redirect('/auth?mode=login');
    if(Number.isInteger(i)&&i>=0&&i<4){
      const current=await supa('/rest/v1/scenarios?id=eq.'+i+'&select=active',{},token);
      const rows=await current.json();
      if(current.ok&&rows[0])await supa('/rest/v1/scenarios?id=eq.'+i,{method:'PATCH',body:JSON.stringify({active:!rows[0].active})},token);
    }
    redirect('/admin?tab=scenarios');
  }
  if(!await authorised())redirect('/admin');
  const i=Number(form.get('index'));
  if(Number.isInteger(i)&&i>=0&&i<4)await updateAdmin('Changed scenario availability',String(i+1),i);
  redirect('/admin?tab=scenarios');
}
