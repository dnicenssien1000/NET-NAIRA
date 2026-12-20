import { notFound } from 'next/navigation';
import Workspace from '../../../components/workspace';
const sections=['overview','account','activity','scenarios','referrals','rankings','community','learn','college','reports','settings','help'];
export default async function Section({params}:{params:Promise<{section:string}>}){
  const {section}=await params;
  if(!sections.includes(section))notFound();
  return <Workspace section={section}/>;
}
