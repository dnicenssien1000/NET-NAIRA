'use client';
import {membershipOptions,type Membership} from '../lib/membership';
export function MembershipPicker({initial='Starter'}:{initial?:Membership}){
 return <fieldset className="path-picker"><legend>Membership</legend><p>Starter is free. Paid plans continue to Flutterwave after account setup and email confirmation.</p>
 {membershipOptions.map(p=><label key={p.name}><input type="radio" name="plan" value={p.name} defaultChecked={p.name===initial}/><span><strong>{p.name} · {p.price}</strong><small>{p.description}</small></span></label>)}</fieldset>;
}
export function GoogleSignupLink({signup,children}:{signup:boolean;children:React.ReactNode}){
 return <a className="google-button" href="/auth/sso?provider=google" onClick={e=>{
  if(!signup)return;
  const plan=document.querySelector<HTMLInputElement>('input[name="plan"]:checked')?.value;
  if(plan){e.preventDefault();window.location.assign('/auth/sso?provider=google&plan='+encodeURIComponent(plan))}
 }}>{children}</a>;
}
