
import { FileText, Trash2 } from "lucide-react";

export default function NoteList({
  notes,
  selectedId,
  onSelect,
  onDelete,
  disabled = false,
}) {
  if (notes.length === 0) {
    return (
      <p className="px-3 py-8 text-center text-sm text-zinc-500">
        No notes yet. Create your first note.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {notes.map((note) => (
        <div
          key={note.id}
          className={`group flex items-center gap-2 rounded-lg ${
            selectedId === note.id
              ? "bg-indigo-50"
              : "hover:bg-zinc-50"
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect(note.id)}
            disabled={disabled}
            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left disabled:opacity-50"
          >
            <FileText
              size={17}
              className="shrink-0 text-indigo-500"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-800">
                {note.title || "Untitled note"}
              </p>

              <p className="mt-1 text-xs text-zinc-400">
                {note.updated_at
                  ? new Date(note.updated_at).toLocaleDateString()
                  : "New note"}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onDelete(note.id)}
            disabled={disabled}
            title="Delete note"
            aria-label={`Delete ${note.title}`}
            className="mr-2 rounded-md p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
