import { useEffect, useState, type FormEvent } from 'react';
import { cms } from '@/api/cms';
import { isImageUrl } from '@/api/images';
import UploadButton from '@/components/admin/UploadButton';
import {
  Notice,
  PageHeader,
  SaveBar,
  describeError,
} from '@/components/admin/ui';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import type { Bio } from '@/types/content';

interface Picture {
  key: 'avatarUrl' | 'portraitUrl';
  title: string;
  where: string;
  /** The crop the site actually applies, so the preview does not flatter. */
  aspect: string;
  width: string;
}

const PICTURES: Picture[] = [
  {
    key: 'avatarUrl',
    title: 'Hero picture',
    where: 'The big portrait beside your name on the home page.',
    aspect: 'aspect-[4/5]',
    width: 'max-w-[15rem]',
  },
  {
    key: 'portraitUrl',
    title: 'Game panel picture',
    where: 'Shown when a visitor walks into the about house in the town.',
    aspect: 'aspect-square',
    width: 'max-w-[10rem]',
  },
];

type LoadState = 'loading' | 'ok' | 'broken';

/**
 * The pictures used to be two bare URL fields in the middle of the bio form,
 * which gave no hint of where either one appears and no way to tell a typo
 * from a working link. Here each is previewed at the crop the site uses.
 */
export default function PicturesAdmin() {
  const [bio, setBio] = useState<Bio | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loadState, setLoadState] = useState<Record<string, LoadState>>({});
  const [status, setStatus] = useState<'loading' | 'idle' | 'saving'>(
    'loading',
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isDirty =
    bio !== null &&
    PICTURES.some(
      (picture) => (urls[picture.key] ?? '') !== (bio[picture.key] ?? ''),
    );
  useUnsavedGuard(isDirty);

  useEffect(() => {
    cms.bio
      .get()
      .then((loaded) => {
        setBio(loaded);
        setUrls(
          Object.fromEntries(
            PICTURES.map((picture) => [picture.key, loaded[picture.key] ?? '']),
          ),
        );
        setStatus('idle');
      })
      .catch((cause) => {
        setError(describeError(cause));
        setStatus('idle');
      });
  }, []);

  if (status === 'loading') return <p className="text-muted">Loading...</p>;
  if (!bio) {
    return (
      <Notice tone="error">{error || 'Bio could not be loaded.'}</Notice>
    );
  }

  const anyInvalid = PICTURES.some(
    (picture) => !isImageUrl(urls[picture.key] ?? ''),
  );

  const setPicture = (key: Picture['key'], url: string) => {
    setUrls((prev) => ({ ...prev, [key]: url }));
    setLoadState((prev) => ({ ...prev, [key]: 'loading' }));
    setMessage('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (anyInvalid) return;

    setStatus('saving');
    setError('');
    setMessage('');
    try {
      const saved = await cms.bio.update(
        Object.fromEntries(
          PICTURES.map((picture) => [picture.key, urls[picture.key].trim()]),
        ),
      );
      setBio(saved);
      setUrls(
        Object.fromEntries(
          PICTURES.map((picture) => [picture.key, saved[picture.key] ?? '']),
        ),
      );
      setMessage('Saved. Reload the site to see it.');
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setStatus('idle');
    }
  };

  return (
    <section>
      <PageHeader title="Pictures">
          Upload a picture or paste a link to one, then save.
      </PageHeader>

      <form onSubmit={handleSubmit} className="nb-box space-y-4 bg-surface p-5">
        {PICTURES.map((picture) => {
          const url = urls[picture.key] ?? '';
          const usable = isImageUrl(url);
          const state = loadState[picture.key];

          return (
            <div
              key={picture.key}
              className="rounded-[6px] border-2 border-border p-5"
            >
              <h2 className="font-semibold">{picture.title}</h2>
              <p className="mt-1 text-sm text-muted">{picture.where}</p>

              <div className="mt-5 flex flex-col gap-5 sm:flex-row">
                <div className={'w-full shrink-0 ' + picture.width}>
                  {usable ? (
                    <img
                      // Remounts on change so onLoad/onError fire per URL.
                      key={url}
                      src={url}
                      alt={picture.title + ' preview'}
                      onLoad={() =>
                        setLoadState((prev) => ({
                          ...prev,
                          [picture.key]: 'ok',
                        }))
                      }
                      onError={() =>
                        setLoadState((prev) => ({
                          ...prev,
                          [picture.key]: 'broken',
                        }))
                      }
                      className={
                        picture.aspect +
                        ' w-full rounded-[6px] border border-border object-cover'
                      }
                    />
                  ) : (
                    <div
                      className={
                        picture.aspect +
                        ' flex w-full items-center justify-center rounded-[6px] border border-dashed border-border p-4 text-center text-xs text-muted'
                      }
                    >
                      No picture
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <label
                    htmlFor={picture.key}
                    className="mb-1.5 block text-sm font-bold"
                  >
                    Picture
                  </label>
                  <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
                  <input
                    id={picture.key}
                    type="text"
                    inputMode="url"
                    value={url}
                    placeholder="https://..."
                    onChange={(event) =>
                      setPicture(picture.key, event.target.value)
                    }
                    className="nb-input"
                  />
                  <UploadButton
                    describedAs={`Upload ${picture.title.toLowerCase()}`}
                    onUploaded={(uploaded) => setPicture(picture.key, uploaded)}
                  />
                  </div>

                  {url.trim() !== '' && !usable && (
                    <p className="mt-2 text-sm text-danger">
                      Upload a picture or paste a link starting with https://
                    </p>
                  )}
                  {usable && state === 'broken' && (
                    <p className="mt-2 text-sm text-danger">
                      Nothing loaded from that link. It may be wrong, private,
                      or blocked from being shown on another site.
                    </p>
                  )}
                  {usable && state === 'ok' && (
                    <p className="mt-2 text-sm text-primary">
                      Loads fine, and this is how it will be cropped.
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {error && (
          <Notice tone="error">{error}</Notice>
        )}
        {message && (
          <Notice tone="success">{message}</Notice>
        )}

        <SaveBar
          isSaving={status === 'saving'}
          isDirty={isDirty && !anyInvalid}
          submitLabel="Save pictures"
        />
      </form>
    </section>
  );
}
