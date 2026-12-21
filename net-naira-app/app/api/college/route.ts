import {sameOrigin} from '../../../lib/origin';
import {headers} from 'next/headers';
import {accessToken,currentUser,live,rest} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){
 if(!live())return Response.json({error:'Connect Supabase to use the course catalogue.'},{status:503});
 try{
  const token=await accessToken(),user=await currentUser(token);
  if(!token||!user)return Response.json({error:'Sign in required'},{status:401});
  const [categories,courses,enrolments,lessons,progress]=await Promise.all([
   rest('course_categories?select=*&order=name',token),
   rest('education_courses?select=*&order=updated_at.desc',token),
   rest('education_enrolments?select=course_id&user_id=eq.'+user.id,token),
   rest('education_lessons?select=*&active=eq.true&order=position',token),
   rest('education_progress?select=lesson_id&user_id=eq.'+user.id,token)
  ]);
  return Response.json({categories,courses,enrolments,lessons,progress,admin:user.app_metadata?.role==='admin'},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Course catalogue unavailable. Check migration 004.'},{status:503})}
}
export async function POST(req:Request){
 const h=await headers();if(!sameOrigin(h.get('origin'),req.url))return Response.json({error:'Invalid origin'},{status:403});
 if(!live())return Response.json({error:'Database not configured'},{status:503});
 try{
  const token=await accessToken(),user=await currentUser(token);
  if(!token||!user)return Response.json({error:'Sign in required'},{status:401});
  const raw=await req.text();if(raw.length>150000)return Response.json({error:'Request too large'},{status:413});
  const data=JSON.parse(raw);
  if(data.action==='save'){
   if(user.app_metadata?.role!=='admin')return Response.json({error:'Administrator required'},{status:403});
   const id=await rest('rpc/save_education_course',token,{p_course:data.course,p_lessons:data.lessons});
   return Response.json({ok:true,id});
  }
  if(data.action==='enrol'&&typeof data.id==='string'){
   await rest('rpc/enrol_education_course',token,{p_course:data.id});return Response.json({ok:true});
  }
  if(data.action==='complete'&&typeof data.id==='string'){
   await rest('rpc/complete_education_lesson',token,{p_lesson:data.id});return Response.json({ok:true});
  }
  return Response.json({error:'Invalid action'},{status:400});
 }catch{return Response.json({error:'Course change could not be saved. Check the fields and permissions.'},{status:400})}
}
