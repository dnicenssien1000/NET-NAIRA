'use server';
import {redirect} from 'next/navigation';
import {isMembership} from '../../lib/membership';
import {rememberChoice,clearChoice,onboardingStatus,recordChoice} from '../../lib/onboarding';
import {accessToken,currentUser} from '../../lib/supabase';
import {setPendingPlan} from '../../lib/pending-plan';
export async function chooseMembership(form:FormData){
 const plan=form.get('plan');if(!isMembership(plan))redirect('/onboarding');
 await rememberChoice(plan);await setPendingPlan(plan);
 const token=await accessToken(true),user=await currentUser(token);
 if(token&&user){
  const status=await onboardingStatus(token,user.id);
  if(status){
   if(!status.onboarding_completed_at)await recordChoice(token,plan);else await clearChoice();
   redirect(plan==='Starter'?'/workspace/overview':'/pay/'+plan);
  }
  redirect('/auth?mode=enrol');
 }
 redirect('/auth?mode=signup');
}
