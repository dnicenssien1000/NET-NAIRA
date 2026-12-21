import Link from 'next/link';
import {redirect} from 'next/navigation';
import {ArrowLeft,ArrowRight,LockKeyhole} from 'lucide-react';
import {accessToken,currentUser,live,supa} from '../../lib/supabase';
import {authenticate} from './actions';
import {learningPaths,pathDescriptions,validLearningPath} from '../../lib/learning-path';
export const dynamic='force-dynamic';
function Mark(){return <svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M5 30V6l26 24V6M5 18h13l13-12" stroke="currentColor" strokeWidth="2.7"/>{[[5,6],[5,18],[5,30],[18,18],[31,6],[31,30]].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="2.7" fill="currentColor"/>)}</svg>}
function GoogleMark(){return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.64-.35-3.91H24v7.41h11.02a9.4 9.4 0 0 1-4.08 6.17v5.12h6.61c3.87-3.56 6.06-8.8 6.06-14.79Z"/><path fill="#34A853" d="M24 44c5.52 0 10.15-1.83 13.55-4.95l-6.61-5.12c-1.83 1.23-4.17 1.97-6.94 1.97-5.34 0-9.87-3.61-11.49-8.47H5.69v5.28C9.07 39.4 15.99 44 24 44Z"/><path fill="#FBBC05" d="M12.51 27.43a12 12 0 0 1 0-7.86v-5.28H5.69a20 20 0 0 0 0 18.42l6.82-5.28Z"/><path fill="#EA4335" d="M24 11c3.03 0 5.7 1.04 7.84 3.08l5.87-5.87C34.13 4.88 29.51 3 24 3 15.99 3 9.07 7.6 5.69 14.29l6.82 5.28C14.13 14.61 18.66 11 24 11Z"/></svg>}
async function googleEnabled(){
 if(!live())return false;
 try{const r=await supa('/auth/v1/settings',{signal:AbortSignal.timeout(3500)});if(!r.ok)return false;const settings=await r.json();return settings.external?.google===true}catch{return false}
}
export default async function Auth({searchParams}:{searchParams:Promise<{mode?:string;error?:string;level?:string}>}){
 const q=await searchParams,mode=['signup','login','recover','reset','enrol','check','recovered'].includes(q.mode||'')?q.mode!:'login';
 const titles:Record<string,string>={signup:'Create your profile',login:'Welcome back',recover:'Reset your password',reset:'Choose a new password',enrol:'Complete your profile',check:'Check your email',recovered:'Check your email'};
 const descriptions:Record<string,string>={signup:'Start your financial-awareness learning journey.',login:'Sign in to continue your learning journey.',recover:'Enter your email to request a password reset.',reset:'Set a new password for your account.',enrol:'Tell us a little about yourself to finish setting up.',check:'Follow the confirmation link in your email to continue.',recovered:'If the address is eligible, follow the reset link in your email.'};
 const google=await googleEnabled();
 let name='';
 let initialPath:typeof learningPaths[number]|''=mode==='signup'&&validLearningPath(q.level)?q.level:'';
 if(mode==='enrol'&&live()){
   const user=await currentUser(await accessToken());if(!user)redirect('/auth?mode=login');
   if(validLearningPath(user.user_metadata?.learning_path))initialPath=user.user_metadata.learning_path;
   const candidate=user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.display_name;
   if(typeof candidate==='string')name=candidate.slice(0,60);
 }
 const entry=mode==='signup'||mode==='login';
 const errors:Record<string,string>={setup_database:'Profile setup is temporarily unavailable. The administrator needs to finish the database setup.',setup_permissions:'Profile setup is temporarily unavailable. Please contact support.',session_expired:'Your session has expired. Please sign in again.',consent:'Please enter your name and confirm both boxes.',sso:'Google sign-in could not be completed. Please try again.',sso_config:'Account sign-in is temporarily unavailable.',sso_provider:'Google did not complete sign-in. Please try again.',sso_session:'Your sign-in session expired or could not be found. Start again in this browser.',sso_exchange:'Supabase could not complete the Google sign-in. Please start again.'};
 return <main className="auth-page">
  <header className="auth-header"><Link className="auth-brand" href="/"><Mark/><span>NET <b>NAIRA</b></span></Link><Link className="auth-home" href="/"><ArrowLeft size={16}/> Public site</Link></header>
  <div className="auth-layout">
   <aside className="auth-identity"><div className="auth-kicker"><span/> NET NAIRA / LEARNING</div>
    <h2>Your network.<br/>Your progress.</h2><p>Explore financial awareness through interactive learning and educational simulations.</p>
    <div className="auth-art" aria-hidden="true"><svg viewBox="0 0 340 230"><defs><pattern id="auth-grid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0v23" fill="none" stroke="#a08cf0" strokeOpacity=".24"/></pattern></defs><rect width="340" height="230" fill="url(#auth-grid)"/><g fill="none" stroke="#a08cf0" strokeWidth="2.5"><path d="M46 184V46l184 138V46M46 138l69-46 115 92M115 46l115 92 46-46M46 184h230V46M115 92v92"/></g><g fill="#a08cf0">{[[46,46],[46,184],[115,92],[230,46],[230,138],[230,184],[276,46],[276,184]].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="5"/>)}</g><circle cx="276" cy="46" r="8" fill="#efeae4"/></svg></div>
    <div className="auth-identity-foot"><LockKeyhole size={15}/> Educational workspace · Points have no cash value</div>
   </aside>
   <section className="auth-panel">
    {entry&&<nav className="auth-tabs" aria-label="Account access"><Link href="/auth?mode=login" aria-current={mode==='login'?'page':undefined}>Sign in</Link><Link href="/auth?mode=signup" aria-current={mode==='signup'?'page':undefined}>Create profile</Link></nav>}
    <div className="auth-heading"><span className="eyeline">ACCOUNT ACCESS</span><h1>{titles[mode]}</h1><p>{descriptions[mode]}</p></div>
    {!live()?<div className="auth-message" role="status">Online accounts are being configured. The public site remains available.</div>:<>
     {entry&&<>
       {google?<a className="google-button" href="/auth/sso?provider=google"><GoogleMark/> Continue with Google</a>:<div className="google-unavailable"><GoogleMark/> Google sign-in is being configured</div>}
       <div className="auth-divider"><span>or use email</span></div>
     </>}
     {!['check','recovered'].includes(mode)&&<form className="auth-form" action={authenticate}>
      <input type="hidden" name="mode" value={mode}/>
      {['signup','enrol'].includes(mode)&&<label>Display name<input name="name" required maxLength={60} defaultValue={name} autoComplete="nickname" placeholder="Your name"/></label>}
      {['signup','login','recover'].includes(mode)&&<label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com"/></label>}
      {['signup','login','reset'].includes(mode)&&<label>Password<input name="password" type="password" required minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="At least 8 characters"/></label>}
      {['signup','enrol'].includes(mode)&&<fieldset className="path-picker"><legend>Learning level <small>Optional</small></legend><p>Choose a starting point. You can change it in My Account.</p>{learningPaths.map(path=><label key={path}><input type="radio" name="learning_path" value={path} defaultChecked={path===initialPath}/><span><strong>{path}</strong><small>{pathDescriptions[path]}</small></span></label>)}<label><input type="radio" name="learning_path" value="" defaultChecked={initialPath===''}/><span><strong>Decide later</strong><small>Start with Starter and change it in My Account.</small></span></label></fieldset>}
      {['signup','enrol'].includes(mode)&&<div className="auth-consents">
       <label className="auth-check"><input type="checkbox" name="age" required/><span>I am 18 or older.</span></label>
       <label className="auth-check"><input type="checkbox" name="consent" required/><span>I’m ready to upgrade my financial awareness via educational simulation.</span></label>
       <small>Your learning activity is stored with your profile. Simulation points have no cash value.</small>
      </div>}
      <button className="auth-submit" type="submit">{mode==='login'?'Sign in':mode==='signup'?'Create profile':mode==='enrol'?'Finish setup':'Continue'} <ArrowRight size={17}/></button>
     </form>}
    </>}
    {q.error&&<p className="auth-error" role="alert">{errors[q.error]||'Please check your details and try again.'}</p>}
    <div className="auth-links">{mode==='login'&&<Link href="/auth?mode=recover">Forgot password?</Link>}{!entry&&<Link href="/auth?mode=login">Back to sign in</Link>}</div>
   </section>
  </div>
 </main>
}
