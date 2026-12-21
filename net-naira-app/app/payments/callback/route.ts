import {NextRequest,NextResponse} from 'next/server';
import {appOrigin,reconcile} from '../../../lib/payments';
export const dynamic='force-dynamic';
/**
 * Flutterwave sends the customer here after checkout (?status=&tx_ref=&transaction_id=).
 * Those query values are only hints: we re-verify the reference with Flutterwave before showing a result.
 */
export async function GET(req:NextRequest){
  const origin=appOrigin(req.nextUrl.origin),q=req.nextUrl.searchParams;
  const ref=q.get('tx_ref')||'',hint=q.get('status')==='cancelled'?'cancelled' as const:undefined;
  let status='pending';
  try{status=(await reconcile(ref,'callback',hint)).status}catch{status='pending'}
  const dest=new URL('/workspace/account',origin);
  dest.searchParams.set('payment',status);
  if(/^NN-[A-Z]{3}-[0-9a-f-]{36}$/i.test(ref))dest.searchParams.set('ref',ref);
  return NextResponse.redirect(dest);
}
