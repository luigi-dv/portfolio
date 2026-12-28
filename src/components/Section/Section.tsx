import React from 'react';

import { cn } from '@/lib/utils';

interface SectionProps {
  id: string;
  title: string;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const Section = ({
  children,
  className,
  description,
  id,
  title,
}: SectionProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className={cn('py-10 sm:py-14', className)}
  >
    <header className='rise mb-8 space-y-3 sm:mb-11'>
      <h2 id={`${id}-title`} className='title'>
        {title}
      </h2>
      {description && (
        <p className='max-w-[54ch] text-[17px] text-pretty text-soft'>
          {description}
        </p>
      )}
    </header>
    {children}
  </section>
);
