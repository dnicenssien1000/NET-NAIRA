import type { Metadata } from 'next';
import './globals.css';
import ThemeToggle from '../components/theme-toggle';
export const metadata: Metadata = { title: 'NET NAIRA', description: 'Financial awareness through educational simulations.' };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('nn-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}"}}/></head><body>{children}<ThemeToggle/></body></html>;
}


