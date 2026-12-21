'use server';
import {redirect} from 'next/navigation';
import {onboardingChoice,recordChoice,resumeChoice} from '../../lib/onboarding';
import {setPendingPlan} from '../../lib/pending-plan';
import {cookies} from 'next/headers';
import {accessToken,authCall,clearTokens,DatabaseError,enrol,live,rest,storeTokens,supa} from '../../lib/supabase';
export async function authenticate(form:FormData){
  if(!live())redirect('/');
  const mode=String(form.get('mode')),email=String(form.get('email')||'').trim(),password=String(form.get('password')||''),name=String(form.get('name')||'').trim();
  if(mode==='signup'&&(!name||name.length>60||form.get('consent')!=='on'||form.get('age')!=='on'))redirect('/auth?mode=signup&error=consent');
  if((mode==='signup'||mode==='login')&&(!email.includes('@')||password.length<8))redirect('/auth?mode='+mode+'&error=invalid');
  const choice=await onboardingChoice();
  if((mode==='signup'||mode==='enrol')&&!choice)redirect('/onboarding');
  const plan=choice||'Starter';
  if(mode==='signup'||mode==='enrol')await setPendingPlan(plan);
  const jar=await cookies(),referral=jar.get('nn_invite')?.value,ambassador=jar.get('nn_amb')?.value;
  let destination='/workspace/overview';
  try{
    if(mode==='signup'){
      const data=await authCall('signup',{email,password,data:{display_name:name,pilot_consent:true,policy_version:'pilot-v1',learning_path:'Starter',requested_plan:plan,onboarding_selected:true,referral_code:referral,ambassador_code:ambassador}});
      if(data.access_token){await storeTokens(data);await enrol(data.access_token,name);await recordChoice(data.access_token,plan)}else destination='/auth?mode=check';
    }else if(mode==='login'){
      const data=await authCall('token?grant_type=password',{email,password});await storeTokens(data);
      const profiles=data.user?.id?await rest('profiles?select=id&id=eq.'+data.user.id,data.access_token):[];
      if(!profiles.length)destination='/auth?mode=enrol';
      else if(data.user?.id)await resumeChoice(data.access_token,data.user.id);
    }else if(mode==='enrol'){
      const token=await accessToken(true);if(!token)destination='/auth?mode=login';
      else if(!name||form.get('consent')!=='on'||form.get('age')!=='on')destination='/auth?mode=enrol&error=consent';
      else {
        await enrol(token,name);await recordChoice(token,plan);
      }
    }else if(mode==='recover'){
      const callback=new URL('/auth/confirm',process.env.APP_URL||'http://localhost:3000'); const r=await supa('/auth/v1/recover?redirect_to='+encodeURIComponent(callback.toString()),{method:'POST',body:JSON.stringify({email})});if(!r.ok)throw new Error();
      destination='/auth?mode=recovered';
    }else if(mode==='reset'){
      const token=await accessToken(true);if(!token||password.length<8)throw new Error();
      const r=await supa('/auth/v1/user',{method:'PUT',body:JSON.stringify({password})},token);if(!r.ok)throw new Error();
    }else throw new Error();
  }catch(error){
    let reason='failed';
    if(mode==='enrol'&&error instanceof DatabaseError){
      if(['PGRST202','42P01','42883'].includes(error.code))reason='setup_database';
      else if(error.status===401||['PGRST301','PGRST303'].includes(error.code))reason='session_expired';
      else if(error.code==='42501'||error.status===403)reason='setup_permissions';
      console.error('Enrolment database error',error.status,error.code);
    }
    destination='/auth?mode='+encodeURIComponent(mode)+'&error='+reason
  }
  redirect(destination);
}
export async function signOut(){
  const token=await accessToken();
  if(token){try{await supa('/auth/v1/logout?scope=local',{method:'POST'},token)}catch{}}
  await clearTokens();redirect('/auth?mode=login');
}
export async function deleteAccount(form:FormData){
  const token=await accessToken(true);
  if(!token||form.get('confirmation')!=='DELETE')redirect('/workspace/settings?delete=error');
  let failed=false;
  try{await rest('rpc/delete_my_simulation',token,{p_confirmation:'DELETE'})}catch{failed=true}
  if(failed)redirect('/workspace/settings?delete=error');
  await clearTokens();redirect('/');
}
