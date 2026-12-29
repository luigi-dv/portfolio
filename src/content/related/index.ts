import { getPost } from '@/content/posts';
import { getCaseStudy } from '@/content/case-studies';

/** What to read next, picked by hand: page path → page path */
const NEXT_READ: Record<string, string> = {
  '/work/fliprate': '/work/syncflow-autopilot',
  '/work/invoicing-migration': '/writing/correct-vat',
  '/work/native-ios': '/work/syncflow-autopilot',
  '/work/syncflow-autopilot': '/work/fliprate',
  '/writing/behind-this-website': '/writing/correct-vat',
  '/writing/correct-vat': '/work/invoicing-migration',
};

/** The next read for a page, or undefined if there is none or it's a draft */
export const getNextRead = (path: string) => {
  const href = NEXT_READ[path];
  if (!href) return undefined;
  const [, section, slug] = href.split('/');
  const target = section === 'work' ? getCaseStudy(slug) : getPost(slug);
  return target && { href, summary: target.summary, title: target.title };
};
