import {redirect} from 'next/navigation';
import {ambassadorSession} from '../../lib/ambassador';
import {rest} from '../../lib/supabase';
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){
 const s=await ambassadorSession();
 if(s&&s.user.app_metadata?.role!=='admin'){
  try{await rest('rpc/accept_ambassador_invite',s.token,{})}catch{}
  let rows=[];try{rows=await rest('rpc/my_ambassador_report',s.token,{})}catch{}
  if(rows.length)redirect('/ambassador');
 }
 return children;
}
