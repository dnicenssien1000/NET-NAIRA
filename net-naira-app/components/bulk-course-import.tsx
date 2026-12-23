'use client';
import {useMemo,useRef,useState} from 'react';
import {Upload,Check,LoaderCircle} from 'lucide-react';
import {moduleNumber} from '../lib/module-presentation';
type Course={id?:string;title:string;description:string;category_id:string;instructor:string;objectives:string;requirements:string;cover_path:string|null;status:'draft'|'published'|'archived'};
type Lesson={id:string;course_id?:string;module_name:string;title:string;body:string;resource_path:string|null;position?:number};
type Result={name:string;state:'saved'|'error'|'skipped';detail:string};
export default function BulkCourseImport({courses,lessons,onRefresh}:{courses:Course[];lessons:Lesson[];onRefresh:()=>Promise<void>}){
 const [files,setFiles]=useState<File[]>([]),[results,setResults]=useState<Result[]>([]),[running,setRunning]=useState(false),[status,setStatus]=useState(''),[publishConfirm,setPublishConfirm]=useState(false);
 const uploaded=useRef(new Map<string,string>());
 const rows=useMemo(()=>{
  const counts=new Map<number,number>();
  const numbered=files.map(file=>{const n=Number(file.name.match(/^(\d{1,2})[- _.]/)?.[1]||0);counts.set(n,(counts.get(n)||0)+1);return {file,n}});
  return numbered.map(({file,n})=>{
   const matches=courses.filter(c=>moduleNumber(c.title)===n&&n>0&&c.status==='draft');
   const course=matches.length===1?matches[0]:undefined;
   const ls=lessons.filter(l=>l.course_id===course?.id);
   const reason=!n?'Filename needs a module number':counts.get(n)!>1?'Duplicate file number':!course?'No unique draft match':ls.length!==1?'Expected one lesson':ls[0].resource_path?'Already attached':'Ready';
   return {file,n,course,lesson:ls[0],reason};
  }).sort((a,b)=>a.n-b.n);
 },[files,courses,lessons]);
 const ready=rows.filter(r=>r.reason==='Ready');
 const publishable=courses.filter(c=>c.status==='draft'&&moduleNumber(c.title)>0&&lessons.some(l=>l.course_id===c.id&&l.resource_path));
 async function save(course:Course,ls:Lesson[]){
  const r=await fetch('/api/college',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save',course,lessons:ls})});
  const d=await r.json();if(!r.ok)throw Error(d.error||'Could not save course');
 }
 async function attach(){
  if(running||!ready.length)return;setRunning(true);setResults([]);setPublishConfirm(false);
  for(let i=0;i<ready.length;i++){
   const {file,course,lesson}=ready[i];if(!course||!lesson)continue;
   setStatus('Attaching '+(i+1)+' of '+ready.length);
   try{
    let path=uploaded.current.get(file.name);
    if(!path){
     const form=new FormData();form.set('file',file);
     const r=await fetch('/api/college/assets',{method:'POST',body:form}),d=await r.json();
     if(!r.ok||!d.path)throw Error(d.error||'Upload failed');
     path=d.path as string;uploaded.current.set(file.name,path);
    }
    await save(course,[{...lesson,resource_path:path}]);
    uploaded.current.delete(file.name);
    setResults(v=>[...v,{name:file.name,state:'saved',detail:'Attached to '+course.title}]);
   }catch(e){setResults(v=>[...v,{name:file.name,state:'error',detail:e instanceof Error?e.message:'Failed'}])}
  }
  await onRefresh();setStatus('Attachment batch finished.');setRunning(false);
 }
 async function publish(){
  if(running||!publishConfirm||!publishable.length)return;
  setRunning(true);setResults([]);
  for(let i=0;i<publishable.length;i++){
   const c=publishable[i];setStatus('Publishing '+(i+1)+' of '+publishable.length);
   try{await save({...c,status:'published'},lessons.filter(l=>l.course_id===c.id));
    setResults(v=>[...v,{name:c.title,state:'saved',detail:'Published'}]);
   }catch(e){setResults(v=>[...v,{name:c.title,state:'error',detail:e instanceof Error?e.message:'Failed'}])}
  }
  await onRefresh();setPublishConfirm(false);setRunning(false);setStatus('Publication batch finished.');
 }
 return <section className="editorial-block bulk-import">
 <h2>Bulk course attachments</h2>
 <p>Select the extracted PDFs together. The module number at the start of each filename is matched to its draft course. Existing attachments are skipped.</p>
 <label>Choose PDFs <input type="file" accept="application/pdf,.pdf" multiple disabled={running} onChange={e=>{setFiles(Array.from(e.target.files||[]));setResults([]);setStatus('');setPublishConfirm(false)}}/></label>
 {files.length>0&&<><p>{ready.length} ready to attach of {files.length} selected.</p>
 <details><summary>Review matches</summary><ul>{rows.map((r,i)=><li key={i}>{r.file.name} — {r.reason}{r.course?' · '+r.course.title:''}</li>)}</ul></details>
 <button className="primary-button" disabled={running||!ready.length} onClick={()=>void attach()}>{running?<LoaderCircle size={15}/>:<Upload size={15}/>} Attach matched PDFs</button></>}
 <hr/>
 <p>{publishable.length} numbered drafts have an attachment and can be published.</p>
 <label><input type="checkbox" checked={publishConfirm} disabled={running} onChange={e=>setPublishConfirm(e.target.checked)}/> I confirm the intended membership access is ready for these courses.</label>
 <button className="ui-button" disabled={running||!publishConfirm||!publishable.length} onClick={()=>void publish()}><Check size={15}/> Publish attached drafts</button>
 {status&&<p role="status">{status}</p>}
 {results.length>0&&<ul>{results.map((r,i)=><li key={i}>{r.state==='saved'?'✓':'⚠'} {r.name} — {r.detail}</li>)}</ul>}
 </section>;
}
