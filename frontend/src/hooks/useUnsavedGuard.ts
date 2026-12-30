import { useEffect } from 'react';

export const confirmDiscard = () =>
  window.confirm('You have unsaved changes. Discard them?');

/**
 * Asks before unsaved edits are lost to a reload, a closed tab, a link, or any
 * button marked `data-leaves-page`.
 *
 * Links are caught in the document's capture phase because React Router's own
 * blocker only works with a data router, which this app does not use. The
 * browser's back button is therefore not covered.
 */
export function useUnsavedGuard(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      const leaving = (event.target as Element | null)?.closest?.(
        'a[href]:not([target="_blank"]), [data-leaves-page]',
      );
      if (leaving && !confirmDiscard()) {
        event.preventDefault();
        event.stopPropagation();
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
