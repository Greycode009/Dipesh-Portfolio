import { useState } from 'react';

const targets = [
  {
    name: 'LinkedIn',
    href: (url: string) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
  },
  {
    name: 'X',
    href: (url: string, title: string) =>
      `https://x.com/intent/post?text=${title}&url=${url}`,
  },
  {
    name: 'Facebook',
    href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${url}`,
  },
  {
    name: 'WhatsApp',
    href: (url: string, title: string) => `https://wa.me/?text=${title}%20${url}`,
  },
  {
    name: 'Reddit',
    href: (url: string, title: string) =>
      `https://www.reddit.com/submit?url=${url}&title=${title}`,
  },
];

export const postUrl = (slug: string) =>
  `${window.location.origin}/blog/${slug}`;

/** A copy button that says whether it worked. */
export function CopyButton({
  label,
  text,
}: {
  label: string;
  text: () => string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setState('copied');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2500);
  };

  return (
    <button type="button" onClick={() => void copy()} className="nb-btn-sm">
      <span role="status">
        {{ idle: label, copied: 'Copied', failed: 'Could not copy' }[state]}
      </span>
    </button>
  );
}

/** Plain links to each site's own share page: no scripts, no tracking. */
export default function ShareLinks({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const url = encodeURIComponent(postUrl(slug));

  return (
    <div className="flex flex-wrap gap-2">
      {targets.map((target) => (
        <a
          key={target.name}
          href={target.href(url, encodeURIComponent(title))}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${target.name}`}
          className="nb-btn-sm"
        >
          {target.name}
        </a>
      ))}
      <CopyButton label="Copy link" text={() => postUrl(slug)} />
    </div>
  );
}
