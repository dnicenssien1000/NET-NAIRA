export function courseLevel(description:string){
 return description.match(/(?:Proposed minimum membership|Minimum membership): (Starter|Standard|Premium)/i)?.[1]||'Course';
}
export function CourseArt({title,cover}:{title:string;cover?:string}){
 const art=/referral|network|community|social/i.test(title)?'sc-referral.webp':/scam|fraud|insurance|risk|safety/i.test(title)?'trust.webp':/business|invest|portfolio|trading|stock|bond|interest/i.test(title)?'sc-claims.webp':'hero.webp';
 return <div className="course-art"><img src={cover||'/landing/images/'+art} alt="" loading="lazy"/></div>;
}
