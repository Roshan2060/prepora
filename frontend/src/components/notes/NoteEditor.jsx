
import { useEffect, useState } from "react";
import {
  FileText,
  Sparkles,
  Plus,
  Trash2,
  Save,
  LoaderCircle,
  Eye,
  Pencil,
} from "lucide-react";

import MarkdownRenderer from "./MarkdownRenderer";

function normalizeContent(content) {
  if (content && !Array.isArray(content) && typeof content === "object") {
    return normalizeContent(content.sections);
  }

  if (Array.isArray(content)) {
    return content.map((section) => ({
      heading: section?.heading ?? "",
      content: section?.content ?? "",
    }));
  }

  if (typeof content === "string" && content.trim()) {
    try {
      const parsed = JSON.parse(content);

      if (Array.isArray(parsed) || typeof parsed === "object") {
        return normalizeContent(parsed);
      }
    } catch {
      // Legacy plain-text note
    }

    return [{ heading: "", content }];
  }

  return [];
}

export default function NoteEditor({
  note,
  onSave,
  saving = false,
  disabled = false,
}) {
  const [title, setTitle] = useState("");
  const [sections, setSections] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState("edit");

  useEffect(() => {
    if (!note) {
      setTitle("");
      setSections([]);
      setDirty(false);
      setMode("edit");
      return;
    }

    setTitle(note.title ?? "");
    setSections(normalizeContent(note.content));
    setDirty(false);

    setMode(
      note.created_by_ai && note.id !== "new"
        ? "preview"
        : "edit"
    );
  }, [note]);

  const isNew = note?.id === "new";
  const isAI = Boolean(note?.created_by_ai);
  const isDisabled = saving || disabled;

  function handleTitleChange(value) {
    setTitle(value);
    setDirty(true);
  }

  function handleSectionChange(index, field, value) {
    setSections((previous) =>
      previous.map((section, i) =>
        i === index
          ? { ...section, [field]: value }
          : section
      )
    );
    setDirty(true);
  }

  function handleAddSection() {
    setSections((previous) => [
      ...previous,
      { heading: "", content: "" },
    ]);
    setDirty(true);
  }

  function handleRemoveSection(index) {
    setSections((previous) =>
      previous.filter((_, i) => i !== index)
    );
    setDirty(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isDisabled || !note || !title.trim()) return;

    const payload = {
      title: title.trim(),
      content: sections.map((section) => ({
        heading: section.heading.trim(),
        content: section.content,
      })),
    };

    await onSave(payload);
  }

  if (!note) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-8 text-center">
        <div className="mb-4 rounded-2xl bg-indigo-50 p-4">
          <FileText size={28} className="text-indigo-500" />
        </div>

        <h3 className="text-base font-semibold text-zinc-800">
          No note selected
        </h3>

        <p className="mt-2 max-w-sm text-sm text-zinc-500">
          Select an existing note or create a new note
          to start organizing your study materials.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-w-0 rounded-xl border border-zinc-200 bg-white"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <FileText size={18} className="text-indigo-600" />

          <h3 className="font-semibold text-zinc-900">
            {isNew ? "New Note" : "Study Note"}
          </h3>

          {isAI && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
              <Sparkles size={12} />
              AI Generated
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-zinc-200 p-1">
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs ${
                mode === "preview"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-zinc-500"
              }`}
            >
              <Eye size={14} />
              Preview
            </button>

            <button
              type="button"
              onClick={() => setMode("edit")}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs ${
                mode === "edit"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-zinc-500"
              }`}
            >
              <Pencil size={14} />
              Edit
            </button>
          </div>

          <button
            type="submit"
            disabled={
              isDisabled ||
              !title.trim() ||
              (!dirty && !isNew)
            }
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <div className="space-y-6 p-5">
        {/* Title */}
        {mode === "edit" ? (
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Note Title
            </label>

            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              disabled={isDisabled}
              placeholder="Enter note title..."
              className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        ) : (
          <h2 className="text-2xl font-bold text-zinc-900">
            {title || "Untitled Note"}
          </h2>
        )}

        {/* Sections */}
        <div className="space-y-5">
          {mode === "edit" && (
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-800">
                Note Content
              </h4>

              <button
                type="button"
                onClick={handleAddSection}
                disabled={isDisabled}
                className="flex items-center gap-1 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
              >
                <Plus size={15} />
                Add Section
              </button>
            </div>
          )}

          {sections.length === 0 && (
            <p className="rounded-lg border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500">
              No sections yet.
            </p>
          )}

          {sections.map((section, index) => (
            <div
              key={index}
              className={
                mode === "edit"
                  ? "rounded-xl border border-zinc-200 bg-zinc-50/50 p-4"
                  : "border-b border-zinc-100 pb-5 last:border-0"
              }
            >
              {mode === "preview" ? (
                <>
                  {section.heading && (
                    <h3 className="mb-3 text-lg font-semibold text-zinc-900">
                      {section.heading}
                    </h3>
                  )}

                  <MarkdownRenderer content={section.content} />
                </>
              ) : (
                <>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                      Section {index + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveSection(index)}
                      disabled={isDisabled}
                      className="rounded-md p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label={`Remove section ${index + 1}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={section.heading}
                    onChange={(e) =>
                      handleSectionChange(
                        index,
                        "heading",
                        e.target.value
                      )
                    }
                    disabled={isDisabled}
                    placeholder="Section heading..."
                    className="mb-3 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-indigo-500"
                  />

                  <textarea
                    value={section.content}
                    onChange={(e) =>
                      handleSectionChange(
                        index,
                        "content",
                        e.target.value
                      )
                    }
                    disabled={isDisabled}
                    rows={6}
                    placeholder="Write your notes here..."
                    className="w-full resize-y rounded-lg border border-zinc-200 bg-white px-3 py-3 text-sm leading-relaxed text-zinc-700 outline-none focus:border-indigo-500"
                  />
                </>
              )}
            </div>
          ))}
        </div>

        {/* Metadata */}
        {!isNew && (
          <div className="border-t border-zinc-100 pt-4">
            <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
              {note.created_at && (
                <span>
                  Created:{" "}
                  {new Date(note.created_at).toLocaleDateString()}
                </span>
              )}

              {note.updated_at && (
                <span>
                  Updated:{" "}
                  {new Date(note.updated_at).toLocaleDateString()}
                </span>
              )}

              {isAI && (
                <span className="flex items-center gap-1">
                  <Sparkles size={12} />
                  AI-generated content
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
