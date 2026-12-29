import profile from '@/data/profile.json';

import type { MetadataRoute } from 'next';

import { posts } from '@/content/posts';
import { caseStudies, isPublished } from '@/content/case-studies';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const url = (path: string) => new URL(path, profile.url).toString();

  return [
    { changeFrequency: 'weekly', lastModified, priority: 1, url: url('/') },
    ...caseStudies.filter(isPublished).map((study) => ({
      changeFrequency: 'monthly' as const,
      lastModified,
      priority: 0.8,
      url: url(`/work/${study.slug}`),
    })),
    ...posts.map((post) => ({
      changeFrequency: 'yearly' as const,
      lastModified: post.date,
      priority: 0.7,
      url: url(`/writing/${post.slug}`),
    })),
    ...['/about', '/ventures', '/research', '/writing', '/cv'].map((path) => ({
      changeFrequency: 'monthly' as const,
      lastModified,
      priority: 0.6,
      url: url(path),
    })),
  ];
}
