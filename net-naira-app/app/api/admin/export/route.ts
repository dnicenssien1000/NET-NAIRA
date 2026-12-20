import {authorised,updateAdmin} from '../../../../lib/admin';
import {sampleSession} from '../../../../lib/simulation';
import {accessToken,currentUser,live,rest} from '../../../../lib/supabase';
export async function GET(){
  if(live()){
    const token=await accessToken(true),user=await currentUser(token);
    if(!token||user?.app_metadata?.role!=='admin')return new Response('Unauthorized',{status:401});
    try{
      type Row={created_at:string;description:string;category:string;points:number};
      const rows:Row[]=[];
      for(let offset=0;offset<10000;offset+=1000){
        const batch=await rest('simulation_events?select=created_at,description,category,points&order=created_at.desc,id.desc&limit=1000&offset='+offset,token) as Row[];
        rows.push(...batch);if(batch.length<1000)break;
      }
      await rest('rpc/log_research_export',token,{});
      const quote=(s:string|number)=>'"'+String(s).replace(/"/g,'""')+'"';
      const csv='Date,Description,Category,Fictional points\n'+rows.map(r=>[r.created_at,r.description,r.category,r.points].map(quote).join(',')).join('\n');
      return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="net-naija-research.csv"','Cache-Control':'no-store'}});
    }catch{return new Response('Export unavailable',{status:503})}
  }
  if(!await authorised())return new Response('Unauthorized',{status:401});
  await updateAdmin('Exported sample CSV','Research');
  const rows=sampleSession().events;
  const csv='Date,Description,Category,Fictional points\n'+rows.map(e=>[e.date,e.description,e.category,e.points].join(',')).join('\n');
  return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="net-naira-sample.csv"','Cache-Control':'no-store'}});
}
