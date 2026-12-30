import { funProjects, type FunProject } from '@/api/fun';
import ResourceManager from '@/components/admin/ResourceManager';
import type { FieldSpec } from '@/components/admin/fields';
import { Badge } from '@/components/admin/ui';

const fields: readonly FieldSpec<FunProject>[] = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  {
    name: 'description',
    label: 'What it does',
    type: 'textarea',
    required: true,
    help: 'A line or two is enough.',
  },
  {
    name: 'playUrl',
    label: 'Link to try it',
    type: 'url',
    placeholder: 'https://...',
    column: true,
  },
  {
    name: 'sourceUrl',
    label: 'Source code',
    type: 'url',
    placeholder: 'https://github.com/...',
    help: 'Leave empty to keep the code to yourself.',
  },
  {
    name: 'image',
    label: 'Picture',
    type: 'image',
    placeholder: 'https://...',
    help: 'Upload one or paste a link. The first four projects get a stall with their picture on it.',
  },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'published', label: 'At the mela' },
      { value: 'draft', label: 'Draft, hidden' },
    ],
  },
];

const emptyDraft: Partial<FunProject> = {
  title: '',
  description: '',
  playUrl: '',
  sourceUrl: '',
  image: '',
  status: 'published',
};

export default function FunAdmin() {
  return (
    <ResourceManager
      title="Fun projects"
      noun="fun project"
      description="These only show at the mela in the rickshaw ride, never on the main site."
      api={funProjects}
      fields={fields}
      emptyDraft={emptyDraft}
      label={(item) => item.title}
      media={(item) =>
        item.image && (
          <img
            src={item.image}
            alt=""
            loading="lazy"
            className="h-14 w-20 shrink-0 rounded-lg border border-border object-cover"
          />
        )
      }
      badges={(item) => item.status === 'draft' && <Badge strong>Draft</Badge>}
      quickAction={(item) =>
        item.status === 'draft'
          ? {
              label: 'Publish',
              patch: { status: 'published' as const },
              done: `"${item.title}" is now at the mela.`,
            }
          : {
              label: 'Unpublish',
              patch: { status: 'draft' as const },
              done: `"${item.title}" is hidden from the mela.`,
            }
      }
    />
  );
}
