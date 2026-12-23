/** NET NAIJA mark, redrawn from the logo file (100x100 grid). */
const dots=[[27,73],[27,50],[27,27],[50,50],[73,73],[73,50],[73,27]];

export function BrandMark({size=64,animated=false}:{size?:number;animated?:boolean}){
 return <svg className={animated?'nn-mark nn-mark-animated':'nn-mark'} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
  <rect width="100" height="100" rx="24" fill="#008751"/>
  <path d="M27 73V27L73 73V27" pathLength={1} fill="none" stroke="#fff" strokeWidth="3.6"/>
  {dots.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5.4" fill={i===6?'#f2b705':'#fff'} style={{animationDelay:i*0.14+'s'}}/>)}
 </svg>;
}

export function BrandLoader({label='Loading',full=false}:{label?:string;full?:boolean}){
 return <div className={full?'nn-loader nn-loader-full':'nn-loader'} role="status">
  <BrandMark size={full?88:64} animated/><span>{label}…</span>
 </div>;
}

/** Small inline spinner for buttons. */
export function Spinner(){return <span className="nn-spinner" aria-hidden="true"/>}
