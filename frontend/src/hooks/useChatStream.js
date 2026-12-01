
import { useRef, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api/v1";

export default function useChatStream() {
  const [streaming, setStreaming] = useState(false);
  const abortController = useRef(null);

  async function sendStream(conversationId, question, callbacks = {}) {
    const controller = new AbortController();
    abortController.current = controller;
    setStreaming(true);

    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_BASE_URL}/conversations/${conversationId}/stream/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content: question }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Streaming failed (${response.status}): ${detail}`
        );
      }

      if (!response.body) {
        throw new Error("Streaming is not supported.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let completed = false;

      function processEvent(rawEvent) {
        let eventType = "message";
        const dataLines = [];

        for (const line of rawEvent.split("\n")) {
          if (line.startsWith("event:")) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trimStart());
          }
        }

        if (dataLines.length === 0) return;

        const payload = JSON.parse(dataLines.join("\n"));

        if (eventType === "token") {
          callbacks.onToken?.(payload.content ?? "");
        } else if (eventType === "done") {
          completed = true;
          callbacks.onDone?.(payload);
        } else if (eventType === "error") {
          throw new Error(
            payload.message ||
            payload.error ||
            "The AI response failed."
          );
        }
      }

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, "\n");

        let boundary;

        while ((boundary = buffer.indexOf("\n\n")) !== -1) {
          const rawEvent = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);

          if (rawEvent.trim()) {
            processEvent(rawEvent);
          }
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) processEvent(buffer);

      if (!completed) {
        throw new Error(
          "The stream ended before the server confirmed completion."
        );
      }
    } catch (error) {
      callbacks.onError?.(error);
      throw error;
    } finally {
      setStreaming(false);
      if (abortController.current === controller) {
        abortController.current = null;
      }
    }
  }

  function stopStream() {
    abortController.current?.abort();
  }

  return { sendStream, streaming, stopStream };
}
