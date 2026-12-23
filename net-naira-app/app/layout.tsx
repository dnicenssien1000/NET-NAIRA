import type { Metadata } from 'next';
import './globals.css';
import './countdown.css';
import './motion.css';
import {Suspense} from 'react';
import NavProgress from '../components/nav-progress';
import ThemeToggle from '../components/theme-toggle';
export const metadata: Metadata = { metadataBase: new URL('https://www.netnaira.co.za'), title: 'NET NAIRA', description: 'Financial awareness through interactive learning', icons: { icon: '/brand/favicon.png', apple: '/brand/logo.png' }, openGraph: { type: 'website', url: '/', siteName: 'NET NAIRA', title: 'NET NAIRA | Financial awareness', description: 'Build financial awareness through interactive learning and practical exercises.', images: [{ url: '/brand/social-preview.png', width: 1200, height: 630, alt: 'NET NAIRA financial awareness' }] }, twitter: { card: 'summary_large_image', title: 'NET NAIRA | Financial awareness', description: 'Build financial awareness through interactive learning and practical exercises.', images: ['/brand/social-preview.png'] } };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('nn-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}"}}/></head><body><Suspense fallback={null}><NavProgress/></Suspense>{children}<ThemeToggle/></body></html>;
}


