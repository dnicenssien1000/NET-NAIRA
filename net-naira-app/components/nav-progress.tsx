'use client';
import {useEffect,useState} from 'react';
import {usePathname,useSearchParams} from 'next/navigation';

/** Thin top bar shown from a link click until the next page arrives. */
export default function NavProgress(){
 const path=usePathname(),search=useSearchParams().toString();
 const [busy,setBusy]=useState(false);
 useEffect(()=>setBusy(false),[path,search]);
 useEffect(()=>{
  const click=(e:MouseEvent)=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const a=(e.target as Element).closest?.('a[href]') as HTMLAnchorElement|null;
   if(!a||(a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
   const url=new URL(a.href,location.href);
   if(url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
   if(url.pathname===location.pathname&&url.search===location.search)return;
   setBusy(true);
  };
  const reset=()=>setBusy(false);
  document.addEventListener('click',click,true);window.addEventListener('pageshow',reset);
  return()=>{document.removeEventListener('click',click,true);window.removeEventListener('pageshow',reset)};
 },[]);
 useEffect(()=>{if(!busy)return;const t=setTimeout(()=>setBusy(false),15000);return()=>clearTimeout(t)},[busy]);
 return busy?<div className="nn-progress" aria-hidden="true"/>:null;
}
