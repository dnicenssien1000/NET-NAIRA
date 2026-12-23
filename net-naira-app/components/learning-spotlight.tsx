'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,BookOpen,Users} from 'lucide-react';
import {CourseArt,courseLevel} from './course-art';
type Course={id:string;title:string;description:string};
type Lesson={id:string;course_id:string};
type Catalogue={courses:Course[];lessons:Lesson[];enrolments:{course_id:string}[];progress:{lesson_id:string}[]};
export default function LearningSpotlight({tier}:{tier?:string}){
 const [catalogue,setCatalogue]=useState<Catalogue|null>(null),[failed,setFailed]=useState(false),[verified,setVerified]=useState<number|null>(null);
 useEffect(()=>{const c=new AbortController();
 fetch('/api/college',{cache:'no-store',signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setCatalogue).catch(e=>{if(e.name!=='AbortError')setFailed(true)});
 fetch('/api/network',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(d=>{if(typeof d?.network?.verified==='number')setVerified(d.network.verified)}).catch(()=>{});
 return()=>c.abort()},[]);
 const courses=catalogue?.courses||[];
 const completed=new Set(catalogue?.progress.map(p=>p.lesson_id));
 const enrolled=new Set(catalogue?.enrolments.map(e=>e.course_id));
 const next=courses.find(c=>enrolled.has(c.id)&&catalogue?.lessons.some(l=>l.course_id===c.id&&!completed.has(l.id)))||courses[0];
 const lessons=catalogue?.lessons.filter(l=>enrolled.has(l.course_id))||[];
 const count=lessons.filter(l=>completed.has(l.id)).length,pct=lessons.length?Math.round(count/lessons.length*100):0;
 const factor=tier==='Premium'?3:tier==='Standard'?2:1;
 return <div className="learning-spotlight">
  <section className="spotlight-card"><span className="eyeline"><BookOpen size={15}/> LEARNING HUB</span>
   <h2>{next?'Continue learning':'Explore the College'}</h2>
   <p>{next?next.title:failed?'Open College to check the catalogue.':'Browse lessons and start your first course.'}</p>
   <Link className="primary-button" href={'/workspace/college'+(next?'?course='+encodeURIComponent(next.id):'')}> {next&&enrolled.has(next.id)?'Resume course':'Explore courses'} <ArrowRight size={16}/></Link>
   <div className="spotlight-progress"><span>{count} of {lessons.length} enrolled lessons complete</span><strong>{pct}%</strong><div className="progress-track"><span style={{width:pct+'%'}}/></div></div>
  </section>
  <section className="spotlight-card referral-reminder"><span className="eyeline"><Users size={15}/> REFERRALS</span><h2>Invite a friend</h2>
   <p>Your current scoring multiplier is {factor}×.{verified!==null?' '+verified+' verified referrals so far.':''}</p>
   <Link className="ui-button" href="/workspace/referrals">Open referrals <ArrowRight size={15}/></Link>
  </section>
  {courses.length>0&&<section className="spotlight-recs"><div className="spotlight-heading"><h2>Explore courses</h2><Link href="/workspace/college">View all <ArrowRight size={15}/></Link></div>
   <div className="spotlight-grid">{courses.slice(0,3).map(c=><Link className="spotlight-course" href={'/workspace/college?course='+encodeURIComponent(c.id)} key={c.id}>
    <CourseArt title={c.title}/><div><span className="eyeline">{courseLevel(c.description,c.title)}</span><h3>{c.title}</h3></div></Link>)}</div>
  </section>}
 </div>
}
