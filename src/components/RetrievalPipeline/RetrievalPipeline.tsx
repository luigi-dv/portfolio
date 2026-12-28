import React from 'react';

import { cn } from '@/lib/utils';

import { PipelineStage } from '@/types/Lab';

/** The retrieval stages along one line; planned ones are dashed and say so. */
export const RetrievalPipeline = ({ stages }: { stages: PipelineStage[] }) => (
  <ol className='grid lg:grid-cols-5'>
    {stages.map((stage) => (
      <li
        key={stage.title}
        className='rise relative pb-9 pl-10 lg:pb-0 lg:pl-0 lg:pr-6 lg:pt-11'
      >
        <span
          className={cn(
            'absolute bottom-0 left-[5px] top-2 border-l-[3px] lg:bottom-auto lg:left-0 lg:right-0 lg:top-[5px] lg:border-l-0 lg:border-t-[3px]',
            stage.done ? 'border-foreground' : 'border-dashed'
          )}
          aria-hidden='true'
        />
        <span
          className={cn(
            'absolute left-0 top-2 size-[13px] rounded-full border-4 border-foreground lg:top-0',
            stage.done ? 'bg-background' : 'bg-brand'
          )}
          aria-hidden='true'
        />
        <h3 className='subtitle'>{stage.title}</h3>
        {!stage.done && <p className='label mt-1 text-primary'>[Up next]</p>}
        <p className='mt-2 max-w-[38ch] text-pretty text-soft'>{stage.text}</p>
      </li>
    ))}
  </ol>
);
