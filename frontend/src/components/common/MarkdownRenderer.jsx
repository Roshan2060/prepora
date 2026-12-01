
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import "katex/dist/katex.min.css";

export default function MarkdownRenderer({ content = "" }) {
  return (
    <div className="prose prose-sm max-w-none break-words text-zinc-800">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {String(content ?? "")}
      </ReactMarkdown>
    </div>
  );
}
