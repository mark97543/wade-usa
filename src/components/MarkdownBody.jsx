/**
 * Safe Markdown renderer shared across Ride descriptions and Forum posts/replies.
 * Wraps `react-markdown` (which ignores raw HTML/scripts by default to prevent XSS)
 * and opens links cleanly in a new tab.
 *
 * @param {{ children: string, className?: string }} props
 */
import ReactMarkdown from 'react-markdown'

const MARKDOWN_COMPONENTS = {
  a: ({ node: _node, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
}

export default function MarkdownBody({ children, className = '' }) {
  if (!children) return null
  return (
    <div className={`markdown-body${className ? ` ${className}` : ''}`}>
      <ReactMarkdown components={MARKDOWN_COMPONENTS}>{children}</ReactMarkdown>
    </div>
  )
}
