import type { CaseArt } from '@/lib/iso/scenes';

import type { MDXContent } from 'mdx/types';

export interface Post {
  slug: string;
  title: string;
  /** One sentence for the list, metadata and link previews */
  summary: string;
  /** `YYYY-MM-DD` */
  date: string;
  topic: string;
  /** Isometric scene, on the page and on the share card */
  art: CaseArt;
  /** Drafts render in development only and 404 in production */
  draft: boolean;
  load: () => Promise<{ default: MDXContent }>;
}

/** Newest first */
const allPosts: Post[] = [
  {
    art: 'website',
    date: '2026-12-29',
    draft: false,
    load: () => import('./behind-this-website.mdx'),
    slug: 'behind-this-website',
    summary:
      'No login, no database, and a set of rules for your browser: the security and speed work behind a site that looks simple.',
    title: 'What is behind this website',
    topic: 'Security',
  },
  {
    art: 'vat',
    date: '2026-12-29',
    draft: false,
    load: () => import('./correct-vat.mdx'),
    slug: 'correct-vat',
    summary:
      'The new calculation was better on paper, and we changed it to match the old one. Why a rounding difference matters when customers already have the invoice.',
    title: 'The correct VAT was the wrong answer',
    topic: 'Migrations',
  },
];

export const posts = allPosts.filter(
  (post) => !post.draft || process.env.NODE_ENV === 'development'
);

export const getPost = (slug: string) =>
  posts.find((post) => post.slug === slug);
