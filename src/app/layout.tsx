import React from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';

import { cn } from '@/lib/utils';

import type { Metadata } from 'next';

import { Analytics } from '@vercel/analytics/next';
import { JetBrains_Mono, Rubik } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';

import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });
const sans = Rubik({ subsets: ['latin'], variable: '--font-sans' });

const description =
  'Full-stack engineer shipping web, mobile and cloud products from architecture to production. Senior engineer at Zoloo, founder of Ldvloper and Syncflow.';

export const metadata: Metadata = {
  description,
  metadataBase: new URL('https://luigelo.ldvloper.com'),
  openGraph: {
    description,
    title: 'Luigelo Davila, full-stack engineer',
    type: 'profile',
  },
  title: 'Luigelo Davila | Full-stack engineer',
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en' className='dark' data-scroll-behavior='smooth'>
      <body
        className={cn(
          'min-h-screen bg-background font-sans antialiased',
          mono.variable,
          sans.variable
        )}
      >
        <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
