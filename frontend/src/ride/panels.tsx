import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { sendContactMessage } from '@/api/contact';
import type { FunProject } from '@/api/fun';
import { formatPostDate, posts, type PostSummary } from '@/api/posts';
import ProjectLinks from '@/components/ProjectLinks';
import { useContent } from '@/hooks/useContent';
import { MAX_BODY, usePublicChat } from '@/hooks/usePublicChat';
import type { Project, SkillCategory } from '@/types/content';
import Sheet from './Sheet';
import type { Stop } from './stops';

function ProjectPanel({ project }: { project: Project }) {
  return (
    <>
      {project.image && (
        <img
          src={project.image}
          alt={`${project.title} screenshot`}
          className="mb-5 w-full rounded-lg border border-border"
        />
      )}
      <p className="text-muted">{project.description}</p>
      <p className="mt-4">{project.technologies.join(', ')}</p>
      <ProjectLinks project={project} className="mt-5" />
    </>
  );
}

function AboutPanel() {
  const { bio, timeline } = useContent();
  return (
    <>
      <div className="mb-5 flex items-center gap-4">
        <img
          src={bio.avatarUrl}
          alt=""
          className="h-16 w-16 rounded-lg object-cover object-top"
        />
        <p>
          <span className="block font-medium">{bio.name}</span>
          <span className="text-muted">{bio.location}</span>
        </p>
      </div>
      <div className="space-y-4">
        {bio.story.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <h3 className="mb-3 mt-8 text-lg">How I got here</h3>
      <ol className="divide-y divide-border border-y border-border">
        {timeline.map((entry) => (
          <li key={entry.id} className="grid grid-cols-[4rem_1fr] gap-3 py-3">
            <span className="tabular-nums text-muted">{entry.year}</span>
            <span>
              <span className="block font-medium">{entry.title}</span>
              <span className="text-muted">{entry.description}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

const SHELVES: Record<SkillCategory, string> = {
  frontend: 'Front end',
  backend: 'Back end',
  database: 'Databases',
  development: 'Tools',
  authentication: 'Sign-in and security',
};

function SkillsPanel() {
  const { skills } = useContent();
  return (
    <div className="space-y-7">
      {(Object.keys(SHELVES) as SkillCategory[]).map((category) => {
        const shelf = skills.filter((skill) => skill.category === category);
        if (!shelf.length) return null;
        return (
          <div key={category}>
            <h3 className="mb-2 text-lg">{SHELVES[category]}</h3>
            <ul className="divide-y divide-border border-y border-border">
              {shelf.map((skill) => (
                <li key={skill.id} className="py-3">
                  <span className="block font-medium">{skill.name}</span>
                  <span className="text-muted">{skill.description}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function BlogPanel() {
  const [items, setItems] = useState<PostSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    posts
      .published()
      .then((result) => !cancelled && setItems(result))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return <p className="text-muted">The posts could not be loaded. Try again in a minute.</p>;
  if (!items) return <p className="text-muted">Loading posts…</p>;
  if (!items.length) {
    return <p className="text-muted">Nothing in print yet. The first post will be on this rack.</p>;
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {items.map((post) => (
        <li key={post.id} className="py-4">
          <Link to={`/blog/${post.slug}`} className="link break-words text-lg">
            {post.title}
          </Link>
          <p className="mt-1 text-muted">{formatPostDate(post.date)}</p>
          <p className="mt-2 break-words">{post.summary}</p>
        </li>
      ))}
    </ul>
  );
}

/** null while loading. */
export type FunProjects = FunProject[] | 'failed' | null;

function MelaPanel({ items }: { items: FunProjects }) {
  if (items === 'failed') return <p className="text-muted">The stalls could not be loaded. Try again in a minute.</p>;
  if (!items) return <p className="text-muted">Loading the stalls…</p>;
  if (!items.length) {
    return <p className="text-muted">The stalls are still being set up. Come back soon.</p>;
  }
  return (
    <>
      <p className="mb-5 text-muted">
        Things I made just for fun. They are nowhere else on this site.
      </p>
      <ul className="divide-y divide-border border-t border-border">
        {items.map((item) => (
          <li key={item.id} className="py-5">
            {item.image && (
              <img
                src={item.image}
                alt=""
                loading="lazy"
                className="mb-4 w-full rounded-lg border border-border"
              />
            )}
            <h3 className="break-words text-lg">{item.title}</h3>
            <p className="mt-1 break-words text-muted">{item.description}</p>
            {(item.playUrl || item.sourceUrl) && (
              <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                {item.playUrl && (
                  <a
                    href={item.playUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Try ${item.title}`}
                    className="nb-btn-primary"
                  >
                    Try it
                  </a>
                )}
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${item.title}, source code`}
                    className="link"
                  >
                    Source code
                  </a>
                )}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The same conversation as the chat bubble on the rest of the site. */
function ChatPanel() {
  const { messages, ownIds, draft, setDraft, send, status, statusLabel, error } =
    usePublicChat(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  return (
    <div className="flex h-full flex-col">
      <p className="mb-4 text-muted">
        Anyone passing can leave a note. No name needed. {statusLabel}
      </p>
      <div
        ref={listRef}
        aria-live="polite"
        data-lenis-prevent
        className="min-h-32 flex-1 space-y-2 overflow-y-auto border-y border-border py-3"
      >
        {messages.length === 0 && (
          <p className="text-muted">
            {status === 'offline'
              ? 'The board cannot be reached right now.'
              : 'No notes yet. Leave the first one.'}
          </p>
        )}
        {messages.map((message) => (
          <p
            key={message.id}
            className={`w-fit max-w-[85%] break-words rounded-lg px-3 py-2 ${
              ownIds.has(message.id)
                ? 'ml-auto bg-primary text-on-primary'
                : 'bg-background'
            }`}
          >
            {message.body}
          </p>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, MAX_BODY))}
          placeholder="Write a note"
          aria-label="Your note"
          disabled={status === 'offline'}
          className="nb-input min-w-0"
        />
        <button
          type="submit"
          disabled={!draft.trim() || status === 'offline'}
          className="nb-btn-primary shrink-0"
        >
          Pin it
        </button>
      </form>
    </div>
  );
}

const FIELDS = [
  { name: 'name', label: 'Your name', type: 'text' },
  { name: 'email', label: 'Your email', type: 'email' },
  { name: 'subject', label: 'Subject', type: 'text' },
] as const;

function ContactPanel() {
  const { bio } = useContent();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!formRef.current) return;
    setStatus('sending');
    setError('');
    try {
      await sendContactMessage(formRef.current);
      setStatus('sent');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send. Try again later.');
      setStatus('idle');
    }
  };

  if (status === 'sent') {
    return (
      <p role="status" className="text-lg">
        Posted. {bio.name.split(' ')[0]} will read it and get back to you within a day.
      </p>
    );
  }
  return (
    <>
      <p className="mb-5 text-muted">
        Or write to{' '}
        <a href={`mailto:${bio.email}`} className="link break-all">
          {bio.email}
        </a>
      </p>
      <form ref={formRef} onSubmit={submit} className="space-y-4">
        {FIELDS.map((field) => (
          <label key={field.name} className="block font-medium">
            {field.label}
            <input name={field.name} type={field.type} required className="nb-input mt-1.5 font-normal" />
          </label>
        ))}
        <label className="block font-medium">
          Message
          <textarea name="message" rows={4} required className="nb-input mt-1.5 resize-y font-normal" />
        </label>
        <input
          type="hidden"
          name="to_email"
          value={import.meta.env.VITE_CONTACT_TO_EMAIL ?? bio.email}
        />
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={status === 'sending'} className="nb-btn-primary">
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </button>
      </form>
    </>
  );
}

export default function StopPanel({
  stop,
  fun,
  onClose,
}: {
  stop: Stop;
  fun: FunProjects;
  onClose: () => void;
}) {
  return (
    <Sheet title={stop.label} onClose={onClose}>
      {stop.project && <ProjectPanel project={stop.project} />}
      {stop.kind === 'about' && <AboutPanel />}
      {stop.kind === 'skills' && <SkillsPanel />}
      {stop.kind === 'blog' && <BlogPanel />}
      {stop.kind === 'mela' && <MelaPanel items={fun} />}
      {stop.kind === 'chat' && <ChatPanel />}
      {stop.kind === 'contact' && <ContactPanel />}
    </Sheet>
  );
}
