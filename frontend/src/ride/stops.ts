import type { Bio, Project } from '@/types/content';
import { createRoad, type Road } from './road';

export type StopKind =
  | 'project'
  | 'about'
  | 'skills'
  | 'blog'
  | 'chat'
  | 'mela'
  | 'contact';

export interface Stop {
  id: string;
  kind: StopKind;
  /** Name in the list and on the button. */
  label: string;
  /** Painted on the shop. */
  sign: string;
  project?: Project;
  /** Metres along the road. */
  s: number;
}

export interface TownPlan {
  road: Road;
  stops: Stop[];
  /** Where the welcome gate stands. The ride starts just before it. */
  gate: number;
}

/** Room for a shop and two houses beside it. */
const SPACING = 27;

/** Lays the street out from whatever is published: one shop per project. */
export function planTown(projects: Project[], bio: Bio): TownPlan {
  const first = bio.name.split(' ')[0];
  const places: Omit<Stop, 's'>[] = [
    { id: 'about', kind: 'about', label: `${first}'s tea stall`, sign: `${first} ko chiya pasal` },
    { id: 'skills', kind: 'skills', label: 'Workshop', sign: 'Workshop' },
    { id: 'blog', kind: 'blog', label: 'News stand', sign: 'News stand' },
    { id: 'mela', kind: 'mela', label: 'The mela', sign: 'Mela' },
    { id: 'chat', kind: 'chat', label: 'Notice board', sign: 'Notice board' },
    { id: 'contact', kind: 'contact', label: 'Post office', sign: 'Post office' },
  ];
  const shops = projects
    .filter((project) => project.status === 'published')
    .map((project) => ({
      id: `project-${project.id}`,
      kind: 'project' as const,
      label: project.title,
      sign: project.title,
      project,
    }));

  // Spread the other places between the shops rather than after them.
  const order = [
    ...shops.map((stop, i) => ({ stop, at: (i + 0.5) / shops.length })),
    ...places.map((stop, i) => ({ stop, at: (i + 0.6) / places.length })),
  ]
    .sort((a, b) => a.at - b.at)
    .map(({ stop }) => stop);

  const road = createRoad(order.length * SPACING);
  const gap = road.length / order.length;

  return {
    road,
    stops: order.map((stop, i) => ({ ...stop, s: (i + 0.9) * gap })),
    gate: 12,
  };
}
