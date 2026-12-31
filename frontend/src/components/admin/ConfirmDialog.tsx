import { useEffect, useRef, useState } from 'react';

interface Question {
  title: string;
  /** The thing at stake, such as the message about to go. */
  detail?: string;
  confirmLabel: string;
  cancelLabel?: string;
}

interface Pending extends Question {
  answer: (confirmed: boolean) => void;
}

let show: ((pending: Pending) => void) | null = null;

/** Asks in the site's own dialog. Resolves to false if it is dismissed. */
export const askConfirm = (question: Question) =>
  new Promise<boolean>((resolve) => {
    if (show) show({ ...question, answer: resolve });
    else resolve(false);
  });

export const askDelete = (title: string, detail = 'This cannot be undone.') =>
  askConfirm({ title, detail, confirmLabel: 'Delete' });

/** Mounted once in the admin layout; `askConfirm` opens it from anywhere. */
export default function ConfirmDialog() {
  const [pending, setPending] = useState<Pending | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    show = setPending;
    return () => {
      show = null;
    };
  }, []);

  useEffect(() => {
    if (!pending) return;
    dialog.current?.showModal();
    // A stray Enter should keep things, not delete them.
    cancel.current?.focus();
  }, [pending]);

  if (!pending) return null;

  const finish = (confirmed: boolean) => {
    // Closing first hands focus back to the button that asked.
    dialog.current?.close();
    setPending(null);
    pending.answer(confirmed);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      aria-describedby={pending.detail ? 'confirm-detail' : undefined}
      onCancel={(event) => {
        event.preventDefault();
        finish(false);
      }}
      // The padding is on the inner box, so this is only the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) finish(false);
      }}
      className="confirm-dialog w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-content"
    >
      <div className="p-6">
        <h2
          id="confirm-title"
          className="line-clamp-4 break-words font-display text-2xl leading-tight"
        >
          {pending.title}
        </h2>
        {pending.detail && (
          <p id="confirm-detail" className="mt-2 text-muted">
            {pending.detail}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancel}
            type="button"
            onClick={() => finish(false)}
            className="nb-btn-plain"
          >
            {pending.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => finish(true)}
            className="nb-btn bg-danger text-surface hover:bg-danger/85"
          >
            {pending.confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
