
import { useState } from "react";
import {
  Sparkles,
  LoaderCircle,
  BookOpen,
  AlertCircle,
} from "lucide-react";

import { generateQuiz } from "../../api/quizzes";

export default function QuizGenerator({
  subjectId,
  chapterId = null,
  onGenerated,
}) {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionType, setQuestionType] = useState("mcq");
  const [questionCount, setQuestionCount] = useState(5);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerate(event) {
    event.preventDefault();

    if (!subjectId || !topic.trim() || generating) return;

    setGenerating(true);
    setError("");

    try {
      const quiz = await generateQuiz({
        subject_id: subjectId,
        chapter_id: chapterId,
        topic: topic.trim(),
        difficulty,
        question_type: questionType,
        number_of_questions: Number(questionCount),
      });

      setTopic("");

      onGenerated?.(quiz);
    } catch (err) {
      console.error("Quiz generation failed:", err);

      setError(
        err.response?.data?.detail ||
          "Failed to generate quiz. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-violet-50 p-3">
          <Sparkles size={20} className="text-violet-600" />
        </div>

        <div>
          <h3 className="font-semibold text-zinc-900">
            Generate AI Quiz
          </h3>

          <p className="mt-1 text-xs text-zinc-500">
            Create practice questions from your uploaded textbooks.
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-700">
            Topic
          </label>

          <div className="relative">
            <BookOpen
              size={16}
              className="absolute left-3 top-3 text-zinc-400"
            />

            <input
              type="text"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. Matrix Operations"
              maxLength={255}
              required
              disabled={generating}
              className="w-full rounded-lg border border-zinc-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 disabled:bg-zinc-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Difficulty
            </label>

            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              disabled={generating}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Question Type
            </label>

            <select
              value={questionType}
              onChange={(event) => setQuestionType(event.target.value)}
              disabled={generating}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="mcq">Multiple Choice</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short Answer</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-700">
            Number of Questions
          </label>

          <select
            value={questionCount}
            onChange={(event) =>
              setQuestionCount(Number(event.target.value))
            }
            disabled={generating}
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
          >
            {[3, 5, 10, 15, 20].map((count) => (
              <option key={count} value={count}>
                {count} Questions
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={generating || !subjectId || !topic.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generating ? (
            <>
              <LoaderCircle size={17} className="animate-spin" />
              Generating Questions...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Generate Quiz
            </>
          )}
        </button>
      </form>
    </div>
  );
}
