'use client';
import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';
export default function ThemeToggle(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{setDark(document.documentElement.dataset.theme==='dark');const sync=(e:StorageEvent)=>{if(e.key==='nn-theme'&&e.newValue){document.documentElement.dataset.theme=e.newValue;setDark(e.newValue==='dark')}};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[]);
 function toggle(){
  const next=!dark;
  document.documentElement.dataset.theme=next?'dark':'light';
  try{localStorage.setItem('nn-theme',next?'dark':'light')}catch{}
  setDark(next);
 }
 return <button type="button" className="theme-toggle" onClick={toggle} aria-label={dark?'Switch to light theme':'Switch to dark theme'}>{dark?<Sun size={18}/>:<Moon size={18}/>}<span>{dark?'Light':'Dark'}</span></button>;
}
