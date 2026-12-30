import { cms } from '@/api/cms';
import ResourceManager from '@/components/admin/ResourceManager';
import { Badge } from '@/components/admin/ui';
import type { FieldSpec } from '@/components/admin/fields';
import type { Skill } from '@/types/content';

const fields: readonly FieldSpec<Skill>[] = [
  { name: 'name', label: 'Name', type: 'text', required: true },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  {
    name: 'icon',
    label: 'Icon',
    type: 'icon',
    required: true,
    help: 'Font Awesome class, for example "fab fa-react".',
  },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    options: [
      { value: 'frontend', label: 'Frontend' },
      { value: 'backend', label: 'Backend' },
      { value: 'database', label: 'Database' },
      { value: 'development', label: 'Development' },
      { value: 'authentication', label: 'Authentication' },
    ],
    column: true,
  },
  {
    name: 'proficiency',
    label: 'Proficiency',
    type: 'number',
    min: 1,
    max: 5,
    required: true,
    help: 'From 1 (touched it) to 5 (could teach it).',
  },
  { name: 'itemSprite', label: 'Item sprite', type: 'text', advanced: true },
];

const emptyDraft: Partial<Skill> = {
  name: '',
  description: '',
  icon: 'fas fa-code',
  category: 'frontend',
  proficiency: 3,
  itemSprite: 'item-default',
};

export default function SkillsAdmin() {
  return (
    <ResourceManager
      title="Skills"
      noun="skill"
      api={cms.skills}
      fields={fields}
      emptyDraft={emptyDraft}
      label={(skill) => skill.name}
      media={(skill) => (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border-2 border-border text-lg">
          <i className={skill.icon} aria-hidden="true" />
        </span>
      )}
      badges={(skill) => <Badge>{skill.proficiency}/5</Badge>}
    />
  );
}
