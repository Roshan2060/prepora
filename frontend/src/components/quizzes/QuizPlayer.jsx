
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Send,
  AlertCircle,
} from "lucide-react";

import {
  startQuizAttempt,
  submitQuizAttempt,
} from "../../api/quizzes";

// Adjust this path if your MarkdownRenderer lives elsewhere.
import MarkdownRenderer from "../common/MarkdownRenderer";

export default function QuizPlayer({ quiz, onCompleted }) {
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const questions = quiz?.questions ?? [];

  useEffect(() => {
    setAttempt(null);
    setAnswers({});
    setResult(null);
    setError("");
  }, [quiz?.id]);

  async function handleStart() {
    if (!quiz?.id || starting) return;

    try {
      setStarting(true);
      setError("");

      const data = await startQuizAttempt(quiz.id);
      setAttempt(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to start quiz."
      );
    } finally {
      setStarting(false);
    }
  }

  function selectAnswer(questionId, value) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  }

  async function handleSubmit() {
    if (!attempt?.id || submitting) return;

    const missing = questions.some(
      (question) =>
        answers[question.id] === undefined ||
        answers[question.id] === ""
    );

    if (missing) {
      setError("Please answer every question before submitting.");
      return;
    }

    const payload = questions.map((question) => {
      const value = answers[question.id];

      let answer;

      if (question.question_type === "mcq") {
        answer = { option_id: value };
      } else if (question.question_type === "true_false") {
        answer = { value: value === "true" };
      } else {
        answer = { text: value };
      }

      return {
        question_id: question.id,
        answer,
      };
    });

    try {
      setSubmitting(true);
      setError("");

      const data = await submitQuizAttempt(
        attempt.id,
        payload
      );

      setResult(data);
      onCompleted?.(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to submit quiz."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!quiz) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-xl font-semibold text-zinc-900">
          {quiz.title}
        </h2>

        <p className="mt-2 text-sm text-zinc-500">
          {questions.length} Questions · {quiz.difficulty} difficulty
        </p>

        {!attempt && (
          <button
            type="button"
            onClick={handleStart}
            disabled={starting || questions.length === 0}
            className="mt-5 flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {starting ? (
              <>
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
                Starting...
              </>
            ) : (
              "Start Quiz"
            )}
          </button>
        )}
      </div>

      {attempt && !result && (
        <div className="space-y-5">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className="rounded-xl border border-zinc-200 bg-white p-5"
            >
              <div className="mb-4 flex items-start gap-3">
                <span className="rounded-lg bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-600">
                  Q{index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <MarkdownRenderer
                    content={question.question_text}
                  />
                  <p className="mt-2 text-xs text-zinc-400">
                    {question.marks} mark(s)
                  </p>
                </div>
              </div>

              {question.question_type === "mcq" && (
                <div className="space-y-2">
                  {(question.options ?? []).map((option) => {
                    const selected =
                      answers[question.id] === option.id;

                    return (
                      <label
                        key={option.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                          selected
                            ? "border-indigo-500 bg-indigo-50"
                            : "border-zinc-200 hover:border-indigo-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          checked={selected}
                          onChange={() =>
                            selectAnswer(question.id, option.id)
                          }
                          className="mt-1 accent-indigo-600"
                        />

                        <span className="text-sm font-medium text-zinc-500">
                          {option.id}.
                        </span>

                        <div className="min-w-0 flex-1 text-sm text-zinc-800">
                          <MarkdownRenderer content={option.text} />
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {question.question_type === "true_false" && (
                <div className="grid grid-cols-2 gap-3">
                  {["true", "false"].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        selectAnswer(question.id, value)
                      }
                      className={`rounded-lg border px-4 py-3 text-sm font-medium ${
                        answers[question.id] === value
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-zinc-200 text-zinc-700"
                      }`}
                    >
                      {value === "true" ? "True" : "False"}
                    </button>
                  ))}
                </div>
              )}

              {question.question_type === "short_answer" && (
                <textarea
                  rows={4}
                  value={answers[question.id] ?? ""}
                  onChange={(event) =>
                    selectAnswer(
                      question.id,
                      event.target.value
                    )
                  }
                  placeholder="Write your answer..."
                  className="w-full rounded-lg border border-zinc-200 p-3 text-sm outline-none focus:border-indigo-500"
                />
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white disabled:opacity-50"
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
                Submitting...
              </>
            ) : (
              <>
                <Send size={18} />
                Submit Quiz
              </>
            )}
          </button>
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={25} className="text-green-600" />
            <h2 className="text-xl font-semibold">
              Quiz Completed!
            </h2>
          </div>

          <p className="mt-4 text-3xl font-bold text-indigo-600">
            {result.score} / {result.total_marks}
          </p>

          {result.answers?.map((item, index) => (
            <div
              key={item.id}
              className="mt-5 border-t border-zinc-200 pt-4"
            >
              <p className="mb-2 text-sm font-semibold">
                Question {index + 1}
              </p>

              <MarkdownRenderer
                content={item.question.question_text}
              />

              <p className="mt-2 text-sm text-zinc-600">
                {item.is_correct === null
                  ? "Awaiting grading"
                  : item.is_correct
                  ? "Correct"
                  : "Incorrect"}
              </p>

              <div className="mt-3 text-sm text-zinc-600">
                <MarkdownRenderer
                  content={item.question.explanation}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}
    </div>
  );
}
