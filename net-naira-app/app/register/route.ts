import {NextRequest,NextResponse} from 'next/server';
export function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('amb')||'';
 const r=NextResponse.redirect(new URL('/auth?mode=signup',process.env.APP_URL||req.url));
 if(/^NET-AMB-[A-F0-9]{32}$/.test(code)){
  r.cookies.set('nn_amb',code,{httpOnly:true,secure:new URL(process.env.APP_URL||req.url).protocol==='https:',sameSite:'lax',path:'/',maxAge:604800});
  r.cookies.delete('nn_invite');
 }
 return r;
}
