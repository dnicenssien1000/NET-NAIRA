'use client';
import {useState} from 'react';
export default function PaymentCheck({status,reference,reason}:{status:string;reference?:string;reason?:string}){
 const [message,setMessage]=useState(status==='error'?(reason==='409'?'This membership is already included or your profile needs setup.':reason==='503'?'Payments are not configured on the server. Please contact support.':reason==='500'?'The payment database could not start checkout. Please contact support.':reason==='502'?'Flutterwave could not create checkout. Please contact support or try again.':reason==='400'?'An email address is required to pay.':reason==='429'?'Too many pending payment attempts. Please wait before trying again.':'Checkout is temporarily unavailable. Please try again later or choose Starter.'):status==='cancelled'?'Payment was cancelled. Choose a membership to continue.':status==='failed'?'Payment was unsuccessful. You can try again.':'Your payment is being checked.');
 const [busy,setBusy]=useState(false);
 async function check(){
  if(!reference)return;setBusy(true);
  try{
   const res=await fetch('/api/payments?ref='+encodeURIComponent(reference),{cache:'no-store'});
   if(!res.ok)throw Error();const data=await res.json();
   const payment=data.payments?.find((p:{tx_ref:string})=>p.tx_ref===reference);
   if(payment?.status==='successful'){window.location.assign('/workspace/overview');return}
   setMessage(payment?.status==='failed'?'Payment failed. You can try again.':'Payment is still awaiting confirmation.');
  }catch{setMessage('Could not check payment yet. Please try again.')}finally{setBusy(false)}
 }
 return <div className="payment-banner" role="status"><span>{message}</span>{reference&&status==='pending'&&<button className="ui-button" disabled={busy} onClick={check}>Check payment</button>}</div>;
}
