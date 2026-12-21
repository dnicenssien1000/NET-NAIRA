import {NextRequest,NextResponse} from 'next/server';
import {live} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('code')||'';
 const origin=process.env.APP_URL||req.nextUrl.origin;
 const response=NextResponse.redirect(new URL('/auth?mode=signup',origin));
 if(live()&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)){
   response.cookies.delete('nn_amb');
   response.cookies.set('nn_invite',code,{httpOnly:true,secure:new URL(origin).protocol==='https:',sameSite:'lax',path:'/',maxAge:604800});
 }
 return response;
}
