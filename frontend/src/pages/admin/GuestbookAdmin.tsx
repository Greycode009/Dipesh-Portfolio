import { useCallback, useEffect, useState } from 'react';
import { cms, type GuestbookEntry } from '@/api/cms';
import {
  Badge,
  Notice,
  PageHeader,
  describeError,
} from '@/components/admin/ui';

export default function GuestbookAdmin() {
  const [entries, setEntries] = useState<GuestbookEntry[] | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setEntries(await cms.guestbook.list(true));
    } catch (cause) {
      setError(describeError(cause));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: number, action: () => Promise<unknown>) => {
    setBusy(id);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(describeError(cause));
    }
    await load();
    setBusy(null);
  };

  const pending = entries?.filter((entry) => !entry.approved) ?? [];
  const visible = onlyPending ? pending : (entries ?? []);

  return (
    <section>
      <PageHeader title="Guestbook">
        Hidden messages are only visible here until you approve them.
      </PageHeader>

      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {entries === null ? (
        !error && <p className="text-muted">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="nb-box border-dashed p-8 text-center text-muted">
          Nobody has signed yet.
        </p>
      ) : (
        <>
          <div className="mb-4 flex gap-2" role="group" aria-label="Show">
            {[
              { label: `All (${entries.length})`, value: false },
              { label: `To review (${pending.length})`, value: true },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={onlyPending === option.value}
                onClick={() => setOnlyPending(option.value)}
                className={`nb-btn-sm ${
                  onlyPending === option.value
                    ? 'bg-primary text-on-primary hover:bg-secondary'
                    : ''
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {visible.length === 0 && (
            <p className="text-muted">Nothing left to review.</p>
          )}

          <ul className="space-y-3">
            {visible.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-[6px] border-2 border-border bg-surface p-4"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <p className="flex flex-wrap items-center gap-2 font-bold">
                    {entry.name}
                    {!entry.approved && <Badge strong>Hidden</Badge>}
                  </p>
                  <p className="mt-1 break-words">{entry.message}</p>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(entry.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={busy === entry.id}
                    onClick={() =>
                      void act(entry.id, () =>
                        cms.guestbook.moderate(entry.id, !entry.approved),
                      )
                    }
                    className="nb-btn-sm"
                  >
                    {entry.approved ? 'Hide' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    disabled={busy === entry.id}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete the message from ${entry.name}? This cannot be undone.`,
                        )
                      ) {
                        void act(entry.id, () => cms.guestbook.remove(entry.id));
                      }
                    }}
                    className="nb-btn-danger"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
