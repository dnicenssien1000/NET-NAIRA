'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,ArrowRight,Check,X} from 'lucide-react';
type Audience='participant'|'admin';
type Step={target:string;title:string;body:string};
const participant:Step[]=[
 {target:'.page-header',title:'Your workspace',body:'This overview brings your learning progress, account and recent activity together.'},
 {target:'.account-feature',title:'Learning account',body:'Your points and scoring factor are fictional learning measures. They have no cash value and cannot be withdrawn.'},
 {target:'.editorial-pair',title:'Network and performance',body:'Follow learning completion here. Network recognition depends on verified participation.'},
 {target:'.continue-block',title:'Scenario Room',body:'Open a scenario to examine a claim, choose a response and review the explanation.'},
 {target:'a[href="/workspace/referrals"]',title:'Referral Centre',body:'Use your invitation link and review verified registrations when the database is connected.'},
 {target:'a[href="/workspace/learn"]',title:'Knowledge Centre',body:'Explore learning articles here. Settings and Help in the navigation contain the walkthrough replay link.'},
 {target:'a[href="/workspace/college"]',title:'College',body:'Browse published free courses, enrol and track lesson completion when the course database is connected.'}
];
const admin:Step[]=[
 {target:'.page-header',title:'Administrator workspace',body:'The overview summarises recorded participant activity. Local previews use clearly labelled sample data.'},
 {target:'a[href="/admin?tab=participants"]',title:'Participants',body:'Review participant records and the number of recorded learning decisions.'},
 {target:'a[href="/admin?tab=scenarios"]',title:'Scenario availability',body:'Enable or disable scenarios for new decisions. Changes are recorded in the audit log.'},
 {target:'a[href="/admin?tab=audit"]',title:'Audit log',body:'Review recorded administrator changes and exports. Research exports are available from the overview.'}
];
export default function GuidedTour({audience,userKey}:{audience:Audience;userKey:string}){
 const steps=audience==='admin'?admin:participant;
 const [index,setIndex]=useState<number|null>(null),[rect,setRect]=useState<{top:number;left:number;width:number;height:number}|null>(null);
 const [position,setPosition]=useState<{top:number;left:number}|null>(null);
 const [warning,setWarning]=useState('');
 const dialog=useRef<HTMLDivElement>(null),previous=useRef<HTMLElement|null>(null);
 const localKey='net-naira-tour:'+audience+':'+userKey;
 useEffect(()=>{
   let cancelled=false;
   async function initialise(){
     let status:string|null=null;
     try{
       const r=await fetch('/api/onboarding?audience='+audience,{cache:'no-store'});
       const data=await r.json();
       if(!r.ok)throw Error();
       status=data.live?data.status:localStorage.getItem(localKey);
     }catch{try{status=localStorage.getItem(localKey)}catch{}}
     if(cancelled)return;
     const url=new URL(location.href),replay=url.searchParams.get('tour')==='1';
     if(replay){url.searchParams.delete('tour');history.replaceState(history.state,'',url)}
     if(!status||replay){previous.current=document.activeElement as HTMLElement;setIndex(0)}
   }
   void initialise();return()=>{cancelled=true};
 },[audience,localKey]);
 function start(){previous.current=document.activeElement as HTMLElement;setWarning('');setIndex(0)}
 async function finish(status:'completed'|'skipped'){
   setIndex(null);setRect(null);setPosition(null);
   previous.current?.focus();
   try{
     localStorage.setItem(localKey,status);
     const r=await fetch('/api/onboarding?audience='+audience,{cache:'no-store'});
     const data=await r.json();
     if(r.ok&&data.live){
       const saved=await fetch('/api/onboarding',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audience,status})});
       if(!saved.ok)setWarning('Walkthrough status could not be saved to your account.');
     }
   }catch{setWarning('Walkthrough status could not be saved.')}
 }
 useLayoutEffect(()=>{
   if(index===null)return;
   const selector=steps[index].target;
   let target=document.querySelector<HTMLElement>(selector);
   if(!target||!target.getClientRects().length)target=document.querySelector<HTMLElement>('.menu-toggle')?.getClientRects().length?document.querySelector<HTMLElement>('.menu-toggle'):document.querySelector<HTMLElement>('.page-header');
   target?.scrollIntoView({block:'nearest',behavior:'instant'});
   function measure(){
     const r=target?.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;
     if(!r){setRect(null);setPosition({left:16,top:Math.max(16,vh-250)});return}
     const pad=5,box={left:Math.max(2,r.left-pad),top:Math.max(2,r.top-pad),width:Math.min(vw-4,r.width+pad*2),height:Math.min(vh-4,r.height+pad*2)};
     setRect(box);
     const width=Math.min(360,vw-24),height=230;
     let top=box.top+box.height+12;
     if(top+height>vh-12)top=Math.max(12,box.top-height-12);
     setPosition({left:Math.max(12,Math.min(box.left,vw-width-12)),top});
   }
   measure();window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
   return()=>{window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true)};
 },[index,steps]);
 useEffect(()=>{
   if(index===null)return;
   dialog.current?.focus();
   const key=(e:KeyboardEvent)=>{
     if(e.key==='Escape'){e.preventDefault();void finish('skipped')}
     if(e.key==='Tab'){
       const buttons=dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');if(!buttons?.length)return;
       const first=buttons[0],last=buttons[buttons.length-1];
       if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){e.preventDefault();last.focus()}
       else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
     }
   };
   window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[index]);
 return <><button type="button" className="tour-replay ui-button" onClick={start}>Take a walkthrough</button>{warning&&<p role="status" className="error-state">{warning}</p>}
 {index!==null&&typeof document!=='undefined'&&createPortal(<>
   <div className="tour-blocker" aria-hidden="true"/>
   <div className={rect?'tour-highlight':'tour-scrim'} style={rect?{left:rect.left,top:rect.top,width:rect.width,height:rect.height}:undefined} aria-hidden="true"/>
   <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tour-title" className="tour-dialog" style={position?{left:position.left,top:position.top}:undefined}>
    <div className="tour-heading"><span>Step {index+1} of {steps.length}</span><button className="icon-button" aria-label="Skip walkthrough" onClick={()=>void finish('skipped')}><X size={17}/></button></div>
    <h2 id="tour-title">{steps[index].title}</h2><p>{steps[index].body}</p>
    <div className="tour-progress" aria-hidden="true"><span style={{width:((index+1)/steps.length*100)+'%'}}/></div>
    <div className="tour-actions"><button className="ui-button" disabled={index===0} onClick={()=>setIndex(index-1)}><ArrowLeft size={14}/> Back</button><button className="ui-button" onClick={()=>void finish('skipped')}>Skip</button>
    <button className="primary-button" onClick={()=>index===steps.length-1?void finish('completed'):setIndex(index+1)}>{index===steps.length-1?<>Finish <Check size={14}/></>:<>Next <ArrowRight size={14}/></>}</button></div>
   </div>
 </>,document.body)}</>
}
