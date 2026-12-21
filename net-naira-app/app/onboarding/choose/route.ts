import {NextRequest,NextResponse} from 'next/server';
import {sameOrigin} from '../../../lib/origin';
import {isMembership} from '../../../lib/membership';
import {accessToken,currentUser,rest} from '../../../lib/supabase';
import {onboardingStatus} from '../../../lib/onboarding';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
 const origin=process.env.APP_URL||req.nextUrl.origin;
 const go=(path:string)=>NextResponse.redirect(new URL(path,origin),303);
 if(!sameOrigin(req.headers.get('origin'),req.url))return go('/onboarding?error=session');
 try{
  const form=await req.formData(),plan=form.get('plan');
  if(!isMembership(plan))return go('/onboarding?error=selection');
  const token=await accessToken(true),user=await currentUser(token);
  if(token&&user){
   const status=await onboardingStatus(token,user.id);
   if(status){
    if(!status.onboarding_completed_at)await rest('rpc/select_membership',token,{p_plan:plan});
    const response=go(plan==='Starter'?'/workspace/overview':'/pay/'+plan);
    response.cookies.delete('nn_onboarding');response.cookies.delete('nn_plan');return response;
   }
  }
  const response=go(token&&user?'/auth?mode=enrol':'/auth?mode=signup');
  const options={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:86400};
  response.cookies.set('nn_onboarding',plan,options);
  if(plan==='Starter')response.cookies.delete('nn_plan');
  else response.cookies.set('nn_plan',plan,{...options,maxAge:3600});
  return response;
 }catch{
  console.error('Membership selection failed. Check Supabase migration 008 and server logs.');
  return go('/onboarding?error=setup');
 }
}
