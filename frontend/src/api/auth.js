
import api from "./client";

export async function loginUser(email, password) {
  const response = await api.post("/auth/login/", {
    email,
    password,
  });

  const { access, refresh } = response.data;

  if (!access || !refresh) {
    throw new Error("Invalid login response.");
  }

  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);

  return response.data;
}

export async function registerUser(userData) {
  const response = await api.post(
    "/auth/register/",
    userData
  );

  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me/");
  return response.data;
}

export async function verifyToken(token) {
  const response = await api.post(
    "/auth/token/verify/",
    { token }
  );

  return response.data;
}

export async function logoutUser() {
  const refresh = localStorage.getItem("refresh_token");

  try {
    if (refresh) {
      await api.post("/auth/logout/", { refresh });
    }
  } catch (error) {
    console.error("Backend logout failed:", error);
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }
}

export function isAuthenticated() {
  return Boolean(
    localStorage.getItem("access_token") ||
    localStorage.getItem("refresh_token")
  );
}
