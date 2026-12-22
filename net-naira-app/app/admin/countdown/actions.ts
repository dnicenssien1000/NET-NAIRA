'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {accessToken,currentUser,rest} from '../../../lib/supabase';
export async function manageCountdown(form:FormData){
 const token=await accessToken(),user=await currentUser(token);
 if(!token||user?.app_metadata?.role!=='admin')redirect('/auth?mode=login');
 const action=String(form.get('action')),days=Number(form.get('days'));
 if(!['start','reset'].includes(action)||!Number.isInteger(days)||days<1||days>3650)redirect('/admin/countdown?error=invalid');
 try{await rest('rpc/manage_program_countdown',token,{p_action:action,p_days:days})}
 catch{redirect('/admin/countdown?error=save')}
 revalidatePath('/','layout');redirect('/admin/countdown?saved=1');
}
