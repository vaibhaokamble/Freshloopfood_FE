import { ApiError, apiRequest, clearCsrfDetails, getCsrfDetails } from "../../shared/api/httpClient.js";

export function currentUser(signal) { return apiRequest("/auth/me", { signal }); }

export async function signIn(username, password, access = "") {
  const csrf = await getCsrfDetails();
  const response = await fetch("/api/v1/auth/login", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/x-www-form-urlencoded", [csrf.headerName]: csrf.token },
    body: new URLSearchParams({ username, password, access }),
  });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message || "Sign in failed.", payload.code, [], response.status);
  clearCsrfDetails();
  return payload.data;
}

export async function signUp(storeName, username, email, password) {
  const csrf = await getCsrfDetails();
  const response = await fetch("/api/v1/auth/signup", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
    body: JSON.stringify({ storeName, username, email, password }),
  });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message || "Could not create your store.", payload.code,
    payload.fieldErrors || [], response.status);
  clearCsrfDetails();
  return { email };
}

export async function verifyEmail(email, code) {
  const csrf = await getCsrfDetails();
  const response = await fetch("/api/v1/auth/verify-email", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
    body: JSON.stringify({ email, code }),
  });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message || "Email verification failed.", payload.code,
    payload.fieldErrors || [], response.status);
  clearCsrfDetails();
}

export async function resendVerification(email) {
  const csrf = await getCsrfDetails();
  const response = await fetch("/api/v1/auth/resend-verification", {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
    body: JSON.stringify({ email }),
  });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message || "Could not send a verification code.",
    payload.code, payload.fieldErrors || [], response.status);
  clearCsrfDetails();
  return payload.message;
}

export async function signOut() {
  try {
    const csrf = await getCsrfDetails();
    const response = await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin",
      headers: { [csrf.headerName]: csrf.token } });
    if (!response.ok) throw new ApiError("Could not sign out. Please try again.", "LOGOUT_FAILED", [], response.status);
  }
  finally { clearCsrfDetails(); }
}

export async function requestPasswordReset(email) {
  return passwordResetRequest("/request-password-reset", { email });
}

export async function resetPassword(email, code, password, confirmation) {
  return passwordResetRequest("/reset-password", { email, code, password, confirmation });
}

async function passwordResetRequest(path, body) {
  const csrf = await getCsrfDetails();
  const response = await fetch("/api/v1/auth" + path, {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message || "Could not complete password reset.",
    payload.code, payload.fieldErrors || [], response.status);
  clearCsrfDetails();
  return payload.message;
}
