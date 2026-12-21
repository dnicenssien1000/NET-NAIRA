'use server';
import {redirect} from 'next/navigation';
import {ambassadorSession} from '../../lib/ambassador';
import {rest} from '../../lib/supabase';
export async function saveAmbassador(form:FormData){
 const s=await ambassadorSession();if(s?.user.app_metadata?.role!=='admin')redirect('/auth?mode=login');
 const data=Object.fromEntries(Array.from(form.entries()).filter(([,v])=>typeof v==='string'));
 let ok=true;try{await rest('rpc/admin_save_ambassador',s.token,{p_data:data})}catch{ok=false}
 redirect('/admin/ambassadors?result='+(ok?'saved':'error'));
}
export async function savePayment(form:FormData){
 const s=await ambassadorSession();if(s?.user.app_metadata?.role!=='admin')redirect('/auth?mode=login');
 let ok=true;try{await rest('rpc/admin_ambassador_payment',s.token,{p_campaign:form.get('campaign_id'),p_status:form.get('status'),p_deliverables:form.get('deliverables'),p_verification:form.get('verification'),p_notes:form.get('notes'),p_paid:form.get('paid_at')||null})}catch{ok=false}
 redirect('/admin/ambassadors?result='+(ok?'saved':'error'));
}

export async function createCampaign(form:FormData){
 const s=await ambassadorSession();if(s?.user.app_metadata?.role!=='admin')redirect('/auth?mode=login');
 const data=Object.fromEntries(Array.from(form.entries()).filter(([,v])=>typeof v==='string'));
 let ok=true,cid='';try{cid=await rest('rpc/admin_create_ambassador_campaign',s.token,{p_data:data})}catch{ok=false}
 redirect('/admin/ambassadors?'+(ok?'id='+encodeURIComponent(cid)+'&result=saved':'result=error'));
}
