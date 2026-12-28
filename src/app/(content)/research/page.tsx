import React from 'react';

import { Section } from '@/components/Section';
import { PageHeader } from '@/components/PageHeader';
import { SkillField } from '@/components/SkillField';
import { ProjectList } from '@/components/ProjectList';
import { RetrievalPipeline } from '@/components/RetrievalPipeline';

import { pageMetadata } from '@/lib/metadata';

import { getLabData } from '@/services/labService';

export const metadata = pageMetadata({
  description:
    'Retrieval for RAG and LLM evaluation, built in public by Luigelo Davila: a hybrid search engine for research papers and a test of which models give up right answers.',
  path: '/research',
  title: 'AI research: retrieval and LLM evaluation',
});

// Repository details come from GitHub, refreshed hourly
export const revalidate = 3600;

export default async function ResearchPage() {
  const lab = await getLabData();

  return (
    <>
      <SkillField />
      <PageHeader
        stage={2}
        title='AI research'
        description='A model is only as good as what it finds, and only useful if you can trust the answer. I work on both halves in public.'
      />
      <Section id='projects' title='The projects'>
        <ProjectList projects={lab.projects} />
      </Section>
      <Section
        id='pipeline'
        title='How the paper search works'
        description='Built one stage at a time.'
      >
        <RetrievalPipeline stages={lab.pipeline} />
      </Section>
    </>
  );
}
