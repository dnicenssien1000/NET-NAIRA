import 'server-only';
import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
import {live} from './supabase';

export type Plan='Standard'|'Premium';
export type PayState='pending'|'successful'|'failed'|'cancelled';
export const plans:Plan[]=['Standard','Premium'];
export const isPlan=(v:unknown):v is Plan=>typeof v==='string'&&(plans as string[]).includes(v);
const FLW='https://api.flutterwave.com/v3';

/** Checkout needs the Flutterwave secret key and the Supabase service-role key (server-only). */
export const paymentsConfigured=()=>Boolean(live()&&process.env.FLW_SECRET_KEY&&process.env.SUPABASE_SERVICE_ROLE_KEY);

// Service-role access is limited to the payment RPCs defined in migration 006.
export function paymentServiceHeaders(key:string){
  return {'Content-Type':'application/json',apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key})};
}
async function rpc<T>(fn:string,body:unknown):Promise<T>{
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!key||!process.env.SUPABASE_URL)throw new Error('Payments backend is not configured');
  const r=await fetch(process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{
    method:'POST',cache:'no-store',body:JSON.stringify(body),
    headers:paymentServiceHeaders(key)
  });
  if(!r.ok){const t=await r.text().catch(()=>'');let code='';try{code=String(JSON.parse(t).code||'')}catch{};console.error('Payment RPC failed',{function:fn,status:r.status,code:code.slice(0,32)});throw new Error('rpc '+fn+' failed: '+t.slice(0,200))}
  const text=await r.text();return (text?JSON.parse(text):null) as T;
}
const logEvent=(txRef:string|null,source:'webhook'|'callback'|'poll'|'checkout',type:string,outcome:string,payload:unknown)=>
  rpc('log_payment_event',{p_tx_ref:txRef,p_source:source,p_type:type,p_outcome:outcome,p_payload:payload??null}).catch(()=>{});

async function flw(path:string,init:RequestInit={}){
  const key=process.env.FLW_SECRET_KEY;if(!key)throw new Error('Flutterwave is not configured');
  const r=await fetch(FLW+path,{...init,cache:'no-store',signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',...init.headers}});
  const json=await r.json().catch(()=>null) as {status?:string;message?:string;data?:Record<string,unknown>}|null;
  return {ok:r.ok,json,httpStatus:r.status};
}

export const appOrigin=(fallback:string)=>(process.env.APP_URL||fallback).replace(/\/$/,'');

/** Creates a pending payment row, then a Flutterwave hosted checkout for it. Returns the checkout URL. */
export async function startCheckout(user:{id:string;email?:string;user_metadata?:Record<string,unknown>},plan:Plan,origin:string){
  if(!paymentsConfigured())throw new CheckoutError('Payments are not configured',503);
  if(!user.email)throw new CheckoutError('Your account needs an email address to pay',400);
  const txRef='NN-'+plan.slice(0,3).toUpperCase()+'-'+randomUUID();
  let created:{amount:number;currency:string};
  try{created=await rpc('create_payment',{p_user:user.id,p_plan:plan,p_tx_ref:txRef})}
  catch(e){
    const m=e instanceof Error?e.message:'';
    if(m.includes('already included'))throw new CheckoutError('Your account already includes this plan',409);
    if(m.includes('Too many'))throw new CheckoutError('Too many pending payments. Please wait before trying again',429);
    if(m.includes('Enrolment'))throw new CheckoutError('Complete your enrolment before paying',409);
    console.error('Payment database request failed. Check Admin > Payment setup.');
    throw new CheckoutError('Unable to start payment',500);
  }
  const name=typeof user.user_metadata?.display_name==='string'?user.user_metadata.display_name:'NET NAIRA participant';
  const {ok,json,httpStatus}=await flw('/payments',{method:'POST',body:JSON.stringify({
    tx_ref:txRef,amount:created.amount,currency:created.currency,
    redirect_url:appOrigin(origin)+'/payments/callback',
    payment_options:'card,banktransfer,ussd',
    customer:{email:user.email,name},
    customizations:{title:'NET NAIRA',description:plan+' membership - educational learning access'},
    meta:{user_id:user.id,plan}
  })}).catch(()=>({ok:false,json:null,httpStatus:0}));
  const link=json?.data?.link;
  if(!ok||json?.status!=='success'||typeof link!=='string'||!link.startsWith('https://')){
    console.error('Flutterwave checkout creation failed',{httpStatus});
    await rpc('record_payment_result',{p_tx_ref:txRef,p_status:'failed',p_provider_id:null,p_provider_ref:null,p_amount:null,p_currency:null,p_method:null,p_reason:'Checkout could not be created'}).catch(()=>{});
    await logEvent(txRef,'checkout','create','error',{http_ok:ok,message:json?.message});
    throw new CheckoutError('Flutterwave checkout is unavailable. Please try again',502);
  }
  await logEvent(txRef,'checkout','create','created',{plan,amount:created.amount});
  return {link,txRef};
}
export class CheckoutError extends Error{constructor(message:string,public status:number){super(message)}}

type Verified={state:PayState;id?:number;ref?:string;amount?:number;currency?:string;method?:string;reason?:string};
/** Asks Flutterwave (not the browser, not the webhook body) what really happened to this reference. */
async function verifyByReference(txRef:string):Promise<Verified>{
  const {ok,json}=await flw('/transactions/verify_by_reference?tx_ref='+encodeURIComponent(txRef));
  const d=json?.data as Record<string,unknown>|undefined;
  // "No transaction found" means the customer has not attempted payment yet: still pending.
  if(!ok||json?.status!=='success'||!d||d.tx_ref!==txRef)return {state:'pending'};
  const status=String(d.status||'').toLowerCase();
  const base={id:typeof d.id==='number'?d.id:undefined,ref:typeof d.flw_ref==='string'?d.flw_ref:undefined,
    amount:Number(d.amount),currency:String(d.currency||''),method:typeof d.payment_type==='string'?d.payment_type:undefined};
  if(status==='successful'||status==='completed')return {...base,state:'successful'};
  if(status==='failed')return {...base,state:'failed',reason:String(d.processor_response||'Payment failed').slice(0,200)};
  return {state:'pending'};
}

export type Outcome={status:PayState;result:string;plan?:string};
/**
 * Single entry point for callback, webhook and polling. Verifies with Flutterwave, then lets the
 * database apply the result idempotently. A hint of 'cancelled' is only honoured while nothing was paid.
 */
export async function reconcile(txRef:string,source:'webhook'|'callback'|'poll',hint?:'cancelled'):Promise<Outcome>{
  if(!/^NN-[A-Z]{3}-[0-9a-f-]{36}$/i.test(txRef))return {status:'pending',result:'invalid_reference'};
  const v=await verifyByReference(txRef);
  let state:PayState=v.state;
  if(state==='pending'&&hint==='cancelled')state='cancelled';
  if(state==='pending'){await logEvent(txRef,source,'verify','pending',null);return {status:'pending',result:'pending'}}
  const out=await rpc<{result:string;status:PayState;plan?:string}>('record_payment_result',{
    p_tx_ref:txRef,p_status:state,p_provider_id:v.id??null,p_provider_ref:v.ref??null,
    p_amount:v.amount??null,p_currency:v.currency??null,p_method:v.method??null,p_reason:v.reason??(state==='cancelled'?'Cancelled by customer':null)});
  await logEvent(txRef,source,'verify',out.result,{state,flw_id:v.id,amount:v.amount,currency:v.currency});
  return {status:out.status??state,result:out.result,plan:out.plan};
}

/** Accepts Flutterwave's `verif-hash` (static secret hash) or its HMAC `flutterwave-signature`. */
export function webhookAuthentic(headers:Headers,rawBody:string){
  const secret=process.env.FLW_SECRET_HASH;if(!secret)return false;
  const eq=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
  const hash=headers.get('verif-hash');if(hash&&eq(hash,secret))return true;
  const sig=headers.get('flutterwave-signature');
  return Boolean(sig&&eq(sig,createHmac('sha256',secret).update(rawBody).digest('base64')));
}
export const logWebhook=(txRef:string|null,type:string,outcome:string,payload:unknown)=>logEvent(txRef,'webhook',type,outcome,payload);
