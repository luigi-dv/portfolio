import profile from '@/data/profile.json';

import { FEED_PATH } from '@/lib/metadata';

import { posts } from '@/content/posts';

export const dynamic = 'force-static';

const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const absolute = (path: string) => new URL(path, profile.url).toString();

/** RSS 2.0 feed of the writing section, built with the site */
export function GET() {
  const items = posts.map((post) => {
    const url = absolute(`/writing/${post.slug}`);
    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <category>${escapeXml(post.topic)}</category>
      <description>${escapeXml(post.summary)}</description>
    </item>`;
  });

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(profile.name)}</title>
    <link>${absolute('/writing')}</link>
    <atom:link href="${absolute(FEED_PATH)}" rel="self" type="application/rss+xml" />
    <description>Short posts on security, migrations and what sits behind the software people use.</description>
    <language>en</language>
${items.join('\n')}
  </channel>
</rss>
`;

  return new Response(feed, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
