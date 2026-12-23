import {moduleNumber,moduleGroup,modulePlan,groups} from '../lib/module-presentation';
export function courseLevel(description:string,title=''){
 const n=moduleNumber(title);
 return n?modulePlan(n):description.match(/(?:Proposed minimum membership|Minimum membership): (Starter|Standard|Premium)/i)?.[1]||'Course';
}
export function CourseArt({title,cover}:{title:string;cover?:string}){
 const n=moduleNumber(title);
 if(cover)return <div className="course-art"><img src={cover} alt="" loading="lazy"/></div>;
 const group=moduleGroup(n||1);
 return <div className={'course-art module-cover module-group-'+group} aria-hidden="true"><span className="cover-lines"/><span className="cover-group">{groups[group]}</span><strong>{n?String(n).padStart(2,'0'):'NN'}</strong><span className="cover-brand">NET NAIRA</span></div>;
}
