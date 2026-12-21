import {NextRequest,NextResponse} from 'next/server';
export function GET(req:NextRequest){
 const r=NextResponse.redirect(new URL('/onboarding',process.env.APP_URL||req.url));
 r.headers.set('Cache-Control','no-store');
 return r;
}
