import { cms } from '@/api/cms';
import ResourceManager from '@/components/admin/ResourceManager';
import type { FieldSpec } from '@/components/admin/fields';
import type { Expertise } from '@/types/content';

const fields: readonly FieldSpec<Expertise>[] = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  {
    name: 'icon',
    label: 'Icon',
    type: 'icon',
    required: true,
    help: 'Font Awesome class, for example "fas fa-code".',
  },
  {
    name: 'technologies',
    label: 'Technologies',
    type: 'tags',
    help: 'Comma separated.',
    column: true,
  },
];

export default function ExpertiseAdmin() {
  return (
    <ResourceManager
      title="Expertise"
      noun="card"
      description="The three cards on the home page."
      api={cms.expertise}
      fields={fields}
      emptyDraft={{
        title: '',
        description: '',
        icon: 'fas fa-code',
        technologies: [],
      }}
      label={(card) => card.title}
      media={(card) => (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border-2 border-border text-lg">
          <i className={card.icon} aria-hidden="true" />
        </span>
      )}
    />
  );
}
