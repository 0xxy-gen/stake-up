import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { Suspense } from 'react';

import { AppShell } from '@/components/AppShell';
import { AuthProvider } from '@/components/auth';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'StakeUp',
  description: 'Put coins on it. Prove it with a photo. Or pay your friends.',
};

export const viewport: Viewport = { themeColor: '#0b0b0f', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} antialiased`}>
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
