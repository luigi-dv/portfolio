import type { CaseArt } from '@/lib/iso/scenes';

import type { MDXContent } from 'mdx/types';

export interface CaseStudy {
  slug: string;
  title: string;
  /** One sentence for metadata and link previews */
  summary: string;
  company: string;
  role: string;
  period: string;
  /** When it went on this site, `YYYY-MM-DD` */
  published: string;
  stack: string[];
  /** Key facts shown above the write-up */
  facts: { label: string; value: string }[];
  /** Isometric scene, on the page and on the share card */
  art: CaseArt;
  /** Drafts render in development only and 404 in production */
  draft: boolean;
  load: () => Promise<{ default: MDXContent }>;
}

export const caseStudies: CaseStudy[] = [
  {
    art: 'migration',
    company: 'E-commerce SaaS platform',
    draft: false,
    facts: [
      { label: 'Records migrated', value: '40M+' },
      { label: 'Records lost', value: '0' },
      { label: 'Maintenance window', value: 'None' },
    ],
    load: () => import('./invoicing-migration.mdx'),
    period: '2025–2026',
    published: '2026-10-07',
    role: 'Led the migration',
    slug: 'invoicing-migration',
    stack: ['Python', 'FastAPI', 'Celery', 'RabbitMQ', 'MySQL'],
    summary:
      'How I moved invoicing out of a monolith into its own service: shadow mode, the smallest accounts first, and 40M+ records migrated without losing one.',
    title: 'Moving invoicing out of a monolith without losing a record',
  },
  {
    art: 'autopilot',
    company: 'Syncflow',
    draft: false,
    facts: [
      { label: 'Highest autonomy', value: 'Ask first' },
      { label: 'Daily action cap', value: '20' },
      { label: 'Shadow period', value: '3 days' },
    ],
    load: () => import('./syncflow-autopilot.mdx'),
    period: '2026',
    published: '2026-10-07',
    role: 'Founder and sole engineer',
    slug: 'syncflow-autopilot',
    stack: ['Next.js', 'TypeScript', 'MCP', 'LLM APIs'],
    summary:
      'How I designed Syncflow Autopilot, a beta AI agent that never finishes a step without asking, and built it with parallel AI coding agents.',
    title: 'Building an AI agent that always asks first',
  },
  {
    art: 'flipRate',
    company: 'Apart AI x Epistemics sprint',
    draft: false,
    facts: [
      { label: 'Models tested', value: '6' },
      { label: 'Worst drop in right answers', value: '58%' },
      { label: 'With one sentence added', value: '7%' },
    ],
    load: () => import('./fliprate.mdx'),
    period: '2026',
    published: '2026-12-29',
    role: 'Designed, built and ran the test',
    slug: 'fliprate',
    stack: ['Python', 'Claude API', 'Groq', 'LLM evaluation'],
    summary:
      'I tested how often six AI models give up a right answer when someone simply insists. One gave up 58% of them, one gave up none, and a single sentence in the prompt changed the result.',
    title: 'Which AI models drop a right answer when you insist?',
  },
  {
    art: 'nativeIos',
    company: 'Syncflow and client work',
    draft: false,
    facts: [
      { label: 'Native apps shipped', value: '2' },
      { label: 'Languages in Syncflow', value: '6' },
      { label: 'Real data in screenshots', value: 'None' },
    ],
    load: () => import('./native-ios.mdx'),
    period: '2026',
    published: '2026-12-28',
    role: 'Sole iOS engineer on both',
    slug: 'native-ios',
    stack: [
      'Swift',
      'SwiftUI',
      'WidgetKit',
      'StoreKit 2',
      'Passkeys',
      'Xcode Cloud',
    ],
    summary:
      'How I took two products native on iOS: a thin client over the backend, a demo mode that keeps real data out of every screenshot, and translations the tests enforce.',
    title: 'Two native iOS apps, one way of building them',
  },
];

/** Drafts show in development, or in a local build run with SHOW_DRAFTS=1 */
export const isPublished = (study: CaseStudy) =>
  !study.draft ||
  process.env.NODE_ENV !== 'production' ||
  process.env.SHOW_DRAFTS === '1';

export const getCaseStudy = (slug: string) =>
  caseStudies.find((study) => study.slug === slug && isPublished(study));
