
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import "katex/dist/katex.min.css";

/**
 * Normalize common mathematical formatting patterns
 * before passing text to ReactMarkdown.
 *
 * Only convert explicit LaTeX delimiters and fenced
 * math blocks. Avoid guessing whether ordinary
 * parentheses contain mathematics.
 */
function normalizeMath(content) {
  if (!content) return "";

  let text = content.replace(/\r\n/g, "\n");

  // Convert fenced math blocks to display math.
  text = text.replace(
    /```(?:math|latex)\s*\n([\s\S]*?)\n```/gi,
    (_, expression) => `\n\n$$\n${expression.trim()}\n$$\n\n`
  );

  // Convert \( ... \) to $ ... $.
  text = text.replace(
    /\\\(([\s\S]*?)\\\)/g,
    (_, expression) => `$${expression}$`
  );

  // Convert \[ ... \] to $$ ... $$.
  text = text.replace(
    /\\\[([\s\S]*?)\\\]/g,
    (_, expression) => `\n\n$$\n${expression.trim()}\n$$\n\n`
  );

  return text;
}

export default function MessageRenderer({ content = "" }) {
  const formattedContent = useMemo(
    () => normalizeMath(content),
    [content]
  );

  return (
    <div className="min-w-0 break-words text-sm leading-7 text-zinc-800">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-3 mt-5 text-xl font-bold">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 text-lg font-semibold">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-3 font-semibold">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="mb-3 last:mb-0">
              {children}
            </p>
          ),

          ul: ({ children }) => (
            <ul className="mb-3 list-disc space-y-1 pl-6">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="mb-3 list-decimal space-y-1 pl-6">
              {children}
            </ol>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-indigo-300 pl-4 italic text-zinc-600">
              {children}
            </blockquote>
          ),

        
pre: ({ children }) => (
  <pre className="my-3 overflow-x-auto rounded-lg bg-zinc-100 p-4 font-mono text-sm leading-6 text-zinc-800 [&>code]:!bg-transparent [&>code]:!p-0 [&>code]:!text-inherit">
    {children}
  </pre>
),

code: ({ children, className, ...props }) => (
  <code
    className={
      className ||
      "rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-xs text-zinc-800"
    }
    {...props}
  >
    {children}
  </code>
),

          table: ({ children }) => (
            <div className="my-4 overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),

          th: ({ children }) => (
            <th className="border border-zinc-200 bg-zinc-50 px-3 py-2 font-semibold">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="border border-zinc-200 px-3 py-2">
              {children}
            </td>
          ),

          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 underline"
            >
              {children}
            </a>
          ),
        }}
      >
        {formattedContent}
      </ReactMarkdown>
    </div>
  );
}
