import profile from '@/data/profile.json';

import type { Metadata } from 'next';

export const FEED_PATH = '/feed.xml';

/**
 * Canonical link plus the RSS feed. Next.js replaces a parent's `alternates`,
 * so every page has to state the feed again.
 */
export const pageAlternates = (path: string): Metadata['alternates'] => ({
  canonical: path,
  types: { 'application/rss+xml': FEED_PATH },
});

/** The home page's preview, and the fallback for pages without their own */
export const siteOpenGraph = {
  description:
    'Full-stack engineer shipping web, mobile and cloud products from architecture to production. Founder of Ldvloper and Syncflow, previously senior engineer at Zoloo.',
  firstName: 'Luigelo',
  lastName: 'Davila',
  locale: 'en_US',
  siteName: profile.name,
  title: 'Luigelo Davila, full-stack engineer',
  type: 'profile',
  url: '/',
} satisfies Metadata['openGraph'];

interface PageMetadataOptions {
  /** Used for the tab and for link previews */
  title: string;
  description: string;
  /** Canonical path; leave it out for pages that must stay unlisted */
  path?: string;
  type?: 'article' | 'website';
  tags?: string[];
  /** `YYYY-MM-DD`, for articles */
  publishedTime?: string;
}

/**
 * Metadata for one page. Next.js replaces a parent's `openGraph` instead of
 * merging it, so every page has to state the shared fields again.
 */
export const pageMetadata = ({
  description,
  path,
  publishedTime,
  tags,
  title,
  type = 'website',
}: PageMetadataOptions): Metadata => {
  const shared = {
    description,
    locale: 'en_US',
    siteName: profile.name,
    title,
    ...(path && { url: path }),
  };
  return {
    ...(path && { alternates: pageAlternates(path) }),
    authors: [{ name: profile.name, url: profile.url }],
    description,
    openGraph:
      type === 'article'
        ? { ...shared, authors: [profile.url], publishedTime, tags, type }
        : { ...shared, type },
    title: `${title} | ${profile.name}`,
    twitter: {
      card: 'summary_large_image',
      creator: '@luigi_dv',
      description,
      title,
    },
  };
};
