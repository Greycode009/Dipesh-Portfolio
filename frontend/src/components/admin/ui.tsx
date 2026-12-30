import type { ReactNode } from 'react';
import { ApiError } from '@/api/client';

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Validation messages from the API, keyed by the field they belong to. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return {};
  return Object.fromEntries(
    error.details.map((detail: { path: string; message: string }) => [
      // "technologies.0" is a complaint about the technologies input.
      String(detail.path).split('.')[0],
      detail.message,
    ]),
  );
}

export function PageHeader({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-3xl uppercase tracking-tight">
          {title}
        </h1>
        {children && <p className="mt-2 text-muted">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/** A result the person needs to hear about; announced to screen readers. */
export function Notice({
  tone,
  children,
}: {
  tone: 'success' | 'error';
  children: ReactNode;
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`break-words rounded-[6px] border-2 p-3 text-sm font-medium ${
        tone === 'error'
          ? 'border-danger bg-danger/10 text-danger'
          : 'border-primary bg-primary/10'
      }`}
    >
      {children}
    </p>
  );
}

export function Badge({
  children,
  strong = false,
}: {
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <span
      className={`inline-block rounded-full border-2 border-border px-2 font-mono text-[0.7rem] font-bold ${
        strong ? 'bg-primary text-on-primary' : 'bg-background'
      }`}
    >
      {children}
    </span>
  );
}

/** Submit row that stays in reach at the bottom of a long form. */
export function SaveBar({
  isSaving,
  isDirty,
  submitLabel,
  onCancel,
}: {
  isSaving: boolean;
  isDirty: boolean;
  submitLabel: string;
  onCancel?: () => void;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap items-center gap-3 rounded-b-[4px] border-t-2 border-border bg-surface px-5 py-3">
      <button
        type="submit"
        disabled={isSaving || !isDirty}
        className="nb-btn-sm bg-primary px-5 text-on-primary hover:bg-secondary"
      >
        {isSaving ? 'Saving...' : submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className="nb-btn-sm">
          Cancel
        </button>
      )}
      {isDirty && !isSaving && (
        <span className="text-sm text-muted">Unsaved changes</span>
      )}
    </div>
  );
}
