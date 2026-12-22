import Link from 'next/link';
import {accessToken,currentUser,rest} from '../../../lib/supabase';
import {manageCountdown} from './actions';
export const dynamic='force-dynamic';
export default async function CountdownAdmin({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}){
 const token=await accessToken(),user=await currentUser(token);
 if(!token||user?.app_metadata?.role!=='admin')return <main className="admin-login"><section className="panel"><div className="scenario-body"><h2>Administrator access required</h2><Link href="/auth?mode=login">Sign in</Link></div></section></main>;
 const q=await searchParams;
 let data:{duration_days:number;ends_at:string|null}={duration_days:30,ends_at:null},error=false;
 try{const rows=await rest('program_countdown?id=eq.1&select=duration_days,ends_at',token);if(!rows[0])throw Error();data=rows[0]}catch{error=true}
 return <main className="admin-login"><section className="panel"><div className="panel-head"><h2>Program countdown</h2></div><div className="scenario-body">
 <Link href="/admin">Back to administration</Link>
 {error?<p role="alert">Countdown settings could not be loaded. Apply migration 009 in Supabase.</p>:<>
 <p>Status {data.ends_at?(Date.parse(data.ends_at)>Date.now()?'Running':'Ended'):'Awaiting launch'}</p>
 {data.ends_at&&<p>Ends {new Date(data.ends_at).toUTCString()}</p>}
 {q.saved&&<p role="status">Countdown settings saved.</p>}{q.error&&<p role="alert">Could not save settings. Check the duration and database setup.</p>}
 <form className="settings-form" action={manageCountdown}><label>Duration in days<input name="days" type="number" min="1" max="3650" required defaultValue={data.duration_days}/></label>
 <button className="primary-button" name="action" value="start">{data.ends_at?'Restart countdown':'Start countdown'}</button>
 <button className="ui-button" name="action" value="reset">Reset to awaiting launch</button></form>
 <p>Starting sets the end time for everyone. Resetting stops the countdown.</p></>}
 </div></section></main>;
}
