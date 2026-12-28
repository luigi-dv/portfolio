import React, { Suspense } from 'react';

import { Section } from '@/components/Section';
import { PageHeader } from '@/components/PageHeader';
import { SkillField } from '@/components/SkillField';
import { ProjectList } from '@/components/ProjectList';
import { TrackedLink } from '@/components/TrackedLink';
import { ExperienceTimeline } from '@/components/ExperienceTimeline';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CodeActivity, CodeActivitySkeleton } from '@/components/CodeActivity';

import { pageMetadata } from '@/lib/metadata';

import { getWorkData } from '@/services/workService';
import { getProjects } from '@/services/projectService';
import { getProfileData } from '@/services/profileService';
import { getEducationData } from '@/services/educationService';

import { formatPeriod } from '@/utilities/date';
import { renderInline } from '@/utilities/markdown';
import { getCaseStudy } from '@/content/case-studies';
import { ArrowUpRightIcon, PlusIcon } from 'lucide-react';

export const metadata = pageMetadata({
  description:
    'How Luigelo Davila works, every role in detail, skills, education and GitHub activity. Senior full-stack engineer in Warsaw, working remotely across Europe.',
  path: '/about',
  title: 'Experience, skills and how I work',
});

// Regenerate hourly (matches GITHUB_REVALIDATE) so GitHub activity stays fresh
export const revalidate = 3600;

export default async function AboutPage() {
  const [profile, work, projects, educationData] = await Promise.all([
    getProfileData(),
    getWorkData(),
    getProjects(),
    getEducationData(),
  ]);

  return (
    <>
      <SkillField />
      <PageHeader
        stage={0}
        title='About me'
        description={profile.contact.intro}
      />
      <Section id='bio' title='In short'>
        <div className='grid gap-x-12 gap-y-6 text-lg text-pretty text-soft md:grid-cols-2'>
          {profile.summary.map((paragraph) => (
            <p key={paragraph} className='rise border-t pt-5'>
              {renderInline(paragraph)}
            </p>
          ))}
        </div>
      </Section>
      <Section id='how-i-work' title='How I work'>
        <div>
          {profile.principles.map((principle) => (
            <details
              key={principle.title}
              className='group rise border-t [&[open]]:pb-6'
            >
              <summary className='subtitle flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 hover:text-primary [&::-webkit-details-marker]:hidden'>
                {principle.title}
                <PlusIcon
                  className='size-4 shrink-0 transition-transform duration-200 group-open:rotate-45'
                  aria-hidden='true'
                />
              </summary>
              <div className='max-w-[68ch] space-y-2.5'>
                <p className='text-pretty text-soft'>{principle.text}</p>

                {principle.steps && (
                  <ol className='list-decimal space-y-1.5 pl-5 text-soft marker:text-primary'>
                    {principle.steps.map((step) => (
                      <li key={step} className='text-pretty'>
                        {step}
                      </li>
                    ))}
                  </ol>
                )}

                {principle.caseStudy && getCaseStudy(principle.caseStudy) && (
                  <TrackedLink
                    href={`/work/${principle.caseStudy}`}
                    event='Case study open'
                    eventData={{ location: 'how-i-work' }}
                    className='go'
                  >
                    {principle.linkLabel ?? 'Read the case study'}

                    <ArrowUpRightIcon aria-hidden='true' />
                  </TrackedLink>
                )}
              </div>
            </details>
          ))}
        </div>
      </Section>
      <Section id='experience' title='Experience'>
        <ExperienceTimeline work={work} />
        <h3 className='title mb-7 mt-16'>More work</h3>
        <ProjectList
          projects={projects.filter((project) => !project.caseStudyHref)}
        />
      </Section>
      <Section id='skills' title='Skills'>
        <dl className='grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3'>
          {profile.skills.map((group) => (
            <div key={group.label} className='rise border-t pt-5'>
              <dt className='subtitle'>{group.label}</dt>
              <dd className='mt-2 text-pretty text-soft'>
                {group.items.join(', ')}
              </dd>
            </div>
          ))}
          <div className='rise border-t pt-5'>
            <dt className='subtitle'>Languages</dt>
            <dd className='mt-2 text-pretty text-soft'>
              {profile.languages
                .map((language) => `${language.name} (${language.level})`)
                .join(', ')}
            </dd>
          </div>
        </dl>
      </Section>
      <Section id='education' title='Education'>
        <ul className='space-y-4'>
          {educationData.education.map((education) => (
            <li key={education.school} className='flex items-center gap-3'>
              <Avatar className='size-10 border bg-white'>
                <AvatarImage
                  src={education.logoUrl}
                  alt=''
                  className='object-contain'
                />
                <AvatarFallback>{education.school[0]}</AvatarFallback>
              </Avatar>
              <div className='flex-1'>
                <h3 className='text-lg leading-tight'>
                  <a
                    href={education.href}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='hover:text-primary'
                  >
                    {education.school}
                  </a>
                </h3>
                <p className='text-sm text-muted-foreground'>
                  {education.degree}
                </p>
              </div>
              <p className='label hidden sm:block text-muted-foreground'>
                {formatPeriod(education.start, education.end)}
              </p>
            </li>
          ))}
        </ul>
        <h3 className='subtitle mb-4 mt-10'>Certifications</h3>
        <ul>
          {educationData.certifications.map((certification) => (
            <li
              key={certification.name}
              className='flex items-baseline justify-between gap-6 border-t py-3'
            >
              <span>
                {certification.name}
                <span className='text-muted-foreground'>
                  , {certification.issuer}
                </span>
              </span>
              <span className='label text-muted-foreground'>
                {certification.year}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section
        id='activity'
        title='Code activity'
        description='My GitHub contributions over the past year, including private repositories. Counts only; no private code is shown.'
      >
        <Suspense fallback={<CodeActivitySkeleton />}>
          <CodeActivity profileUrl={profile.githubUrl} />
        </Suspense>
      </Section>
    </>
  );
}
