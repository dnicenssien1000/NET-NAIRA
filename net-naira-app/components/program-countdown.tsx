'use client';
import {useEffect,useState} from 'react';
export default function ProgramCountdown(){
 const [data,setData]=useState<{duration_days:number;ends_at:string|null}|null>(null);
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{let active=true;fetch('/api/countdown',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(active)setData(d)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(!data?.ends_at)return;const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[data]);
 if(!data)return null;
 const seconds=data.ends_at?Math.max(0,Math.ceil((Date.parse(data.ends_at)-now)/1000)):data.duration_days*86400;
 const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
 return <section className="program-countdown"><div><div className="countdown-label">Program countdown</div><div className="countdown-status">{!data.ends_at?'Awaiting launch':seconds===0?'Program ended':'Time remaining'}</div></div><div className="countdown-units">{['Days','Hours','Minutes','Seconds'].map((u,i)=><div className="countdown-unit" key={u}><b>{String(values[i]).padStart(2,'0')}</b><small>{u}</small></div>)}</div></section>;
}
