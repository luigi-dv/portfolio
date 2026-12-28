import React from 'react';

import { Ventures } from '@/components/Ventures';
import { PageHeader } from '@/components/PageHeader';
import { SkillField } from '@/components/SkillField';

import { pageMetadata } from '@/lib/metadata';

import { getVentureData } from '@/services/ventureService';

export const metadata = pageMetadata({
  description:
    'Syncflow, an AI goal planner on web and iOS, Syncflow Steady and Ldvloper: the products and the studio Luigelo Davila runs.',
  path: '/ventures',
  title: 'Syncflow, Steady and Ldvloper',
});

export default async function VenturesPage() {
  return (
    <>
      <SkillField />
      <PageHeader
        stage={3}
        title='Products and studio'
        description='I run my own studio and build products end to end. Syncflow plans the work, Autopilot does the steps you allow, and a harness of checks keeps the agents that build it in line.'
      />
      <Ventures ventures={await getVentureData()} />
      <div className='h-32' />
    </>
  );
}
