import {
  Suspense,
  lazy,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from 'react';
import UploadButton from './UploadButton';

const PostBody = lazy(() => import('@/components/blog/PostBody'));

/** A tall text box that can show how the Markdown will look. */
export default function MarkdownField({
  value,
  onValueChange,
  ...textarea
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value'> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isPreview, setIsPreview] = useState(false);

  /** Puts the picture where the cursor is, on a line of its own. */
  const insertPicture = (url: string, file: File) => {
    const at = textareaRef.current?.selectionEnd ?? value.length;
    const before = value.slice(0, at).trimEnd();
    const after = value.slice(at).trimStart();
    // The file's name is a starting point for the description.
    const alt = file.name
      .replace(/\.\w+$/, '')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
      .trim();
    onValueChange(
      [before, `![${alt}](${url})`, after].filter(Boolean).join('\n\n'),
    );
  };

  return (
    <>
      <div className="mb-2 flex flex-wrap gap-2">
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
        <UploadButton label="Add picture" onUploaded={insertPicture} />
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
          ref={textareaRef}
          onChange={(event) => onValueChange(event.target.value)}
          value={value}
          rows={18}
          className="nb-input resize-y font-mono text-sm"
        />
      )}
    </>
  );
}
