import {readAdmin} from '../../../lib/admin';
import {accessToken,live,rest} from '../../../lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){
  if(live()){
    const token=await accessToken();
    if(!token)return Response.json({enabled:[false,false,false,false]},{status:401});
    try{const rows=await rest('scenarios?select=id,active',token) as {id:number;active:boolean}[];
      return Response.json({enabled:[0,1,2,3].map(i=>rows.some(r=>r.id===i&&r.active))},{headers:{'Cache-Control':'no-store'}});
    }catch{return Response.json({error:'Unavailable'},{status:503})}
  }
  return Response.json({enabled:(await readAdmin()).enabled},{headers:{'Cache-Control':'no-store'}});
}
