import assert from "node:assert/strict";
import test from "node:test";
import { signUp, verifyEmail, resendVerification, requestPasswordReset, resetPassword } from "./authApi.js";
import { clearCsrfDetails } from "../../shared/api/httpClient.js";

test("signup and OTP verification send matching backend fields and CSRF", async (t) => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = originalFetch; clearCsrfDetails(); });
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => url.endsWith("/csrf")
      ? { headerName: "X-CSRF-TOKEN", token: "test-token" }
      : { data: null } };
  };
  assert.deepEqual(await signUp("Corner Foods", "owner", "owner@example.com", "test-password"),
    { email: "owner@example.com" });
  await verifyEmail("owner@example.com", "012345");
  await resendVerification("owner@example.com");
  const signup = calls.find(call => call.url.endsWith("/signup"));
  assert.deepEqual(JSON.parse(signup.options.body), {
    storeName: "Corner Foods", username: "owner", email: "owner@example.com", password: "test-password",
  });
  const verification = calls.find(call => call.url.endsWith("/verify-email"));
  assert.deepEqual(JSON.parse(verification.options.body), { email: "owner@example.com", code: "012345" });
  const resend = calls.find(call => call.url.endsWith("/resend-verification"));
  assert.deepEqual(JSON.parse(resend.options.body), { email: "owner@example.com" });
  for (const request of [signup, verification, resend]) {
    assert.equal(request.options.headers["X-CSRF-TOKEN"], "test-token");
    assert.equal(request.options.credentials, "same-origin");
  }
});

test("resend exposes backend cooldown errors without reporting success", async (t) => {
  const originalFetch = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = originalFetch; clearCsrfDetails(); });
  globalThis.fetch = async url => url.endsWith("/csrf")
    ? { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "test-token" }) }
    : { ok: false, status: 429, json: async () => ({ code: "OTP_COOLDOWN", message: "Wait 60 seconds." }) };
  await assert.rejects(resendVerification("owner@example.com"), error =>
    error.code === "OTP_COOLDOWN" && error.status === 429 && error.message === "Wait 60 seconds.");
});

test("password reset uses distinct endpoints and includes code and confirmation", async (t) => {
  const originalFetch = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = originalFetch; clearCsrfDetails(); });
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => url.endsWith("/csrf")
      ? { headerName: "X-CSRF-TOKEN", token: "test-token" }
      : { message: "Password reset complete." } };
  };
  await requestPasswordReset("owner@example.com");
  assert.equal(await resetPassword("owner@example.com", "012345", "new-password-123", "new-password-123"),
    "Password reset complete.");
  const request = calls.find(call => call.url.endsWith("/request-password-reset"));
  assert.deepEqual(JSON.parse(request.options.body), { email: "owner@example.com" });
  const reset = calls.find(call => call.url.endsWith("/reset-password"));
  assert.deepEqual(JSON.parse(reset.options.body), {
    email: "owner@example.com", code: "012345", password: "new-password-123", confirmation: "new-password-123",
  });
  for (const call of [request, reset]) {
    assert.equal(call.options.headers["X-CSRF-TOKEN"], "test-token");
    assert.equal(call.options.method, "POST");
    assert.equal(call.options.credentials, "same-origin");
  }
});
