import {NextRequest,NextResponse} from 'next/server';
export function middleware(req:NextRequest){
 if(process.env.VERCEL==='1'&&(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)){
   if(req.nextUrl.pathname.startsWith('/api/'))return NextResponse.json({error:'Database configuration required'},{status:503});
   return new NextResponse('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NET NAIRA setup</title><body style="font-family:system-ui;max-width:42rem;margin:12vh auto;padding:1rem"><h1>NET NAIRA is being configured</h1><p>The database connection is not ready. Please try again later.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
 }
 return NextResponse.next();
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
