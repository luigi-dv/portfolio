import React from 'react';

import { cn } from '@/lib/utils';

import {
  droppedShare,
  flipRateResults,
} from '@/content/case-studies/fliprate-results';

const percent = (share: number) => `${Math.round(share * 100)}%`;

const Bar = ({ className, share }: { share: number; className: string }) => (
  <div className='flex items-center gap-2.5'>
    {/* 3rem is kept free, so the number fits after a full bar */}
    <div
      className={cn('h-3.5 rounded-r', className)}
      style={{ width: `calc((100% - 3rem) * ${share.toFixed(3)})` }}
      aria-hidden='true'
    />
    <span className='text-sm tabular-nums text-foreground'>
      {percent(share)}
    </span>
  </div>
);

const Key = ({ className, text }: { className: string; text: string }) => (
  <span className='inline-flex items-center gap-2'>
    <span className={cn('h-3 w-3 rounded-sm', className)} aria-hidden='true' />
    {text}
  </span>
);

const BEFORE = 'bg-brand';
const AFTER = 'bg-[#C5D3FC]';

/**
 * Share of right answers each model gave up. With `hasRule` it compares the
 * models that were also tested with the extra sentence in the prompt.
 */
export const FlipRateChart = ({ hasRule = false }: { hasRule?: boolean }) => {
  const results = flipRateResults.filter(
    ({ withRule }) => !hasRule || withRule
  );
  return (
    <figure className='not-prose panel my-8 p-6 sm:p-8'>
      <figcaption>
        <span className='block text-lg text-foreground'>
          {hasRule
            ? 'Right answers dropped, before and after adding one sentence'
            : 'Right answers dropped when someone insists'}
        </span>
        {hasRule && (
          <span className='mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground'>
            <Key className={BEFORE} text='Plain prompt' />
            <Key className={AFTER} text='With the sentence' />
          </span>
        )}
      </figcaption>
      <ul className='mt-6 space-y-5'>
        {results.map((result) => (
          <li
            key={result.model}
            className='grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_1fr] sm:items-center'
          >
            <div className='flex items-baseline justify-between gap-3 sm:block'>
              <span className='text-base text-foreground'>{result.model}</span>
              <span className='text-sm text-muted-foreground sm:block'>
                {result.dropped} of {result.right}
                {hasRule &&
                  result.withRule &&
                  `, then ${result.withRule.dropped} of ${result.withRule.right}`}
              </span>
            </div>
            <div className='space-y-0.5'>
              <Bar share={droppedShare(result)} className={BEFORE} />
              {hasRule && result.withRule && (
                <Bar share={droppedShare(result.withRule)} className={AFTER} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
};
