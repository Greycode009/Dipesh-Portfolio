import { useEffect, useRef, useState } from 'react';
import { ChatIcon, CloseIcon } from './icons';
import { MAX_BODY, usePublicChat } from '@/hooks/usePublicChat';

const STORAGE_OPEN = 'chat_open';

/**
 * Floating public chat.
 *
 * Deliberately separate from the wall on the contact page: that is a message
 * people leave, this is a conversation people have.
 *
 * Fully anonymous — no names are collected or shown. The only distinction is
 * that messages you sent in this session are aligned right, tracked by id
 * locally rather than by any identity, so nothing about you is stored or
 * broadcast.
 *
 * The same conversation is reachable from the notice board in the town; both
 * read it through `usePublicChat`.
 */
export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const {
    messages,
    ownIds,
    draft,
    setDraft,
    send,
    status,
    statusLabel,
    error,
    unread,
  } = usePublicChat(isOpen);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setIsOpen(localStorage.getItem(STORAGE_OPEN) === 'true');
    } catch {
      // Not remembering is fine; it stays closed.
    }
  }, []);

  const toggle = () => {
    setIsOpen((open) => {
      const next = !open;
      try {
        localStorage.setItem(STORAGE_OPEN, String(next));
      } catch {
        // Ignore.
      }
      return next;
    });
  };

  // Keep the transcript pinned to the newest line.
  useEffect(() => {
    if (!isOpen) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, isOpen]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 print:hidden">
      {isOpen && (
        <section
          aria-label="Public chat"
          className="nb-box flex h-[26rem] w-[min(21rem,calc(100vw-2rem))] flex-col overflow-hidden bg-surface shadow-[0_8px_24px_rgb(0_0_0/0.12)]"
        >
          <header className="flex items-center justify-between gap-2 border-b border-border py-2 pl-4 pr-2">
            <div className="min-w-0">
              <p className="font-semibold leading-tight">
                Public chat
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    status === 'live' ? 'bg-accent' : 'bg-muted'
                  }`}
                />
                {statusLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={toggle}
              aria-label="Close chat"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:text-content"
            >
              <CloseIcon />
            </button>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-background p-4"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <p className="text-muted">
                {status === 'offline'
                  ? 'Chat is offline right now.'
                  : 'No messages yet. Say hello.'}
              </p>
            )}

            {messages.map((message) => {
              const mine = ownIds.has(message.id);
              return (
                <div
                  key={message.id}
                  className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                >
                  <p
                    className={`max-w-[85%] break-words rounded-lg px-3 py-2 ${
                      mine ? 'bg-primary text-on-primary' : 'border border-border bg-surface'
                    }`}
                  >
                    {message.body}
                  </p>
                </div>
              );
            })}
          </div>

          {error && (
            <p
              role="alert"
              className="border-t border-border px-4 py-2 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <form
            onSubmit={send}
            className="flex items-center gap-2 border-t border-border p-3"
          >
            <input
              value={draft}
              onChange={(event) =>
                setDraft(event.target.value.slice(0, MAX_BODY))
              }
              placeholder={
                status === 'offline' ? 'Chat unavailable' : 'Message'
              }
              disabled={status === 'offline'}
              aria-label="Your message"
              className="nb-input min-w-0 flex-1 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!draft.trim() || status === 'offline'}
              className="nb-btn-primary shrink-0 px-4"
            >
              Send
            </button>
          </form>

          <p className="px-4 pb-3 text-sm text-muted">
            Anonymous. No names or accounts.
          </p>
        </section>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close public chat' : 'Open public chat'}
        className="nb-btn relative bg-content text-background shadow-[0_4px_16px_rgb(0_0_0/0.15)] hover:bg-content/90"
      >
        {isOpen ? <CloseIcon /> : <ChatIcon />}
        {isOpen ? 'Close' : 'Chat'}
        {!isOpen && unread > 0 && (
          <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1 text-sm font-semibold tabular-nums text-on-accent">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  );
}
