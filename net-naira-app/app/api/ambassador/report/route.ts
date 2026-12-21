import {ambassadorSession,ambassadorRows} from '../../../../lib/ambassador';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const s=await ambassadorSession();if(!s)return new Response('Sign in required',{status:401});
 const rows=await ambassadorRows(s.token,s.user.app_metadata?.role==='admin');
 const r=rows.find(x=>x.campaign_id===new URL(req.url).searchParams.get('campaign'));
 if(!r)return new Response('Not found',{status:404});
 const escape=(v:unknown)=>{let x=String(v??'');if(/^[=+@\-\t\r]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 const data=[['Campaign','Verified','Activated','Starter','Standard','Premium','Target'],[r.campaign_name,r.verified,r.activated,r.starter,r.standard,r.premium,r.registration_target],[],['Date UTC','Registrations'],...r.daily.map(d=>[d.day,d.count])];
 return new Response(data.map(row=>row.map(escape).join(',')).join('\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="campaign-report.csv"','Cache-Control':'no-store'}});
}
