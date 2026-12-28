import React from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { WorkItem } from '@/types/WorkItem';

/** `2024 – now`, or a single year when it started and ended in the same one */
const years = (roles: WorkItem['roles']) => {
  const start = roles[roles.length - 1].start.slice(0, 4);
  const end = roles[0].end?.slice(0, 4) ?? 'now';
  return start === end ? start : `${start} – ${end}`;
};

/** One line per company, with the latest role; the details are on /about. */
export const ExperienceSummary = ({ work }: { work: WorkItem[] }) => (
  <ol>
    {work.map(({ company, logoUrl, roles }) => (
      <li key={company} className='rise flex items-center gap-4 border-t py-4'>
        <Avatar className='size-10 bg-white'>
          <AvatarImage src={logoUrl} alt='' className='object-contain' />
          <AvatarFallback>{company[0]}</AvatarFallback>
        </Avatar>
        <div className='flex-1 md:grid md:grid-cols-2 md:items-baseline md:gap-6'>
          <h3 className='text-lg leading-snug'>{company}</h3>
          <p className='text-soft max-md:text-sm'>{roles[0].title}</p>
        </div>
        <p className='label min-w-[11ch] shrink-0 text-right text-muted-foreground'>
          {years(roles)}
        </p>
      </li>
    ))}
  </ol>
);
