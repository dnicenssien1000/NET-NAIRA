'use client';
import ProgramCountdown from './program-countdown';
import {EditorialOverview,NetworkCentre,Rankings,Community,Memberships} from './editorial';
import GuidedTour from './guided-tour';
import College from './college';
import {learningPaths,pathDescriptions,type LearningPath} from '../lib/learning-path';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {signOut,deleteAccount} from '../app/auth/actions';
import {LayoutDashboard,Wallet,ArrowLeftRight,BookOpen,Users,GraduationCap,ChartNoAxesCombined,Settings, CircleHelp,Menu,X,ChevronDown,ChevronRight,Search,ShieldCheck,Check,Clock,ArrowUpDown,PanelLeftClose,Download,ArrowLeft,ArrowRight,FileText,LogOut,Info} from 'lucide-react';
import {type Session,type EventRecord,scenarios,storageKey,disclosure,newSession,completeScenario,balance,recognised,formatDate,sampleSession} from '../lib/simulation';

const groups=[
  {label:'Your space',items:[['overview','Overview',LayoutDashboard],['account','My Account',Wallet],['activity','Activity',ArrowLeftRight]]},
  {label:'The network',items:[['referrals','Referral Centre',Users],['rankings','Rankings',ChartNoAxesCombined],['community','Community',Users]]},
  {label:'Experience',items:[['scenarios','Scenario Room',BookOpen],['learn','Knowledge Centre',GraduationCap],['college','College',GraduationCap],['reports','My Progress',ChartNoAxesCombined]]},
  {label:'Account',items:[['settings','Settings',Settings],['help','Help and Support',CircleHelp]]}
] as const;
const titles:Record<string,string>={overview:'Overview',account:'My Account',activity:'Activity',scenarios:'Scenario Room',referrals:'Referral Centre',rankings:'Rankings',community:'Community',learn:'Knowledge Centre',college:'College',reports:'My Progress',settings:'Settings',help:'Help and Support'};
const intros:Record<string,string>={overview:'Your financial-awareness workspace.',account:'Your participant identity and learning access.',activity:'Your chronological learning ledger.',scenarios:'Evaluate evidence, make a decision and review the reasoning.',referrals:'Follow your community milestones and invitations.',rankings:'Learning performance and network participation, tracked separately.',community:'Explore community participation and recognition.',learn:'Explore financial concepts and develop better decision-making habits.',college:'Browse free educational courses and track your lessons.',reports:'Review your decisions and learning progress.',settings:'Manage your participant profile.',help:'Find guidance for using NET NAIRA.'};
const sections=groups.flatMap(g=>g.items.map(i=>i[0]));
const points=(n:number)=>new Intl.NumberFormat('en-GB').format(n)+' pts';
function Brand(){return <span className="app-brand"><span className="brand-symbol"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 25V7l18 18V7" stroke="white" strokeWidth="2.5"/>{[[7,7],[7,16],[7,25],[16,16],[25,16],[25,25]].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="2.6" fill="white"/>)}<circle cx="25" cy="7" r="3" fill="#F2B705"/></svg></span><span>NET <b>NAIRA</b></span></span>}
function Badge({children}:{children:React.ReactNode}){return <span className="status-badge"><i/>{children}</span>}
function Panel({title,action,children}:{title:string;action?:React.ReactNode;children:React.ReactNode}){return <section className="panel"><div className="panel-head"><h2>{title}</h2>{action}</div>{children}</section>}
function Progress({value}:{value:number}){return <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span style={{width:value+'%'}}/></div>}
function Empty({title,children}:{title:string;children:React.ReactNode}){return <div className="empty-state"><FileText size={22}/><strong>{title}</strong><div>{children}</div></div>}
function PageHeader({section,name}:{section:string;name:string}){return <div className="page-header"><div><div className="eyeline">NET NAIRA / {section==='overview'?'YOUR SPACE':titles[section].toUpperCase()}</div><h1>{section==='overview'?'Welcome, '+name+'.':titles[section]}</h1><p>{intros[section]}</p></div></div>}
function Shell({section,s,children}:{section:string;s:Session;children:React.ReactNode}){
  const [open,setOpen]=useState(false);
  useEffect(()=>{setOpen(false)},[section]);
  useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[open]);
  return <div className="app-shell">
    {open&&<button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setOpen(false)}/>}
    <aside className={'app-sidebar '+(open?'is-open':'')}>
      <Link href="/workspace/overview" className="sidebar-brand"><Brand/></Link>
      <button className="sidebar-close icon-button" onClick={()=>setOpen(false)} aria-label="Close navigation"><X size={19}/></button>
      <nav aria-label="Workspace navigation">{groups.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([id,label,Icon])=><Link key={id} href={'/workspace/'+id} aria-current={section===id?'page':undefined} className={'side-link '+(section===id?'selected':'')} onClick={()=>setOpen(false)}><Icon size={18} strokeWidth={1.7}/>{label}</Link>)}</div>)}</nav>
      <div className="sidebar-bottom"><Link href="/workspace/settings" className="profile-link"><span className="avatar">{s.name.slice(0,1).toUpperCase()}</span><span><strong>{s.name}</strong><small>Learning workspace</small></span><ChevronDown size={15}/></Link></div>
    </aside>
    <div className="app-main"><header className="app-top"><button className="icon-button menu-toggle" onClick={()=>setOpen(true)} aria-label="Open navigation" aria-expanded={open}><Menu size={21}/></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><strong>{titles[section]}</strong></div><Link href="/" className="top-link">Public site <ArrowRight size={14}/></Link></header>
      <div className="app-content"><ProgramCountdown/>{section==='overview'&&<GuidedTour audience="participant" userKey={s.accountId||s.name}/>}<div className="disclosure"><ShieldCheck size={17}/><span>{disclosure}</span></div>{children}</div>
    </div>
  </div>
}
function ActivityTable({events,compact=false}:{events:EventRecord[];compact?:boolean}){
  const [query,setQuery]=useState(''),[category,setCategory]=useState('All categories'),[range,setRange]=useState('All dates'),[sort,setSort]=useState<'date'|'points'>('date'),[asc,setAsc]=useState(false),[page,setPage]=useState(0),[detail,setDetail]=useState<EventRecord|null>(null);
  const closeRef=useRef<HTMLButtonElement>(null),triggerRef=useRef<HTMLButtonElement|null>(null),drawerRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(!detail)return;closeRef.current?.focus();const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setDetail(null);if(e.key==='Tab'){
      const items=drawerRef.current?.querySelectorAll<HTMLElement>('button,a[href],input,select,[tabindex="0"]');if(!items?.length)return;
      const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }};window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);document.body.style.overflow=previous;triggerRef.current?.focus()}},[detail]);
  const rows=useMemo(()=>events.filter(e=>{
    const age=Date.now()-new Date(e.date).getTime();
    return (e.description+' '+e.category).toLowerCase().includes(query.toLowerCase())&&(category==='All categories'||e.category===category)&&(range==='All dates'||age<=Number(range)*86400000);
  }).sort((a,b)=>(sort==='date'?new Date(a.date).getTime()-new Date(b.date).getTime():a.points-b.points)*(asc?1:-1)),[events,query,category,range,sort,asc]);
  const size=compact?5:8, pages=Math.max(1,Math.ceil(rows.length/size)), safePage=Math.min(page,pages-1);
  function changeSort(key:'date'|'points'){if(sort===key)setAsc(!asc);else{setSort(key);setAsc(false)}setPage(0)}
  return <>
    {!compact&&<div className="filter-bar"><label className="search-field"><Search size={16}/><input aria-label="Search activity" placeholder="Search activity" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>
      <select aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}>{['All categories','Activity','Learning','System'].map(x=><option key={x}>{x}</option>)}</select>
      <select aria-label="Date range" value={range} onChange={e=>{setRange(e.target.value);setPage(0)}}><option>All dates</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div>}
    {rows.length?<><div className="table-scroll"><table className="data-table"><thead><tr><th><button onClick={()=>changeSort('date')}>Date <ArrowUpDown size={13}/></button></th><th>Description</th><th>Category</th><th className="num"><button onClick={()=>changeSort('points')}>Points <ArrowUpDown size={13}/></button></th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{rows.slice(safePage*size,(safePage+1)*size).map(e=><tr key={e.id}><td className="date-cell">{formatDate(e.date)}</td><td className="desc-cell">{e.description}<small>Learning event</small></td><td><span className="category-badge">{e.category}</span></td><td className="num">{e.points>0?'+':''}{points(e.points)}</td><td><button className="row-open" aria-label={'View '+e.description} onClick={ev=>{triggerRef.current=ev.currentTarget;setDetail(e)}}><ChevronRight size={17}/></button></td></tr>)}</tbody></table></div>
      {!compact&&<div className="pagination"><span>Page {safePage+1} of {pages} · {rows.length} events</span><div><button className="ui-button" disabled={safePage===0} onClick={()=>setPage(safePage-1)}>Previous</button><button className="ui-button" disabled={safePage+1>=pages} onClick={()=>setPage(safePage+1)}>Next</button></div></div>}</>:<Empty title="No activity found">Complete a scenario or adjust your filters to see learning events.</Empty>}
    {detail&&<><button className="drawer-backdrop" aria-label="Close details" tabIndex={-1} onClick={()=>setDetail(null)}/><aside ref={drawerRef} className="detail-drawer" role="dialog" aria-modal="true" aria-label="Activity details"><div className="drawer-head"><h2>Activity details</h2><button ref={closeRef} className="icon-button" onClick={()=>setDetail(null)} aria-label="Close details"><X size={20}/></button></div><Badge>Learning event</Badge><h3>{detail.description}</h3><dl className="detail-list"><div><dt>Date</dt><dd>{formatDate(detail.date)}</dd></div><div><dt>Category</dt><dd>{detail.category}</dd></div><div><dt>Points</dt><dd>{points(detail.points)}</dd></div></dl><p>{detail.detail}</p><div className="small-note">LEARNING EVENT · NO CASH VALUE</div></aside></>}
  </>
}
function LearningHighlights(){
 const cards=[['hero.webp','Explore learning','Browse the College catalogue.','/workspace/college'],['sc-referral.webp','Invite friends','Share your referral link and explore your multiplier.','/workspace/referrals'],['sc-claims.webp','Track progress','See your learning activity and milestones.','/workspace/reports'],['sc-social.webp','Community','Explore the NET NAIRA community.','/workspace/community'],['trust.webp','Financial awareness','Explore concepts in the Knowledge Centre.','/workspace/learn']];
 return <section className="panel"><div className="panel-head"><h2>Explore your workspace</h2></div><div className="highlight-grid">{cards.map(([image,title,description,href])=><Link href={href} className="highlight-card" key={title}><img src={'/landing/images/'+image} alt="" loading="lazy"/><div><strong>{title} →</strong><p>{description}</p></div></Link>)}</div></section>;
}
function Overview({s}:{s:Session}){
  const done=s.responses.length,pct=Math.round(done/scenarios.length*100);
  return <><div className="summary-grid"><Panel title="Learning account" action={<Badge>Active</Badge>}><div className="summary-body"><span className="field-label">Learning points balance</span><div className="balance-value">{points(balance(s))}</div><div className="summary-meta"><span>Tier <strong>{s.tier||'Starter'} · {({Starter:1,Standard:2,Premium:3} as Record<string,number>)[s.tier||'Starter']||1}×</strong></span><Link href="/workspace/account">View account <ArrowRight size={14}/></Link></div></div></Panel>
    <Panel title="Learning progress" action={<span className="muted-label">{pct}%</span>}><div className="summary-body"><div className="progress-number">{done}<span> / {scenarios.length} scenarios</span></div><Progress value={pct}/><div className="summary-meta"><span>Recognised <strong>{recognised(s)} warning signs</strong></span><Link href="/workspace/scenarios">Continue <ArrowRight size={14}/></Link></div></div></Panel></div>
    <LearningHighlights/><Panel title="Recent activity" action={<Link className="sub-link" href="/workspace/activity">View all <ArrowRight size={15}/></Link>}><ActivityTable events={s.events} compact/></Panel>
    <div className="context-line"><Clock size={15}/> {s.events[0]?'Last activity '+formatDate(s.events[0].date):'No activity recorded yet'}</div>
  </>
}
function Account({s,onPath}:{s:Session;onPath:(path:LearningPath)=>Promise<boolean>}){
 const [path,setPath]=useState<LearningPath>((learningPaths.find(x=>x===s.learningPath))||'Starter');
 const [message,setMessage]=useState(''),[saving,setSaving]=useState(false);
 return <><Memberships tier={s.tier}/><Panel title="Learning level"><form className="account-path-form" onSubmit={async e=>{e.preventDefault();setSaving(true);setMessage('');const ok=await onPath(path);setMessage(ok?'Learning level saved.':'Could not save your learning level. Please try again.');setSaving(false)}}>
 <p>Choose a learning starting point. All levels are free preferences and have no cash value.</p>
 <div className="path-picker">{learningPaths.map(x=><label key={x}><input type="radio" name="account_path" value={x} checked={path===x} onChange={()=>{setPath(x);setMessage('')}}/><span><strong>{x}</strong><small>{pathDescriptions[x]}</small></span></label>)}</div>
 <button className="primary-button" disabled={saving||path===s.learningPath} type="submit">{saving?'Saving…':'Save learning level'}</button>{message&&<p role="status">{message}</p>}
 </form></Panel><Panel title="Account details" action={<Badge>Active</Badge>}><dl className="detail-list account-details"><div><dt>Participant</dt><dd>{s.name}</dd></div><div><dt>Account ID</dt><dd>{s.accountId||'NN-LOCAL-001'}</dd></div><div><dt>Learning level</dt><dd>{s.learningPath||'Starter'}</dd></div><div><dt>Learning points</dt><dd>{points(balance(s))}</dd></div><div><dt>Created</dt><dd>{formatDate(s.created)}</dd></div></dl></Panel><Panel title="Account history"><ActivityTable events={s.events} compact/></Panel></>
}
function ScenarioRoom({s,onComplete}:{s:Session;onComplete:(i:number,c:number)=>void}){
  const [index,setIndex]=useState(()=>{const next=scenarios.findIndex((_,i)=>!s.responses.some(r=>r.scenario===i));return next<0?0:next}),[choice,setChoice]=useState<number|null>(null);
  const [enabled,setEnabled]=useState([true,true,true,true]);
  useEffect(()=>{
    if(new URLSearchParams(window.location.search).get('topic')==='referral')setIndex(2);
    const controller=new AbortController();
    fetch('/api/scenario-config',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(data?.enabled)setEnabled(data.enabled)}).catch(()=>{});
    return()=>controller.abort();
  },[]);
  const scenario=scenarios[index],response=s.responses.find(r=>r.scenario===index);
  function select(i:number){setIndex(i);setChoice(null)}
  return <div className="scenario-layout"><div className="scenario-list"><div className="nav-label">Scenarios · {s.responses.length}/{scenarios.length}</div><label className="scenario-select">Scenario<select value={index} onChange={e=>select(Number(e.target.value))}>{scenarios.map((sc,i)=><option key={sc.title} value={i}>{String(i+1).padStart(2,'0')} · {sc.title}</option>)}</select></label>{scenarios.map((sc,i)=><button className={'scenario-nav '+(i===index?'selected':'')} onClick={()=>select(i)} key={sc.title}><span className="scenario-index">{String(i+1).padStart(2,'0')}</span><span>{sc.title}<small>{s.responses.some(r=>r.scenario===i)?'Completed':'Available'}</small></span></button>)}</div>
    <Panel title={'Scenario '+String(index+1).padStart(2,'0')} action={<span className="category-badge">{scenario.topic}</span>}><div className="scenario-body"><Progress value={s.responses.length/scenarios.length*100}/><h3>{scenario.title}</h3><p>{scenario.intro}</p><div className="claim-box"><span className="field-label">Supporting claim</span><p>{scenario.claim}</p></div>
      {!enabled[index]&&!response?<div className="claim-box">This scenario is currently unavailable. Select another scenario to continue.</div>:response?<div className="feedback-box"><div><Check size={17}/> Decision recorded</div><strong>{response.choice===scenario.best?'Warning sign recognised':'Review the warning sign'}</strong><p>{scenario.feedback}</p><button className="ui-button" onClick={()=>select((index+1)%scenarios.length)}>Next scenario <ArrowRight size={15}/></button></div>:
      <><h4>Choose your response</h4><div className="options">{scenario.options.map((option,i)=><label className={choice===i?'chosen':''} key={option}><input type="radio" name="decision" checked={choice===i} onChange={()=>setChoice(i)}/>{option}</label>)}</div><button className="primary-button" disabled={choice===null} onClick={()=>{if(choice!==null)onComplete(index,choice)}}>Review decision <ArrowRight size={15}/></button></>}
    </div></Panel></div>
}
const lessons=[['How to Identify Unrealistic Financial Promises','A promise of high, consistent returns deserves careful examination. Ask how the returns are generated and whether losses are possible.'],['Why Referral-Based Financial Models Need Scrutiny','When rewards depend on recruitment, consider whether the underlying activity creates value and who bears the risk.'],['Understanding Compound Growth','Compound growth occurs when growth is applied to both an original amount and accumulated growth. Actual investment returns vary and losses are possible.'],['The Psychology of Financial Urgency','Time pressure can discourage careful research. Pause, verify claims independently and review the terms before making a decision.'],['How to Evaluate Online Financial Platforms','Check the provider’s identity, independent information, fees and exit conditions. Screenshots and testimonials alone cannot establish legitimacy.']];
function Learn({s}:{s:Session}){return <Panel title="Learning modules"><div className="learning-recommendation"><strong>Recommended for {s.learningPath||'Starter'}</strong><p>{s.learningPath==='Premium'?'Start with compound growth and independent platform evaluation.':s.learningPath==='Standard'?'Start with referral models and the psychology of urgency.':'Start with identifying unrealistic financial promises.'}</p></div><div className="lesson-list">{lessons.map(([title,text],i)=><details key={title}><summary><span className="scenario-index">0{i+1}</span>{title}<ChevronDown size={17}/></summary><p>{text}</p></details>)}</div></Panel>}
function Report({s}:{s:Session}){const n=s.responses.length,correct=recognised(s);return <><div className="summary-grid"><Panel title="Risk recognition"><div className="summary-body"><div className="balance-value">{n?Math.round(correct/n*100)+'%':'—'}</div><p className="muted-label">{correct} of {n} decisions identified the warning sign.</p></div></Panel><Panel title="Scenario completion"><div className="summary-body"><div className="progress-number">{n}<span> / {scenarios.length}</span></div><Progress value={n/scenarios.length*100}/></div></Panel></div>
  <Panel title="Decision patterns"><div className="report-list">{scenarios.map((sc,i)=>{const r=s.responses.find(x=>x.scenario===i);return <div key={sc.title}><span>{sc.title}</span><span className="category-badge">{!r?'Pending':r.choice===sc.best?'Recognised':'Reviewed'}</span></div>})}</div></Panel><p className="context-line">These results describe practice decisions and are not a financial assessment.</p></>}
function SettingsPage({s,onSave,onReset,live}:{s:Session;onSave:(name:string)=>void;onReset:()=>void;live:boolean}){
  const [name,setName]=useState(s.name),[saved,setSaved]=useState(false),[confirm,setConfirm]=useState(false);
  const [deleteError,setDeleteError]=useState(false);
  useEffect(()=>{setDeleteError(new URLSearchParams(window.location.search).get('delete')==='error')},[]);
  return <Panel title="Participant profile"><div className="tour-settings"><Link className="ui-button" href="/workspace/overview?tour=1">Replay dashboard walkthrough</Link></div><form className="settings-form" onSubmit={e=>{e.preventDefault();if(name.trim()){onSave(name.trim());setSaved(true)}}}><label>Participant name<input value={name} maxLength={60} required onChange={e=>{setName(e.target.value);setSaved(false)}}/></label><button className="primary-button">Save profile</button>{saved&&<span className="saved-msg" role="status"><Check size={15}/> Submitted</span>}</form><div className="reset-area">{live?<><form action={signOut}><button className="ui-button"><LogOut size={15}/> Sign out</button></form><h3>Delete account</h3><p>Remove your account and its learning records permanently.</p>{confirm?<form className="settings-form" action={deleteAccount}><label>Type DELETE to confirm<input name="confirmation" required pattern="DELETE"/></label><button className="danger-button">Delete account</button><button type="button" className="ui-button" onClick={()=>setConfirm(false)}>Cancel</button></form>:<button className="ui-button" onClick={()=>setConfirm(true)}>Delete account</button>}{deleteError&&<p role="alert" className="error-state">Account deletion failed. Please sign in again and retry.</p>}</>:<><h3>Remove local data</h3><p>Clear this device’s workspace profile and progress.</p>{confirm?<><button className="danger-button" onClick={onReset}>Confirm removal</button> <button className="ui-button" onClick={()=>setConfirm(false)}>Cancel</button></>:<button className="ui-button" onClick={()=>setConfirm(true)}>Remove data</button>}</>}</div></Panel>
}
export default function Workspace({section}:{section:string}){
  const [session,setSession]=useState<Session|null>(null),[error,setError]=useState('');
  const [online,setOnline]=useState(false),[busy,setBusy]=useState(false);
  const router=useRouter();
  useEffect(()=>{
    let cancelled=false;
    async function initialise(){
      try{
        const r=await fetch('/api/session',{cache:'no-store'}),data=await r.json();
        if(cancelled)return;
        if(r.status===428){router.replace('/onboarding');return}
        if(r.status===401||r.status===409){router.replace('/auth?mode='+(r.status===409?'enrol':'login'));return}
        if(!r.ok)throw new Error();
        if(data.live){setOnline(true);setSession(data.session);return}
        const raw=localStorage.getItem(storageKey);setSession(raw?JSON.parse(raw):sampleSession());
      }catch{if(!cancelled){setSession(newSession());setError('Workspace data could not be loaded. Check the connection and refresh.');}}
    }
    initialise();return()=>{cancelled=true};
  },[router]);
  function persist(s:Session){setSession(s);try{localStorage.setItem(storageKey,JSON.stringify(s));setError('')}catch{setError('Browser storage is unavailable. Changes will last only for this visit.')}};
  async function change(action:{action:'complete';scenario:number;choice:number}|{action:'name';name:string}|{action:'learning_path';path:LearningPath}):Promise<boolean>{
    if(!session||busy)return false;
    if(!online){persist(action.action==='complete'?completeScenario(session,action.scenario,action.choice):action.action==='name'?{...session,name:action.name}:{...session,learningPath:action.path});return true}
    setBusy(true);setError('');
    try{const r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});const data=await r.json();if(!r.ok||!data.session)throw new Error(data.error);setSession(data.session);return true}
    catch{setError('Could not save this change. Please try again.');return false}finally{setBusy(false)}
  }
  if(!session)return <div className="loading-state">Loading workspace…</div>;
  const s=session;
  let content:React.ReactNode;
  if(section==='overview')content=<EditorialOverview s={s}/>;
  else if(section==='rankings')content=<Rankings s={s}/>;
  else if(section==='community')content=<Community/>;
  else if(section==='account')content=<Account s={s} onPath={path=>change({action:'learning_path',path})}/>;
  else if(section==='activity')content=<Panel title="Activity history"><ActivityTable events={s.events}/></Panel>;
  else if(section==='scenarios')content=<ScenarioRoom s={s} onComplete={(i,c)=>{void change({action:'complete',scenario:i,choice:c})}}/>;
  else if(section==='reports')content=<Report s={s}/>;
  else if(section==='learn')content=<Learn s={s}/>;
  else if(section==='college')content=<College/>;
  else if(section==='settings')content=<SettingsPage s={s} live={online} onSave={name=>{void change({action:'name',name})}} onReset={()=>{localStorage.removeItem(storageKey);setSession(newSession());router.push('/')}}/>;
  else if(section==='referrals')content=<NetworkCentre s={s}/>;
  else content=<Panel title="Workspace help"><div className="scenario-body"><h3>Getting started</h3><p>Use Scenarios to practise evaluating practice claims. Activity records and the learning report update after each decision.</p><p>{online?'Your activity is saved to your account.':'This preview stores data on this device. You can remove it in Settings.'}</p><div className="context-line"><Link className="ui-button" href="/workspace/overview?tour=1">Replay walkthrough</Link><Link className="ui-button" href="/workspace/settings"><Settings size={15}/> Open settings</Link><Link className="ui-button" href="/admin"><ShieldCheck size={15}/> Administrator access</Link></div></div></Panel>;
  return <Shell section={section} s={s}><PageHeader section={section} name={s.name}/><div className="demo-label"><Info size={14}/> {online?'Financial awareness':'Local demonstration data'}</div>{busy&&<div className="demo-label" role="status">Saving…</div>}{error&&<div className="error-state" role="alert">{error}</div>}{content}</Shell>
}



