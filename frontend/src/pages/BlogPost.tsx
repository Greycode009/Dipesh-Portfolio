import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '@/api/client';
import { formatPostDate, posts, type Post } from '@/api/posts';
import PostBody from '@/components/blog/PostBody';
import ShareLinks from '@/components/blog/ShareLinks';
import NotFound from './NotFound';

/** The post the server put in the page (see api/post.js), if it is this one. */
function embeddedPost(slug: string): Post | null {
  const post = (window as unknown as { __POST__?: Post }).__POST__;
  return post?.slug === slug ? post : null;
}

export default function BlogPost() {
  const { slug = '' } = useParams();
  // Keyed, so moving between posts never shows one under the other's address.
  return <PostView key={slug} slug={slug} />;
}

function PostView({ slug }: { slug: string }) {
  const [post, setPost] = useState(() => embeddedPost(slug));
  const [problem, setProblem] = useState<'missing' | 'offline' | null>(null);

  useEffect(() => {
    let cancelled = false;
    posts
      .bySlug(slug)
      .then((fresh) => !cancelled && setPost(fresh))
      .catch((cause) => {
        if (cancelled) return;
        const missing = cause instanceof ApiError && cause.status === 404;
        if (missing) setPost(null);
        setProblem(missing ? 'missing' : 'offline');
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (post) document.title = `${post.title} | Dipesh Malla`;
  }, [post]);

  if (!post && problem === 'missing') return <NotFound />;

  if (!post) {
    return (
      <p
        className="mx-auto max-w-3xl px-5 py-20 text-muted sm:px-8"
        role={problem ? 'alert' : 'status'}
      >
        {problem
          ? 'This post could not be loaded. Try again in a minute.'
          : 'Loading the post...'}
      </p>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 md:py-20">
      <Link
        to="/blog"
        className="font-medium underline decoration-primary decoration-2 underline-offset-4"
      >
        All posts
      </Link>
      <h1 className="mt-6 break-words font-display text-4xl leading-tight md:text-5xl">
        {post.title}
      </h1>
      <p className="mt-4 text-muted">
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        {post.tags.length > 0 && `, ${post.tags.join(', ')}`}
      </p>
      {post.coverImage && (
        <img src={post.coverImage} alt="" className="mt-8 w-full rounded-lg" />
      )}
      <div className="mt-10">
        <PostBody markdown={post.body} />
      </div>
      <footer className="mt-14 border-t border-border pt-6">
        <h2 className="mb-3 font-semibold">Share this post</h2>
        <ShareLinks title={post.title} slug={post.slug} />
      </footer>
    </article>
  );
}
