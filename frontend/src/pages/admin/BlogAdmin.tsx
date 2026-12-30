import { posts, type Post } from '@/api/posts';
import ResourceManager from '@/components/admin/ResourceManager';
import { slugify, type FieldSpec } from '@/components/admin/fields';
import { Badge } from '@/components/admin/ui';
import ShareLinks, { CopyButton, postUrl } from '@/components/blog/ShareLinks';

const fields: readonly FieldSpec<Post>[] = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  {
    name: 'slug',
    label: 'Address',
    type: 'text',
    required: true,
    derive: (draft) => slugify(draft.title ?? ''),
    help: 'The end of the link: /blog/your-address. Changing it later breaks links you have already shared.',
  },
  {
    name: 'summary',
    label: 'Summary',
    type: 'textarea',
    required: true,
    help: 'One or two sentences, up to 300 characters. Shown in the list and when the link is shared.',
  },
  {
    name: 'body',
    label: 'Post',
    type: 'markdown',
    required: true,
    help: 'Markdown: ## heading, **bold**, [link](https://...), ![picture](https://...), ``` for code.',
  },
  {
    name: 'coverImage',
    label: 'Cover picture',
    type: 'image',
    placeholder: 'https://...',
    help: 'Upload one or paste a link. Also the picture people see when the post is shared.',
  },
  { name: 'tags', label: 'Tags', type: 'tags', help: 'Comma separated.' },
  { name: 'date', label: 'Date', type: 'date', required: true, column: true },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'draft', label: 'Draft, hidden from the site' },
      { value: 'published', label: 'Published' },
    ],
  },
];

const emptyDraft: Partial<Post> = {
  title: '',
  slug: '',
  summary: '',
  body: '',
  coverImage: '',
  tags: [],
  date: new Date().toISOString().slice(0, 10),
  status: 'draft',
};

/** The post as Markdown for other blogging sites, crediting this one. */
const toMarkdown = (post: Post) =>
  [
    `# ${post.title}`,
    post.coverImage && `![](${post.coverImage})`,
    post.body,
    `*Originally published at [${window.location.host}](${postUrl(post.slug)}).*`,
  ]
    .filter(Boolean)
    .join('\n\n')
    // Uploaded pictures need the full address once they leave this site.
    .replace(/\]\(\/images\//g, `](${window.location.origin}/images/`);

export default function BlogAdmin() {
  return (
    <ResourceManager
      title="Blog"
      noun="post"
      description="Drafts stay hidden until you publish them. Newest first."
      api={posts.admin}
      fields={fields}
      emptyDraft={emptyDraft}
      label={(post) => post.title}
      badges={(post) => post.status === 'draft' && <Badge strong>Draft</Badge>}
      quickAction={(post) =>
        post.status === 'draft'
          ? {
              label: 'Publish',
              patch: { status: 'published' as const },
              done: `"${post.title}" is now on the site.`,
            }
          : {
              label: 'Unpublish',
              patch: { status: 'draft' as const },
              done: `"${post.title}" is hidden from the site.`,
            }
      }
      extra={(post) =>
        post.status === 'published' && (
          <details>
            <summary className="cursor-pointer text-sm font-medium">
              View or share
            </summary>
            <div className="mt-3 space-y-3">
              <ShareLinks title={post.title} slug={post.slug} />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/blog/${post.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="nb-btn-sm"
                >
                  View post
                </a>
                <CopyButton
                  label="Copy for Dev.to, Medium or Hashnode"
                  text={() => toMarkdown(post)}
                />
              </div>
            </div>
          </details>
        )
      }
    />
  );
}
