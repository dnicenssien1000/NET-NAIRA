import {createHash,randomBytes} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {isMembership} from '../../../lib/membership';
import {live} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export function GET(req:NextRequest){
  const provider=req.nextUrl.searchParams.get('provider')||'';
  const allowed=(process.env.SSO_PROVIDERS||'google').split(',').map(x=>x.trim()).filter(x=>['google','azure'].includes(x));
  if(!live()||!allowed.includes(provider))return NextResponse.redirect(new URL('/auth?mode=login&error=sso',req.url));
  const verifier=randomBytes(32).toString('base64url');
  const challenge=createHash('sha256').update(verifier).digest('base64url');
  const origin=process.env.APP_URL||req.nextUrl.origin;
  const callback=new URL('/auth/callback',origin);
  const url=new URL('/auth/v1/authorize',process.env.SUPABASE_URL);
  url.searchParams.set('provider',provider);
  url.searchParams.set('redirect_to',callback.toString());
  url.searchParams.set('code_challenge',challenge);
  url.searchParams.set('code_challenge_method','s256');
  if(provider==='azure')url.searchParams.set('scopes','email');
  const response=NextResponse.redirect(url);
  const plan=req.nextUrl.searchParams.get('plan');
  if(isMembership(plan)){if(plan==='Starter')response.cookies.delete('nn_plan');else response.cookies.set('nn_plan',plan,{httpOnly:true,secure:callback.protocol==='https:',sameSite:'lax',path:'/',maxAge:3600})}
  response.cookies.set('nn_pkce',verifier,{httpOnly:true,secure:callback.protocol==='https:',sameSite:'lax',path:'/auth',maxAge:600});
  return response;
}
