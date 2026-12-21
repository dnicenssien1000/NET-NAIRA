import Link from 'next/link';
import OnboardingPicker from '../../components/onboarding-picker';
import {accessToken,currentUser,live} from '../../lib/supabase';
import {onboardingStatus} from '../../lib/onboarding';
import {redirect} from 'next/navigation';
import PaymentCheck from '../../components/onboarding-payment-check';
export const dynamic='force-dynamic';
export default async function Onboarding({searchParams}:{searchParams:Promise<{payment?:string;ref?:string;reason?:string;error?:string}>}){
 const q=await searchParams;
 let signedIn=false,setupUnavailable=false;
 if(live()){
  const token=await accessToken(),user=await currentUser(token);
  if(token&&user){
   signedIn=true;
   let status:Awaited<ReturnType<typeof onboardingStatus>>=null;
   try{status=await onboardingStatus(token,user.id)}catch{setupUnavailable=true}
   if(status?.onboarding_completed_at)redirect('/workspace/overview');
  }
 }
 return <main className="onboarding-page"><header><Link className="app-brand" href="/">NET <b>NAIRA</b></Link><Link href="/auth?mode=login">Sign in</Link></header>
 <div className="onboarding-content"><div className="eyeline">STEP 1 / MEMBERSHIP</div><h1>Choose how you learn.</h1>
 <p>Select a membership to continue to your account setup.</p>
 {(q.error||setupUnavailable)&&<p className="error-state" role="alert">{q.error==='selection'?'Select a membership to continue.':q.error==='session'?'Your session could not be verified. Please try again.':'Membership setup is temporarily unavailable. Please try again or contact support.'}</p>}
 {q.payment&&<PaymentCheck status={q.payment} reference={q.ref} reason={q.reason}/>}
 <OnboardingPicker/>
 <p>{signedIn?'Your account is signed in.':'Already have an account?'} {!signedIn&&<Link href="/auth?mode=login">Sign in</Link>}</p>
 </div></main>;
}
