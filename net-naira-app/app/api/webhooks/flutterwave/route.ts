import {logWebhook,paymentsConfigured,reconcile,webhookAuthentic} from '../../../../lib/payments';
export const dynamic='force-dynamic';
/**
 * Flutterwave webhook. Set this URL in the Flutterwave dashboard (Settings > Webhooks) together with
 * a secret hash that matches FLW_SECRET_HASH. The payload is never trusted for the outcome: it only
 * tells us which reference to re-verify through the Flutterwave API.
 * 401 = bad signature, 500 = temporary failure (Flutterwave retries), 200 = handled or ignorable.
 */
export async function POST(request:Request){
  const raw=await request.text();
  if(!webhookAuthentic(request.headers,raw))return new Response('Unauthorized',{status:401});
  if(!paymentsConfigured())return new Response('Not configured',{status:503});
  let body:{event?:string;type?:string;data?:{id?:number;tx_ref?:string;status?:string}};
  try{body=JSON.parse(raw)}catch{return new Response('Bad request',{status:400})}
  const txRef=body.data?.tx_ref;
  const event=String(body.event||body.type||'unknown');
  if(!txRef||!event.toLowerCase().startsWith('charge'))return new Response('Ignored',{status:200});
  try{
    const out=await reconcile(txRef,'webhook');
    await logWebhook(txRef,event,out.result,{id:body.data?.id,reported:body.data?.status,verified:out.status});
    return new Response('OK',{status:200});
  }catch{return new Response('Temporary failure',{status:500})}
}
