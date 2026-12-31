import { useEffect, useState } from 'react';
import { chat, openChatStream, type ChatMessage } from '@/api/chat';
import BannedWords from '@/components/admin/BannedWords';
import { askDelete } from '@/components/admin/ConfirmDialog';
import { Notice, PageHeader, describeError } from '@/components/admin/ui';

/** Newest first, unlike the public widget: moderating starts with what is new. */
export default function ChatAdmin() {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [status, setStatus] = useState<'live' | 'offline'>('offline');
  const [removing, setRemoving] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    // Also run on every (re)connect, to pick up what a dropped stream missed.
    const load = () =>
      chat
        .history()
        .then((history) => {
          if (cancelled) return;
          setMessages([...history.messages].reverse());
          setError('');
        })
        .catch((cause) => {
          if (!cancelled) setError(describeError(cause));
        });

    void load();
    const close = openChatStream({
      onMessage: (message) =>
        setMessages((current) => [
          message,
          ...(current ?? []).filter(({ id }) => id !== message.id),
        ]),
      onDeleted: (id) =>
        setMessages(
          (current) => current?.filter((message) => message.id !== id) ?? null,
        ),
      onPresence: () => {},
      onStatus: (next) =>
        setStatus((previous) => {
          if (next === 'live' && previous === 'offline') void load();
          return next;
        }),
    });

    return () => {
      cancelled = true;
      close();
    };
  }, []);

  const remove = async (message: ChatMessage) => {
    if (!(await askDelete(`Delete "${message.body}"?`))) return;
    setRemoving(message.id);
    setError('');
    try {
      await chat.remove(message.id);
      setMessages(
        (current) => current?.filter(({ id }) => id !== message.id) ?? null,
      );
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section>
      <PageHeader title="Chat">
        The latest messages in the public chat. Deleting one removes it for
        everyone.{' '}
        {status === 'live'
          ? 'New messages appear here by themselves.'
          : 'Not connected live, so reload to see new messages.'}
      </PageHeader>

      <BannedWords />

      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {messages === null ? (
        !error && <p className="text-muted">Loading...</p>
      ) : messages.length === 0 ? (
        <p className="nb-box border-dashed p-8 text-center text-muted">
          Nobody has said anything yet.
        </p>
      ) : (
        <ul className="divide-y-2 divide-border rounded-lg border border-border bg-surface">
          {messages.map((message) => (
            <li
              key={message.id}
              className="flex items-start justify-between gap-4 p-4"
            >
              <div className="min-w-0">
                <p className="break-words">{message.body}</p>
                <p className="mt-1 text-xs text-muted">
                  {new Date(message.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void remove(message)}
                disabled={removing === message.id}
                aria-label={`Delete "${message.body}"`}
                className="nb-btn-danger shrink-0"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
