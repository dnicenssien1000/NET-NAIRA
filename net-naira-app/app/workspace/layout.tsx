import {redirect} from 'next/navigation';
import {ambassadorSession} from '../../lib/ambassador';
import {rest} from '../../lib/supabase';
import {onboardingStatus} from '../../lib/onboarding';
import {pendingPlan} from '../../lib/pending-plan';
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){
 const s=await ambassadorSession();
 if(s&&s.user.app_metadata?.role!=='admin'){
  try{await rest('rpc/accept_ambassador_invite',s.token,{})}catch{}
  let rows=[];try{rows=await rest('rpc/my_ambassador_report',s.token,{})}catch{}
  if(rows.length)redirect('/ambassador');
  const status=await onboardingStatus(s.token,s.user.id);
  if(!status?.onboarding_completed_at){
   const pending=await pendingPlan();
   if(status?.onboarding_plan===pending&&pending!=='Starter')redirect('/pay/'+pending);
   redirect('/onboarding');
  }
 }
 return children;
}
