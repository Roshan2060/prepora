import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";

export default function SourceCitation({ source }) {
  const [expanded, setExpanded] = useState(false);
  const start = source.page_start;
  const end = source.page_end;
  const pageLabel = start == null ? "Page unknown" : end != null && end !== start ? `Pages ${start}–${end}` : `Page ${start}`;
  const title = (source.document_title || "Untitled document").replace(/\+/g, " ");

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <button type="button" onClick={() => setExpanded((previous) => !previous)} aria-expanded={expanded} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-zinc-50">
        <div className="flex min-w-0 items-center gap-2"><BookOpen size={16} className="shrink-0 text-indigo-600" /><div className="min-w-0"><p className="truncate text-xs font-semibold text-zinc-800">Source {source.rank} · {title}</p><p className="text-xs text-zinc-500">{pageLabel}</p></div></div>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {expanded && <div className="border-t border-zinc-200 bg-zinc-50 p-4"><p className="mb-3 text-xs font-semibold text-zinc-600">Retrieved textbook passage</p>{source.content ? <div className="max-h-72 overflow-y-auto rounded-lg bg-white p-3"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-700">{source.content}</p></div> : <p className="text-sm text-zinc-500">Passage unavailable. Check the API response for the source content field.</p>}</div>}
    </div>
  );
}
