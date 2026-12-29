import React from 'react';

import { Chapter } from '@/components/Chapter';
import { Section } from '@/components/Section';
import { SkillField } from '@/components/SkillField';
import { RoundImage } from '@/components/RoundImage';
import { TrackedLink } from '@/components/TrackedLink';
import { ProfileJsonLd } from '@/components/ProfileJsonLd';
import { CaseStudyCard } from '@/components/CaseStudyCard';
import { ExperienceSummary } from '@/components/ExperienceSummary';

import { pageAlternates } from '@/lib/metadata';

import { getWorkData } from '@/services/workService';
import { getContactData } from '@/services/contactService';
import { getProfileData } from '@/services/profileService';
import { getVentureData } from '@/services/ventureService';
import { getEducationData } from '@/services/educationService';
import { getTestimonialData } from '@/services/testimonialService';

import type { Metadata } from 'next';

import Link from 'next/link';
import { formatMonth } from '@/utilities/date';
import { ArrowUpRightIcon } from 'lucide-react';
import { caseStudies, isPublished } from '@/content/case-studies';

// No openGraph here: it would replace the layout's, image included
export const metadata: Metadata = {
  alternates: pageAlternates('/'),
};

/** The rest of the site, one door each */
const DOORS = [
  {
    href: '/ventures',
    text: 'Syncflow, an AI goal planner I built and launched on my own, and the studio behind it.',
    title: 'Products',
  },
  {
    href: '/research',
    text: 'A search engine for papers, and a test of which AI models drop a right answer when you insist.',
    title: 'AI research',
  },
  {
    href: '/writing',
    text: 'Short posts on security, migrations and what sits behind the things people use.',
    title: 'Writing',
  },
  {
    href: '/about',
    text: 'How I work, every role in detail, skills, education and code activity.',
    title: 'About me',
  },
];

const Home = async () => {
  const [profile, work, ventures, educationData, contactData, testimonialData] =
    await Promise.all([
      getProfileData(),
      getWorkData(),
      getVentureData(),
      getEducationData(),
      getContactData(),
      getTestimonialData(),
    ]);

  const studies = caseStudies.filter(isPublished);

  const sameAs = Object.values(contactData?.contact.social ?? {})
    .map((social) => social.url)
    .filter((url) => url.startsWith('https://'));

  return (
    <>
      <ProfileJsonLd
        profile={profile}
        employer={ventures.company}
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
        <RoundImage
          src={profile.avatarUrl}
          alt={profile.name}
          size={112}
          isFirst
          className='size-24 ring-1 ring-white/35 sm:size-28'
        />
        <h1 className='mt-7 font-display text-[clamp(2.75rem,7vw,5.25rem)] font-light leading-[1.04] tracking-[-0.035em]'>
          {profile.name}
        </h1>
        <p className='mt-6 max-w-[36ch] text-xl font-light text-balance sm:text-2xl'>
          {profile.headline}
        </p>
        <dl className='mt-9 flex flex-wrap justify-center gap-x-10 gap-y-5'>
          {profile.proof.map((fact) => (
            <div key={fact.label} className='flex flex-col-reverse gap-0.5'>
              <dt className='text-sm text-soft'>{fact.label}</dt>
              <dd className='font-display text-3xl font-light tracking-tight'>
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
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

      <Chapter
        stage={1}
        id='work'
        title='Selected work'
        description='Three systems people depend on, and one test of how easily AI models give in: what could go wrong, and how I dealt with it.'
      >
        <div className='grid gap-5 md:grid-cols-2'>
          {studies.map((study, index) => (
            <CaseStudyCard
              key={study.slug}
              study={study}
              isWide={index === studies.length - 1 && index % 2 === 0}
            />
          ))}
        </div>
      </Chapter>

      <Section id='experience' title='Experience' className='pt-24 sm:pt-32'>
        <ExperienceSummary work={work} />
        <Link href='/about#experience' className='go mt-6'>
          Every role in detail
          <ArrowUpRightIcon aria-hidden='true' />
        </Link>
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

      <Section id='more' title='More'>
        <ul className='grid gap-5 md:grid-cols-2'>
          {DOORS.map((door) => (
            <li
              key={door.href}
              className='panel rise group relative flex flex-col p-6 transition-colors hover:bg-[#0e1528] sm:p-7'
            >
              <h3 className='subtitle'>
                <Link
                  href={door.href}
                  className='after:absolute after:inset-0 after:rounded-[28px]'
                >
                  {door.title}
                </Link>
              </h3>
              <p className='mt-3 flex-1 text-pretty text-soft'>{door.text}</p>
              <ArrowUpRightIcon
                className='mt-6 size-4 transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]'
                aria-hidden='true'
              />
            </li>
          ))}
        </ul>
      </Section>

      <div data-stage='0'>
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
