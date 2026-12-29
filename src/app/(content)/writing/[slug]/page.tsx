import React from 'react';

import { Prose } from '@/components/Prose';
import { IsoScene } from '@/components/IsoScene';
import { ArticleFooter } from '@/components/ArticleFooter';
import { ArticleJsonLd } from '@/components/ArticleJsonLd';

import { pageMetadata } from '@/lib/metadata';

import type { Metadata } from 'next';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { formatDay } from '@/utilities/date';
import { getPost, posts } from '@/content/posts';

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () =>
  posts.map((post) => ({ slug: post.slug }));

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return pageMetadata({
    description: post.summary,
    path: `/writing/${post.slug}`,
    publishedTime: post.date,
    tags: [post.topic],
    title: post.title,
    type: 'article',
  });
}

export default async function PostPage({ params }: PostPageProps) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const { default: Content } = await post.load();

  return (
    <article className='mx-auto max-w-3xl space-y-10 pb-36 pt-12 sm:pt-24'>
      <ArticleJsonLd
        type='BlogPosting'
        title={post.title}
        description={post.summary}
        path={`/writing/${post.slug}`}
        keywords={[post.topic]}
        publishedTime={post.date}
      />
      <Link
        href='/writing'
        className='label inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground'
      >
        <ArrowLeftIcon className='size-3.5' aria-hidden='true' />
        Writing
      </Link>
      <header className='space-y-4'>
        <h1 className='font-display text-[clamp(2rem,5vw,3.5rem)] font-light leading-[1.08] tracking-[-0.035em] text-balance'>
          {post.title}
        </h1>
        <p className='text-sm text-muted-foreground'>
          {post.topic}, <time dateTime={post.date}>{formatDay(post.date)}</time>
          {post.draft && '. Draft, hidden in production'}
        </p>
      </header>
      <figure className='panel overflow-hidden px-4 py-8 sm:py-10'>
        <IsoScene art={post.art} hasLabels className='mx-auto max-w-[480px]' />
      </figure>
      <Prose>
        <Content />
      </Prose>
      <ArticleFooter path={`/writing/${post.slug}`} />
    </article>
  );
}
