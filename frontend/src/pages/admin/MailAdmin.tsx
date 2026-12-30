import { useCallback, useEffect, useState } from 'react';
import { inbox, type ContactMessage } from '@/api/contact';
import { Badge, Notice, PageHeader, describeError } from '@/components/admin/ui';
import { CopyButton } from '@/components/blog/ShareLinks';

const replyLink = ({ email, subject }: ContactMessage) =>
  `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    /^re:/i.test(subject) ? subject : `Re: ${subject}`,
  )}`;

export default function MailAdmin() {
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setMessages(await inbox.list());
      setError('');
    } catch (cause) {
      setError(describeError(cause));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
    } catch (cause) {
      setError(describeError(cause));
    }
  };

  const toggle = (message: ContactMessage) => {
    const opening = openId !== message.id;
    setOpenId(opening ? message.id : null);
    if (opening && !message.read) void act(() => inbox.setRead(message.id, true));
  };

  const unread = messages?.filter((message) => !message.read) ?? [];
  // Reading a message should not make it vanish from under the reader.
  const visible = (messages ?? []).filter(
    (message) => !onlyUnread || !message.read || message.id === openId,
  );

  return (
    <section>
      <PageHeader
        title="Mail"
        action={
          <button type="button" onClick={() => void load()} className="nb-btn-sm">
            Check for new
          </button>
        }
      >
        Messages from the contact form. Only you can see them.
      </PageHeader>

      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {messages === null ? (
        !error && <p className="text-muted">Loading...</p>
      ) : messages.length === 0 ? (
        <p className="nb-box border-dashed p-8 text-center text-muted">
          No messages yet.
        </p>
      ) : (
        <>
          <div className="mb-4 flex gap-2" role="group" aria-label="Show">
            {[
              { label: `All (${messages.length})`, value: false },
              { label: `Unread (${unread.length})`, value: true },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={onlyUnread === option.value}
                onClick={() => setOnlyUnread(option.value)}
                className={`nb-btn-sm ${
                  onlyUnread === option.value
                    ? 'bg-primary text-on-primary hover:bg-secondary'
                    : ''
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {visible.length === 0 && <p className="text-muted">Nothing unread.</p>}

          {visible.length > 0 && (
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
              {visible.map((message) => {
                const isOpen = openId === message.id;
                return (
                  <li key={message.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggle(message)}
                      className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4 text-left transition-colors duration-150 hover:bg-primary/5"
                    >
                      <span className="min-w-0 flex-1 basis-60">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`min-w-0 break-words ${message.read ? '' : 'font-semibold'}`}>
                            {message.name}
                          </span>
                          {!message.read && <Badge strong>New</Badge>}
                        </span>
                        <span className="mt-0.5 block break-words text-muted">
                          {message.subject}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-muted">
                        {new Date(message.createdAt).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="border-t border-border p-4">
                        <p className="mb-4 select-all break-all text-muted">{message.email}</p>
                        <p className="max-w-prose whitespace-pre-wrap break-words">
                          {message.message}
                        </p>
                        <div className="mt-5 flex flex-wrap gap-2">
                          <a
                            href={replyLink(message)}
                            className="nb-btn-sm bg-primary text-on-primary hover:bg-secondary"
                          >
                            Reply by email
                          </a>
                          <CopyButton label="Copy address" text={() => message.email} />
                          <button
                            type="button"
                            onClick={() => {
                              setOpenId(null);
                              void act(() => inbox.setRead(message.id, false));
                            }}
                            className="nb-btn-sm"
                          >
                            Mark as unread
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete the message from ${message.name}? This cannot be undone.`,
                                )
                              ) {
                                void act(() => inbox.remove(message.id));
                              }
                            }}
                            className="nb-btn-danger"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
