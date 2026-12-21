'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,Copy,Check} from 'lucide-react';
import {type Session,scenarios,recognised,balance,formatDate} from '../lib/simulation';
const milestones=[[3,'Network Starter'],[5,'Community Builder'],[10,'Growth Contributor'],[20,'Network Leader'],[50,'NET NAIRA Ambassador']] as const;
function AnimatedPoints({value}:{value:number}){
 const [display,setDisplay]=useState(value),previous=useRef(value);
 useEffect(()=>{
  const from=previous.current;previous.current=value;
  if(from===value||window.matchMedia('(prefers-reduced-motion: reduce)').matches){setDisplay(value);return}
  let frame=0;const start=performance.now();
  function tick(now:number){
   const t=Math.min(1,(now-start)/300);
   setDisplay(Math.round(from+(value-from)*(1-Math.pow(1-t,3))));
   if(t<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[value]);
 return <span aria-label={value.toLocaleString('en-GB')}>{display.toLocaleString('en-GB')}</span>
}
export function EditorialOverview({s}:{s:Session}){
 const done=s.responses.length,pct=Math.round(done/scenarios.length*100),next=scenarios.findIndex((_,i)=>!s.responses.some(r=>r.scenario===i));
 return <div className="editorial-overview">
 <section className="account-feature"><div><div className="eyeline">01 / LEARNING ACCOUNT</div><h2><AnimatedPoints value={balance(s)}/> <small>pts</small></h2><p>Learning points · No cash value</p><Link href="/workspace/account">View account <ArrowRight size={15}/></Link></div><div className="feature-grid-art" aria-hidden="true"/><div className="feature-meta"><span>{s.learningPath||'Starter'}</span><span>Learning level</span></div></section>
 <div className="editorial-pair"><section className="editorial-block"><span className="eyeline">02 / NETWORK</span><h2>Community progress</h2><p>Network recognition follows verified participation.</p><Link href="/workspace/referrals">Open Referral Centre <ArrowRight size={15}/></Link></section>
 <section className="editorial-block"><span className="eyeline">03 / PERFORMANCE</span><h2>{pct}% complete</h2><div className="progress-track"><span style={{width:pct+'%'}}/></div><p>{recognised(s)} warning signs recognised across {done} decisions.</p><Link href="/workspace/reports">View progress <ArrowRight size={15}/></Link></section></div>
 <section className="editorial-block continue-block"><span className="eyeline">04 / CONTINUE LEARNING</span><h2>{next<0?'Review your scenarios':scenarios[next].title}</h2><p>{next<0?'You have completed the available scenarios.':'Explore the evidence and record your decision.'}</p><Link href="/workspace/scenarios">Open Scenario Room <ArrowRight size={15}/></Link></section>
 <section className="editorial-block"><span className="eyeline">05 / RECENT ACTIVITY</span>{s.events.length?s.events.slice(0,4).map(e=><div className="editorial-row" key={e.id}><span>{e.description}<small>{formatDate(e.date)} · Learning event</small></span><strong>+{e.points} pts</strong></div>):<p>No learning activity yet.</p>}<Link href="/workspace/activity">View activity ledger <ArrowRight size={15}/></Link></section>
 </div>
}
type PayStatus='pending'|'successful'|'failed'|'cancelled';
type PaymentRow={id:string;plan_id:string;tx_ref:string;amount:number;status:PayStatus;failure_reason:string|null;created_at:string};
type PaymentsInfo={live:boolean;enabled:boolean;payments:PaymentRow[]};
const rank:Record<string,number>={Starter:1,Standard:2,Premium:3};
const naira=(n:number)=>'\u20A6'+new Intl.NumberFormat('en-NG').format(n);
const payLabel:Record<PayStatus,string>={pending:'Awaiting confirmation',successful:'Successful',failed:'Failed',cancelled:'Cancelled'};
const payBanner:Record<string,string>={
 successful:'Payment verified. Your learning access has been upgraded.',
 pending:'We are confirming your payment with Flutterwave. This usually takes under a minute. Please do not pay again.',
 failed:'The payment did not go through, so your plan has not changed. You can try again.',
 cancelled:'Payment cancelled. Your plan has not changed.',
 '409':'This plan is already included in your account, or your enrolment is not complete.',
 '429':'There are too many pending payments. Please wait a little before trying again.',
 error:'We could not start the payment. Please try again.'
};
export function Memberships({tier='Starter'}:{tier?:string}){
 const [info,setInfo]=useState<PaymentsInfo|null>(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[banner,setBanner]=useState(''),[watch,setWatch]=useState('');
 async function load(ref?:string){
  try{
   const r=await fetch('/api/payments'+(ref?'?ref='+encodeURIComponent(ref):''),{cache:'no-store'});
   if(!r.ok)throw Error();const data=await r.json() as PaymentsInfo;setInfo(data);return data;
  }catch{setError('Payment history could not be loaded.');return null}
 }
 useEffect(()=>{
  const q=new URLSearchParams(window.location.search),result=q.get('payment'),ref=q.get('ref')||'';
  if(result){
   setBanner(result==='error'?(payBanner[q.get('reason')||'']||payBanner.error):payBanner[result]||'');
   if(result==='pending'&&ref)setWatch(ref);
   window.history.replaceState(null,'',window.location.pathname);
  }
  void load();
 },[]);
 useEffect(()=>{
  if(!watch)return;
  let tries=0;const id=window.setInterval(async()=>{
   tries++;const data=await load(watch),row=data?.payments.find(p=>p.tx_ref===watch);
   if(row&&row.status!=='pending'){
    window.clearInterval(id);setWatch('');
    if(row.status==='successful')window.location.reload();else setBanner(payBanner[row.status]);
   }else if(tries>=12){window.clearInterval(id);setWatch('')}
  },5000);
  return()=>window.clearInterval(id);
 },[watch]);
 async function buy(plan:string){
  setBusy(plan);setError('');
  try{
   const r=await fetch('/api/payments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan})}),data=await r.json();
   if(!r.ok||!data.link)throw Error(data.error||'Payment could not be started');
   window.location.assign(data.link);
  }catch(e){setError(e instanceof Error?e.message:'Payment could not be started');setBusy('')}
 }
 const enabled=Boolean(info?.live&&info.enabled),latest=info?.payments.find(p=>p.status==='pending');
 return <section className="editorial-block membership-block"><span className="eyeline">LEARNING ACCESS</span><h2>Membership levels</h2>
  {banner&&<p className="payment-banner" role="status">{banner}</p>}
  <div className="membership-grid">{[['Starter','Free','1\u00D7'],['Standard',naira(2500),'2\u00D7'],['Premium',naira(5000),'3\u00D7']].map(([name,price,factor])=><article key={name}><small>{factor} scoring factor</small><h3>{name}</h3><strong>{price}</strong>
   {name!=='Starter'&&(rank[tier]>=rank[name]?<span className="category-badge">{tier===name?'Current plan':'Included'}</span>
    :<button className="ui-button" disabled={!enabled||Boolean(busy)} onClick={()=>buy(name)}>{busy===name?'Opening checkout\u2026':'Activate '+name}</button>)}</article>)}</div>
  {error&&<p className="error-state" role="alert">{error}</p>}
  {info&&!enabled&&<p>Paid activation is available once you are signed in to a connected account with payments configured.</p>}
  <p>Prices describe educational access and are paid securely through Flutterwave. Scoring factors have no cash value. A plan activates only after the payment has been verified.</p>
  {latest&&<p className="payment-banner" role="status">A payment is awaiting confirmation. <button className="ui-button" onClick={()=>{setBanner('');void load(latest.tx_ref)}}>Check status</button></p>}
  {info&&info.payments.length>0&&<div className="payment-history"><span className="eyeline">PAYMENT HISTORY</span>{info.payments.map(p=><div className="editorial-row" key={p.id}><span>{p.plan_id} membership<small>{formatDate(p.created_at)} · {p.tx_ref.slice(0,12)}</small></span><span><strong>{naira(Number(p.amount))}</strong><small>{payLabel[p.status]}</small></span></div>)}</div>}
 </section>
}
 type NetworkData={code:string;visible:boolean;verified:number;active:number;history:string[];tiers?:Record<string,number>};
type RankingData={performance:{name:string;score:number}[];network:{name:string;verified:number}[]};
type NetworkResponse={live:boolean;network?:NetworkData;rankings?:RankingData;error?:string};
function useNetwork(){
 const [data,setData]=useState<NetworkResponse|null>(null),[error,setError]=useState('');
 useEffect(()=>{
   const controller=new AbortController();
   fetch('/api/network',{cache:'no-store',signal:controller.signal}).then(async r=>{
     const result=await r.json();if(!r.ok)throw Error(result.error||'Network data unavailable');setData(result);
   }).catch(e=>{if(e.name!=='AbortError')setError(e.message||'Network data unavailable')});
   return()=>controller.abort();
 },[]);
 async function visibility(visible:boolean){
   try{
     const r=await fetch('/api/network',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visible})});
     if(!r.ok)throw Error('Could not save your preference');
     const fresh=await fetch('/api/network',{cache:'no-store'});if(!fresh.ok)throw Error('Could not refresh rankings');
     setData(await fresh.json());setError('');
   }catch(e){setError(e instanceof Error?e.message:'Could not save your preference')}
 }
 return {data,error,visibility};
}
export function NetworkCentre({s}:{s:Session}){
 const {data,error}=useNetwork(),[copied,setCopied]=useState(false),[copyError,setCopyError]=useState(false);
 const network=data?.network;
 async function copy(){
   const url=network?location.origin+'/auth/invite?code='+network.code:location.origin+'/landing/net-naija-updated.html';
   try{await navigator.clipboard.writeText(url);setCopied(true);setCopyError(false);setTimeout(()=>setCopied(false),2000)}catch{setCopyError(true)}
 }
 const next=milestones.find(([n])=>n>(network?.verified||0));
 return <div className="editorial-overview"><section className="account-feature network-feature"><div><div className="eyeline">01 / NETWORK WORKSPACE</div><h2>Grow your network.</h2><p>{network?network.verified+' verified registrations':'Share the public learning platform with others.'}</p><button className="ui-button" onClick={copy} disabled={!data}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copied':network?'Copy invitation link':'Copy public link'}</button>{copyError&&<p role="alert">Copy is unavailable in this browser.</p>}</div><div className="feature-grid-art" aria-hidden="true"/></section>
 {error&&<p className="error-state" role="alert">{error}</p>}
 <section className="editorial-block"><span className="eyeline">02 / MILESTONES</span><h2>Network recognition</h2><p>{network?(next?'Next milestone · '+next[0]+' verified members':'All milestones reached'):'Verified attribution is available with the connected database.'}</p>{network&&<><p>{network.active} members completed a scenario in the last 30 days.</p><p>Registered members include Starter, Standard and Premium.</p>{network.tiers&&<div className="editorial-row"><span>Starter {network.tiers.Starter} · Standard {network.tiers.Standard} · Premium {network.tiers.Premium}</span></div>}</>}<div className="milestone-list">{milestones.map(([n,title])=><div className="editorial-row" key={n}><strong>{String(n).padStart(2,'0')}</strong><span>{title}</span><small>{network&&network.verified>=n?'Achieved':'Milestone'}</small></div>)}</div></section>
 <section className="editorial-block"><span className="eyeline">03 / HISTORY</span><h2>Referral activity</h2>{network?.history.length?network.history.map((date,i)=><div className="editorial-row" key={i}><span>Verified registration</span><strong>{formatDate(date)}</strong></div>):<p>{network?'No verified registrations yet. Recognition has no cash value.':'Referral history is available when the database is connected.'}</p>}</section></div>
}
export function Rankings({s}:{s:Session}){
 const [tab,setTab]=useState<'performance'|'network'>('performance');
 const {data,error,visibility}=useNetwork(),[saving,setSaving]=useState(false);
 const correct=recognised(s),done=s.responses.length;
 const rows=tab==='performance'?data?.rankings?.performance:data?.rankings?.network;
 return <section className="editorial-block ranking-block"><div className="eyeline">RANKING SYSTEM</div><div className="editorial-tabs"><button className={tab==='performance'?'active':''} onClick={()=>setTab('performance')}>Performance</button><button className={tab==='network'?'active':''} onClick={()=>setTab('network')}>Network</button></div>
 <h2>{tab==='performance'?'Performance rankings':'Network rankings'}</h2><p>{tab==='performance'?'Current score covers risk recognition (30) and scenario completion (25). Other assessments are not yet scored.':'Rankings recognise verified registrations. Recognition has no cash value.'}</p>
 {data?.network&&<label className="ranking-consent"><input type="checkbox" checked={data.network.visible} disabled={saving} onChange={async e=>{setSaving(true);await visibility(e.target.checked);setSaving(false)}}/> Show my display name and score in community rankings</label>}
 {error&&<p className="error-state" role="alert">{error}</p>}
 {rows?.length?rows.map((r,i)=><div className="editorial-row" key={i}><strong>{String(i+1).padStart(2,'0')}</strong><span>{r.name}</span><strong>{'score' in r?r.score+' / 55':r.verified+' verified'}</strong></div>):<><div className="editorial-row"><strong>—</strong><span>Your recorded progress<small>{correct} warning signs recognised · {done} scenarios completed</small></span></div><p>{data?.live?'No participants have opted into this ranking yet.':'Shared rankings require the connected database.'}</p></>}
 </section>
}
export function Community(){return <section className="editorial-block"><span className="eyeline">COMMUNITY / DIRECTORY</span><h2>Community participation</h2><p>Explore recognition through the separate performance and network rankings. Display names appear only with participant consent.</p><Link href="/workspace/rankings" className="sub-link">View community rankings <ArrowRight size={15}/></Link></section>}
