import apiClient from "./client";

/**
 * Register a new user account.
 * @param {{email: string, password: string, full_name?: string}} payload
 */
export async function registerUser(payload) {
  const { data } = await apiClient.post("/auth/register", payload);
  return data;
}

/**
 * Authenticate user credentials and return JWT + user profile.
 * @param {{email: string, password: string}} payload
 */
export async function loginUser(payload) {
  const { data } = await apiClient.post("/auth/login", payload);
  return data;
}

/**
 * Retrieve the currently authenticated user profile.
 */
export async function getCurrentUser() {
  const { data } = await apiClient.get("/auth/me");
  return data;
}
