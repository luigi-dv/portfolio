import React from 'react';

/** Typography for long MDX texts: case studies and posts */
export const Prose = ({ children }: { children: React.ReactNode }) => (
  <div className='prose prose-neutral dark:prose-invert prose-lg font-light text-soft prose-headings:font-light prose-strong:font-medium max-w-none text-pretty prose-headings:font-display prose-headings:tracking-[-0.03em] prose-h2:text-3xl prose-h2:mt-14 prose-a:text-primary prose-li:my-1 prose-code:before:content-none prose-code:after:content-none prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:text-[0.875em] prose-pre:rounded-2xl prose-pre:bg-card prose-pre:text-foreground'>
    {children}
  </div>
);
