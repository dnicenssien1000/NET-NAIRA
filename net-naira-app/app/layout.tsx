import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'NET NAIRA', description: 'Financial awareness through educational simulations.' };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}


