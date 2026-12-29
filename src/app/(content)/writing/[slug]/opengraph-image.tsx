import { articleCard, cardContentType, cardSize } from '@/lib/social-card';

import { notFound } from 'next/navigation';
import { getPost, posts } from '@/content/posts';

export const alt = 'Post by Luigelo Davila: title and artwork';
export const size = cardSize;
export const contentType = cardContentType;

export const dynamicParams = false;

export const generateStaticParams = () =>
  posts.map((post) => ({ slug: post.slug }));

export default async function PostImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return articleCard({
    art: post.art,
    facts: [],
    label: `Writing / ${post.topic}`,
    title: post.title,
  });
}
