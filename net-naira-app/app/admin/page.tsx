import Link from 'next/link';
import {redirect} from 'next/navigation';
import {authorised,configured,readAdmin} from '../../lib/admin';
import {sampleSession,scenarios,recognised,formatDate} from '../../lib/simulation';
import {login,logout,toggleScenario} from './actions';
import {LayoutDashboard,Users,BookOpen,ClipboardList,Download,LogOut,ShieldCheck} from 'lucide-react';
import {live} from '../../lib/supabase';
import LiveAdmin from '../../components/live-admin';
import GuidedTour from '../../components/guided-tour';
export const dynamic='force-dynamic';
export default async function Admin({searchParams}:{searchParams:Promise<{tab?:string;error?:string}>}){
  const q=await searchParams;
  if(live())return <LiveAdmin tab={q.tab}/>;
  if(!await authorised())return <main className="admin-login"><section className="panel"><div className="panel-head"><h2>Administrator access</h2></div><div className="scenario-body"><ShieldCheck size={24}/><h3>Sign in to the admin workspace</h3>
    {!configured()?<p>Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET on the server to enable administrator access.</p>:<form className="settings-form" action={login}><label>Admin password<input type="password" name="password" required autoComplete="current-password"/></label><button className="primary-button">Sign in</button></form>}
    {q.error&&<p role="alert" className="error-state">{q.error==='rate'?'Too many attempts. Try again in a minute.':'Sign-in was unsuccessful.'}</p>}
    <Link className="sub-link" href="/">Return to public site</Link></div></section></main>;
  const tab=['overview','participants','scenarios','audit'].includes(q.tab||'')?q.tab!:'overview';
  const state=await readAdmin(),demo=sampleSession();
  const tabs=[['overview','Overview',LayoutDashboard],['participants','Participants',Users],['scenarios','Scenarios',BookOpen],['audit','Audit log',ClipboardList]] as const;
  return <div className="app-shell"><aside className="app-sidebar admin-sidebar"><div className="sidebar-brand"><span className="app-brand">NET <b>NAIRA</b></span></div><div className="nav-label">Administration</div><nav>{tabs.map(([id,label,Icon])=><Link key={id} href={'/admin?tab='+id} className={'side-link '+(tab===id?'selected':'')}><Icon size={18}/>{label}</Link>)}<Link href="/admin/college" className="side-link"><BookOpen size={18}/> College</Link></nav><form className="sidebar-bottom" action={logout}><button className="side-link"><LogOut size={17}/> Sign out</button></form></aside>
    <div className="app-main"><header className="app-top"><div className="breadcrumb">Administration <strong> / {tabs.find(t=>t[0]===tab)?.[1]}</strong></div><Link href="/">Public site</Link></header><main className="app-content">{tab==='overview'&&<GuidedTour audience="admin" userKey="local-admin"/>}<div className="disclosure"><ShieldCheck size={17}/> Administrator preview · Sample research data only. No live participant database is connected.</div>
      <div className="page-header"><div className="eyeline">ADMINISTRATION</div><h1>{tabs.find(t=>t[0]===tab)?.[1]}</h1><p>Review the local demonstration workspace.</p></div>
      {tab==='overview'&&<><div className="summary-grid"><section className="panel"><div className="panel-head"><h2>Sample participants</h2></div><div className="summary-body"><div className="balance-value">1</div><span className="muted-label">Illustrative record</span></div></section><section className="panel"><div className="panel-head"><h2>Sample completion</h2></div><div className="summary-body"><div className="balance-value">50%</div><div className="progress-track"><span style={{width:'50%'}}/></div></div></section></div><section className="panel"><div className="panel-head"><h2>Research summary</h2><a href="/api/admin/export" className="ui-button"><Download size={15}/> Export sample CSV</a></div><div className="summary-body">{recognised(demo)} of {demo.responses.length} sample decisions recognised a warning sign.</div></section></>}
      {tab==='participants'&&<section className="panel"><div className="panel-head"><h2>Sample participants</h2></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Participant</th><th>Created</th><th>Decisions</th><th>Status</th></tr></thead><tbody><tr><td>{demo.name}</td><td>{formatDate(demo.created)}</td><td>{demo.responses.length}</td><td>Illustrative</td></tr></tbody></table></div></section>}
      {tab==='scenarios'&&<section className="panel"><div className="panel-head"><h2>Scenario availability</h2></div>{scenarios.map((s,i)=><div className="report-list" key={s.title}><div><span>{s.title} · {state.enabled[i]?'Enabled':'Disabled'}</span><form action={toggleScenario}><input type="hidden" name="index" value={i}/><button className="ui-button">{state.enabled[i]?'Disable':'Enable'}</button></form></div></div>)}<p className="summary-body muted-label">Availability is stored locally on the server and applies to new scenario decisions.</p></section>}
      {tab==='audit'&&<section className="panel"><div className="panel-head"><h2>Administrator audit log</h2></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Date</th><th>Action</th><th>Target</th></tr></thead><tbody>{state.audit.map((e,i)=><tr key={i}><td>{formatDate(e.date)}</td><td>{e.action}</td><td>{e.target}</td></tr>)}</tbody></table></div></section>}
    </main></div></div>
}



