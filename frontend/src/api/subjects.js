
import api from "./client";

export async function getSubjects() {
  const response = await api.get("/subjects/");
  return response.data;
}

export async function createSubject(data) {
  const response = await api.post("/subjects/", data);
  return response.data;
}

export async function getSubject(subjectId) {
  const response = await api.get(`/subjects/${subjectId}/`);
  return response.data;
}

export async function deleteSubject(subjectId) {
  await api.delete(`/subjects/${subjectId}/`);
}
