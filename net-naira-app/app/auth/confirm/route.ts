import {NextRequest,NextResponse} from 'next/server';
import {authCall,live,rest,storeTokens} from '../../../lib/supabase';
export async function GET(req:NextRequest){
  const hash=req.nextUrl.searchParams.get('token_hash'),type=req.nextUrl.searchParams.get('type');
  if(!live()||!hash||!['email','recovery'].includes(type||''))return NextResponse.redirect(new URL('/auth?error=failed',req.url));
  try{
    const data=await authCall('verify',{token_hash:hash,type});await storeTokens(data);
    if(type==='recovery')return NextResponse.redirect(new URL('/auth?mode=reset',req.url));
    const profiles=data.user?.id?await rest('profiles?select=id&id=eq.'+data.user.id,data.access_token):[];
    if(profiles.length)return NextResponse.redirect(new URL('/workspace/overview',req.url));
    return NextResponse.redirect(new URL('/auth?mode=enrol',req.url));
  }catch{return NextResponse.redirect(new URL('/auth?error=failed',req.url))}
}
