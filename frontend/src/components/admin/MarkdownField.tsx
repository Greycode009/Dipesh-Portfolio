import { Suspense, lazy, useState, type TextareaHTMLAttributes } from 'react';

const PostBody = lazy(() => import('@/components/blog/PostBody'));

/** A tall text box that can show how the Markdown will look. */
export default function MarkdownField({
  value,
  ...textarea
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const [isPreview, setIsPreview] = useState(false);

  return (
    <>
      <div className="mb-2 flex gap-2">
        {(['Write', 'Preview'] as const).map((mode) => {
          const isActive = (mode === 'Preview') === isPreview;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={isActive}
              onClick={() => setIsPreview(mode === 'Preview')}
              className={`nb-btn-sm ${isActive ? 'bg-primary text-on-primary hover:bg-secondary' : ''}`}
            >
              {mode}
            </button>
          );
        })}
      </div>
      {isPreview ? (
        <div className="nb-box min-h-40 p-5">
          <Suspense fallback={<p className="text-muted">Loading...</p>}>
            <PostBody markdown={value || 'Nothing written yet.'} />
          </Suspense>
        </div>
      ) : (
        <textarea
          {...textarea}
          value={value}
          rows={18}
          className="nb-input resize-y font-mono text-sm"
        />
      )}
    </>
  );
}
