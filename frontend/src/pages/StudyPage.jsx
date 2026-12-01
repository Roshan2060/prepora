
import { useState } from "react";
import { useParams, Link } from "react-router-dom";

import DocumentManager from "../components/documents/DocumentManager";
import ChatInterface from "../components/chat/ChatInterface";
import NotesManager from "../components/notes/NotesManager";

import QuizGenerator from "../components/quizzes/QuizGenerator";
import QuizPlayer from "../components/quizzes/QuizPlayer";
import QuizHistory from "../components/quizzes/QuizHistory";
import QuizResultReview from "../components/quizzes/QuizResultReview";

import {
  ArrowLeft,
  BookOpen,
  MessageSquare,
  FileText,
  ClipboardList,
} from "lucide-react";

export default function StudyPage() {
  const { subjectId } = useParams();

  const [activeTab, setActiveTab] = useState("documents");
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [quizSection, setQuizSection] = useState("generate");
  const [reviewAttemptId, setReviewAttemptId] = useState(null);

  const tabs = [
    {
      id: "documents",
      label: "Documents",
      icon: BookOpen,
    },
    {
      id: "chat",
      label: "AI Tutor",
      icon: MessageSquare,
    },
    {
      id: "notes",
      label: "Notes",
      icon: FileText,
    },
    {
      id: "quizzes",
      label: "Quizzes",
      icon: ClipboardList,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <Link
          to="/subjects"
          className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft size={16} />
          Back to subjects
        </Link>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-zinc-900">
          Study workspace
        </h1>

        <p className="mt-2 text-sm text-zinc-500">
          Manage documents, learn with AI, organize notes,
          and test your knowledge.
        </p>
      </div>

      {/* Navigation tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-zinc-200">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
              activeTab === id
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-zinc-500 hover:text-zinc-900"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {/* Active tab content */}
      <div>
        {activeTab === "documents" && (
          <DocumentManager subjectId={subjectId} />
        )}

        {activeTab === "chat" && (
          <ChatInterface subjectId={subjectId} />
        )}

        {activeTab === "notes" && (
          <NotesManager subjectId={subjectId} />
        )}

       
{activeTab === "quizzes" && (
  <div className="space-y-6">
    <div className="flex gap-3 border-b pb-3">
      <button
        onClick={() => setQuizSection("generate")}
        className={
          quizSection === "generate"
            ? "font-semibold text-blue-600"
            : "text-gray-500"
        }
      >
        Generate Quiz
      </button>

      <button
        onClick={() => setQuizSection("history")}
        className={
          quizSection === "history"
            ? "font-semibold text-blue-600"
            : "text-gray-500"
        }
      >
        Quiz History
      </button>
    </div>

    {quizSection === "generate" && (
      <>
        <QuizGenerator
          subjectId={subjectId}
          onGenerated={(quiz) => setGeneratedQuiz(quiz)}
        />

        {generatedQuiz && (
          <QuizPlayer
            key={generatedQuiz.id}
            quiz={generatedQuiz}
            onCompleted={(result) =>
              console.log("Quiz result:", result)
            }
          />
        )}
      </>
    )}

{quizSection === "history" && (
  reviewAttemptId ? (
    <QuizResultReview
      attemptId={reviewAttemptId}
      onBack={() => setReviewAttemptId(null)}
    />
  ) : (
    <QuizHistory
      subjectId={subjectId}
      onSelectQuiz={(quiz) => {
        setGeneratedQuiz(quiz);
        setQuizSection("generate");
      }}
      onReviewAttempt={(attemptId) => {
        setReviewAttemptId(attemptId);
      }}
    />
  )
)}

  </div>
)}

      </div>
    </div>
  );
}
