import projectData from '@/data/projects.json';

import { getRepository } from '@/services/githubService';

import { Project } from '@/types/Project';

import { getCaseStudy } from '@/content/case-studies';

/** Adds the case study link and live GitHub data when a public repo is set. */
export const withRepositories = (projects: Project[]) =>
  Promise.all(
    projects.map(async (project) => ({
      ...project,
      // Only link case studies that are published (or drafts in development)
      caseStudyHref:
        project.caseStudy && getCaseStudy(project.caseStudy)
          ? `/work/${project.caseStudy}`
          : null,
      repository: project.repo ? await getRepository(project.repo) : null,
    }))
  );

export const getProjects = async () =>
  withRepositories(projectData.projects as Project[]);
