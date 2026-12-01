
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import "katex/dist/katex.min.css";

// Repair common double-escaping in generated notes.
// Apply only to preview text, not to saved content.
function prepareContent(content) {
  if (typeof content !== "string") return "";

  let text = content;

  // Convert literal \n into real line breaks only when
  // the text appears to be double-escaped.
  if (text.includes("\\\\mathbf") || text.includes("\\\\begin")) {
    text = text.replace(/\\\\([a-zA-Z]+)/g, "\\$1");
    text = text.replace(/\\n/g, "\n");
  }

  return text;
}

export default function MarkdownRenderer({ content = "" }) {
  return (
    <div className="min-w-0 text-sm leading-7 text-zinc-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="my-4 text-xl font-bold text-zinc-900">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="my-3 text-lg font-semibold text-zinc-900">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="my-3 text-base font-semibold text-zinc-900">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="my-3">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1 pl-6">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-1 pl-6">
              {children}
            </ol>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-indigo-200 pl-4 italic">
              {children}
            </blockquote>
          ),
        }}
      >
        {prepareContent(content)}
      </ReactMarkdown>
    </div>
  );
}
