import {sameOrigin} from '../../../lib/origin';
import {headers} from 'next/headers';
import {accessToken,currentUser,live,rest} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!live())return Response.json({live:false});
 const audience=new URL(req.url).searchParams.get('audience');
 if(audience!=='participant'&&audience!=='admin')return Response.json({error:'Invalid audience'},{status:400});
 try{
  const token=await accessToken(),user=await currentUser(token);
  if(!token||!user)return Response.json({error:'Sign in required'},{status:401});
  if(audience==='admin'&&user.app_metadata?.role!=='admin')return Response.json({error:'Access denied'},{status:403});
  const rows=await rest('onboarding_states?select=status&user_id=eq.'+user.id+'&audience=eq.'+audience,token);
  return Response.json({live:true,status:rows[0]?.status||null},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Walkthrough state unavailable. Apply migration 003.'},{status:503})}
}
export async function POST(req:Request){
 const h=await headers();if(!sameOrigin(h.get('origin'),req.url))return Response.json({error:'Invalid origin'},{status:403});
 if(!live())return Response.json({error:'Database not configured'},{status:503});
 try{
  const token=await accessToken(),user=await currentUser(token);
  if(!token||!user)return Response.json({error:'Sign in required'},{status:401});
  const {audience,status}=await req.json();
  if(!['participant','admin'].includes(audience)||!['completed','skipped'].includes(status))return Response.json({error:'Invalid state'},{status:400});
  if(audience==='admin'&&user.app_metadata?.role!=='admin')return Response.json({error:'Access denied'},{status:403});
  await rest('rpc/set_onboarding_state',token,{p_audience:audience,p_status:status});
  return Response.json({ok:true});
 }catch{return Response.json({error:'Could not save walkthrough state'},{status:503})}
}
