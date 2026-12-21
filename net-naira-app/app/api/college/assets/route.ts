import {sameOrigin} from '../../../../lib/origin';
import {headers} from 'next/headers';
import {accessToken,currentUser,live,supa} from '../../../../lib/supabase';
export const dynamic='force-dynamic';
const valid=/^[0-9a-f-]{36}\.(jpg|png|webp|pdf|mp4)$/i;
function format(bytes:Buffer):[string,string]|null{
 if(bytes.subarray(0,3).equals(Buffer.from([255,216,255])))return ['jpg','image/jpeg'];
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return ['png','image/png'];
 if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return ['webp','image/webp'];
 if(bytes.toString('ascii',0,5)==='%PDF-')return ['pdf','application/pdf'];
 if(bytes.toString('ascii',4,8)==='ftyp')return ['mp4','video/mp4'];
 return null;
}
export async function POST(req:Request){
 const h=await headers();if(!sameOrigin(h.get('origin'),req.url))return Response.json({error:'Invalid origin'},{status:403});
 if(!live())return Response.json({error:'Storage not configured'},{status:503});
 try{
  const token=await accessToken(),user=await currentUser(token);
  if(!token||user?.app_metadata?.role!=='admin')return Response.json({error:'Administrator required'},{status:403});
  if(Number(h.get('content-length')||0)>21000000)return Response.json({error:'File too large'},{status:413});
  const file=(await req.formData()).get('file');
  if(!(file instanceof File)||file.size>20971520||file.size===0)return Response.json({error:'Choose a file up to 20 MB'},{status:400});
  const bytes=Buffer.from(await file.arrayBuffer()),kind=format(bytes);
  if(!kind)return Response.json({error:'Only JPEG, PNG, WebP, PDF and MP4 are supported'},{status:400});
  const path=crypto.randomUUID()+'.'+kind[0];
  const r=await supa('/storage/v1/object/education-assets/'+path,{method:'POST',body:bytes,headers:{'Content-Type':kind[1]}},token);
  if(!r.ok)throw Error();
  return Response.json({path});
 }catch{return Response.json({error:'Upload failed. Check storage permissions.'},{status:503})}
}
export async function GET(req:Request){
 const path=new URL(req.url).searchParams.get('path')||'';
 if(!live()||!valid.test(path))return new Response('Invalid asset',{status:400});
 try{
  const token=await accessToken();if(!token||!await currentUser(token))return new Response('Sign in required',{status:401});
  const r=await supa('/storage/v1/object/sign/education-assets/'+path,{method:'POST',body:JSON.stringify({expiresIn:60})},token);
  if(!r.ok)return new Response('Access denied',{status:403});
  const data=await r.json(),signed=data.signedURL||data.signedUrl;
  if(typeof signed!=='string'||!signed.startsWith('/'))throw Error();
  return Response.redirect(process.env.SUPABASE_URL!.replace(/\/$/,'')+'/storage/v1'+signed,302);
 }catch{return new Response('Asset unavailable',{status:503})}
}
