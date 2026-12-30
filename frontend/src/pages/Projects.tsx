import { useMemo, useState } from 'react';
import ProjectLinks from '@/components/ProjectLinks';
import SplitWords from '@/components/SplitWords';
import { useContent } from '@/hooks/useContent';
import { useFilterMotion } from '@/hooks/useFilterMotion';
import { usePageAnimations } from '@/hooks/usePageAnimations';
import type { Project, ProjectType } from '@/types/content';

const TYPE_LABELS: Record<ProjectType, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full-stack',
  mobile: 'Mobile',
  other: 'Other',
};

const TYPE_ORDER: ProjectType[] = [
  'frontend',
  'backend',
  'fullstack',
  'mobile',
  'other',
];

export default function Projects() {
  const { projects } = useContent();
  const scope = usePageAnimations();
  const [type, setType] = useState<ProjectType | 'all'>('all');
  const listRef = useFilterMotion<HTMLDivElement>(type);

  const published = useMemo(
    () =>
      projects
        .filter((project) => project.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [projects],
  );

  /** Only offer a filter for types that actually exist. */
  const availableTypes = useMemo(() => {
    const present = new Set(published.map((project) => project.type));
    return TYPE_ORDER.filter((option) => present.has(option));
  }, [published]);

  const visible =
    type === 'all'
      ? published
      : published.filter((project) => project.type === type);

  const countFor = (option: ProjectType) =>
    published.filter((project) => project.type === option).length;

  const filters = [
    { key: 'all' as const, label: 'All', count: published.length },
    ...availableTypes.map((option) => ({
      key: option,
      label: TYPE_LABELS[option],
      count: countFor(option),
    })),
  ];

  return (
    <div ref={scope} className="shell py-12 md:py-20">
      <h1 className="font-display text-5xl leading-none tracking-[-0.03em] md:text-7xl">
        <SplitWords text="Projects" />
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted" data-reveal>
        {published.length} projects. You can read the source of every one, and
        try the ones that are online.
      </p>

      {availableTypes.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2" data-reveal>
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setType(filter.key)}
              aria-pressed={type === filter.key}
              className={`nb-btn-sm min-h-11 ${
                type === filter.key ? 'border-content bg-content text-background' : ''
              }`}
            >
              {filter.label}
              <span className="tabular-nums opacity-70">{filter.count}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-12" ref={listRef}>
        {visible.map((project) => (
          <article
            key={project.id}
            className="grid gap-x-10 gap-y-5 pb-8 md:grid-cols-12 md:pb-10"
          >
            <div
              className="order-first mb-3 h-px bg-border md:order-none md:col-span-12 md:mb-5"
              data-rule
            />
            <div
              className={project.image ? 'md:col-span-6' : 'md:col-span-5'}
              data-reveal
            >
              <h2 className="font-display text-3xl leading-tight">
                {project.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {TYPE_LABELS[project.type]}, {project.date.slice(0, 4)}
              </p>
              {project.image && <Details project={project} className="mt-5" />}
            </div>
            {project.image ? (
              <div
                className="order-first self-start overflow-hidden rounded-xl border border-border md:order-none md:col-span-6"
                data-media
              >
                <img
                  src={project.image}
                  alt={`${project.title} screenshot`}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover object-left-top"
                />
              </div>
            ) : (
              <Details project={project} className="md:col-span-7" />
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function Details({ project, className }: { project: Project; className: string }) {
  return (
    <div className={className} data-reveal={project.image ? undefined : true}>
      <p className="max-w-prose">{project.description}</p>
      <p className="mt-4 text-sm text-muted">{project.technologies.join(', ')}</p>
      <ProjectLinks project={project} className="mt-5" />
    </div>
  );
}
