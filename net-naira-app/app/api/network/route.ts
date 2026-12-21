import {sameOrigin} from '../../../lib/origin';
import {headers} from 'next/headers';
import {accessToken,currentUser,live,rest} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){
 if(!live())return Response.json({live:false});
 try{
  const token=await accessToken();if(!token||!await currentUser(token))return Response.json({error:'Sign in required'},{status:401});
  const [network,rankings]=await Promise.all([rest('rpc/my_network',token,{}),rest('rpc/network_rankings',token,{})]);
  return Response.json({live:true,network,rankings},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Network database is unavailable. Apply the network migration.'},{status:503})}
}
export async function POST(req:Request){
 const h=await headers();if(!sameOrigin(h.get('origin'),req.url))return Response.json({error:'Invalid origin'},{status:403});
 try{
  const token=await accessToken();if(!live()||!token||!await currentUser(token))return Response.json({error:'Sign in required'},{status:401});
  const data=await req.json();if(typeof data.visible!=='boolean')return Response.json({error:'Invalid preference'},{status:400});
  await rest('rpc/set_network_visibility',token,{p_visible:data.visible});
  return Response.json({ok:true});
 }catch{return Response.json({error:'Could not update preference'},{status:503})}
}
