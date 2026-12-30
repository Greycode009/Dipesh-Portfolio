import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { cms, type GuestbookEntry } from '@/api/cms';
import SplitWords from './SplitWords';

const POLL_MS = 20_000;
const MAX_MESSAGE = 280;

function timeAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * A public wall. Unlike the rest of the site, this reads from the API at
 * runtime rather than from content baked into the bundle — it has to, since
 * the whole point is that it changes without a deploy.
 *
 * Which also means it is the one part of the site that needs the API to be up.
 * When it is not, the section says so plainly instead of rendering an empty
 * box that looks broken.
 */
export default function Guestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending'>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const listRef = useRef<HTMLUListElement>(null);

  const load = useCallback(async () => {
    try {
      setEntries(await cms.guestbook.list());
      setState('ready');
    } catch {
      setState('offline');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Poll so other people's messages turn up without a refresh. Paused while
  // the tab is hidden — nobody is reading it then.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    setError('');
    setNotice('');

    try {
      const result = await cms.guestbook.sign(name.trim(), message.trim());
      setMessage('');
      if (result.entry) setEntries((current) => [result.entry!, ...current]);
      else setNotice(result.message);
      await load();
    } catch (cause) {
      if (cause instanceof ApiError && Array.isArray(cause.details)) {
        setError(
          (cause.details as { message: string }[])
            .map((detail) => detail.message)
            .join(' · '),
        );
      } else {
        setError(
          cause instanceof ApiError ? cause.message : 'Could not post that.',
        );
      }
    } finally {
      setStatus('idle');
    }
  };

  const remaining = MAX_MESSAGE - message.length;
  return (
    <section aria-labelledby="guestbook-heading">
      <h2
        id="guestbook-heading"
        className="scroll-mt-24 font-display text-3xl leading-tight md:text-4xl"
      >
        <SplitWords text="Guestbook" />
      </h2>
      <p className="mt-2 max-w-xl text-muted" data-reveal>
        Leave a message. Anyone visiting this page can read it.
      </p>

      {state === 'offline' ? (
        <div className="nb-card mt-8 p-6" data-reveal>
          <p className="text-lg font-semibold">The guestbook is offline</p>
          <p className="mt-1 text-muted">
            Messages cannot be loaded right now. Everything else on this page
            works.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="mt-8" data-reveal>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,14rem)_1fr]">
              <div>
                <label htmlFor="gb-name" className="mb-1.5 block font-medium">
                  Name
                </label>
                <input
                  id="gb-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={40}
                  required
                  placeholder="Your name"
                  className="nb-input"
                />
              </div>

              <div>
                <label htmlFor="gb-message" className="mb-1.5 block font-medium">
                  Message
                </label>
                <input
                  id="gb-message"
                  value={message}
                  onChange={(event) =>
                    setMessage(event.target.value.slice(0, MAX_MESSAGE))
                  }
                  required
                  placeholder="Say hello"
                  className="nb-input"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm tabular-nums text-muted">
                {remaining} characters left, no links
              </span>
              <button
                type="submit"
                disabled={status === 'sending' || !name.trim() || !message.trim()}
                className="nb-btn-primary"
              >
                {status === 'sending' ? 'Posting…' : 'Post message'}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-danger px-4 py-3 text-danger"
              >
                {error}
              </p>
            )}
            {notice && (
              <p className="nb-card mt-4 px-4 py-3">
                {notice}
              </p>
            )}
          </form>

          <ul ref={listRef} className="mt-10 grid gap-x-10 sm:grid-cols-2" aria-live="polite">
            {state === 'loading' && (
              <li className="text-muted">
                Loading messages…
              </li>
            )}

            {state === 'ready' && entries.length === 0 && (
              <li className="text-muted">
                Nobody has written anything yet. Be the first.
              </li>
            )}

            {entries.map((entry) => (
              <li key={entry.id} className="border-t border-border py-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold">
                    {entry.name}
                  </p>
                  <span className="shrink-0 text-sm text-muted">
                    {timeAgo(entry.createdAt)}
                  </span>
                </div>
                <p className="mt-1 break-words">
                  {entry.message}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
