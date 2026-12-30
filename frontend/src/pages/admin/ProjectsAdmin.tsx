import { cms } from '@/api/cms';
import GitHubImport from '@/components/admin/GitHubImport';
import ResourceManager from '@/components/admin/ResourceManager';
import { slugify, type FieldSpec } from '@/components/admin/fields';
import { Badge } from '@/components/admin/ui';
import type { Project } from '@/types/content';

const fields: readonly FieldSpec<Project>[] = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  {
    name: 'slug',
    label: 'Slug',
    type: 'text',
    required: true,
    derive: (draft) => slugify(draft.title ?? ''),
    help: 'A unique short name. Lowercase letters, numbers and hyphens. Filled in from the title.',
  },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  {
    name: 'technologies',
    label: 'Technologies',
    type: 'tags',
    help: 'Comma separated.',
    column: true,
  },
  {
    name: 'type',
    label: 'Project type',
    type: 'select',
    options: [
      { value: 'frontend', label: 'Frontend' },
      { value: 'backend', label: 'Backend — usually no demo or screenshot' },
      { value: 'fullstack', label: 'Full-stack' },
      { value: 'mobile', label: 'Mobile' },
      { value: 'other', label: 'Other' },
    ],
    column: true,
  },
  {
    name: 'image',
    label: 'Screenshot',
    type: 'image',
    help: 'Leave blank if there is nothing to show. The project is then listed without a picture.',
  },
  { name: 'githubUrl', label: 'GitHub URL', type: 'url', required: true },
  {
    name: 'liveUrl',
    label: 'Live demo URL',
    type: 'url',
    help: 'Leave blank for an API, CLI or library. The Live button is then hidden.',
  },
  { name: 'category', label: 'Category', type: 'text', required: true },
  { name: 'date', label: 'Date', type: 'date', required: true },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'draft', label: 'Draft — hidden from the site' },
      { value: 'published', label: 'Published' },
    ],
  },
  { name: 'featured', label: 'Featured', type: 'boolean' },
  {
    name: 'worldX',
    label: 'Room position X',
    type: 'number',
    required: true,
    advanced: true,
    help: 'From the old pixel room. The rickshaw street places shops by itself and does not use this.',
  },
  {
    name: 'worldY',
    label: 'Room position Y',
    type: 'number',
    required: true,
    advanced: true,
  },
  { name: 'sprite', label: 'Cabinet sprite', type: 'text', advanced: true },
];

const emptyDraft: Partial<Project> = {
  title: '',
  slug: '',
  description: '',
  technologies: [],
  image: '',
  githubUrl: '',
  liveUrl: '',
  type: 'frontend',
  category: 'frontend',
  date: new Date().toISOString().slice(0, 10),
  status: 'draft',
  featured: false,
  worldX: 0,
  worldY: 3,
  sprite: 'cabinet-default',
};

export default function ProjectsAdmin() {
  return (
    <ResourceManager
      title="Projects"
      noun="project"
      description="Drafts stay hidden until you publish them."
      api={cms.projects}
      fields={fields}
      emptyDraft={emptyDraft}
      label={(project) => project.title}
      media={(project) =>
        project.image && (
          <img
            src={project.image}
            alt=""
            loading="lazy"
            className="h-14 w-20 shrink-0 rounded-lg border border-border object-cover"
          />
        )
      }
      badges={(project) => (
        <>
          {project.status === 'draft' && <Badge strong>Draft</Badge>}
          {project.featured && <Badge>Featured</Badge>}
        </>
      )}
      quickAction={(project) =>
        project.status === 'draft'
          ? {
              label: 'Publish',
              patch: { status: 'published' as const },
              done: `"${project.title}" is now on the site.`,
            }
          : {
              label: 'Unpublish',
              patch: { status: 'draft' as const },
              done: `"${project.title}" is hidden from the site.`,
            }
      }
      toolbar={(startCreate) => <GitHubImport onDraft={startCreate} />}
    />
  );
}
