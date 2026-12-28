import React from 'react';

import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: React.ReactNode;
  /** Shape SkillField shows behind the title */
  stage: 0 | 1 | 2 | 3;
}

/** Opens a page beside its shape, and leaves the content in view below. */
export const PageHeader = ({ description, stage, title }: PageHeaderProps) => (
  <header
    data-stage={stage}
    className='flex min-h-[82svh] flex-col justify-end pb-16 pt-12 md:justify-center md:pb-0'
  >
    <div className='max-w-md space-y-5 lg:max-w-lg'>
      <Link
        href='/'
        className='label inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground'
      >
        <ArrowLeftIcon className='size-3.5' aria-hidden='true' />
        Home
      </Link>
      <h1 className='font-display text-[clamp(2.5rem,4.6vw,4.25rem)] font-light leading-[1.06] tracking-[-0.035em] text-balance'>
        {title}
      </h1>
      <p className='text-lg text-pretty text-soft'>{description}</p>
    </div>
  </header>
);
