import {headers} from 'next/headers';
import {sameOrigin} from '../../../lib/origin';
import {accessToken,clearTokens,currentUser,live,rest} from '../../../lib/supabase';
import {CheckoutError,isPlan,paymentsConfigured,reconcile,startCheckout} from '../../../lib/payments';
export const dynamic='force-dynamic';
type User={id:string;email?:string;user_metadata?:Record<string,unknown>};
async function signedIn(){
  const token=await accessToken(true);if(!token)return null;
  const user=await currentUser(token) as User|null;
  if(!user){await clearTokens();return null}
  return {token,user};
}
const cols='id,plan_id,tx_ref,amount,currency,status,failure_reason,created_at,verified_at,activated_at';
/** GET /api/payments            -> payment history for the signed-in participant.
 *  GET /api/payments?ref=TX_REF -> same, after re-verifying that pending payment with Flutterwave. */
export async function GET(request:Request){
  if(!live())return Response.json({live:false,enabled:false});
  const auth=await signedIn();if(!auth)return Response.json({error:'Sign in required'},{status:401});
  try{
    const ref=new URL(request.url).searchParams.get('ref');
    if(ref&&paymentsConfigured()){
      const mine=await rest('payments?select=status&tx_ref=eq.'+encodeURIComponent(ref)+'&user_id=eq.'+auth.user.id,auth.token);
      if(mine[0]?.status==='pending')await reconcile(ref,'poll').catch(()=>{});
    }
    const payments=await rest('payments?select='+cols+'&user_id=eq.'+auth.user.id+'&order=created_at.desc&limit=8',auth.token);
    return Response.json({live:true,enabled:paymentsConfigured(),payments});
  }catch{return Response.json({error:'Unable to load payments'},{status:500})}
}
/** POST {plan:'Standard'|'Premium'} -> {link}. Price is decided by the database, never the browser. */
export async function POST(request:Request){
  const h=await headers(),origin=h.get('origin');
  if(!sameOrigin(origin,request.url))return Response.json({error:'Invalid origin'},{status:403});
  if(!live())return Response.json({error:'Payments need the connected database'},{status:503});
  const auth=await signedIn();if(!auth)return Response.json({error:'Sign in required'},{status:401});
  const body=await request.json().catch(()=>null);
  if(!isPlan(body?.plan))return Response.json({error:'Invalid plan'},{status:400});
  try{const {link,txRef}=await startCheckout(auth.user,body.plan,origin!);return Response.json({link,reference:txRef})}
  catch(e){
    if(e instanceof CheckoutError)return Response.json({error:e.message},{status:e.status});
    return Response.json({error:'Unable to start payment'},{status:500});
  }
}
