import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPostDate, posts, type PostSummary } from '@/api/posts';
import { usePageAnimations } from '@/hooks/usePageAnimations';

export default function Blog() {
  const [items, setItems] = useState<PostSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    posts
      .published()
      .then((list) => !cancelled && setItems(list))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[80rem] px-5 py-12 sm:px-8 md:py-20">
      <h1 className="font-display text-5xl leading-none md:text-7xl">Blog</h1>

      <div className="mt-12">
        {failed ? (
          <p className="text-muted" role="alert">
            The posts could not be loaded. Try again in a minute.
          </p>
        ) : items === null ? (
          <p className="text-muted" role="status">
            Loading posts...
          </p>
        ) : items.length === 0 ? (
          <p className="text-muted">No posts yet.</p>
        ) : (
          <PostList items={items} />
        )}
      </div>
    </div>
  );
}

/** Mounted once the posts are here, so the scroll effects find them. */
function PostList({ items }: { items: PostSummary[] }) {
  const scope = usePageAnimations();

  return (
    <div ref={scope}>
      {items.map((post) => (
        <article
          key={post.id}
          className="grid gap-x-10 gap-y-3 border-t border-border py-8 md:grid-cols-12"
          data-reveal
        >
          <p className="text-muted md:col-span-3">
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          </p>
          <div
            className={`min-w-0 ${post.coverImage ? 'md:col-span-6' : 'md:col-span-9'}`}
          >
            <h2 className="break-words text-2xl font-semibold leading-tight">
              <Link
                to={`/blog/${post.slug}`}
                className="decoration-primary decoration-2 underline-offset-4 hover:underline"
              >
                {post.title}
              </Link>
            </h2>
            <p className="mt-2 max-w-prose text-muted">{post.summary}</p>
            {post.tags.length > 0 && (
              <p className="mt-3 text-sm">{post.tags.join(', ')}</p>
            )}
          </div>
          {post.coverImage && (
            <img
              src={post.coverImage}
              alt=""
              loading="lazy"
              className="aspect-[16/9] w-full rounded-lg object-cover md:col-span-3"
            />
          )}
        </article>
      ))}
    </div>
  );
}
