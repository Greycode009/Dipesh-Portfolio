import { resource } from './cms';

/** Something built just for fun. Only the mela in the rickshaw ride shows these. */
export interface FunProject {
  id: number;
  title: string;
  description: string;
  image: string | null;
  playUrl: string | null;
  sourceUrl: string | null;
  status: 'draft' | 'published';
  sortOrder: number;
}

export const funProjects = resource<FunProject>('/api/fun');
