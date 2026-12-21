'use client';
import {useState} from 'react';
export default function PaymentCheck({status,reference}:{status:string;reference?:string}){
 const [message,setMessage]=useState(status==='error'?'Checkout could not be started. Please try again or choose Starter.':status==='cancelled'?'Payment was cancelled. Choose a membership to continue.':status==='failed'?'Payment was unsuccessful. You can try again.':'Your payment is being checked.');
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
