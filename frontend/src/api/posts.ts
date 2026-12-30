import { request } from './client';
import { resource } from './cms';

export interface Post {
  id: number;
  slug: string;
  title: string;
  summary: string;
  /** Markdown. */
  body: string;
  coverImage: string | null;
  tags: string[];
  /** ISO date, YYYY-MM-DD. */
  date: string;
  status: 'draft' | 'published';
}

export type PostSummary = Omit<Post, 'body'>;

const { list, create, update, remove } = resource<Post>('/api/posts');

export const posts = {
  published: () => request<PostSummary[]>('/api/posts'),
  bySlug: (slug: string) =>
    request<Post>(`/api/posts/${encodeURIComponent(slug)}`),
  admin: { list, create, update, remove },
};

export function formatPostDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
