import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from '@/components/icons';

/** Opens beside the street on a wide screen and over its lower half on a
 *  phone, so the shop stays in view. Escape closes it. */
export default function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const before = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus({ preventScroll: true });
      }
    };
  }, [onClose]);

  return (
    <section
      role="dialog"
      aria-label={title}
      className="ride-sheet absolute inset-x-0 bottom-0 z-20 flex max-h-[62%] flex-col rounded-t-2xl border border-border bg-surface md:inset-y-4 md:left-auto md:right-4 md:max-h-none md:w-[27rem] md:rounded-2xl"
    >
      <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
        <h2 className="min-w-0 break-words text-2xl leading-tight">{title}</h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="nb-btn-sm -mr-2 -mt-1 shrink-0 px-2"
        >
          <CloseIcon />
        </button>
      </header>
      <div
        data-lenis-prevent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6"
      >
        {children}
      </div>
    </section>
  );
}
