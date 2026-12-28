import { articleCard, cardContentType, cardSize } from '@/lib/social-card';

import { notFound } from 'next/navigation';
import { caseStudies, getCaseStudy, isPublished } from '@/content/case-studies';

export const alt = 'Case study by Luigelo Davila: title, key facts and artwork';
export const size = cardSize;
export const contentType = cardContentType;

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.filter(isPublished).map((study) => ({ slug: study.slug }));
}

export default async function CaseStudyImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();
  return articleCard({
    art: study.art,
    facts: study.facts,
    label: `Case study / ${study.company}`,
    title: study.title,
  });
}
