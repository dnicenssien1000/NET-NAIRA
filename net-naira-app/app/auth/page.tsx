import Link from 'next/link';
import {live} from '../../lib/supabase';
import {authenticate} from './actions';
export const dynamic='force-dynamic';
export default async function Auth({searchParams}:{searchParams:Promise<{mode?:string;error?:string}>}){
  const q=await searchParams,mode=['signup','login','recover','reset','enrol','check','recovered'].includes(q.mode||'')?q.mode!:'login';
  const title:Record<string,string>={signup:'Create your profile',login:'Sign in',recover:'Reset your password',reset:'Choose a new password',enrol:'Complete your enrolment',check:'Check your email',recovered:'Check your email'};
  const providers=(process.env.SSO_PROVIDERS||'google').split(',').map(p=>p.trim()).filter(p=>['google','azure'].includes(p));
  return <main className="admin-login"><section className="panel"><div className="panel-head"><h2>NET NAIRA</h2><Link href="/" className="sub-link">Public site</Link></div><div className="scenario-body"><h3>{title[mode]}</h3>
    {!live()?<p>Online accounts are not configured. Use the local simulation from the public site.</p>:mode==='check'||mode==='recovered'?<p>If the address is eligible, follow the link in your email to continue.</p>:
    <form className="settings-form" action={authenticate}><input type="hidden" name="mode" value={mode}/>
      {['signup','enrol'].includes(mode)&&<label>Display name<input name="name" required maxLength={60}/></label>}
      {['signup','login','recover'].includes(mode)&&<label>Email address<input name="email" type="email" required autoComplete="email"/></label>}
      {['signup','login','reset'].includes(mode)&&<label>Password<input name="password" type="password" required minLength={8} autoComplete={mode==='login'?'current-password':'new-password'}/></label>}
      {['signup','enrol'].includes(mode)&&<><label><input type="checkbox" name="age" required/> I am 18 or older.</label><label><input type="checkbox" name="consent" required/> I consent to the educational simulation and storage of my activity. All points have no cash value.</label></>}
      <button className="primary-button">Continue</button>
    </form>}
    {live()&&['login','signup'].includes(mode)&&<div className="sso-options"><span className="field-label">Or continue with single sign-on</span>{[...new Set(providers)].map(p=><a key={p} className="ui-button" href={'/auth/sso?provider='+p}>{p==='google'?'Google':'Microsoft'}</a>)}</div>}
    {q.error&&<p className="error-state" role="alert">{q.error==='sso'?'Single sign-on could not be completed. Please try again.':'Please check your details and try again.'}</p>}
    <div className="context-line"><Link className="sub-link" href="/auth?mode=login">Sign in</Link> · <Link className="sub-link" href="/auth?mode=signup">Create profile</Link> · <Link className="sub-link" href="/auth?mode=recover">Forgot password</Link></div>
  </div></section></main>
}

