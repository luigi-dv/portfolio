import React from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';

import { cn } from '@/lib/utils';
import { siteOpenGraph } from '@/lib/metadata';

import type { Metadata } from 'next';

import { Analytics } from '@vercel/analytics/next';
import { JetBrains_Mono, Rubik } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';

import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });
const sans = Rubik({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  description: siteOpenGraph.description,
  metadataBase: new URL('https://luigelo.ldvloper.com'),
  openGraph: siteOpenGraph,
  title: 'Luigelo Davila | Full-stack engineer',
  twitter: { card: 'summary_large_image', creator: '@luigi_dv' },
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
