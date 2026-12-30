/**
 * Serves /blog/:slug.
 *
 * LinkedIn, X, Facebook and the rest read a link's title and picture from the
 * HTML and never run the page's JavaScript, so a shared post needs its own
 * tags in the response. This fills them into the shell that prerender.mjs
 * writes, which makes a post shareable the moment it is published, without a
 * deploy.
 */
const SITE_URL = (
  process.env.SITE_URL ?? 'https://dipeshmalla.vercel.app'
).replace(/\/$/, '');

/** Crawlers give up quickly; the page can still load the post by itself. */
const API_TIMEOUT_MS = 8000;

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

function renderPost(shell, post) {
  const summary = escapeHtml(post.summary);
  const url = escapeHtml(`${SITE_URL}/blog/${post.slug}`);
  // An uploaded cover is a path here, and crawlers need the full address.
  const image =
    post.coverImage && escapeHtml(new URL(post.coverImage, SITE_URL).href);

  const head = [
    `<title>${escapeHtml(`${post.title} | Dipesh Malla`)}</title>`,
    `<meta name="description" content="${summary}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escapeHtml(post.title)}" />`,
    `<meta property="og:description" content="${summary}" />`,
    `<meta property="article:published_time" content="${escapeHtml(post.date)}" />`,
    image && `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    `<script>window.__POST__=${escapeJson(post)}</script>`,
  ].filter(Boolean);

  return shell
    .replace(/<meta\s+name="description"[^>]*>/, '')
    .replace(/<title>.*?<\/title>/, () => head.join('\n    '));
}

async function fetchPost(slug) {
  const response = await fetch(
    `${process.env.VITE_API_URL}/api/posts/${encodeURIComponent(slug)}`,
    { signal: AbortSignal.timeout(API_TIMEOUT_MS) },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API answered ${response.status}`);
  return response.json();
}

async function fetchShell(request) {
  // Previews sit behind a Vercel login, so the visitor's cookie goes along.
  const isProduction = process.env.VERCEL_ENV === 'production';
  const host = isProduction
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL;
  const response = await fetch(`https://${host}/post-shell`, {
    headers: isProduction ? {} : { cookie: request.headers.cookie ?? '' },
  });
  if (!response.ok) throw new Error(`Shell answered ${response.status}`);
  return response.text();
}

export default async function handler(request, response) {
  const send = (status, html, cache = 'no-store') => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', cache);
    response.status(status).send(html);
  };

  const [shell, post] = await Promise.allSettled([
    fetchShell(request),
    fetchPost(String(request.query.slug ?? '')),
  ]);

  if (shell.status === 'rejected') {
    console.error(shell.reason);
    return send(503, 'This page is not available right now.');
  }
  if (post.status === 'rejected') {
    // The API is probably waking up. The page fetches the post itself.
    console.error(post.reason);
    return send(200, shell.value);
  }
  if (!post.value) return send(404, shell.value);

  return send(
    200,
    renderPost(shell.value, post.value),
    'public, max-age=0, s-maxage=60, stale-while-revalidate=86400',
  );
}
