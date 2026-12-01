
import { useEffect, useState } from "react";
import {
  BookOpen,
  RotateCcw,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  getQuizzes,
  getQuizAttempts,
} from "../../api/quizzes";

export default function QuizHistory({
  subjectId,
  onSelectQuiz,
  onReviewAttempt,
}) {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const [quizData, attemptData] = await Promise.all([
        getQuizzes(subjectId),
        getQuizAttempts(subjectId),
      ]);

      setQuizzes(quizData);
      setAttempts(attemptData);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Failed to load quiz history."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (subjectId) {
      loadHistory();
    }
  }, [subjectId]);

  const completedAttempts = attempts.filter(
    (attempt) => attempt.status === "completed"
  );

  const averageScore = completedAttempts.length
    ? Math.round(
        completedAttempts.reduce((sum, attempt) => {
          const total = Number(attempt.total_marks) || 0;
          const score = Number(attempt.score) || 0;

          return sum + (total > 0 ? (score / total) * 100 : 0);
        }, 0) / completedAttempts.length
      )
    : 0;

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading quiz history...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Quiz History
        </h2>

        <button
          onClick={loadHistory}
          className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-4 text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Saved Quizzes"
          value={quizzes.length}
        />
        <StatCard
          title="Completed Attempts"
          value={completedAttempts.length}
        />
        <StatCard
          title="Average Score"
          value={`${averageScore}%`}
        />
      </div>

      {quizzes.length === 0 ? (
        <div className="rounded-xl border p-10 text-center">
          <BookOpen className="mx-auto mb-3 text-gray-400" />
          <p className="text-gray-500">
            No quizzes generated yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => {
            const quizAttempts = attempts.filter(
              (attempt) =>
                String(attempt.quiz) === String(quiz.id)
            );

            const completed = quizAttempts.filter(
              (attempt) => attempt.status === "completed"
            );

            const latest = completed[0];

            const percentage =
              latest && Number(latest.total_marks) > 0
                ? Math.round(
                    (Number(latest.score) /
                      Number(latest.total_marks)) *
                      100
                  )
                : null;

            return (
              <div
                key={quiz.id}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">
                      {quiz.title}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {quiz.difficulty} ·{" "}
                      {quiz.question_count ??
                        quiz.questions?.length ??
                        0}{" "}
                      questions
                    </p>

                    <p className="mt-2 text-sm">
                      Attempts: {quizAttempts.length}
                    </p>

                    <p className="text-sm">
                      Latest score:{" "}
                      {percentage === null
                        ? "Not attempted"
                        : `${percentage}%`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => onSelectQuiz?.(quiz)}
                      className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                    >
                      <RotateCcw size={16} />
                      {latest ? "Retake" : "Start Quiz"}
                    </button>

                    {latest && (
                      <button
                        onClick={() =>
                          onReviewAttempt?.(latest.id)
                        }
                        className="rounded-lg border px-4 py-2 text-sm"
                      >
                        Review Result
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
