
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Send,
  LoaderCircle,
  MessageSquare,
  Trash2,
  Square,
} from "lucide-react";

import {
  getConversations,
  createConversation,
  getMessages,
  deleteConversation,
} from "../../api/conversations";

import useChatStream from "../../hooks/useChatStream";
import MessageRenderer from "./MessageRenderer";
import SourceCitation from "./SourceCitation";

export default function ChatInterface({ subjectId }) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { sendStream, streaming, stopStream } = useChatStream();
  const bottomRef = useRef(null);
  const activeIdRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const loadConversations = useCallback(async () => {
    const data = await getConversations(subjectId);
    setConversations(data);
    return data;
  }, [subjectId]);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      setError("");
      setActiveId(null);
      activeIdRef.current = null;
      setMessages([]);

      try {
        const data = await getConversations(subjectId);
        if (!cancelled) setConversations(data);
      } catch (err) {
        if (!cancelled) {
          setError("Could not load conversations.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [subjectId]);

  async function openConversation(id) {
    if (busyRef.current || streaming || loading) return;

    setError("");
    setLoading(true);

    try {
      const data = await getMessages(id);
      activeIdRef.current = id;
      setActiveId(id);
      setMessages(data);
    } catch (err) {
      setError("Could not load messages.");
    } finally {
      setLoading(false);
    }
  }

  async function handleNewConversation() {
    if (busyRef.current || streaming || loading) return;

    try {
      setError("");
      setLoading(true);

      const session = await createConversation(subjectId);

      await loadConversations();
      activeIdRef.current = session.id;
      setActiveId(session.id);
      setMessages([]);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Could not create conversation."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (busyRef.current || streaming || loading) return;
    if (!window.confirm("Delete this conversation?")) return;

    try {
      await deleteConversation(id);
      await loadConversations();

      if (activeIdRef.current === id) {
        activeIdRef.current = null;
        setActiveId(null);
        setMessages([]);
      }
    } catch (err) {
      setError("Could not delete conversation.");
    }
  }

  async function handleSend(event) {
    event.preventDefault();

    const content = question.trim();

    if (!content || busyRef.current || streaming || loading) return;

    busyRef.current = true;
    setBusy(true);
    setError("");
    setQuestion("");

    let sessionId = activeIdRef.current;


    try {
      if (!sessionId) {
        const session = await createConversation(subjectId);
        sessionId = session.id;
        activeIdRef.current = sessionId;
        setActiveId(sessionId);
        await loadConversations();
      }

      const userId = `temp-user-${Date.now()}`;
      const assistantId = `temp-ai-${Date.now()}`;

      setMessages((previous) => [
        ...previous,
        { id: userId, role: "user", content },
        { id: assistantId, role: "assistant", content: "" },
      ]);

      await sendStream(sessionId, content, {
        onToken: (token) => {
          setMessages((previous) =>
            previous.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    content: message.content + token,
                  }
                : message
            )
          );
        },

        onDone: () => {
          // The backend has confirmed completion.
        },

        onError: (err) => {
          console.error("Stream error:", err);
        },
      });

      // Replace temporary messages with saved backend records.
      const savedMessages = await getMessages(sessionId);
      if (activeIdRef.current === sessionId) {
        setMessages(savedMessages);
      }
      await loadConversations();
    } catch (err) {
      console.error(err);
      setError(
        err.name === "AbortError"
          ? "Response was interrupted. Check conversation history."
          : err.message || "Failed to send message."
      );

      // Restore authoritative history where possible.
      // A cancelled stream may not have saved an assistant reply.
      if (sessionId) {
        try {
          const saved = await getMessages(sessionId);
          if (activeIdRef.current === sessionId) setMessages(saved);
        } catch {
          // Keep the temporary display if reload fails.
        }
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[620px] gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* Conversation history */}
      <aside className="rounded-xl border border-zinc-200 p-4">
        <button
          onClick={handleNewConversation}
          disabled={busy || loading || streaming}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus size={16} />
          New conversation
        </button>

        <h3 className="mt-6 mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
          Conversations
        </h3>

        <div className="space-y-1">
          {conversations.map((session) => (
            <div
              key={session.id}
              className={`flex items-center gap-1 rounded-lg ${
                activeId === session.id
                  ? "bg-indigo-50"
                  : "hover:bg-zinc-50"
              }`}
            >
              <button
                onClick={() => openConversation(session.id)}
                disabled={busy || loading || streaming}
                className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-zinc-700 disabled:opacity-50"
              >
                {session.title || "New conversation"}
              </button>

              <button
                onClick={() => handleDelete(session.id)}
                disabled={busy || loading || streaming}
                aria-label="Delete conversation"
                className="p-2 text-zinc-400 hover:text-red-600 disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}

          {!loading && conversations.length === 0 && (
            <p className="px-2 py-4 text-xs text-zinc-400">
              No conversations yet.
            </p>
          )}
        </div>
      </aside>

      {/* Chat panel */}
      <section className="flex min-h-[620px] min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-200">
        <div className="border-b border-zinc-200 px-5 py-4">
          <h2 className="font-semibold text-zinc-900">
            AI Tutor
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Ask questions about your study materials.
          </p>
        </div>

        <div className="max-h-[600px] min-h-[420px] flex-1 space-y-5 overflow-y-auto p-5">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoaderCircle className="animate-spin text-zinc-400" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare
                size={30}
                className="text-indigo-500"
              />
              <h3 className="mt-4 font-medium text-zinc-900">
                Start learning
              </h3>
              <p className="mt-2 max-w-sm text-sm text-zinc-500">
                Ask about a concept, request an explanation,
                or explore your uploaded documents.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[90%] min-w-0 break-words rounded-xl px-4 py-3 text-sm leading-7 ${
                    message.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-zinc-100 text-zinc-800"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <>
                      {message.content ? (
                        <MessageRenderer content={message.content} />
                      ) : busy || streaming ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <span className="text-zinc-500">No response available.</span>
                      )}

                      {message.sources?.length > 0 && (
                        <div className="mt-4 space-y-2 border-t border-zinc-200 pt-3">
                          <p className="text-xs font-semibold text-zinc-600">
                            Textbook references
                          </p>
                          {[...message.sources]
                            .sort((a, b) => a.rank - b.rank)
                            .map((source) => (
                              <SourceCitation
                                key={source.id || source.chunk}
                                source={source}
                              />
                            ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="whitespace-pre-wrap">{message.content}</span>
                  )}
                </div>
              </div>
            ))
          )}

          <div ref={bottomRef} />
        </div>

        {error && (
          <p className="mx-5 mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSend}
          className="flex gap-3 border-t border-zinc-200 p-4"
        >
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask your AI Tutor..."
            maxLength={2000}
            disabled={busy || loading || streaming}
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
          />

          {streaming ? (
            <button
              type="button"
              onClick={stopStream}
              className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-white hover:bg-red-700"
              aria-label="Stop generating"
            >
              <Square size={16} />
              <span className="hidden sm:inline">Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!question.trim() || busy || loading}
              className="flex items-center justify-center rounded-lg bg-indigo-600 px-4 text-white disabled:opacity-50"
              aria-label="Send message"
            >
              {busy ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          )}
        </form>
      </section>
    </div>
  );
}
