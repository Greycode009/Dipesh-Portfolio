import type { Project } from '@/types/content';

export default function ProjectLinks({
  project,
  className = '',
}: {
  project: Project;
  className?: string;
}) {
  return (
    <p className={`flex flex-wrap gap-x-6 gap-y-2 ${className}`}>
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.title}, live`}
          className="link"
        >
          Live
        </a>
      )}
      <a
        href={project.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.title}, source code`}
        className="link"
      >
        Source code
      </a>
    </p>
  );
}
