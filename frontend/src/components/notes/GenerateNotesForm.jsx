
import { useState } from "react";
import { Sparkles, LoaderCircle } from "lucide-react";

export default function GenerateNotesForm({
  onGenerate,
  generating = false,
  disabled = false,
}) {
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState("exam");

  async function handleSubmit(e) {
    e.preventDefault();

    if (!topic.trim() || generating || disabled) return;

    const success = await onGenerate({
      topic: topic.trim(),
      format,
    });

    if (success) {
      setTopic("");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <Sparkles size={20} className="text-indigo-600" />

        <h3 className="font-semibold text-zinc-900">
          Generate AI Notes
        </h3>
      </div>

      <p className="mb-4 text-sm text-zinc-500">
        Generate notes from your uploaded study materials.
      </p>

      <div className="grid gap-3 md:grid-cols-[1fr_160px_auto]">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter topic, e.g. Bernoulli's Equation"
          disabled={disabled || generating}
          required
          className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
        />

        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          disabled={disabled || generating}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm disabled:opacity-50"
        >
          <option value="exam">Exam Notes</option>
        </select>

        <button
          type="submit"
          disabled={disabled || generating || !topic.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {generating ? (
            <>
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
              Generating...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Generate Notes
            </>
          )}
        </button>
      </div>
    </form>
  );
}
