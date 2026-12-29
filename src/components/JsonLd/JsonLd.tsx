import React from 'react';

/** One block of schema.org data for search engines. */
export const JsonLd = ({ data }: { data: Record<string, unknown> }) => (
  <script
    type='application/ld+json'
    // Escape `<` so the JSON can never close the script tag early
    dangerouslySetInnerHTML={{
      __html: JSON.stringify(data).replace(/</g, '\\u003c'),
    }}
  />
);
