'use client';
import {useState} from 'react';
import {membershipOptions,type Membership} from '../lib/membership';
import {chooseMembership} from '../app/onboarding/actions';
export default function OnboardingPicker(){
 const [plan,setPlan]=useState<Membership|null>(null);
 return <form action={chooseMembership} className="onboarding-form">
  <fieldset><legend>Choose your membership</legend><div className="onboarding-cards">
  {membershipOptions.map((p,i)=><label className={'onboarding-card '+(plan===p.name?'chosen':'')} key={p.name}>
   <input type="radio" name="plan" value={p.name} checked={plan===p.name} onChange={()=>setPlan(p.name)} required/>
   <small>LEVEL 0{i+1}</small><strong>{p.name}</strong><b>{p.price}</b><span>{p.description}</span>
   <span className="onboarding-factor">{i+1}× learning points</span><small>100 base points → {(i+1)*100} points</small>
  </label>)}</div></fieldset>
  <p className="onboarding-note">Points track learning activity and have no cash value. Paid memberships activate after Flutterwave verifies payment.</p>
  <button className="primary-button" disabled={!plan} type="submit">{!plan?'Select a membership to continue':plan==='Starter'?'Start with Starter':'Continue with '+plan}</button>
 </form>;
}
