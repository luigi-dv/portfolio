import React from 'react';

import { IsoScene } from '@/components/IsoScene';

import type { CaseArt } from '@/lib/iso/scenes';

interface CaseStudyArticleProps {
  title: string;
  art: CaseArt;
  /** Who, when and my role, under the title */
  byline: string;
  facts: { label: string; value: string; illustrative?: boolean }[];
  stack: string[];
  /** Shown above the title, e.g. the draft badge */
  notice?: React.ReactNode;
  /** The MDX write-up */
  children: React.ReactNode;
}

/** Header with key facts, then the write-up in prose typography. */
export const CaseStudyArticle = ({
  art,
  byline,
  children,
  facts,
  notice,
  stack,
  title,
}: CaseStudyArticleProps) => (
  <>
    <header className='space-y-4'>
      {notice}
      <h1 className='font-display text-[clamp(2rem,5vw,3.5rem)] font-light tracking-[-0.035em] leading-[1.08] text-balance'>
        {title}
      </h1>
      <p className='text-sm text-muted-foreground'>{byline}</p>
      <dl className='flex flex-wrap gap-x-10 gap-y-4 border-y py-4'>
        {facts.map((fact) => (
          <div key={fact.label} className='flex flex-col-reverse gap-0.5'>
            <dt className='text-xs text-muted-foreground'>{fact.label}</dt>
            <dd className='font-display text-2xl font-light tracking-tight whitespace-nowrap'>
              {fact.value}
              {fact.illustrative && (
                <sup className='ml-0.5 font-sans text-xs font-normal text-muted-foreground'>
                  †
                </sup>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className='text-xs text-muted-foreground'>{stack.join(', ')}</p>
    </header>

    <figure className='panel overflow-hidden px-4 py-8 sm:py-10'>
      <IsoScene art={art} hasLabels className='mx-auto max-w-[560px]' />
    </figure>

    <div className='prose prose-neutral dark:prose-invert prose-lg font-light text-soft prose-headings:font-light prose-strong:font-medium max-w-none text-pretty prose-headings:font-display prose-headings:tracking-[-0.03em] prose-h2:text-3xl prose-h2:mt-14 prose-a:text-primary prose-li:my-1 prose-code:before:content-none prose-code:after:content-none prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:text-[0.875em] prose-pre:rounded-2xl prose-pre:bg-card prose-pre:text-foreground'>
      {children}
    </div>
  </>
);
