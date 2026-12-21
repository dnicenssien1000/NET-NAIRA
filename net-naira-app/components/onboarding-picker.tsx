'use client';
import {useState} from 'react';
import {membershipOptions,type Membership} from '../lib/membership';
export default function OnboardingPicker(){
 const [plan,setPlan]=useState<Membership|null>(null),[submitting,setSubmitting]=useState(false);
 return <form action="/onboarding/choose" method="post" className="onboarding-form" onSubmit={()=>setSubmitting(true)}>
  <fieldset><legend>Choose your membership</legend><div className="onboarding-cards">
  {membershipOptions.map((p,i)=><label className={'onboarding-card '+(plan===p.name?'chosen':'')} key={p.name}>
   <input type="radio" name="plan" value={p.name} checked={plan===p.name} onChange={()=>setPlan(p.name)} required/>
   <small>LEVEL 0{i+1}</small><strong>{p.name}</strong><b>{p.price}</b><span>{p.description}</span>
   <span className="onboarding-factor">{i+1}× learning points</span><small>100 base points → {(i+1)*100} points</small>
  </label>)}</div></fieldset>
  <button className="primary-button" disabled={!plan||submitting} type="submit">{submitting?'Continuing…':!plan?'Select a membership to continue':plan==='Starter'?'Start with Starter':'Continue with '+plan}</button>
 </form>;
}
