import Link from 'next/link';
import {redirect} from 'next/navigation';
import {ambassadorSession,ambassadorRows} from '../../lib/ambassador';
import {CampaignView} from '../../components/ambassador-view';
import {signOut} from '../auth/actions';
import {rest} from '../../lib/supabase';
export const dynamic='force-dynamic';
export default async function Ambassador(){
 const s=await ambassadorSession();if(!s)redirect('/auth?mode=login');
 await rest('rpc/accept_ambassador_invite',s.token,{});
 const rows=await ambassadorRows(s.token);
 if(!rows.length)return <main className="app-content"><h1>Ambassador access</h1><p>No active ambassador account is linked to this email.</p><Link href="/workspace/overview">Participant workspace</Link></main>;
 return <div className="app-shell"><aside className="app-sidebar admin-sidebar"><div className="sidebar-brand"><span className="app-brand">NET <b>NAIRA</b></span></div><div className="nav-label">Ambassador portal</div><nav><a className="side-link selected" href="#overview">Overview</a><a className="side-link" href="#analytics">Analytics</a><a className="side-link" href="#campaign">Campaign</a><a className="side-link" href="#reports">Reports</a></nav><form className="sidebar-bottom" action={signOut}><button className="side-link">Sign out</button></form></aside><div className="app-main"><header className="app-top">Ambassador portal</header><main className="app-content">{rows.map(r=><CampaignView key={r.campaign_id} row={r}/>)}</main></div></div>;
}
