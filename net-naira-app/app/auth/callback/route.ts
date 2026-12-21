import {NextRequest,NextResponse} from 'next/server';
import {authCall,live,rest,storeTokens} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
  const origin=process.env.APP_URL||req.nextUrl.origin;
  const fail=()=>{const r=NextResponse.redirect(new URL('/auth?mode=login&error=sso',origin));r.cookies.set('nn_pkce','',{path:'/auth',maxAge:0});return r};
  const code=req.nextUrl.searchParams.get('code'),verifier=req.cookies.get('nn_pkce')?.value;
  if(!live()||!code||!verifier)return fail();
  let data;
  try{
    data=await authCall('token?grant_type=pkce',{auth_code:code,code_verifier:verifier});
    if(!data.access_token||!data.refresh_token)return fail();
  }catch{console.error('Google code exchange failed');return fail()}
  await storeTokens(data);
  let destination='/auth?mode=enrol';
  if(data.user?.id){
    try{
      const profiles=await rest('profiles?select=id&id=eq.'+data.user.id,data.access_token);
      if(profiles?.length)destination='/workspace/overview';
    }catch{console.error('Profile lookup failed after successful sign-in')}
  }
  const r=NextResponse.redirect(new URL(destination,origin));
  r.cookies.set('nn_pkce','',{path:'/auth',maxAge:0});return r;
}
