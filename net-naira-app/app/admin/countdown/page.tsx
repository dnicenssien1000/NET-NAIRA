import Link from 'next/link';
import {accessToken,currentUser,rest} from '../../../lib/supabase';
import {programEvent} from '../../../lib/program-event';
export const dynamic='force-dynamic';
export default async function CountdownAdmin({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}){
 const token=await accessToken(),user=await currentUser(token);
 if(!token||user?.app_metadata?.role!=='admin')return <main className="admin-login"><section className="panel"><div className="scenario-body"><h2>Administrator access required</h2><Link href="/auth?mode=login">Sign in</Link></div></section></main>;
 const event=programEvent();
 return <main className="admin-login"><section className="panel"><div className="panel-head"><h2>Programme event</h2></div><div className="scenario-body">
 <Link href="/admin">Back to administration</Link>
 {event?<><h3>{event.name}</h3><p>Event date {new Date(event.ends_at).toUTCString()}</p><p>{event.action}</p></>:<p>No upcoming event is configured. The countdown is hidden.</p>}
 <p>To schedule an event, set PROGRAM_EVENT_NAME, PROGRAM_EVENT_DATE and PROGRAM_EVENT_ACTION in the deployment environment. Use a fixed ISO date with a timezone.</p>
 </div></section></main>;
}
