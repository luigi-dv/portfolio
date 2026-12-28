import React from 'react';

import { TrackedLink } from '@/components/TrackedLink';

import { cn } from '@/lib/utils';

import { VentureProduct, Ventures as VenturesData } from '@/types/Venture';

import Image from 'next/image';
import { ArrowUpRightIcon } from 'lucide-react';
import { renderInline } from '@/utilities/markdown';
import { getCaseStudy } from '@/content/case-studies';
import { formatMonth, formatPeriod } from '@/utilities/date';

const Arrow = () => <ArrowUpRightIcon aria-hidden='true' />;

const System = ({
  system,
}: {
  system: NonNullable<VentureProduct['systems']>[number];
}) => (
  <div className='panel rise p-6 sm:p-8'>
    <h4 className='subtitle'>{system.title}</h4>
    <p className='mt-2 max-w-[48ch] text-pretty text-soft'>{system.text}</p>
    <ol className='mt-7'>
      {system.steps.map((step, index) => {
        const isLast = index === system.steps.length - 1;
        const isWaiting = step === system.waitsAt;
        return (
          <li key={step} className='relative flex gap-5 pb-5 last:pb-0'>
            {!isLast && (
              <span
                className='absolute bottom-0 left-[5px] top-2 border-l-[3px] border-brand'
                aria-hidden='true'
              />
            )}
            <span
              className={cn(
                'relative mt-1.5 size-[13px] shrink-0 rounded-full border-4 bg-card',
                isWaiting ? 'border-waiting' : 'border-foreground'
              )}
              aria-hidden='true'
            />
            <span className={cn(isWaiting && 'text-waiting')}>{step}</span>
          </li>
        );
      })}
    </ol>
  </div>
);

const Product = ({ product }: { product: VentureProduct }) => (
  <article className='space-y-5'>
    <div className='panel rise grid overflow-hidden lg:grid-cols-[1.4fr_1fr]'>
      <Image
        src={product.imageUrl}
        alt={product.imageAlt}
        width={1200}
        height={630}
        sizes='(min-width: 1024px) 700px, 100vw'
        className='h-auto w-full self-center p-3 max-lg:pb-0 [border-radius:28px]'
      />
      <div className='flex flex-col p-6 sm:p-8'>
        <header className='flex items-center gap-4'>
          <Image
            src={product.iconUrl}
            alt=''
            width={48}
            height={48}
            className='size-12 rounded-xl bg-white'
          />
          <div>
            <h3 className='font-display text-3xl font-light tracking-[-0.035em]'>
              {product.name}
            </h3>
            <p className='text-sm text-muted-foreground'>
              {product.role}
              {product.start && ` since ${formatMonth(product.start)}`}
            </p>
          </div>
        </header>
        {product.status && (
          <p className='label mt-5 text-muted-foreground'>[{product.status}]</p>
        )}
        <p className='mt-5 text-[17px] text-pretty'>{product.tagline}</p>
        {product.highlights.length > 0 && (
          <dl className='mt-6 flex flex-wrap gap-x-10 gap-y-4 border-t pt-6'>
            {product.highlights.map((highlight) => (
              <div
                key={highlight.label}
                className='flex flex-col-reverse gap-0.5'
              >
                <dt className='text-sm text-muted-foreground'>
                  {highlight.label}
                </dt>
                <dd className='whitespace-nowrap font-display text-2xl font-light tracking-tight'>
                  {highlight.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className='mt-auto flex flex-wrap gap-x-8 pt-6'>
          <TrackedLink
            event='Product site click'
            eventData={{ product: product.name }}
            href={product.href}
            target='_blank'
            rel='noopener noreferrer'
            className='go'
          >
            {product.linkLabel}
            <Arrow />
          </TrackedLink>
          {product.appStoreUrl && (
            <TrackedLink
              event='App Store click'
              eventData={{ product: product.name }}
              href={product.appStoreUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='go'
            >
              Get the iOS app
              <Arrow />
            </TrackedLink>
          )}
        </div>
      </div>
    </div>

    {product.systems && (
      <div className='grid gap-5 md:grid-cols-2'>
        {product.systems.map((system) => (
          <System key={system.title} system={system} />
        ))}
      </div>
    )}

    {product.bullets.length > 0 && (
      <div className='rise px-1 pt-4'>
        <ul className='grid gap-x-12 gap-y-4 text-pretty text-soft md:grid-cols-2'>
          {product.bullets.map((bullet) => (
            <li key={bullet} className='border-t pt-4'>
              {renderInline(bullet)}
            </li>
          ))}
        </ul>
        <p className='label mt-6 text-muted-foreground'>
          {product.stack.join(' / ')}
        </p>
        {product.caseStudy && getCaseStudy(product.caseStudy) && (
          <TrackedLink
            href={`/work/${product.caseStudy}`}
            event='Case study open'
            eventData={{ project: product.name }}
            className='go mt-3'
          >
            Read how I built Autopilot
            <Arrow />
          </TrackedLink>
        )}
      </div>
    )}
  </article>
);

export const Ventures = ({ ventures }: { ventures: VenturesData }) => {
  const { company, next, products } = ventures;

  return (
    <div className='space-y-16'>
      {products.map((product) => (
        <Product key={product.name} product={product} />
      ))}

      {next && (
        <div className='panel rise relative isolate overflow-hidden p-6 sm:p-10'>
          <svg
            viewBox='0 0 600 300'
            fill='none'
            className='absolute bottom-0 right-0 -z-10 w-[min(44%,460px)] stroke-primary max-md:hidden'
            aria-hidden='true'
          >
            <circle
              cx='300'
              cy='300'
              r='110'
              className='fill-brand stroke-none'
            />
            <circle cx='300' cy='300' r='150' opacity='.7' />
            <circle cx='300' cy='300' r='205' opacity='.45' />
            <circle cx='300' cy='300' r='270' opacity='.25' />
          </svg>
          <h3 className='title max-w-[14em]'>{next.title}</h3>
          <p className='mt-4 max-w-[52ch] text-[17px] text-pretty text-soft'>
            {next.text}
          </p>
          <p className='mt-4 max-w-[52ch] text-sm text-muted-foreground'>
            {next.note}
          </p>
          <TrackedLink
            event='DIANA click'
            href={next.href}
            target='_blank'
            rel='noopener noreferrer'
            className='go mt-4'
          >
            {next.linkLabel}
            <Arrow />
          </TrackedLink>
        </div>
      )}

      <div className='rise grid gap-8 md:grid-cols-[1fr_1.7fr] md:gap-16'>
        <div>
          <Image
            src={company.logoUrl}
            alt=''
            width={48}
            height={48}
            className='size-12 rounded-xl bg-white p-2.5'
          />
          <h3 className='title mt-4'>{company.name}</h3>
          <p className='mt-1 text-sm text-muted-foreground'>
            {company.role}, {company.location}.{' '}
            {formatPeriod(company.start, null)}
          </p>
          <p className='mt-4 text-pretty text-soft'>{company.description}</p>
          <a
            href={company.href}
            target='_blank'
            rel='noopener noreferrer'
            className='go mt-3'
          >
            Visit Ldvloper
            <Arrow />
          </a>
        </div>
        <dl>
          {company.lines.map((line) => (
            <div key={line.title} className='border-t py-5'>
              <dt className='subtitle'>{line.title}</dt>
              <dd className='mt-1.5 text-pretty text-soft'>{line.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
