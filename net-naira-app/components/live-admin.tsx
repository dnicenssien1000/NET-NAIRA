import Link from 'next/link';
import {LayoutDashboard,Users,BookOpen,ClipboardList,Download,LogOut,ShieldCheck} from 'lucide-react';
import {accessToken,currentUser,rest} from '../lib/supabase';
import {formatDate} from '../lib/simulation';
import {toggleScenario} from '../app/admin/actions';
import {signOut} from '../app/auth/actions';
import GuidedTour from './guided-tour';
type Profile={id:string;display_name:string;created_at:string};
type ResponseRow={user_id:string;scenario_id:number;choice:number;created_at:string};
type ScenarioRow={id:number;title:string;active:boolean};
type Audit={id:string;action:string;target:string;created_at:string};
export default async function LiveAdmin({tab:requested}:{tab?:string}){
  const token=await accessToken(),user=await currentUser(token);
  if(!token||!user)return <main className="admin-login"><section className="panel"><div className="scenario-body"><h2>Administrator access</h2><p>Sign in with an authorised account.</p><Link className="primary-button" href="/auth?mode=login">Sign in</Link></div></section></main>;
  if(user.app_metadata?.role!=='admin')return <main className="admin-login"><section className="panel"><div className="scenario-body"><h2>Access restricted</h2><p>This account does not have administrator access.</p><Link className="ui-button" href="/workspace/overview">Return to workspace</Link></div></section></main>;
  const tab=['overview','participants','scenarios','audit'].includes(requested||'')?requested!:'overview';
  let profiles:Profile[]=[],responses:ResponseRow[]=[],scenarios:ScenarioRow[]=[],audit:Audit[]=[],error=false;
  try{
    [profiles,responses,scenarios,audit]=await Promise.all([
      rest('profiles?select=id,display_name,created_at&order=created_at.desc&limit=1000',token),
      rest('scenario_responses?select=user_id,scenario_id,choice,created_at&limit=1000',token),
      rest('scenarios?select=id,title,active&order=id.asc',token),
      rest('admin_audit?select=id,action,target,created_at&order=created_at.desc&limit=1000',token)
    ]);
  }catch{error=true}
  const tabs=[['overview','Overview',LayoutDashboard],['participants','Participants',Users],['scenarios','Scenarios',BookOpen],['audit','Audit log',ClipboardList]] as const;
  const active=new Set(responses.filter(r=>Date.now()-new Date(r.created_at).getTime()<=7*86400000).map(r=>r.user_id)).size;
  const completion=profiles.length?Math.min(100,Math.round(responses.length/(profiles.length*4)*100)):0;
  const recognition=responses.length?Math.round(responses.filter(r=>r.choice===1).length/responses.length*100):0;
  return <div className="app-shell"><aside className="app-sidebar admin-sidebar"><div className="sidebar-brand"><span className="app-brand">NET <b>NAIRA</b></span></div><div className="nav-label">Administration</div><nav>{tabs.map(([id,label,Icon])=><Link key={id} href={'/admin?tab='+id} className={'side-link '+(tab===id?'selected':'')}><Icon size={18}/>{label}</Link>)}<Link href="/admin/ambassadors" className="side-link"><Users size={18}/> Ambassador management</Link><Link href="/admin/countdown" className="side-link"><LayoutDashboard size={18}/> Program countdown</Link><Link href="/admin/payments" className="side-link"><ShieldCheck size={18}/> Payment setup</Link><Link href="/admin/college" className="side-link"><BookOpen size={18}/> College</Link></nav><form className="sidebar-bottom" action={signOut}><button className="side-link"><LogOut size={17}/> Sign out</button></form></aside>
  <div className="app-main"><header className="app-top"><div className="breadcrumb">Administration / {tabs.find(t=>t[0]===tab)?.[1]}</div><Link href="/workspace/overview" className="top-link">Participant view</Link></header><main className="app-content">{tab==='overview'&&<GuidedTour audience="admin" userKey={user.id}/>}<div className="disclosure"><ShieldCheck size={17}/> Restricted research workspace · Financial awareness data</div><div className="page-header"><div className="eyeline">ADMINISTRATION</div><h1>{tabs.find(t=>t[0]===tab)?.[1]}</h1></div>
  {error?<p className="error-state" role="alert">Research data could not be loaded. Refresh to try again.</p>:<>
  {tab==='overview'&&<><div className="summary-grid"><section className="panel"><div className="panel-head"><h2>Participants</h2></div><div className="summary-body"><div className="balance-value">{profiles.length}</div><span className="muted-label">{active} active in the last 7 days</span></div></section><section className="panel"><div className="panel-head"><h2>Scenario completion</h2></div><div className="summary-body"><div className="balance-value">{completion}%</div><div className="progress-track"><span style={{width:completion+'%'}}/></div><span className="muted-label">{responses.length} decisions recorded</span></div></section></div>
    <section className="panel"><div className="panel-head"><h2>Scenario performance</h2><span className="muted-label">{recognition}% recognised</span></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Scenario</th><th className="num">Decisions</th><th className="num">Recognised</th></tr></thead><tbody>{scenarios.map(s=>{const rows=responses.filter(r=>r.scenario_id===s.id);return <tr key={s.id}><td>{s.title}</td><td className="num">{rows.length}</td><td className="num">{rows.length?Math.round(rows.filter(r=>r.choice===1).length/rows.length*100)+'%':'—'}</td></tr>})}</tbody></table></div></section>
    <section className="panel"><div className="panel-head"><h2>Research export</h2><a href="/api/admin/export" className="ui-button"><Download size={15}/> Export CSV</a></div><div className="summary-body muted-label">Overview metrics use up to 1,000 records per query. Export contains learning events.</div></section></>}
  {tab==='participants'&&<section className="panel"><div className="panel-head"><h2>Participant records</h2></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Participant</th><th>Created</th><th>Decisions</th></tr></thead><tbody>{profiles.map(p=><tr key={p.id}><td>{p.display_name}</td><td>{formatDate(p.created_at)}</td><td>{responses.filter(r=>r.user_id===p.id).length}</td></tr>)}</tbody></table></div>{!profiles.length&&<div className="empty-state">No participants enrolled.</div>}</section>}
  {tab==='scenarios'&&<section className="panel"><div className="panel-head"><h2>Scenario availability</h2></div>{scenarios.map(s=><div className="report-list" key={s.id}><div><span>{s.title} · {s.active?'Enabled':'Disabled'}</span><form action={toggleScenario}><input type="hidden" name="index" value={s.id}/><button className="ui-button">{s.active?'Disable':'Enable'}</button></form></div></div>)}</section>}
  {tab==='audit'&&<section className="panel"><div className="panel-head"><h2>Audit log</h2></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Date</th><th>Action</th><th>Target</th></tr></thead><tbody>{audit.map(a=><tr key={a.id}><td>{formatDate(a.created_at)}</td><td>{a.action}</td><td>{a.target}</td></tr>)}</tbody></table></div>{!audit.length&&<div className="empty-state">No administrator changes recorded.</div>}</section>}
  </>}</main></div></div>
}


