import { articleCard, cardContentType, cardSize } from '@/lib/social-card';

import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { getSharedStudy } from '@/content/shared-studies';

export const alt = 'Case study by Luigelo Davila: title, key facts and artwork';
export const size = cardSize;
export const contentType = cardContentType;

/** Like the page, this stops working when the link expires */
export default async function SharedCaseImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const shared = getSharedStudy((await params).id);
  if (!shared) notFound();
  const { study } = shared;
  return articleCard({
    art: study.art,
    facts: study.facts.filter((fact) => !fact.illustrative),
    // The default is a year, which would outlive the link
    headers: { 'Cache-Control': 'private, max-age=3600' },
    label: 'Case study',
    title: study.title,
  });
}
