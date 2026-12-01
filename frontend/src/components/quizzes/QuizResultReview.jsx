
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { getQuizAttempt } from "../../api/quizzes";
import MarkdownRenderer from "../common/MarkdownRenderer";

function getAnswerText(question, answer) {
  if (!answer || typeof answer !== "object") {
    return "Not answered";
  }

  if (question.question_type === "mcq") {
    const option = question.options?.find(
      (item) => item.id === answer.option_id
    );

    return option?.text ?? answer.option_id ?? "Not answered";
  }

  if (question.question_type === "true_false") {
    return typeof answer.value === "boolean"
      ? answer.value
        ? "True"
        : "False"
      : "Not answered";
  }

  if (question.question_type === "short_answer") {
    return answer.text?.trim() || "Not answered";
  }

  return "Unknown answer";
}

export default function QuizResultReview({
  attemptId,
  onBack,
}) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadResult() {
      setLoading(true);
      setError("");

      try {
        const data = await getQuizAttempt(attemptId);

        if (!cancelled) {
          if (data.status !== "completed") {
            setError("This quiz attempt is not completed.");
          } else {
            setResult(data);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.detail ||
              "Failed to load quiz result."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (attemptId) {
      loadResult();
    }

    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-10 text-gray-500">
        <LoaderCircle className="animate-spin" size={20} />
        Loading quiz result...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="space-y-4 rounded-xl border p-6">
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle size={20} />
          {error || "Result not found."}
        </div>

        <button
          onClick={onBack}
          className="rounded-lg border px-4 py-2"
        >
          Back to History
        </button>
      </div>
    );
  }

  const score = Number(result.score) || 0;
  const totalMarks = Number(result.total_marks) || 0;
  const percentage =
    totalMarks > 0
      ? Math.round((score / totalMarks) * 100)
      : 0;

  const answers = [...(result.answers || [])].sort(
    (a, b) =>
      (a.question?.order ?? 0) -
      (b.question?.order ?? 0)
  );

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
      >
        <ArrowLeft size={18} />
        Back to Quiz History
      </button>

      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold">Quiz Result</h2>

        <p className="mt-2 text-sm text-gray-500">
          Completed:{" "}
          {result.completed_at
            ? new Date(result.completed_at).toLocaleString()
            : "Unknown"}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Score" value={`${score} / ${totalMarks}`} />
          <StatCard title="Percentage" value={`${percentage}%`} />
          <StatCard title="Questions" value={answers.length} />
        </div>
      </div>

      {answers.map((item, index) => {
        const question = item.question;

        const studentAnswer = getAnswerText(
          question,
          item.submitted_answer
        );

        const correctAnswer = getAnswerText(
          question,
          question.correct_answer
        );

        return (
          <div
            key={item.id}
            className="rounded-xl border bg-white p-6 shadow-sm"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">
                Question {index + 1}
              </h3>

              {item.is_correct === true ? (
                <span className="flex items-center gap-1 text-sm text-green-600">
                  <CheckCircle2 size={17} />
                  Correct
                </span>
              ) : item.is_correct === false ? (
                <span className="flex items-center gap-1 text-sm text-red-600">
                  <XCircle size={17} />
                  Incorrect
                </span>
              ) : (
                <span className="text-sm text-amber-600">
                  Not graded
                </span>
              )}
            </div>

            <MarkdownRenderer content={question.question_text} />

            <div className="mt-5 space-y-3">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="mb-1 text-xs font-semibold text-gray-500">
                  YOUR ANSWER
                </p>
                <MarkdownRenderer content={studentAnswer} />
              </div>

              <div className="rounded-lg bg-blue-50 p-4">
                <p className="mb-1 text-xs font-semibold text-blue-700">
                  CORRECT ANSWER
                </p>
                <MarkdownRenderer content={correctAnswer} />
              </div>

              {question.explanation && (
                <div className="rounded-lg border p-4">
                  <p className="mb-2 text-sm font-semibold">
                    Explanation
                  </p>
                  <MarkdownRenderer
                    content={question.explanation}
                  />
                </div>
              )}

              <p className="text-right text-sm text-gray-500">
                Marks: {item.marks_awarded} / {question.marks}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
