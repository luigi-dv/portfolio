import labData from '@/data/lab.json';

import { withRepositories } from '@/services/projectService';

import { Lab } from '@/types/Lab';

/** RAG and evaluation work: the retrieval pipeline and its public repos. */
export const getLabData = async () => {
  const lab = labData as Lab;
  return { ...lab, projects: await withRepositories(lab.projects) };
};
