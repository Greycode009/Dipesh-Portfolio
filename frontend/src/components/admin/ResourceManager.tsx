import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { confirmDiscard, useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import ResourceForm from './ResourceForm';
import { displayFieldValue, type FieldSpec } from './fields';
import { Notice, PageHeader, describeError, fieldErrors } from './ui';

interface ResourceApi<T> {
  list: (asAdmin?: boolean) => Promise<T[]>;
  create: (body: Partial<T>) => Promise<T>;
  update: (id: number, body: Partial<T>) => Promise<T>;
  remove: (id: number) => Promise<void>;
  /** Left out when the order is not the admin's to choose. */
  reorder?: (ids: number[]) => Promise<unknown>;
}

interface ResourceManagerProps<T extends { id: number }> {
  title: string;
  /** What one entry is called, e.g. "project". */
  noun: string;
  description?: string;
  api: ResourceApi<T>;
  fields: readonly FieldSpec<T>[];
  emptyDraft: Partial<T>;
  /** Row heading, e.g. a project's title. */
  label: (item: T) => string;
  /** Picture or icon at the start of a row. */
  media?: (item: T) => ReactNode;
  badges?: (item: T) => ReactNode;
  /** Shown under a row's summary. */
  extra?: (item: T) => ReactNode;
  /** A one-click change offered on every row, such as publishing. */
  quickAction?: (item: T) => { label: string; patch: Partial<T>; done: string };
  /**
   * Rendered above the list. Receives a callback that opens the create form
   * prefilled — used by the GitHub importer.
   */
  toolbar?: (startCreate: (draft: Partial<T>) => void) => ReactNode;
}

/** Lists shorter than this are quicker to read than to search. */
const SEARCH_THRESHOLD = 6;

export default function ResourceManager<T extends { id: number }>({
  title,
  noun,
  description,
  api,
  fields,
  emptyDraft,
  label,
  media,
  badges,
  extra,
  quickAction,
  toolbar,
}: ResourceManagerProps<T>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [query, setQuery] = useState('');

  /** null = closed, 'new' = create form, number = editing that id. */
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [draft, setDraft] = useState<Partial<T>>(emptyDraft);
  const [original, setOriginal] = useState<Partial<T>>(emptyDraft);

  const isDirty =
    editing !== null && JSON.stringify(draft) !== JSON.stringify(original);
  useUnsavedGuard(isDirty);

  const load = useCallback(async () => {
    try {
      setItems(await api.list(true));
    } catch (cause) {
      setError(describeError(cause));
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    if (isSaving) return false;
    setIsSaving(true);
    setError('');
    setErrors({});
    setNotice('');
    try {
      await action();
      setNotice(done);
      return true;
    } catch (cause) {
      const perField = fieldErrors(cause);
      setErrors(perField);
      // Name the fields too: the error may belong to one that is not shown.
      setError(
        [
          describeError(cause),
          ...Object.entries(perField).map(([name, text]) => `${name}: ${text}`),
        ].join(' · '),
      );
      return false;
    } finally {
      await load();
      setIsSaving(false);
    }
  };

  const open = (target: number | 'new', from: Partial<T>, start = from) => {
    if (isDirty && !confirmDiscard()) return;
    setOriginal(from);
    setDraft(start);
    setErrors({});
    setError('');
    setNotice('');
    setEditing(target);
  };

  const close = () => {
    if (isDirty && !confirmDiscard()) return;
    setErrors({});
    setError('');
    setEditing(null);
  };

  const change = (next: Partial<T>) => {
    if (editing === 'new') {
      for (const { name, derive } of fields) {
        // Still what we would have filled in, so keep it in step.
        if (derive && (draft[name] ?? '') === derive(draft) && next[name] === draft[name]) {
          next = { ...next, [name]: derive(next) };
        }
      }
    }
    setDraft(next);
  };

  const save = async () => {
    // Only what the form shows: sending the whole row back would undo a
    // reorder made while the form was open.
    const patch = Object.fromEntries(
      fields.map(({ name }) => [name, draft[name]]),
    ) as Partial<T>;

    const saved = await run(
      () =>
        editing === 'new'
          ? api.create(draft)
          : api.update(editing as number, patch),
      editing === 'new' ? `Added the ${noun}.` : 'Changes saved.',
    );
    if (saved) setEditing(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const { reorder } = api;
    if (!items || isSaving || !reorder) return;
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    void run(() => reorder(next.map((item) => item.id)), 'Order saved.');
  };

  const columns = fields.filter((field) => field.column);
  const summary = (item: T) =>
    columns
      .map((field) => displayFieldValue(field, item[field.name]))
      .filter(Boolean)
      .join(' · ');

  const needle = query.trim().toLowerCase();
  const visible = (items ?? []).filter((item) =>
    `${label(item)} ${summary(item)}`.toLowerCase().includes(needle),
  );

  const form = (heading: string) => (
    <ResourceForm
      key={String(editing)}
      title={heading}
      fields={fields}
      draft={draft}
      errors={errors}
      onChange={change}
      onSubmit={() => void save()}
      onCancel={close}
      isSaving={isSaving}
      isDirty={isDirty}
      submitLabel={editing === 'new' ? `Add ${noun}` : 'Save changes'}
    />
  );

  return (
    <section>
      <PageHeader
        title={title}
        action={
          editing !== 'new' && (
            <button
              type="button"
              onClick={() => open('new', emptyDraft)}
              className="nb-btn-sm bg-primary px-4 text-on-primary hover:bg-secondary"
            >
              + Add {noun}
            </button>
          )
        }
      >
        {description}
      </PageHeader>

      {toolbar && (
        <div className="mb-6">
          {toolbar((prefilled) =>
            open('new', emptyDraft, { ...emptyDraft, ...prefilled }),
          )}
        </div>
      )}

      {/* Sticks, because the row that caused it may be far down the list. */}
      {(error || notice) && (
        <div className="sticky top-2 z-20 mb-4 rounded-[6px] bg-background">
          {error ? (
            <Notice tone="error">{error}</Notice>
          ) : (
            <Notice tone="success">{notice}</Notice>
          )}
        </div>
      )}

      {editing === 'new' && <div className="mb-6">{form(`New ${noun}`)}</div>}

      {items === null ? (
        error ? (
          <button
            type="button"
            onClick={() => {
              setError('');
              void load();
            }}
            className="nb-btn-sm"
          >
            Try again
          </button>
        ) : (
          <p className="text-muted">Loading...</p>
        )
      ) : items.length === 0 ? (
        <p className="nb-box border-dashed p-8 text-center text-muted">
          Nothing here yet. Add your first {noun}.
        </p>
      ) : (
        <>
          {items.length >= SEARCH_THRESHOLD && (
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${title.toLowerCase()}`}
                aria-label={`Search ${title.toLowerCase()}`}
                className="nb-input max-w-xs"
              />
              <span className="text-sm text-muted" role="status">
                {needle
                  ? `${visible.length} of ${items.length}${api.reorder ? ' · clear the search to reorder' : ''}`
                  : `${items.length} total`}
              </span>
            </div>
          )}

          <ul className="space-y-3">
            {visible.map((item) => {
              if (editing === item.id) {
                return <li key={item.id}>{form(`Edit ${label(item)}`)}</li>;
              }

              const index = items.indexOf(item);
              const quick = quickAction?.(item);

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[6px] border-2 border-border bg-surface p-4"
                >
                  {media?.(item)}

                  <div className="min-w-0 flex-1 basis-52">
                    <p className="flex flex-wrap items-center gap-2 break-words font-bold">
                      {label(item)}
                      {badges?.(item)}
                    </p>
                    <p className="mt-1 break-words text-sm text-muted">
                      {summary(item)}
                    </p>
                    {extra && <div className="mt-2">{extra(item)}</div>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(api.reorder ? ([-1, 1] as const) : []).map((direction) => (
                      <button
                        key={direction}
                        type="button"
                        onClick={() => move(index, direction)}
                        disabled={
                          needle !== '' ||
                          index + direction < 0 ||
                          index + direction >= items.length
                        }
                        aria-label={`Move ${label(item)} ${direction < 0 ? 'up' : 'down'}`}
                        className="nb-btn-sm w-9 px-0"
                      >
                        {direction < 0 ? '↑' : '↓'}
                      </button>
                    ))}
                    {quick && (
                      <button
                        type="button"
                        onClick={() =>
                          void run(
                            () => api.update(item.id, quick.patch),
                            quick.done,
                          )
                        }
                        aria-label={`${quick.label} ${label(item)}`}
                        className="nb-btn-sm"
                      >
                        {quick.label}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => open(item.id, item)}
                      aria-label={`Edit ${label(item)}`}
                      className="nb-btn-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${label(item)}"? This cannot be undone.`,
                          )
                        ) {
                          void run(
                            () => api.remove(item.id),
                            `Deleted "${label(item)}".`,
                          );
                        }
                      }}
                      aria-label={`Delete ${label(item)}`}
                      className="nb-btn-danger"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 && (
            <p className="text-muted">Nothing matches “{query.trim()}”.</p>
          )}
        </>
      )}
    </section>
  );
}
