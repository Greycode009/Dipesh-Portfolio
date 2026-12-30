import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './post-body.css';

/** Markdown to HTML. Raw HTML in a post is never run. */
export default function PostBody({ markdown }: { markdown: string }) {
  return (
    <div className="post-body">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // The page already has its h1: the post's title.
          h1: ({ node: _node, ...props }) => <h2 {...props} />,
          a: ({ node: _node, href = '', ...props }) =>
            /^https?:/.test(href) ? (
              <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
            ) : (
              <a href={href} {...props} />
            ),
          img: ({ node: _node, ...props }) => <img loading="lazy" {...props} />,
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
