import {NextRequest,NextResponse} from 'next/server';
import {authCall,live,rest,storeTokens} from '../../../lib/supabase';
import {isMembership} from '../../../lib/membership';
export async function GET(req:NextRequest){
  const hash=req.nextUrl.searchParams.get('token_hash'),type=req.nextUrl.searchParams.get('type');
  if(!live()||!hash||!['email','recovery'].includes(type||''))return NextResponse.redirect(new URL('/auth?error=failed',req.url));
  try{
    const data=await authCall('verify',{token_hash:hash,type});await storeTokens(data);
    if(type==='recovery')return NextResponse.redirect(new URL('/auth?mode=reset',req.url));
    const profiles=data.user?.id?await rest('profiles?select=id&id=eq.'+data.user.id,data.access_token):[];
    if(profiles.length)return NextResponse.redirect(new URL('/workspace/overview',req.url));
    const response=NextResponse.redirect(new URL('/auth?mode=enrol',req.url));
    const plan=data.user?.user_metadata?.requested_plan;
    if(data.user?.user_metadata?.onboarding_selected===true&&isMembership(plan))response.cookies.set('nn_onboarding',plan,{httpOnly:true,secure:new URL(req.url).protocol==='https:',sameSite:'lax',path:'/',maxAge:86400});
    return response;
  }catch{return NextResponse.redirect(new URL('/auth?error=failed',req.url))}
}
