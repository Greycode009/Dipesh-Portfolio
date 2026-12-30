import { useState } from 'react';
import { github } from '@/api/cms';
import { Notice, describeError } from './ui';
import type { Project } from '@/types/content';

interface GitHubImportProps {
  /** Opens the project form prefilled with the fetched repository. */
  onDraft: (draft: Partial<Project>) => void;
}

export default function GitHubImport({ onDraft }: GitHubImportProps) {
  const [repo, setRepo] = useState('');
  const [status, setStatus] = useState<'idle' | 'fetching' | 'syncing'>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchRepo = async () => {
    setStatus('fetching');
    setError('');
    setNotice('');
    try {
      const { draft, existingProjectId } = await github.preview(repo);
      if (existingProjectId) {
        setNotice(
          `That repository is already project #${existingProjectId}. The form below is prefilled from GitHub — creating it would add a duplicate.`,
        );
      }
      onDraft(draft);
      setRepo('');
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setStatus('idle');
    }
  };

  const syncStats = async () => {
    setStatus('syncing');
    setError('');
    setNotice('');
    try {
      const { results } = await github.syncStats();
      const failed = results.filter((result) => !result.ok);
      setNotice(
        failed.length === 0
          ? `Updated stars and last-commit dates for ${results.length} projects.`
          : `Updated ${results.length - failed.length} of ${results.length}. Failed: ${failed
              .map((result) => `${result.title} (${result.reason})`)
              .join(', ')}`,
      );
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setStatus('idle');
    }
  };

  return (
    <div className="rounded-[6px] border-2 border-border bg-surface p-5">
      <h2 className="mb-1 font-extrabold">Import from GitHub</h2>
      <p className="mb-4 text-sm text-muted">
        Paste a repository and the form fills itself in — title, description,
        topics, live demo, stars.
      </p>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={repo}
          onChange={(event) => setRepo(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && repo.trim()) void fetchRepo();
          }}
          placeholder="Greycode009/Anime-Watchlist"
          aria-label="GitHub repository"
          className="nb-input min-w-0 flex-1 basis-52"
        />
        <button
          type="button"
          onClick={() => void fetchRepo()}
          disabled={status !== 'idle' || !repo.trim()}
          className="nb-btn-sm bg-primary px-4 text-on-primary hover:bg-secondary"
        >
          {status === 'fetching' ? 'Fetching...' : 'Fetch'}
        </button>
        <button
          type="button"
          onClick={() => void syncStats()}
          disabled={status !== 'idle'}
          className="nb-btn-sm"
        >
          {status === 'syncing' ? 'Syncing...' : 'Refresh all stars'}
        </button>
      </div>

      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {notice && (
        <div className="mt-3">
          <Notice tone="success">{notice}</Notice>
        </div>
      )}
    </div>
  );
}
