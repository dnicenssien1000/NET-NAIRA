'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,Copy,Check} from 'lucide-react';
import {type Session,scenarios,recognised,balance,formatDate} from '../lib/simulation';
const milestones=[[3,'Network Starter'],[5,'Community Builder'],[10,'Growth Contributor'],[20,'Network Leader'],[50,'NET NAIRA Ambassador']] as const;
const factors:Record<string,number>={Starter:1,Standard:2,Premium:3};
function AnimatedPoints({value}:{value:number}){
 const [display,setDisplay]=useState(value);
 useEffect(()=>{
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   if(motion.matches){setDisplay(value);return}
   let frame=0;const start=performance.now();
   function tick(now:number){
     const t=Math.min(1,(now-start)/550);
     setDisplay(Math.round(value*(1-Math.pow(1-t,3))));
     if(t<1)frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
   return()=>cancelAnimationFrame(frame);
 },[value]);
 return <span aria-label={value.toLocaleString('en-GB')}>{display.toLocaleString('en-GB')}</span>
}
export function EditorialOverview({s}:{s:Session}){
 const done=s.responses.length,pct=Math.round(done/scenarios.length*100),next=scenarios.findIndex((_,i)=>!s.responses.some(r=>r.scenario===i));
 return <div className="editorial-overview">
 <section className="account-feature"><div><div className="eyeline">01 / LEARNING ACCOUNT</div><h2><AnimatedPoints value={balance(s)}/> <small>pts</small></h2><p>Fictional learning points · No cash value</p><Link href="/workspace/account">View account <ArrowRight size={15}/></Link></div><div className="feature-grid-art" aria-hidden="true"/><div className="feature-meta"><span>{s.tier||'Starter'}</span><span>{factors[s.tier||'Starter']||1}× scoring factor</span></div></section>
 <div className="editorial-pair"><section className="editorial-block"><span className="eyeline">02 / NETWORK</span><h2>Community progress</h2><p>Network recognition follows verified participation.</p><Link href="/workspace/referrals">Open Referral Centre <ArrowRight size={15}/></Link></section>
 <section className="editorial-block"><span className="eyeline">03 / PERFORMANCE</span><h2>{pct}% complete</h2><div className="progress-track"><span style={{width:pct+'%'}}/></div><p>{recognised(s)} warning signs recognised across {done} decisions.</p><Link href="/workspace/reports">View progress <ArrowRight size={15}/></Link></section></div>
 <section className="editorial-block continue-block"><span className="eyeline">04 / CONTINUE LEARNING</span><h2>{next<0?'Review your scenarios':scenarios[next].title}</h2><p>{next<0?'You have completed the available scenarios.':'Explore the evidence and record your decision.'}</p><Link href="/workspace/scenarios">Open Scenario Room <ArrowRight size={15}/></Link></section>
 <section className="editorial-block"><span className="eyeline">05 / RECENT ACTIVITY</span>{s.events.length?s.events.slice(0,4).map(e=><div className="editorial-row" key={e.id}><span>{e.description}<small>{formatDate(e.date)} · Fictional event</small></span><strong>+{e.points} pts</strong></div>):<p>No learning activity yet.</p>}<Link href="/workspace/activity">View activity ledger <ArrowRight size={15}/></Link></section>
 </div>
}
export function Memberships(){
 return <section className="editorial-block membership-block"><span className="eyeline">LEARNING ACCESS</span><h2>Membership levels</h2><div className="membership-grid">{[['Starter','Free','1×'],['Standard','₦2,500','2×'],['Premium','₦5,000','3×']].map(([name,price,factor])=><article key={name}><small>{factor} scoring factor</small><h3>{name}</h3><strong>{price}</strong></article>)}</div><p>Prices describe educational access. Scoring factors have no cash value. Paid activation is not configured.</p></section>
}
type NetworkData={code:string;visible:boolean;verified:number;active:number;history:string[]};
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
 <section className="editorial-block"><span className="eyeline">02 / MILESTONES</span><h2>Network recognition</h2><p>{network?(next?'Next milestone · '+next[0]+' verified members':'All milestones reached'):'Verified attribution is available with the connected database.'}</p>{network&&<p>{network.active} members completed a scenario in the last 30 days.</p>}<div className="milestone-list">{milestones.map(([n,title])=><div className="editorial-row" key={n}><strong>{String(n).padStart(2,'0')}</strong><span>{title}</span><small>{network&&network.verified>=n?'Achieved':'Milestone'}</small></div>)}</div></section>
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
