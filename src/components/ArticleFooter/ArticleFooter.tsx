import React from 'react';

import { TrackedLink } from '@/components/TrackedLink';

import profile from '@/data/profile.json';

import { FEED_PATH } from '@/lib/metadata';

import { getNextRead } from '@/content/related';
import { ArrowUpRightIcon, RssIcon } from 'lucide-react';

/** Closes a public write-up: one thing to read next, and who wrote this. */
export const ArticleFooter = ({ path }: { path: string }) => {
  const next = getNextRead(path);

  return (
    <footer className='space-y-10 border-t pt-10'>
      {next && (
        <section className='group relative' aria-labelledby='next-title'>
          <p className='label text-muted-foreground'>Read next</p>
          <h2 id='next-title' className='subtitle mt-3'>
            <TrackedLink
              event='Next read click'
              eventData={{ from: path }}
              href={next.href}
              className='underline-offset-8 after:absolute after:inset-0 group-hover:underline'
            >
              {next.title}
            </TrackedLink>
          </h2>
          <p className='mt-2 max-w-[60ch] text-pretty text-soft'>
            {next.summary}
          </p>
        </section>
      )}
      <div>
        <p className='max-w-[60ch] text-pretty text-soft'>
          {profile.authorLine}
        </p>
        <div className='mt-3 flex flex-wrap gap-x-9'>
          <TrackedLink
            event='LinkedIn click'
            eventData={{ location: 'article' }}
            href={profile.linkedinUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='go'
          >
            LinkedIn
            <ArrowUpRightIcon aria-hidden='true' />
          </TrackedLink>
          {/* A file, so a plain link and no client-side navigation */}
          <a href={FEED_PATH} className='go'>
            RSS
            <RssIcon aria-hidden='true' />
          </a>
        </div>
      </div>
    </footer>
  );
};
