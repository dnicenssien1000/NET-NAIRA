'use client';
import {useEffect,useState} from 'react';
type EventInfo={name:string;ends_at:string;action:string};
export default function ProgramCountdown(){
 const [event,setEvent]=useState<EventInfo|null>(null),[now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const c=new AbortController();fetch('/api/countdown',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(d=>setEvent(d?.event||null)).catch(()=>{});return()=>c.abort()},[]);
 useEffect(()=>{if(!event)return;const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[event]);
 if(!event)return null;
 const seconds=Math.ceil((Date.parse(event.ends_at)-now)/1000);if(seconds<=0)return null;
 const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
 return <section className="program-countdown"><div><div className="countdown-label">{event.name}</div><div className="countdown-status">{new Date(event.ends_at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})} UTC · {event.action}</div></div><div className="countdown-units">{['Days','Hours','Minutes','Seconds'].map((u,i)=><div className="countdown-unit" key={u}><b>{String(values[i]).padStart(2,'0')}</b><small>{u}</small></div>)}</div></section>;
}
