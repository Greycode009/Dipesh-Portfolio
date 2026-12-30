import { useEffect, useState, type FormEvent } from 'react';
import { chat, type BannedWord } from '@/api/chat';
import { ApiError } from '@/api/client';
import { CloseIcon } from '@/components/icons';
import { Notice, describeError, fieldErrors } from './ui';

/** Words the public chat refuses. */
export default function BannedWords() {
  const [words, setWords] = useState<BannedWord[] | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    chat.bannedWords
      .list()
      .then((list) => !cancelled && setWords(list))
      .catch((cause) => !cancelled && setError(describeError(cause)));
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      const detail = cause instanceof ApiError ? fieldErrors(cause).word : '';
      setError(detail || describeError(cause));
    } finally {
      setBusy(false);
    }
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    void run(async () => {
      const added = await chat.bannedWords.add(draft);
      setWords((current) =>
        [...(current ?? []), added].sort((a, b) => a.word.localeCompare(b.word)),
      );
      setDraft('');
    });
  };

  return (
    <div className="nb-card mb-8 p-5">
      <h2 className="text-lg font-semibold">Banned words</h2>
      <p className="mt-1 text-sm text-muted">
        A message with one of these is refused. Add a * to cover every ending:
        spam* also stops spammer and spamming. Messages already in the chat
        stay until you delete them.
      </p>

      <form onSubmit={add} className="mt-4 flex max-w-md gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={40}
          autoCapitalize="none"
          aria-label="Word to ban"
          placeholder="Word to ban"
          className="nb-input min-w-0"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className="nb-btn-sm shrink-0 bg-primary px-4 text-on-primary hover:bg-secondary"
        >
          Ban word
        </button>
      </form>

      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {words && words.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {words.map((entry) => (
            <li
              key={entry.id}
              className="flex min-w-0 items-center rounded-lg border border-border bg-background pl-3"
            >
              <span className="min-w-0 break-all">{entry.word}</span>
              <button
                type="button"
                disabled={busy}
                aria-label={`Allow "${entry.word}" again`}
                onClick={() =>
                  void run(async () => {
                    await chat.bannedWords.remove(entry.id);
                    setWords((current) => current?.filter(({ id }) => id !== entry.id) ?? null);
                  })
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:text-danger"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
      {words?.length === 0 && (
        <p className="mt-4 text-sm text-muted">No words banned yet.</p>
      )}
    </div>
  );
}
