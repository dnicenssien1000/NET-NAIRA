'use client';
import BulkCourseImport from './bulk-course-import';
import {CourseGridSkeleton} from './skeletons';

import {CourseArt,courseLevel} from './course-art';
import {moduleDescription,moduleNumber,moduleGroup,groups} from '../lib/module-presentation';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Plus,Upload,BookOpen} from 'lucide-react';
type Category={id:string;name:string};
type Course={id?:string;title:string;description:string;category_id:string;instructor:string;objectives:string;requirements:string;cover_path:string|null;status:'draft'|'published'|'archived'};
type Lesson={id:string;course_id?:string;module_name:string;title:string;body:string;resource_path:string|null;position?:number};
type Data={categories:Category[];courses:Course[];enrolments:{course_id:string}[];lessons:Lesson[];progress:{lesson_id:string}[];admin:boolean};
const asset=(path:string)=>'/api/college/assets?path='+encodeURIComponent(path);
const blankLesson=():Lesson=>({id:crypto.randomUUID(),module_name:'Module 1',title:'',body:'',resource_path:null});
export default function College({management=false}:{management?:boolean}){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [selected,setSelected]=useState<string|null>(null),[editing,setEditing]=useState<Course|null>(null),[lessons,setLessons]=useState<Lesson[]>([]);
 const [query,setQuery]=useState(''),[category,setCategory]=useState('');
 const [order,setOrder]=useState<'asc'|'desc'|'az'>('asc');
 const [preview,setPreview]=useState(false);
 async function load(){
   try{const r=await fetch('/api/college',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Catalogue unavailable');setData(d);setError('')}
   catch(e){setError(e instanceof Error?e.message:'Catalogue unavailable')}
 }
 useEffect(()=>{const id=new URLSearchParams(window.location.search).get('course');if(id)setSelected(id);void load()},[]);
 async function action(body:unknown){
   setBusy(true);setError('');setNotice('');
   try{const r=await fetch('/api/college',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();
     if(!r.ok)throw Error(d.error||'Could not save');await load();return d;
   }catch(e){setError(e instanceof Error?e.message:'Could not save');return null}finally{setBusy(false)}
 }
 async function upload(file:File|undefined){
   if(!file)return null;setBusy(true);setError('');
   try{const form=new FormData();form.set('file',file);const r=await fetch('/api/college/assets',{method:'POST',body:form}),d=await r.json();if(!r.ok)throw Error(d.error);setNotice('File uploaded. Save the course to attach it.');return d.path as string}
   catch(e){setError(e instanceof Error?e.message:'Upload failed');return null}finally{setBusy(false)}
 }
 function edit(course?:Course){
   setEditing(course?{...course}:{title:'',description:'',category_id:data?.categories[0]?.id||'',instructor:'',objectives:'',requirements:'',cover_path:null,status:'draft'});
   setLessons(course?data!.lessons.filter(l=>l.course_id===course.id).sort((a,b)=>(a.position||0)-(b.position||0)):[blankLesson()]);
   setNotice('');setError('');setPreview(false);
 }
 function updateLesson(i:number,patch:Partial<Lesson>){setLessons(ls=>ls.map((l,n)=>n===i?{...l,...patch}:l))}
 function move(i:number,delta:number){setLessons(ls=>{const next=[...ls];[next[i],next[i+delta]]=[next[i+delta],next[i]];return next})}
 const course=data?.courses.find(c=>c.id===selected);
 const enrolled=(id?:string)=>!!data?.enrolments.some(e=>e.course_id===id);
 const done=(id:string)=>!!data?.progress.some(p=>p.lesson_id===id);
 if(!data&&!error)return <CourseGridSkeleton/>;
 if(!data)return <section className="editorial-block"><h2>{error?'Course catalogue unavailable':'Loading College…'}</h2>{error&&<><p role="alert">{error}</p><button className="ui-button" onClick={()=>void load()}>Retry</button></>}</section>;
 const availableCourses=data.courses.filter(c=>management||c.status==='published');
 const topicGroups=groups.map((name,index)=>({name,index})).filter(g=>availableCourses.some(c=>{const n=moduleNumber(c.title);return n>0&&moduleGroup(n)===g.index}));
 const otherCategories=data.categories.filter(cat=>availableCourses.some(c=>!moduleNumber(c.title)&&c.category_id===cat.id));
 const visibleCourses=availableCourses.filter(c=>{
  const n=moduleNumber(c.title);
  const topicMatch=!category||(category.startsWith('group:')?n>0&&moduleGroup(n)===Number(category.slice(6)):c.category_id===category.slice(9));
  return topicMatch&&(c.title+' '+c.instructor+' '+c.description).toLowerCase().includes(query.trim().toLowerCase());
 }).sort((a,b)=>{
  if(order==='az')return a.title.localeCompare(b.title,undefined,{numeric:true});
  const an=moduleNumber(a.title),bn=moduleNumber(b.title);
  if(!an||!bn)return an?-1:bn?1:a.title.localeCompare(b.title);
  return (an-bn)*(order==='asc'?1:-1)||a.title.localeCompare(b.title);
 });
 if(management&&!data.admin)return <p role="alert">Administrator access required.</p>;
 return <div className="college-workspace">
 {error&&<p className="error-state" role="alert">{error}</p>}{notice&&<p className="saved-msg college-notice" role="status">{notice}</p>}
 {management&&editing?<form className="college-editor" onSubmit={async e=>{e.preventDefault();const result=await action({action:'save',course:editing,lessons});if(result){setEditing(null);setNotice('Course saved.')}}}>
  <button type="button" className="ui-button" onClick={()=>setEditing(null)}><ArrowLeft size={15}/> Course list</button>
  <h2>{editing.id?'Edit course':'Create course'}</h2>
  {(['title','description','instructor','objectives','requirements'] as const).map(key=><label key={key}>{key[0].toUpperCase()+key.slice(1)}
   {key==='title'||key==='instructor'?<input required maxLength={key==='title'?150:120} value={editing[key]} onChange={e=>setEditing({...editing,[key]:e.target.value})}/>:
   <textarea required={key==='description'} maxLength={5000} value={editing[key]} onChange={e=>setEditing({...editing,[key]:e.target.value})}/>}</label>)}
  <label>Category<select value={editing.category_id} onChange={e=>setEditing({...editing,category_id:e.target.value})}>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
  <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value as Course['status']})}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
  <label>Cover image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const path=await upload(e.target.files?.[0]);if(path)setEditing({...editing,cover_path:path})}}/></label>
  {editing.cover_path&&<span>Cover attached</span>}
  <h3>Modules and lessons</h3>
  {lessons.map((l,i)=><fieldset key={l.id}><legend>Lesson {i+1}</legend>
   <label>Module name<input required maxLength={120} value={l.module_name} onChange={e=>updateLesson(i,{module_name:e.target.value})}/></label>
   <label>Lesson title<input required maxLength={150} value={l.title} onChange={e=>updateLesson(i,{title:e.target.value})}/></label>
   <label>Lesson content<textarea maxLength={20000} value={l.body} onChange={e=>updateLesson(i,{body:e.target.value})}/></label>
   <label>Resource (PDF or MP4)<input type="file" accept="application/pdf,video/mp4" onChange={async e=>{const path=await upload(e.target.files?.[0]);if(path)updateLesson(i,{resource_path:path})}}/></label>
   {l.resource_path&&<button type="button" className="ui-button" onClick={()=>updateLesson(i,{resource_path:null})}>Remove attachment</button>}
   <div className="college-actions"><button type="button" className="ui-button" disabled={i===0} onClick={()=>move(i,-1)}>Move up</button><button type="button" className="ui-button" disabled={i===lessons.length-1} onClick={()=>move(i,1)}>Move down</button><button type="button" className="ui-button" onClick={()=>setLessons(ls=>ls.filter(x=>x.id!==l.id))}>Remove lesson</button></div>
  </fieldset>)}
  <div className="college-actions"><button type="button" className="ui-button" onClick={()=>setLessons([...lessons,blankLesson()])}><Plus size={15}/> Add lesson</button><button type="button" className="ui-button" onClick={()=>setPreview(!preview)}>{preview?'Hide preview':'Preview course'}</button><button className="primary-button" disabled={busy}>Save course</button></div>
  {preview&&<section className="editorial-block"><span className="eyeline">UNSAVED PREVIEW</span><h2>{editing.title||'Untitled course'}</h2><p>{editing.instructor}</p><p>{editing.description}</p><h3>Lessons</h3>{lessons.map(l=><details className="course-lesson" key={l.id}><summary>{l.module_name} · {l.title||'Untitled lesson'}</summary>{!l.body.startsWith('PDF: pdfs/')&&<p className="lesson-body">{l.body}</p>}</details>)}</section>}
 </form>:course&&!management?<section className="editorial-block">
  <button className="ui-button" onClick={()=>setSelected(null)}><ArrowLeft size={15}/> All courses</button>
  <CourseArt title={course.title} cover={course.cover_path?asset(course.cover_path):undefined}/>
  <div className="course-progress"><span>Lesson progress</span><strong>{(()=>{const ls=data.lessons.filter(l=>l.course_id===course.id);return ls.length?Math.round(ls.filter(l=>done(l.id)).length/ls.length*100):0})()}%</strong><div className="progress-track"><span style={{width:(()=>{const ls=data.lessons.filter(l=>l.course_id===course.id);return ls.length?ls.filter(l=>done(l.id)).length/ls.length*100:0})()+'%'}}/></div></div>
  <h2>{course.title}</h2><p>Instructor · {course.instructor}</p><p>{moduleDescription(course.title,course.description)}</p><h3>Learning objectives</h3><p>{course.objectives||'No objectives listed.'}</p>
  <h3>Requirements</h3><p>{course.requirements||'No prerequisites listed.'}</p>
  {!enrolled(course.id)?<button className="primary-button" disabled={busy} onClick={async()=>{if(await action({action:'enrol',id:course.id}))setNotice('Enrolled in this free course.')}}>Enrol free <ArrowRight size={15}/></button>:
   <><h3>Lessons</h3>{data.lessons.filter(l=>l.course_id===course.id).sort((a,b)=>(a.position||0)-(b.position||0)).map(l=><details className="course-lesson" key={l.id}><summary>{l.module_name} · {l.title} {done(l.id)&&'✓'}</summary><p className="lesson-body">{l.body}</p>
    {l.resource_path&&<a className="sub-link" href={asset(l.resource_path)} target="_blank" rel="noreferrer">Open resource ↗</a>}
    <button className="ui-button" disabled={busy||done(l.id)} onClick={async()=>{if(await action({action:'complete',id:l.id}))setNotice('✓ Lesson complete! Your progress has been updated.')}}>{done(l.id)?'Completed':'Mark complete'}</button></details>)}</>}
 </section>:<>
  {management&&<BulkCourseImport courses={data.courses} lessons={data.lessons} onRefresh={load}/>}
  <div className="college-actions">{management&&<button className="primary-button" onClick={()=>edit()}><Plus size={16}/> Create course</button>}
  <input aria-label="Search courses" placeholder="Search courses" value={query} onChange={e=>setQuery(e.target.value)}/>
  <select aria-label="Filter learning topic" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All topics</option>
  {topicGroups.map(g=><option key={g.index} value={'group:'+g.index}>{g.name}</option>)}
  {otherCategories.map(c=><option key={c.id} value={'category:'+c.id}>{c.name}</option>)}</select>
  <select aria-label="Sort courses" value={order} onChange={e=>setOrder(e.target.value as typeof order)}><option value="asc">Module number 01–50</option><option value="desc">Module number 50–01</option><option value="az">Title A–Z</option></select>{(category||query)&&<button className="ui-button" onClick={()=>{setCategory('');setQuery('')}}>Clear filters</button>}</div>
  <p className="course-result-count" role="status">{visibleCourses.length} courses shown</p>
  <div className="course-list">{visibleCourses.map(c=><article key={c.id}>
    <CourseArt title={c.title} cover={c.cover_path?asset(c.cover_path):undefined}/><span className="eyeline">{data.categories.find(x=>x.id===c.category_id)?.name} · {management?c.status:courseLevel(c.description,c.title)}</span>
    <h3>{c.title}</h3><p>{moduleDescription(c.title,c.description.replace(/Proposed minimum membership: (Starter|Standard|Premium)\.?/,'').trim())}</p><small>{c.instructor}</small><button className="ui-button" onClick={()=>management?edit(c):setSelected(c.id!)}>{management?'Edit course':enrolled(c.id)?'Continue learning':'View course'} <ArrowRight size={15}/></button>
  </article>)}</div>
  {!visibleCourses.length&&<p className="empty-state"><BookOpen size={20}/> No courses match this view.</p>}
 </>}
 </div>
}
