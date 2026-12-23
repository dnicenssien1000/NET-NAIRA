const Bone=({w='100%',h=14}:{w?:string|number;h?:number})=><span className="nn-bone" style={{width:w,height:h}}/>;
const Frame=({label,children}:{label:string;children:React.ReactNode})=>
 <div role="status" aria-label={label} aria-busy="true">{children}</div>;

export function PageSkeleton(){
 return <Frame label="Loading page"><div className="nn-stack">
  <Bone w={130} h={10}/><Bone w="55%" h={34}/><Bone w="75%"/>
  <div className="nn-bone nn-block" style={{height:200}}/>
  <Bone/><Bone w="90%"/><Bone w="60%"/>
 </div></Frame>;
}
export function CourseGridSkeleton({count=6}:{count?:number}){
 return <Frame label="Loading courses"><div className="nn-grid">
  {Array.from({length:count},(_,i)=><div className="nn-card" key={i}>
   <div className="nn-bone nn-block" style={{height:120}}/><Bone w="40%" h={10}/><Bone w="85%" h={20}/><Bone/><Bone w="70%"/><Bone w={120} h={36}/>
  </div>)}
 </div></Frame>;
}
export function TableSkeleton({rows=6}:{rows?:number}){
 return <Frame label="Loading records"><div className="nn-stack">
  {Array.from({length:rows},(_,i)=><div className="nn-row" key={i}><Bone w="30%"/><Bone w="20%"/><Bone w="15%"/></div>)}
 </div></Frame>;
}
