import 'server-only';
import {accessToken,currentUser,rest,live} from './supabase';
export type Campaign={id:string;full_name:string;email:string;phone:string;image_url:string;community_name:string;community_type:string;audience_size:number;ambassador_code:string;status:string;campaign_id:string;campaign_name:string;objectives:string;registration_target:number;activation_target:number;start_date:string;end_date:string;agreed_fee:number;currency:string;campaign_status:string;instructions:string;materials:string;verification_requirements:string;verified:number;activated:number;starter:number;standard:number;premium:number;daily:{day:string;count:number}[];weekly:{week:string;count:number}[];compensation:{status:string;deliverables:string;verification_status:string;notes:string;paid_at:string|null}|null;activity:{id:string;activity_type:string;description:string;created_at:string}[]};
export async function ambassadorSession(){
 if(!live())return null;
 const token=await accessToken();if(!token)return null;
 const user=await currentUser(token);if(!user)return null;
 return {token,user};
}
export async function ambassadorRows(token:string,admin=false):Promise<Campaign[]>{
 return await rest(admin?'rpc/ambassador_report':'rpc/my_ambassador_report',token,{});
}
export function progress(c:Campaign){return Math.min(100,Math.round(c.verified/c.registration_target*1000)/10)}
export function daysLeft(c:Campaign){return Math.max(0,Math.ceil((Date.parse(c.end_date+'T23:59:59Z')-Date.now())/86400000))}
export function referralLink(code:string){return (process.env.APP_URL||'http://localhost:3000').replace(/\/$/,'')+'/register?amb='+encodeURIComponent(code)}
