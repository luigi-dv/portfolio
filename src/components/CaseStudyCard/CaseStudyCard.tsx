import React from 'react';

import { IsoScene } from '@/components/IsoScene';
import { TrackedLink } from '@/components/TrackedLink';

import { cn } from '@/lib/utils';

import { ArrowUpRightIcon } from 'lucide-react';
import { CaseStudy } from '@/content/case-studies';

/**
 * Prominent card for a case study: context, title, summary and key facts.
 * The whole card is clickable through the title link.
 */
export const CaseStudyCard = ({
  isWide = false,
  study,
}: {
  study: Omit<CaseStudy, 'load'>;
  /** Takes the whole row, art beside the text; for the last of an odd number */
  isWide?: boolean;
}) => (
  <article
    className={cn(
      'panel rise group relative flex flex-col p-6 transition-colors hover:bg-[#0e1528] sm:p-8',
      isWide && 'md:col-span-2 md:grid md:grid-cols-2 md:items-center md:gap-10'
    )}
  >
    <IsoScene art={study.art} className='mx-auto mb-6 w-full max-w-[400px]' />
    <div className='flex flex-1 flex-col'>
      <p className='label text-muted-foreground'>
        {study.company}, {study.period}
      </p>
      <h3 className='mt-4 font-display text-[clamp(1.6rem,2.3vw,2.1rem)] font-light leading-[1.15] tracking-[-0.03em] text-balance'>
        <TrackedLink
          href={`/work/${study.slug}`}
          event='Case study open'
          eventData={{ location: 'selected-work', project: study.slug }}
          className='after:absolute after:inset-0 after:rounded-[28px]'
        >
          {study.title}
        </TrackedLink>
      </h3>
      <p className='mt-4 flex-1 text-[17px] text-soft text-pretty'>
        {study.summary}
      </p>
      <dl
        className={cn(
          'mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t pt-6',
          isWide && 'md:gap-x-6'
        )}
      >
        {study.facts.map((fact) => (
          <div key={fact.label} className='flex flex-col-reverse gap-0.5'>
            <dt className='text-sm text-muted-foreground'>{fact.label}</dt>
            <dd className='font-display text-2xl font-light tracking-tight whitespace-nowrap'>
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className='go mt-6' aria-hidden='true'>
        Read the case study
        <ArrowUpRightIcon />
      </p>
    </div>
  </article>
);
