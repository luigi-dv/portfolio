import React from 'react';

import { CaseStudyArticle } from '@/components/CaseStudyArticle';

import { pageMetadata } from '@/lib/metadata';

import type { Metadata } from 'next';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { caseStudies, getCaseStudy, isPublished } from '@/content/case-studies';

interface CaseStudyPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.filter(isPublished).map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({
  params,
}: CaseStudyPageProps): Promise<Metadata> {
  const study = getCaseStudy((await params).slug);
  if (!study) return {};
  return pageMetadata({
    description: study.summary,
    path: `/work/${study.slug}`,
    tags: study.stack,
    title: study.title,
    type: 'article',
  });
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();

  const { default: Content } = await study.load();

  return (
    <article className='mx-auto max-w-3xl space-y-10 pb-36 pt-12 sm:pt-24'>
      <Link
        href='/#work'
        className='label inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground'
      >
        <ArrowLeftIcon className='size-3.5' aria-hidden='true' />
        Selected work
      </Link>

      <CaseStudyArticle
        title={study.title}
        art={study.art}
        byline={`${study.company}, ${study.period}. ${study.role}.`}
        facts={study.facts}
        stack={study.stack}
        notice={
          study.draft && (
            <p className='w-fit rounded-md border border-dashed border-amber-500/60 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300'>
              Draft, hidden in production
            </p>
          )
        }
      >
        <Content />
      </CaseStudyArticle>
    </article>
  );
}
