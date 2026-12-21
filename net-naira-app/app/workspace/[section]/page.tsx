import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Workspace from '../../../components/workspace';
const sections=['overview','account','activity','scenarios','referrals','rankings','community','learn','college','reports','settings','help'];
export default async function Section({params}:{params:Promise<{section:string}>}){
  const {section}=await params;
  if(!sections.includes(section))notFound();
  // A plan chosen on the landing page before signing in resumes here (the /pay route clears the cookie).
  const plan=(await cookies()).get('nn_plan')?.value;
  if(section==='overview'&&(plan==='Standard'||plan==='Premium'))redirect('/pay/'+plan);
  return <Workspace section={section}/>;
}
