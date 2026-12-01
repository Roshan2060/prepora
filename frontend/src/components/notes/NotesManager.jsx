
import { useEffect, useRef, useState } from "react";
import { Plus, LoaderCircle } from "lucide-react";

import {
  getNotes,
  createNote,
  updateNote,
  deleteNote,
  generateNotes,
} from "../../api/notes";

import NoteList from "./NoteList";
import NoteEditor from "./NoteEditor";
import GenerateNotesForm from "./GenerateNotesForm";

export default function NotesManager({ subjectId }) {
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Prevent stale requests from updating another subject.
  const subjectRef = useRef(subjectId);
  subjectRef.current = subjectId;

  useEffect(() => {
    let cancelled = false;

    async function loadNotes() {
      setLoading(true);
      setError("");
      setSuccess("");
      setSelectedId(null);
      setDraft(null);
      setNotes([]);

      try {
        const data = await getNotes(subjectId);

        if (!cancelled) {
          setNotes(data);
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError("Failed to load notes.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (subjectId) {
      loadNotes();
    } else {
      setNotes([]);
      setSelectedId(null);
      setDraft(null);
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [subjectId]);

  const selectedNote = draft
    ? draft
    : notes.find((note) => note.id === selectedId) || null;

  function handleNewNote() {
    if (saving || generating || loading) return;

    setError("");
    setSuccess("");
    setSelectedId(null);

    setDraft({
      id: "new",
      title: "",
      content: [],
      created_by_ai: false,
    });
  }

  function handleSelect(id) {
    if (saving || generating || loading) return;

    setDraft(null);
    setSelectedId(id);
    setError("");
    setSuccess("");
  }

  async function handleSave(data) {
    if (saving || generating || loading) return;

    const requestedSubjectId = subjectId;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (draft) {
        const created = await createNote({
          subject: requestedSubjectId,
          ...data,
        });

        if (subjectRef.current !== requestedSubjectId) return;

        setNotes((previous) => [
          created,
          ...previous,
        ]);

        setDraft(null);
        setSelectedId(created.id);
        setSuccess("Note created successfully.");
      } else if (selectedId) {
        const updated = await updateNote(
          selectedId,
          data
        );

        if (subjectRef.current !== requestedSubjectId) return;

        setNotes((previous) =>
          previous.map((note) =>
            note.id === updated.id ? updated : note
          )
        );

        setSuccess("Note saved successfully.");
      }
    } catch (err) {
      console.error(err);

      if (subjectRef.current !== requestedSubjectId) return;

      const details = err.response?.data;

      setError(
        typeof details?.detail === "string"
          ? details.detail
          : "Failed to save note."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (saving || generating || loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmed) return;

    const requestedSubjectId = subjectId;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await deleteNote(id);

      if (subjectRef.current !== requestedSubjectId) return;

      setNotes((previous) =>
        previous.filter((note) => note.id !== id)
      );

      if (selectedId === id) {
        setSelectedId(null);
      }

      setSuccess("Note deleted successfully.");
    } catch (err) {
      console.error(err);

      if (subjectRef.current === requestedSubjectId) {
        setError("Failed to delete note.");
      }
    } finally {
      setSaving(false);
    }
  }

  // AI Notes Generation
  async function handleGenerate({ topic, format }) {
    if (
      generating ||
      saving ||
      loading ||
      !subjectId ||
      !topic.trim()
    ) {
      return false;
    }

    const requestedSubjectId = subjectId;

    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      await generateNotes({
        subjectId: requestedSubjectId,
        topic: topic.trim(),
        format,
      });

      // Fetch the newly saved notes from the backend.
      const updatedNotes = await getNotes(requestedSubjectId);

      // Ignore results if the user switched subjects.
      if (subjectRef.current !== requestedSubjectId) {
        return false;
      }

      setNotes(updatedNotes);
      setDraft(null);
      setSelectedId(null);

      setSuccess("AI notes generated successfully.");

      return true;
    } catch (err) {
      console.error("AI notes generation failed:", err);

      if (subjectRef.current !== requestedSubjectId) {
        return false;
      }

      const details = err.response?.data;

      let message = "Failed to generate AI notes. Please try again.";

      if (typeof details?.detail === "string") {
        message = details.detail;
      } else if (typeof details?.error === "string") {
        message = details.error;
      } else if (typeof details?.topic?.[0] === "string") {
        message = details.topic[0];
      }

      setError(message);

      return false;
    } finally {
      setGenerating(false);
    }
  }

  const busy = loading || saving || generating;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            Study Notes
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Create and organize your subject notes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewNote}
          disabled={busy || !subjectId}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={17} />
          New note
        </button>
      </div>

      {/* AI Notes Generation */}
      <GenerateNotesForm
        onGenerate={handleGenerate}
        generating={generating}
        disabled={loading || saving || !subjectId}
      />

      {/* Error Message */}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Success Message */}
      {success && (
        <p className="rounded-lg bg-zinc-100 p-3 text-sm text-zinc-700">
          {success}
        </p>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <LoaderCircle
            size={24}
            className="animate-spin text-indigo-600"
          />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Notes List */}
          <aside className="rounded-xl border border-zinc-200 p-3">
            <h3 className="px-3 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Your notes ({notes.length})
            </h3>

            <NoteList
              notes={notes}
              selectedId={selectedId}
              onSelect={handleSelect}
              onDelete={handleDelete}
              disabled={busy}
            />
          </aside>

          {/* Note Editor */}
          <NoteEditor
            key={selectedNote?.id ?? "empty"}
            note={selectedNote}
            onSave={handleSave}
            saving={busy}
          />
        </div>
      )}
    </div>
  );
}
