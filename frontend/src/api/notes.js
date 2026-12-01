
import api from "./client";

const BASE_URL = "/notes/";

// Get saved notes
export async function getNotes(subjectId) {
  const response = await api.get(BASE_URL, {
    params: subjectId ? { subject: subjectId } : {},
  });

  const data = response.data;

  return Array.isArray(data)
    ? data
    : data.results ?? [];
}

// Create a manual note
export async function createNote(data) {
  const response = await api.post(BASE_URL, data);
  return response.data;
}

// Update an existing note
export async function updateNote(noteId, data) {
  const response = await api.patch(
    `${BASE_URL}${noteId}/`,
    data
  );

  return response.data;
}

// Delete a note
export async function deleteNote(noteId) {
  await api.delete(`${BASE_URL}${noteId}/`);
}

// Generate AI exam notes using RAG + Groq
export async function generateNotes({
  subjectId,
  topic,
  format = "exam",
}) {
  const response = await api.post(
    `${BASE_URL}generate/`,
    {
      subject_id: subjectId,
      topic,
      format,
    }
  );

  return response.data;
}
