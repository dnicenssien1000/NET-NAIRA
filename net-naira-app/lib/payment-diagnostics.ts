import 'server-only';
import {paymentServiceHeaders} from './payments';
export type SetupCheck={name:string;state:'ok'|'error'|'warning';detail:string};
export async function paymentDiagnostics():Promise<SetupCheck[]>{
 const checks:SetupCheck[]=[];
 const add=(name:string,state:SetupCheck['state'],detail:string)=>checks.push({name,state,detail});
 const key=process.env.FLW_SECRET_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY,url=process.env.SUPABASE_URL;
 if(!key)add('Flutterwave API key','error','Set FLW_SECRET_KEY in the Vercel Production environment.');
 else {
  try{
   const r=await fetch('https://api.flutterwave.com/v3/banks/NG',{headers:{Authorization:'Bearer '+key,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(8000)});
   const body=await r.json().catch(()=>null);
   add('Flutterwave API key',r.ok&&body?.status==='success'?'ok':'error',r.ok&&body?.status==='success'?'Flutterwave accepted the key.':'Flutterwave did not accept the request. Check the key and account status.');
  }catch{add('Flutterwave API key','warning','Flutterwave could not be reached. Try again later.')}
 }
 if(!service||!url)add('Supabase payment access','error','Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
 else {
  async function query(path:string){
   const r=await fetch(url!.replace(/\/$/,'')+'/rest/v1/'+path,{headers:paymentServiceHeaders(service!),cache:'no-store',signal:AbortSignal.timeout(8000)});
   return {status:r.status,ok:r.ok,body:await r.json().catch(()=>null)};
  }
  try{
   const plans=await query('payment_plans?select=plan_id,amount,currency');
   if(!plans.ok){
    const missing=['PGRST205','42P01'].includes(plans.body?.code);
    add('Supabase payment access','error',missing?'Apply migration 006_payments.sql.':plans.status===401||plans.status===403?'Check the Supabase service key and project URL.':'Payment tables could not be read. Check migration 006 and database access.');
   }else{
    const rows=Array.isArray(plans.body)?plans.body:[];
    const valid=rows.some(p=>p.plan_id==='Standard'&&Number(p.amount)===2500&&p.currency==='NGN')&&rows.some(p=>p.plan_id==='Premium'&&Number(p.amount)===5000&&p.currency==='NGN');
    add('Supabase payment access',valid?'ok':'error',valid?'Both NGN prices are present.':'Check the payment_plans rows in migration 006.');
   }
   const schema=await query('');
   const paths=schema.body?.paths;
   if(schema.ok&&paths&&typeof paths==='object'){
    const present=Boolean(paths['/rpc/create_payment']&&paths['/rpc/record_payment_result']);
    add('Payment functions',present?'ok':'error',present?'Checkout functions are visible to the service key.':'Check migration 006 and service-role function permissions.');
   }else add('Payment functions','warning','The database API schema could not be inspected. Check migration 006 and function permissions.');
   const onboarding=await query('profiles?select=onboarding_completed_at&limit=1');
   add('Membership migration',onboarding.ok?'ok':'error',onboarding.ok?'Onboarding columns are available.':'Apply migration 008_membership_onboarding.sql after 006 and 007.');
  }catch{add('Supabase payment access','warning','Supabase could not be reached. Check the project URL and try again.')}
 }
 let validUrl=false;try{const u=new URL(process.env.APP_URL||'');validUrl=u.protocol==='https:'&&u.pathname==='/'&&!u.search&&!u.hash}catch{}
 add('Application address',validUrl?'ok':'error',validUrl?'APP_URL is an HTTPS origin.':'Set APP_URL to the exact public HTTPS site address.');
 add('Webhook secret',process.env.FLW_SECRET_HASH?'ok':'warning',process.env.FLW_SECRET_HASH?'Secret is configured. Confirm the same value in Flutterwave.':'Set FLW_SECRET_HASH and configure the webhook for reliable confirmation.');
 return checks;
}
