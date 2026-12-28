import React, { Suspense } from 'react';

import { Chapter } from '@/components/Chapter';
import { Section } from '@/components/Section';
import { Ventures } from '@/components/Ventures';
import { SkillField } from '@/components/SkillField';
import { ProjectList } from '@/components/ProjectList';
import { TrackedLink } from '@/components/TrackedLink';
import { PersonJsonLd } from '@/components/PersonJsonLd';
import { CaseStudyCard } from '@/components/CaseStudyCard';
import { RetrievalPipeline } from '@/components/RetrievalPipeline';
import { ExperienceTimeline } from '@/components/ExperienceTimeline';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CodeActivity, CodeActivitySkeleton } from '@/components/CodeActivity';

import { getLabData } from '@/services/labService';
import { getWorkData } from '@/services/workService';
import { getProjects } from '@/services/projectService';
import { getContactData } from '@/services/contactService';
import { getProfileData } from '@/services/profileService';
import { getVentureData } from '@/services/ventureService';
import { getEducationData } from '@/services/educationService';
import { getTestimonialData } from '@/services/testimonialService';

import type { Metadata } from 'next';

import { renderInline } from '@/utilities/markdown';
import { formatMonth, formatPeriod } from '@/utilities/date';
import { ArrowUpRightIcon, DownloadIcon } from 'lucide-react';
import { caseStudies, getCaseStudy, isPublished } from '@/content/case-studies';

// No openGraph here: it would replace the layout's, image included
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

// Regenerate hourly (matches GITHUB_REVALIDATE) so GitHub activity stays fresh
export const revalidate = 3600;

const Home = async () => {
  const [
    profile,
    lab,
    work,
    projects,
    ventures,
    educationData,
    contactData,
    testimonialData,
  ] = await Promise.all([
    getProfileData(),
    getLabData(),
    getWorkData(),
    getProjects(),
    getVentureData(),
    getEducationData(),
    getContactData(),
    getTestimonialData(),
  ]);

  const publishedStudies = caseStudies.filter(isPublished);

  const sameAs = Object.values(contactData?.contact.social ?? {})
    .map((social) => social.url)
    .filter((url) => url.startsWith('https://'));

  return (
    <>
      <PersonJsonLd
        profile={profile}
        currentWork={work[0]}
        education={educationData.education}
        sameAs={sameAs}
      />
      <SkillField />
      <header
        data-stage='0'
        className='relative flex min-h-svh flex-col items-center justify-center pb-28 pt-12 text-center'
      >
        {/* Shades the scene behind the words so they stay readable */}
        <div
          className='absolute -inset-x-5 inset-y-0 -z-10 sm:-inset-x-8 bg-[radial-gradient(ellipse_620px_440px_at_50%_48%,rgb(0_0_0/.8),rgb(0_0_0/.55)_60%,transparent)]'
          aria-hidden='true'
        />
        <Avatar className='size-24 sm:size-28'>
          <AvatarImage
            alt={profile.name}
            src={profile.avatarUrl}
            height={112}
            width={112}
          />
          <AvatarFallback>{profile.initials}</AvatarFallback>
        </Avatar>
        <h1 className='mt-7 font-display text-[clamp(2.75rem,7vw,5.25rem)] font-light leading-[1.04] tracking-[-0.035em]'>
          {profile.name}
        </h1>
        <p className='mt-6 max-w-[36ch] text-xl font-light text-balance sm:text-2xl'>
          {profile.headline}
        </p>
        {profile.availability && (
          <p className='label mt-7 max-w-[44ch] text-balance text-soft'>
            [{profile.availability.replace(/\.$/, '')}]
          </p>
        )}
        <div className='mt-5 flex flex-wrap justify-center gap-x-9'>
          <TrackedLink
            event='Email click'
            eventData={{ location: 'hero' }}
            href={`mailto:${profile.email}`}
            className='go'
          >
            Email me
            <ArrowUpRightIcon aria-hidden='true' />
          </TrackedLink>
          <TrackedLink
            event='LinkedIn click'
            eventData={{ location: 'hero' }}
            href={profile.linkedinUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='go'
          >
            LinkedIn
            <ArrowUpRightIcon aria-hidden='true' />
          </TrackedLink>
          <TrackedLink
            event='GitHub click'
            eventData={{ location: 'hero' }}
            href={profile.githubUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='go'
          >
            GitHub
            <ArrowUpRightIcon aria-hidden='true' />
          </TrackedLink>
        </div>
      </header>

      <Section id='about' title={`Based in ${profile.location}`}>
        <div className='grid gap-x-12 gap-y-6 text-lg text-pretty text-soft md:grid-cols-2'>
          {profile.summary.map((paragraph) => (
            <p key={paragraph} className='rise border-t pt-5'>
              {renderInline(paragraph)}
            </p>
          ))}
        </div>
      </Section>

      <Chapter
        stage={1}
        id='work'
        title='Selected work'
        description="Two deep dives first, then more of what I've built. Most of it lives in private codebases, so I describe the result rather than link to the code."
      >
        <div className='grid gap-5 md:grid-cols-2'>
          {publishedStudies.map((study) => (
            <CaseStudyCard key={study.slug} study={study} />
          ))}
        </div>
        <h3 className='title mb-7 mt-16'>More work</h3>
        <ProjectList
          projects={projects.filter((project) => !project.caseStudyHref)}
        />
      </Chapter>
      <Chapter
        stage={2}
        id='rag'
        title='RAG and evaluation'
        description='A model with retrieval is only as good as what it finds, so I started there: a search engine for research papers, built one stage at a time. Then the other half of the question, whether you can trust the answer.'
      >
        <RetrievalPipeline stages={lab.pipeline} />
        <h3 className='title mb-7 mt-16'>The code</h3>
        <ProjectList projects={lab.projects} />
      </Chapter>
      <Chapter
        stage={3}
        id='ventures'
        title='Entrepreneurship'
        description='I run my own studio and build products end to end. Syncflow plans the work, Autopilot does the steps you allow, and a harness of checks and reviews keeps the agents that build it in line.'
      >
        <Ventures ventures={ventures} />
      </Chapter>
      <Section id='how-i-work' title='How I work'>
        <ul className='grid gap-x-12 gap-y-9 md:grid-cols-2'>
          {profile.principles.map((principle) => (
            <li
              key={principle.title}
              className='rise space-y-2.5 border-t pt-5'
            >
              <h3 className='subtitle'>{principle.title}</h3>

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
            </li>
          ))}
        </ul>
      </Section>
      <Section id='testimonials' title='What colleagues say'>
        <div className='grid gap-5 md:grid-cols-3'>
          {testimonialData.testimonials.map((testimonial) => (
            <figure
              key={testimonial.name}
              className='panel rise flex flex-col p-6 sm:p-7'
            >
              <blockquote className='flex-1 text-lg text-pretty'>
                <p>&ldquo;{testimonial.quote}&rdquo;</p>
              </blockquote>
              <figcaption className='mt-7 text-base'>
                <span className='font-medium'>{testimonial.name}</span>
                <span className='text-muted-foreground'>
                  , {testimonial.role}
                </span>
                <span className='mt-1 block text-sm text-muted-foreground'>
                  {testimonial.relationship}. LinkedIn recommendation,{' '}
                  {formatMonth(testimonial.date)}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <a
          href={testimonialData.sourceUrl}
          target='_blank'
          rel='noopener noreferrer'
          className='go mt-6'
        >
          Read the full recommendations on LinkedIn
          <ArrowUpRightIcon aria-hidden='true' />
        </a>
      </Section>

      <Section id='experience' title='Experience'>
        <ExperienceTimeline work={work} />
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
      <div data-stage='4'>
        <Section
          id='contact'
          title='Get in touch'
          description={profile.contact.intro}
        >
          <div className='grid gap-5 md:grid-cols-2'>
            <div className='panel rise flex flex-col p-6 sm:p-9'>
              <h3 className='title'>{profile.contact.hiring.title}</h3>
              <p className='mt-3 flex-1 text-[17px] text-pretty text-soft'>
                {profile.contact.hiring.text}
              </p>
              <div className='mt-6 flex flex-wrap gap-x-9'>
                <TrackedLink
                  event='Email click'
                  eventData={{ location: 'contact-hiring' }}
                  href={`mailto:${profile.email}?subject=${encodeURIComponent(profile.contact.hiring.subject)}`}
                  className='go'
                >
                  Email me
                  <ArrowUpRightIcon aria-hidden='true' />
                </TrackedLink>
                <TrackedLink
                  event='CV download'
                  eventData={{ location: 'contact' }}
                  href={profile.cvUrl}
                  download
                  className='go'
                >
                  Download CV
                  <DownloadIcon aria-hidden='true' />
                </TrackedLink>
              </div>
            </div>
            <div className='panel rise flex flex-col p-6 sm:p-9'>
              <h3 className='title'>{profile.contact.project.title}</h3>
              <p className='mt-3 flex-1 text-[17px] text-pretty text-soft'>
                {profile.contact.project.text}
              </p>
              <div className='mt-6 flex flex-wrap gap-x-9'>
                <TrackedLink
                  event='Project enquiry click'
                  eventData={{ location: 'contact' }}
                  href={`mailto:${profile.email}?subject=${encodeURIComponent(profile.contact.project.subject)}`}
                  className='go'
                >
                  Email me
                  <ArrowUpRightIcon aria-hidden='true' />
                </TrackedLink>
                <TrackedLink
                  event='Ldvloper click'
                  eventData={{ location: 'contact' }}
                  href={ventures.company.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='go'
                >
                  Visit Ldvloper
                  <ArrowUpRightIcon aria-hidden='true' />
                </TrackedLink>
              </div>
            </div>
          </div>
        </Section>
        <div className='h-[45svh]' />
      </div>
    </>
  );
};

export default Home;
