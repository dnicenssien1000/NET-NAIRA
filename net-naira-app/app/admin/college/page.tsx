import Link from 'next/link';
import {accessToken,currentUser,live} from '../../../lib/supabase';
import College from '../../../components/college';
export const dynamic='force-dynamic';
export default async function AdminCollege(){
 if(!live())return <main className="admin-login"><section className="editorial-block"><h1>College management</h1><p>Connect Supabase and apply migration 004 to manage courses.</p><Link className="ui-button" href="/admin">Return to administration</Link></section></main>;
 const token=await accessToken(),user=await currentUser(token);
 if(!user)return <main className="admin-login"><h1>Administrator sign-in required</h1><Link className="primary-button" href="/auth?mode=login">Sign in</Link></main>;
 if(user.app_metadata?.role!=='admin')return <main className="admin-login"><h1>Access restricted</h1><Link className="ui-button" href="/workspace/overview">Return to workspace</Link></main>;
 return <div className="app-shell"><aside className="app-sidebar admin-sidebar"><div className="sidebar-brand"><span className="app-brand">NET <b>NAIRA</b></span></div><div className="nav-label">Administration</div><nav>
  <Link className="side-link" href="/admin">Overview</Link><Link className="side-link" href="/admin?tab=participants">Participants</Link>
  <Link className="side-link selected" href="/admin/college" aria-current="page">College</Link>
  <Link className="side-link" href="/admin?tab=scenarios">Scenarios</Link><Link className="side-link" href="/admin?tab=audit">Audit log</Link>
 </nav></aside><div className="app-main"><header className="app-top"><div className="breadcrumb">Administration / College</div><Link href="/workspace/college" className="top-link">Participant view</Link></header>
 <main className="app-content"><div className="page-header"><div className="eyeline">ADMINISTRATION / EDUCATION</div><h1>College management</h1><p>Create and publish free educational courses.</p></div><College management/></main></div></div>
}
