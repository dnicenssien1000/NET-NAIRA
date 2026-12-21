import {sameOrigin} from '../../../lib/origin';
import {accessToken,clearTokens,currentUser,live,rest,supa} from '../../../lib/supabase';
import {type Session,scenarios} from '../../../lib/simulation';
import {headers} from 'next/headers';
import {validLearningPath} from '../../../lib/learning-path';
import {onboardingStatus} from '../../../lib/onboarding';
export const dynamic='force-dynamic';
async function tokenForRequest(){
  let token=await accessToken(true);
  if(token&&await currentUser(token))return token;
  await clearTokens();return undefined;
}
async function load(token:string):Promise<Session|null>{
  const user=await currentUser(token);if(!user)return null;const uid=user.id;
  const [profiles,accounts,responses,events]=await Promise.all([
    rest('profiles?select=id,display_name,created_at&id=eq.'+uid,token),
    rest('simulation_accounts?select=id,tier_id,created_at&user_id=eq.'+uid,token),
    rest('scenario_responses?select=scenario_id,choice,created_at&user_id=eq.'+uid+'&order=created_at.asc',token),
    rest('simulation_events?select=id,scenario_id,description,category,points,created_at&user_id=eq.'+uid+'&order=created_at.desc',token)
  ]);
  if(!profiles[0]||!accounts[0])return null;
  return {name:profiles[0].display_name,created:accounts[0].created_at,consent:true,tier:accounts[0].tier_id,accountId:accounts[0].id,learningPath:validLearningPath(user.user_metadata?.learning_path)?user.user_metadata.learning_path:'Starter',
    responses:responses.map((r:{scenario_id:number;choice:number;created_at:string})=>({scenario:r.scenario_id,choice:r.choice,date:r.created_at})),
    events:events.map((e:{id:string;scenario_id:number;description:string;category:'Activity'|'Learning'|'System';points:number;created_at:string})=>({id:e.id,date:e.created_at,description:e.description,category:e.category,points:e.points,detail:scenarios[e.scenario_id]?.feedback||'Learning event.'}))};
}
async function needsOnboarding(token:string){
 const user=await currentUser(token);if(!user||user.app_metadata?.role==='admin')return false;
 return !((await onboardingStatus(token,user.id))?.onboarding_completed_at);
}
export async function GET(){
  if(!live())return Response.json({live:false});
  try{const token=await tokenForRequest();if(!token)return Response.json({error:'Sign in required'},{status:401});
    if(await needsOnboarding(token))return Response.json({error:'Membership selection required'},{status:428});
    const session=await load(token);return session?Response.json({live:true,session}):Response.json({error:'Enrolment required'},{status:409});
  }catch{return Response.json({error:'Unable to load workspace'},{status:500})}
}
export async function POST(request:Request){
  const h=await headers(),origin=h.get('origin');
  if(!sameOrigin(origin,request.url))return Response.json({error:'Invalid origin'},{status:403});
  if(!live())return Response.json({error:'Backend not configured'},{status:503});
  try{const token=await tokenForRequest();if(!token)return Response.json({error:'Sign in required'},{status:401});
    if(await needsOnboarding(token))return Response.json({error:'Membership selection required'},{status:428});
    const data=await request.json();
    if(data.action==='complete'&&Number.isInteger(data.scenario)&&Number.isInteger(data.choice)){
      await rest('rpc/complete_simulation',token,{p_scenario:data.scenario,p_choice:data.choice});
    }else if(data.action==='name'&&typeof data.name==='string'&&data.name.trim().length<=60&&data.name.trim().length>0){
      await rest('rpc/update_display_name',token,{p_name:data.name.trim()});
    }else if(data.action==='learning_path'&&validLearningPath(data.path)){
      const response=await supa('/auth/v1/user',{method:'PUT',body:JSON.stringify({data:{learning_path:data.path}})},token);
      if(!response.ok)throw new Error('Preference update failed');
    }else return Response.json({error:'Invalid request'},{status:400});
    return Response.json({session:await load(token)});
  }catch{return Response.json({error:'Unable to save this change. It may already be recorded.'},{status:400})}
}
