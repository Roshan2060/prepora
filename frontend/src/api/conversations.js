
import api from "./client";

const BASE = "/conversations";

export async function getConversations(subjectId) {
  const response = await api.get(`${BASE}/`, {
    params: { subject: subjectId },
  });

  const data = response.data;
  const sessions = Array.isArray(data)
    ? data
    : data.results ?? [];

  // Keep the subject filter on the frontend too.
  return sessions.filter((session) => {
    const subject = session.subject;
    const id =
      typeof subject === "object"
        ? subject?.id
        : subject;

    return String(id) === String(subjectId);
  });
}

export async function createConversation(subjectId) {
  const response = await api.post(`${BASE}/`, {
    subject: subjectId,
    title: "New conversation",
  });

  return response.data;
}

export async function getMessages(conversationId) {
  const response = await api.get(
    `${BASE}/${conversationId}/messages/`
  );

  const data = response.data;

  return Array.isArray(data)
    ? data
    : data.results ?? [];
}

export async function deleteConversation(conversationId) {
  await api.delete(`${BASE}/${conversationId}/`);
}
