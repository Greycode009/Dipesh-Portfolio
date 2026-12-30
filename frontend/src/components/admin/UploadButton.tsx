import { useEffect, useRef, useState } from 'react';
import { ACCEPTED_IMAGES, uploadImage } from '@/api/images';
import { describeError } from './ui';

interface UploadButtonProps {
  label?: string;
  /** Names the picture for screen readers, e.g. "Upload cover picture". */
  describedAs?: string;
  onUploaded: (url: string, file: File) => void;
}

/** Picks a picture from this device and stores it in the database. */
export default function UploadButton({
  label = 'Upload',
  describedAs,
  onUploaded,
}: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  // The form may have been edited while the upload ran, so call the newest
  // handler; and if it was closed, call nothing.
  const latest = useRef<UploadButtonProps['onUploaded'] | null>(onUploaded);
  useEffect(() => {
    latest.current = onUploaded;
    return () => {
      latest.current = null;
    };
  }, [onUploaded]);

  const upload = async (file: File) => {
    setIsUploading(true);
    setError('');
    try {
      const url = await uploadImage(file);
      latest.current?.(url, file);
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGES}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared so choosing the same file again still counts as a change.
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
      <button
        type="button"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
        aria-label={isUploading ? undefined : describedAs}
        className="nb-btn-sm shrink-0"
      >
        {isUploading ? 'Uploading...' : label}
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
