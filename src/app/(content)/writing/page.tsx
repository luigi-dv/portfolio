import React from 'react';

import { PageHeader } from '@/components/PageHeader';
import { SkillField } from '@/components/SkillField';

import { FEED_PATH, pageMetadata } from '@/lib/metadata';

import Link from 'next/link';
import { posts } from '@/content/posts';
import { formatDay } from '@/utilities/date';
import { ArrowUpRightIcon, RssIcon } from 'lucide-react';

export const metadata = pageMetadata({
  description:
    'Short posts by Luigelo Davila on security, migrations and what sits behind the software people use.',
  path: '/writing',
  title: 'Writing',
});

export default function WritingPage() {
  return (
    <>
      <SkillField />
      <PageHeader
        stage={0}
        title='Writing'
        description='What sits behind the things people use: security, migrations, and the decisions nobody sees. Short, and from my own work.'
      />
      <a
        href={FEED_PATH}
        className='label mb-4 inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground'
      >
        <RssIcon className='size-3.5' aria-hidden='true' />
        Follow by RSS
      </a>
      <ul className='pb-36'>
        {posts.map((post) => (
          <li
            key={post.slug}
            className='rise group relative grid gap-x-12 gap-y-3 border-t py-9 md:grid-cols-[1fr_2.4fr]'
          >
            <p className='label text-muted-foreground'>
              {post.topic}
              <time dateTime={post.date} className='mt-1 block'>
                {formatDay(post.date)}
              </time>
            </p>
            <div>
              <h2 className='title'>
                <Link
                  href={`/writing/${post.slug}`}
                  className='after:absolute after:inset-0'
                >
                  {post.title}
                </Link>
              </h2>
              <p className='mt-3 max-w-[60ch] text-[17px] text-pretty text-soft'>
                {post.summary}
              </p>
              <ArrowUpRightIcon
                className='mt-5 size-4 transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]'
                aria-hidden='true'
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
