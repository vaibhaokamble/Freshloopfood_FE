export class ApiError extends Error {
  constructor(message, code, fieldErrors = [], status) {
    super(message);
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.status = status;
  }
}

let csrfDetails = null;

export async function getCsrfDetails() {
  if (!csrfDetails) {
    const response = await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
    if (!response.ok) throw new ApiError("Cannot prepare a secure request.", "CSRF_UNAVAILABLE", [], response.status);
    csrfDetails = await response.json();
  }
  return csrfDetails;
}

export function clearCsrfDetails() { csrfDetails = null; }

export async function apiRequest(
  path,
  { body, signal, method = "GET", headers = {} } = {},
) {
  let response;
  try {
    const csrf = method === "GET" ? null : await getCsrfDetails();
    response = await fetch("/api/v1" + path, {
      method,
      signal,
      credentials: "same-origin",
      headers: {
        ...(body === undefined || body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(csrf ? { [csrf.headerName]: csrf.token } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Cannot reach FreshLoop. Check that the backend is running, then try again.",
      "NETWORK_ERROR",
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw error;
    if (response.status >= 500) {
      throw new ApiError(
        "Cannot reach FreshLoop. Check that the backend is running, then try again.",
        "NETWORK_ERROR",
      );
    }
    throw new ApiError(
      "The server returned an unreadable response. Please try again.",
      "INVALID_RESPONSE",
    );
  }
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/me") window.dispatchEvent(new Event("freshloop:session-expired"));
    throw new ApiError(
      payload.message || "The request could not be completed.",
      payload.code,
      payload.fieldErrors,
      response.status,
    );
  }
  return payload.data;
}

export function listRecords(resource, filters, signal) {
  const parameters = new URLSearchParams();
  Object.entries(filters).forEach(([name, value]) => {
    if (value !== "" && value !== undefined) parameters.set(name, value);
  });
  return apiRequest("/" + resource + "?" + parameters, { signal });
}
