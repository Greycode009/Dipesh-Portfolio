import { useEffect, useRef, useState } from 'react';
import { isImageUrl } from '@/api/images';
import MarkdownField from './MarkdownField';
import UploadButton from './UploadButton';
import type { FieldSpec } from './fields';
import { formatFieldValue, parseFieldValue, parseTags } from './fields';
import { SaveBar } from './ui';

interface ResourceFormProps<T> {
  title: string;
  fields: readonly FieldSpec<T>[];
  draft: Partial<T>;
  errors: Record<string, string>;
  onChange: (draft: Partial<T>) => void;
  onSubmit: () => void;
  onCancel: () => void;
  isSaving: boolean;
  isDirty: boolean;
  submitLabel: string;
}

interface InputProps {
  id: string;
  required?: boolean;
  placeholder?: string;
  'aria-invalid': boolean;
  'aria-describedby': string;
}

/**
 * Keeps the text as typed. Rendering the parsed list straight back would drop
 * a trailing comma the moment it was typed, making a second tag impossible.
 */
function TagsInput({
  value,
  onChange,
  ...input
}: InputProps & { value: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState(value.join(', '));
  const joined = value.join(', ');

  // Follow changes made elsewhere, such as a GitHub import filling the form.
  useEffect(() => {
    setText((current) =>
      parseTags(current).join(', ') === joined ? current : joined,
    );
  }, [joined]);

  return (
    <>
      <input
        {...input}
        type="text"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parseTags(event.target.value));
        }}
        className="nb-input"
      />
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-hidden="true">
          {value.map((tag, index) => (
            <span
              key={`${tag}-${index}`}
              className="rounded-full border-2 border-border px-2 font-mono text-xs"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

function ImagePreview({ url }: { url: string }) {
  const [isBroken, setIsBroken] = useState(false);
  if (!isImageUrl(url)) return null;

  return isBroken ? (
    <p className="mt-2 text-sm text-danger">
      Nothing loaded from that link yet.
    </p>
  ) : (
    <img
      src={url}
      alt="Preview"
      onError={() => setIsBroken(true)}
      className="mt-2 max-h-40 rounded-[6px] border-2 border-border"
    />
  );
}

export default function ResourceForm<T>({
  title,
  fields,
  draft,
  errors,
  onChange,
  onSubmit,
  onCancel,
  isSaving,
  isDirty,
  submitLabel,
}: ResourceFormProps<T>) {
  const formRef = useRef<HTMLFormElement>(null);

  // The form can open far from the button that opened it, so go to it.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('input, textarea, select')
      ?.focus();
  }, []);

  const set = (name: string, value: unknown) =>
    onChange({ ...draft, [name]: value } as Partial<T>);

  const renderField = (field: FieldSpec<T>) => {
    const id = `field-${field.name}`;
    const value = draft[field.name];
    const text = formatFieldValue(field.type, value);
    const error = errors[field.name];
    const input: InputProps = {
      id,
      required: field.required,
      placeholder: field.placeholder,
      'aria-invalid': Boolean(error),
      'aria-describedby': `${id}-hint`,
    };

    let control;
    switch (field.type) {
      case 'boolean':
        control = (
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              id={id}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(event) => set(field.name, event.target.checked)}
              className="h-5 w-5 accent-[rgb(var(--color-primary))]"
            />
            {field.label}
          </label>
        );
        break;
      case 'select':
        control = (
          <select
            {...input}
            value={text}
            onChange={(event) => set(field.name, event.target.value)}
            className="nb-input"
          >
            {/* Without this a stored value missing from the options would look
                like the first one, and never be saved as it. */}
            {!field.options?.some((option) => option.value === text) && (
              <option value={text}>{text || 'Choose...'}</option>
            )}
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
        break;
      case 'textarea':
        control = (
          <textarea
            {...input}
            rows={4}
            value={text}
            onChange={(event) => set(field.name, event.target.value)}
            className="nb-input resize-y"
          />
        );
        break;
      case 'markdown':
        control = (
          <MarkdownField
            {...input}
            value={text}
            onValueChange={(next) => set(field.name, next)}
          />
        );
        break;
      case 'tags':
        control = (
          <TagsInput
            {...input}
            value={Array.isArray(value) ? (value as string[]) : []}
            onChange={(tags) => set(field.name, tags)}
          />
        );
        break;
      default:
        control = (
          <div
            className={`flex items-center gap-3 ${field.type === 'image' ? 'flex-wrap sm:flex-nowrap' : ''}`}
          >
            {field.type === 'icon' && (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border-2 border-border text-lg">
                <i className={text} aria-hidden="true" />
              </span>
            )}
            <input
              {...input}
              type={
                { number: 'number', date: 'date', url: 'url' }[
                  field.type as string
                ] ?? 'text'
              }
              min={field.min}
              max={field.max}
              value={text}
              onChange={(event) =>
                set(field.name, parseFieldValue(field.type, event.target.value))
              }
              className="nb-input"
            />
            {field.type === 'image' && (
              <UploadButton
                describedAs={`Upload ${field.label.toLowerCase()}`}
                onUploaded={(url) => set(field.name, url)}
              />
            )}
          </div>
        );
    }

    return (
      <div key={field.name}>
        {field.type !== 'boolean' && (
          <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
            {field.label}
            {!field.required && (
              <span className="font-normal text-muted"> (optional)</span>
            )}
          </label>
        )}
        {control}
        {field.type === 'image' && <ImagePreview key={text} url={text} />}
        <div id={`${id}-hint`}>
          {error && (
            <p className="mt-1 text-sm font-medium text-danger">{error}</p>
          )}
          {field.help && (
            <p className="mt-1 text-xs text-muted">{field.help}</p>
          )}
        </div>
      </div>
    );
  };

  const advanced = fields.filter((field) => field.advanced);

  return (
    <form
      ref={formRef}
      aria-label={title}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="nb-box space-y-4 bg-surface p-5"
    >
      <h2 className="text-lg font-extrabold">{title}</h2>

      {fields.filter((field) => !field.advanced).map(renderField)}

      {advanced.length > 0 && (
        <details
          className="rounded-[6px] border-2 border-border p-4"
          open={advanced.some((field) => errors[field.name]) || undefined}
        >
          <summary className="cursor-pointer text-sm font-bold">
            Advanced
          </summary>
          <div className="mt-4 space-y-4">{advanced.map(renderField)}</div>
        </details>
      )}

      <SaveBar
        isSaving={isSaving}
        isDirty={isDirty}
        submitLabel={submitLabel}
        onCancel={onCancel}
      />
    </form>
  );
}
