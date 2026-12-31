import { useEffect } from 'react';
import { askConfirm } from '@/components/admin/ConfirmDialog';

export const confirmDiscard = () =>
  askConfirm({
    title: 'Discard your changes?',
    detail: 'What you typed has not been saved.',
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
  });

/**
 * Asks before unsaved edits are lost to a reload, a closed tab, a link, or any
 * button marked `data-leaves-page`.
 *
 * Links are caught in the document's capture phase because React Router's own
 * blocker only works with a data router, which this app does not use. The
 * browser's back button is therefore not covered. Browsers only allow their own
 * popup for a reload or a closed tab.
 */
export function useUnsavedGuard(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    /** Set while repeating a click the person has confirmed. */
    let confirmed = false;

    const onClick = async (event: MouseEvent) => {
      if (confirmed || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      const leaving = (event.target as Element | null)?.closest?.<HTMLElement>(
        'a[href]:not([target="_blank"]), [data-leaves-page]',
      );
      if (!leaving) return;

      // The answer comes later, so hold this click and repeat it on a yes.
      event.preventDefault();
      event.stopPropagation();
      if (await confirmDiscard()) {
        confirmed = true;
        leaving.click();
        confirmed = false;
      }
    };

    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [isDirty]);
}
