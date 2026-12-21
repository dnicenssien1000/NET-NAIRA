import {NextRequest,NextResponse} from 'next/server';
import {accessToken,clearTokens,currentUser,live} from '../../../lib/supabase';
import {CheckoutError,appOrigin,isPlan,startCheckout} from '../../../lib/payments';
export const dynamic='force-dynamic';
/**
 * Entry point for plan buttons (landing page and workspace): /pay/Standard or /pay/Premium.
 * Signed in -> straight to the correct Flutterwave checkout. Signed out -> sign in first, then resume.
 */
export async function GET(req:NextRequest,{params}:{params:Promise<{plan:string}>}){
  const {plan}=await params,origin=appOrigin(req.nextUrl.origin);
  if(!live()||!isPlan(plan))return NextResponse.redirect(new URL('/',origin));
  const token=await accessToken(true);
  const user=token?await currentUser(token) as {id:string;email?:string;user_metadata?:Record<string,unknown>}|null:null;
  const secure=new URL(origin).protocol==='https:';
  if(!token||!user){
    if(token)await clearTokens();
    const r=NextResponse.redirect(new URL('/auth?mode=login',origin));
    r.cookies.set('nn_plan',plan,{httpOnly:true,secure,sameSite:'lax',path:'/',maxAge:3600});return r;
  }
  try{
    const {link}=await startCheckout(user,plan,origin);
    const r=NextResponse.redirect(link);r.cookies.delete('nn_plan');return r;
  }catch(e){
    const dest=new URL('/workspace/account',origin);
    dest.searchParams.set('payment','error');
    dest.searchParams.set('reason',String(e instanceof CheckoutError?e.status:500));
    const r=NextResponse.redirect(dest);r.cookies.delete('nn_plan');return r;
  }
}
