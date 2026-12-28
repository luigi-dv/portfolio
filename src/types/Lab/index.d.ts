import { Project } from '@/types/Project';

export interface PipelineStage {
  title: string;
  text: string;
  /** False for stages that are planned but not built yet */
  done: boolean;
}

export interface Lab {
  pipeline: PipelineStage[];
  projects: Project[];
}
