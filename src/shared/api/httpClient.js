export class ApiError extends Error {
  constructor(message, code, fieldErrors = [], status) {
    super(message);
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.status = status;
  }
}

export async function apiRequest(
  path,
  { body, signal, method = "GET", headers = {} } = {},
) {
  let response;
  try {
    response = await fetch("/api/v1" + path, {
      method,
      signal,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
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
