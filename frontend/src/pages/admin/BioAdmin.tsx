import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { cms } from '@/api/cms';
import {
  Notice,
  PageHeader,
  SaveBar,
  describeError,
} from '@/components/admin/ui';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import type { Bio } from '@/types/content';

/** Bio is a singleton, so it gets a plain form rather than a resource list. */
export default function BioAdmin() {
  const [bio, setBio] = useState<Bio | null>(null);
  const [storyText, setStoryText] = useState('');
  const [rolesText, setRolesText] = useState('');
  const [status, setStatus] = useState<'loading' | 'idle' | 'saving'>(
    'loading',
  );
  /** The form as last saved, to tell whether anything has changed. */
  const [savedForm, setSavedForm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const show = (loaded: Bio) => {
    const story = loaded.story.join('\n\n');
    const roles = loaded.roles.join(', ');
    setBio(loaded);
    setStoryText(story);
    setRolesText(roles);
    setSavedForm(JSON.stringify([loaded, story, roles]));
  };

  const isDirty =
    bio !== null && JSON.stringify([bio, storyText, rolesText]) !== savedForm;
  useUnsavedGuard(isDirty);

  useEffect(() => {
    cms.bio
      .get()
      .then((loaded) => {
        show(loaded);
        setStatus('idle');
      })
      .catch((cause) => {
        setError(describeError(cause));
        setStatus('idle');
      });
  }, []);

  if (status === 'loading') return <p className="text-muted">Loading...</p>;
  if (!bio) {
    return (
      <Notice tone="error">{error || 'Bio could not be loaded.'}</Notice>
    );
  }

  const set = <K extends keyof Bio>(key: K, value: Bio[K]) =>
    setBio({ ...bio, [key]: value });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('saving');
    setError('');
    setMessage('');
    try {
      const saved = await cms.bio.update({
        ...bio,
        roles: rolesText
          .split(',')
          .map((role) => role.trim())
          .filter(Boolean),
        // Blank lines separate paragraphs, matching how the About page renders.
        story: storyText
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean),
      });
      show(saved);
      setMessage('Changes saved.');
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setStatus('idle');
    }
  };

  const text = (
    label: string,
    key: keyof Bio,
    input: InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div>
      <label htmlFor={key} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={key}
        type="text"
        {...input}
        value={String(bio[key] ?? '')}
        onChange={(event) => set(key, event.target.value as never)}
        className="nb-input"
      />
    </div>
  );

  return (
    <section>
      <PageHeader title="Bio">
          Shown on the home and about pages, and in the contact details. The
          hero and game pictures are on the Pictures page.
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="nb-box space-y-4 bg-surface p-5"
      >
        {text('Name', 'name', { required: true })}
        {text('Headline', 'headline', { required: true })}

        <div>
          <label htmlFor="roles" className="mb-1.5 block text-sm font-medium">
            Roles
          </label>
          <input
            id="roles"
            type="text"
            value={rolesText}
            onChange={(event) => setRolesText(event.target.value)}
            className="nb-input"
          />
          <p className="mt-1 text-xs text-muted">Comma separated.</p>
        </div>

        <div>
          <label
            htmlFor="homeIntro"
            className="mb-1.5 block text-sm font-medium"
          >
            Home intro
          </label>
          <textarea
            id="homeIntro"
            rows={3}
            value={bio.homeIntro ?? ''}
            onChange={(event) => set('homeIntro' as keyof Bio, event.target.value as never)}
            className="nb-input resize-y"
          />
        </div>

        <fieldset className="rounded-lg border border-border p-4">
          <legend className="px-1.5 text-sm font-medium">Hero stat</legend>
          <p className="mb-3 text-xs text-muted">
            The third box beside your name. The other two count your published
            projects and your skills, so they keep themselves up to date.
          </p>
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            {text('Value', 'heroStatValue', { required: true, maxLength: 12 })}
            {text('Label', 'heroStatLabel', { required: true, maxLength: 60 })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="story" className="mb-1.5 block text-sm font-medium">
            Story
          </label>
          <textarea
            id="story"
            rows={8}
            value={storyText}
            onChange={(event) => setStoryText(event.target.value)}
            className="nb-input resize-y"
          />
          <p className="mt-1 text-xs text-muted">
            Separate paragraphs with a blank line.
          </p>
        </div>

        <div>
          <label htmlFor="quote" className="mb-1.5 block text-sm font-medium">
            Quote
          </label>
          <textarea
            id="quote"
            rows={3}
            value={bio.quote}
            onChange={(event) => set('quote', event.target.value)}
            className="nb-input resize-y"
          />
        </div>

        {text('Location', 'location')}
        {text('Email', 'email', { type: 'email', required: true })}
        {text('Phone', 'phone', { type: 'tel' })}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={bio.availableForWork}
            onChange={(event) => set('availableForWork', event.target.checked)}
            className="h-4 w-4 accent-[rgb(var(--color-primary))]"
          />
          Available for freelance work
        </label>

        {error && (
          <Notice tone="error">{error}</Notice>
        )}
        {message && !isDirty && (
          <Notice tone="success">{message}</Notice>
        )}

        <SaveBar
          isSaving={status === 'saving'}
          isDirty={isDirty}
          submitLabel="Save changes"
        />
      </form>
    </section>
  );
}
