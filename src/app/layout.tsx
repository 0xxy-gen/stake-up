import type { Metadata, Viewport } from 'next';
import { Fredoka, Nunito } from 'next/font/google';
import { Suspense } from 'react';

import { AppShell } from '@/components/AppShell';
import { AuthProvider } from '@/components/auth';
import './globals.css';

const fredoka = Fredoka({ variable: '--font-fredoka', subsets: ['latin'] });
const nunito = Nunito({ variable: '--font-nunito', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'StakeUp',
  description: 'Put gems on it. Prove it with a photo. Or pay your friends.',
};

export const viewport: Viewport = { themeColor: '#fdf0ff', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} antialiased`}>
      <body className="font-sans">
        {/* Every page is client-rendered and reads the URL, so the whole app sits in one Suspense boundary. */}
        <Suspense>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
