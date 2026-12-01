
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ArrowRight,
  Plus,
  LoaderCircle,
} from "lucide-react";
import { getSubjects, createSubject } from "../api/subjects";
import QuizGenerator from "../components/quizzes/QuizGenerator";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function loadSubjects() {
    try {
      setLoading(true);
      setError("");

      const data = await getSubjects();

      setSubjects(
        Array.isArray(data) ? data : data.results ?? []
      );
    } catch (err) {
      console.error(err);
      setError("Unable to load subjects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();

    if (!name.trim()) return;

    try {
      setCreating(true);
      setError("");

      // Adjust field names if your Django serializer differs.
      await createSubject({ name: name.trim() });

      setName("");
      setShowForm(false);
      await loadSubjects();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to create subject.")
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-900">
            Your subjects
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Organize and manage your learning materials.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={17} />
          New subject
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-zinc-200 p-5"
        >
          <label className="mb-2 block text-sm font-medium">
            Subject name
          </label>

          <div className="flex gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Machine Learning"
              required
              className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 py-2 outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <LoaderCircle size={18} className="animate-spin" />
          Loading subjects...
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 p-12 text-center">
          <BookOpen
            size={28}
            className="mx-auto text-zinc-400"
          />
          <h2 className="mt-4 font-medium text-zinc-900">
            No subjects yet
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Create your first subject to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Link
              key={subject.id}
              to={`/subjects/${subject.id}`}
              className="group rounded-xl border border-zinc-200 p-5 transition hover:border-indigo-300 hover:shadow-sm"
            >
              <BookOpen
                size={22}
                className="mb-5 text-indigo-600"
              />

              <h2 className="font-semibold text-zinc-900">
                {subject.name}
              </h2>

              <p className="mt-2 line-clamp-2 text-sm text-zinc-500">
                {subject.description ||
                  "Your study workspace"}
              </p>

              <div className="mt-6 flex items-center gap-2 text-sm font-medium text-indigo-600">
                Open workspace
                <ArrowRight
                  size={16}
                  className="transition group-hover:translate-x-1"
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
