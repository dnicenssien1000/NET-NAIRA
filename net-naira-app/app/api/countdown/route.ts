import {live} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){
 if(!live())return Response.json({duration_days:30,ends_at:null},{headers:{'Cache-Control':'no-store'}});
 try{
  const r=await fetch(process.env.SUPABASE_URL!.split('/').slice(0,3).join('/')+'/rest/v1/program_countdown?id=eq.1&select=duration_days,ends_at',{headers:{apikey:process.env.SUPABASE_ANON_KEY!},cache:'no-store'});
  if(!r.ok)throw Error();
  const rows=await r.json();
  return Response.json(rows[0]||{duration_days:30,ends_at:null},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Countdown unavailable'},{status:503})}
}
