import 'server-only';
import {cookies} from 'next/headers';
import {isMembership,type Membership} from './membership';
import {rest} from './supabase';
export async function onboardingChoice():Promise<Membership|null>{
 const value=(await cookies()).get('nn_onboarding')?.value;
 return isMembership(value)?value:null;
}
export async function rememberChoice(plan:Membership){
 (await cookies()).set('nn_onboarding',plan,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:86400});
}
export async function clearChoice(){(await cookies()).delete('nn_onboarding')}
export async function onboardingStatus(token:string,id:string):Promise<{onboarding_plan:Membership|null;onboarding_completed_at:string|null}|null>{
 const rows=await rest('profiles?select=onboarding_plan,onboarding_completed_at&id=eq.'+encodeURIComponent(id),token);
 return rows[0]||null;
}
export async function recordChoice(token:string,plan:Membership){
 await rest('rpc/select_membership',token,{p_plan:plan});
 await clearChoice();
}

export async function resumeChoice(token:string,id:string){
 const choice=await onboardingChoice();if(!choice)return;
 const status=await onboardingStatus(token,id);if(!status)return;
 if(status.onboarding_completed_at)await clearChoice();else await recordChoice(token,choice);
}
