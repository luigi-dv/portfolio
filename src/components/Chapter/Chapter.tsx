import React from 'react';

interface ChapterProps {
  id: string;
  title: string;
  description: React.ReactNode;
  /** Shape SkillField shows while this chapter opens */
  stage: 1 | 2 | 3;
  children: React.ReactNode;
}

/** A section that opens on a full screen, leaving room for the scene. */
export const Chapter = ({
  children,
  description,
  id,
  stage,
  title,
}: ChapterProps) => (
  <section id={id} aria-labelledby={`${id}-title`}>
    <header
      data-stage={stage}
      className='flex min-h-svh flex-col justify-end pb-32 md:justify-center md:pb-0'
    >
      <div className='rise max-w-md space-y-5 lg:max-w-lg'>
        <h2
          id={`${id}-title`}
          className='font-display text-[clamp(2.5rem,4.6vw,4.25rem)] font-light leading-[1.06] tracking-[-0.035em] text-balance'
        >
          {title}
        </h2>
        <p className='text-lg text-pretty text-soft'>{description}</p>
      </div>
    </header>
    {children}
  </section>
);
