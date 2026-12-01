
import api from "./client";

const BASE_URL = "/quizzes/";

export async function getQuizzes(subjectId) {
  const response = await api.get(BASE_URL, {
    params: subjectId ? { subject: subjectId } : {},
  });

  const data = response.data;

  return Array.isArray(data)
    ? data
    : data.results ?? [];
}

export async function getQuiz(quizId) {
  const response = await api.get(`${BASE_URL}${quizId}/`);
  return response.data;
}

export async function generateQuiz(payload) {
  const response = await api.post(
    `${BASE_URL}generate/`,
    payload
  );

  return response.data;
}

export async function startQuizAttempt(quizId) {
  const response = await api.post(
    `${BASE_URL}${quizId}/attempts/`
  );

  return response.data;
}

export async function submitQuizAttempt(attemptId, answers) {
  const response = await api.post(
    `${BASE_URL}attempts/${attemptId}/submit/`,
    { answers }
  );

  return response.data;
}

export async function getQuizAttempt(attemptId) {
  const response = await api.get(
    `${BASE_URL}attempts/${attemptId}/`
  );

  return response.data;
}



export async function getQuizAttempts(subjectId) {
  const response = await api.get("/quizzes/attempts/", {
    params: { subject: subjectId },
  });

  const data = response.data;

  return Array.isArray(data)
    ? data
    : data.results ?? [];
}
