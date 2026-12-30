import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chat } from '@/api/chat';
import { cms } from '@/api/cms';
import { inbox } from '@/api/contact';
import { Notice, PageHeader, describeError } from '@/components/admin/ui';

async function loadOverview() {
  const [projects, skills, timeline, expertise, guestbook, chatRoom, mail] =
    await Promise.all([
      cms.projects.list(true),
      cms.skills.list(true),
      cms.timeline.list(true),
      cms.expertise.list(true),
      cms.guestbook.list(true),
      chat.history(),
      inbox.list(),
    ]);

  return {
    drafts: projects.filter((project) => project.status === 'draft'),
    unread: mail.filter((message) => !message.read).length,
    pending: guestbook.filter((entry) => !entry.approved),
    tiles: [
      { label: 'Projects', value: projects.length, to: '/admin/projects' },
      { label: 'Mail', value: mail.length, to: '/admin/mail' },
      { label: 'Skills', value: skills.length, to: '/admin/skills' },
      { label: 'Timeline', value: timeline.length, to: '/admin/timeline' },
      { label: 'Expertise', value: expertise.length, to: '/admin/expertise' },
      { label: 'Guestbook', value: guestbook.length, to: '/admin/guestbook' },
      {
        label: 'Recent chat messages',
        value: chatRoom.messages.length,
        to: '/admin/chat',
      },
    ],
  };
}

export default function Dashboard() {
  const [overview, setOverview] = useState<Awaited<
    ReturnType<typeof loadOverview>
  > | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadOverview()
      .then(setOverview)
      .catch((cause) => setError(describeError(cause)));
  }, []);

  return (
    <section>
      <PageHeader title="Overview">
        Saved changes are live straight away. Reload the site to see them.
      </PageHeader>

      {error && <Notice tone="error">{error}</Notice>}
      {!overview && !error && <p className="text-muted">Loading...</p>}

      {overview && (
        <>
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {overview.tiles.map((tile) => (
              <Link
                key={tile.label}
                to={tile.to}
                className="rounded-lg border border-border bg-surface p-4 transition-colors hover:bg-primary/10"
              >
                <p className="font-display text-3xl">{tile.value}</p>
                <p className="mt-1 text-sm text-muted">{tile.label}</p>
              </Link>
            ))}
          </div>

          <h2 className="mb-3 text-lg font-semibold">Waiting for you</h2>
          {overview.unread + overview.pending.length + overview.drafts.length === 0 ? (
            <p className="text-muted">
              Nothing. No new mail, no unpublished projects and no messages to
              review.
            </p>
          ) : (
            <ul className="divide-y-2 divide-border rounded-lg border border-border bg-surface">
              {overview.unread > 0 && (
                <li className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span>
                    {overview.unread} unread{' '}
                    {overview.unread === 1 ? 'message' : 'messages'} in your mail
                  </span>
                  <Link to="/admin/mail" className="nb-btn-sm">
                    Open mail
                  </Link>
                </li>
              )}
              {overview.pending.length > 0 && (
                <li className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span>
                    {overview.pending.length} guestbook{' '}
                    {overview.pending.length === 1 ? 'message' : 'messages'} to
                    review
                  </span>
                  <Link to="/admin/guestbook" className="nb-btn-sm">
                    Review
                  </Link>
                </li>
              )}
              {overview.drafts.length > 0 && (
                <li className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="min-w-0 break-words">
                    Unpublished:{' '}
                    {overview.drafts.map((draft) => draft.title).join(', ')}
                  </span>
                  <Link to="/admin/projects" className="nb-btn-sm">
                    Open projects
                  </Link>
                </li>
              )}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
