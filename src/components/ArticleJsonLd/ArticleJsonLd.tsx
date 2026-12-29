import React from 'react';

import { JsonLd } from '@/components/JsonLd';

import profile from '@/data/profile.json';

interface ArticleJsonLdProps {
  type: 'Article' | 'BlogPosting';
  title: string;
  description: string;
  path: string;
  keywords: string[];
  /** `YYYY-MM-DD`; left out when the date isn't known */
  publishedTime?: string;
}

/** schema.org data that ties a public write-up to its author. */
export const ArticleJsonLd = ({
  description,
  keywords,
  path,
  publishedTime,
  title,
  type,
}: ArticleJsonLdProps) => {
  const url = new URL(path, profile.url).toString();

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': type,
        author: { '@type': 'Person', name: profile.name, url: profile.url },
        description,
        headline: title,
        inLanguage: 'en',
        keywords,
        mainEntityOfPage: url,
        url,
        ...(publishedTime && { datePublished: publishedTime }),
      }}
    />
  );
};
