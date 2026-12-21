import {NextRequest,NextResponse} from 'next/server';
import {authCall,live,rest,storeTokens} from '../../../lib/supabase';
import {resumeChoice} from '../../../lib/onboarding';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
  const origin=process.env.APP_URL||req.nextUrl.origin;
  const fail=(reason:string)=>{const r=NextResponse.redirect(new URL('/auth?mode=login&error='+reason,origin));r.cookies.set('nn_pkce','',{path:'/auth',maxAge:0});return r};
  const code=req.nextUrl.searchParams.get('code'),verifier=req.cookies.get('nn_pkce')?.value;
  if(!live())return fail('sso_config');
  if(req.nextUrl.searchParams.has('error'))return fail('sso_provider');
  if(!code)return fail('sso_provider');
  if(!verifier)return fail('sso_session');
  let data;
  try{
    data=await authCall('token?grant_type=pkce',{auth_code:code,code_verifier:verifier});
    if(!data.access_token||!data.refresh_token)return fail('sso_exchange');
  }catch{console.error('Google code exchange failed');return fail('sso_exchange')}
  await storeTokens(data);
  let destination='/auth?mode=enrol';
  if(data.user?.id){
    try{
      const profiles=await rest('profiles?select=id&id=eq.'+data.user.id,data.access_token);
      if(profiles?.length){await resumeChoice(data.access_token,data.user.id);destination='/workspace/overview';}
    }catch{console.error('Profile lookup failed after successful sign-in')}
  }
  const r=NextResponse.redirect(new URL(destination,origin));
  r.cookies.set('nn_pkce','',{path:'/auth',maxAge:0});return r;
}
