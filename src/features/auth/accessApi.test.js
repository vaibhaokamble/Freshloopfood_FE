import test from "node:test";
import assert from "node:assert/strict";
import { acceptInvitation, registerCustomer, inspectInvitation } from "./accessApi.js";
import { clearCsrfDetails } from "../../shared/api/httpClient.js";

test("staff signup sends the invitation and chosen credentials without choosing a role or store", async () => {
  clearCsrfDetails();
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return Response.json(url.endsWith("/csrf") ? { headerName: "X-CSRF-TOKEN", token: "csrf" }
      : { data: { email: "keeper@example.test", role: "MANAGER" } });
  };
  try {
    await inspectInvitation("private-code");
    const result = await acceptInvitation("private-code", { username: "keeper", password: "password-123456" });
    assert.equal(result.email, "keeper@example.test");
    const request = calls.find(call => call.url.endsWith("/invitations/accept"));
    assert.equal(request.options.headers["X-CSRF-TOKEN"], "csrf");
    assert.deepEqual(JSON.parse(request.options.body), {
      token: "private-code", account: { username: "keeper", password: "password-123456" },
    });
  } finally { globalThis.fetch = original; clearCsrfDetails(); }
});
test("customer signup uses the store link and preserves registration errors", async () => {
  clearCsrfDetails();
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return Response.json({ headerName: "X-CSRF-TOKEN", token: "csrf" });
    assert.deepEqual(JSON.parse(options.body), {
      storeId: "store-id", email: "customer@example.test", account: { username: "customer", password: "password-123456" },
    });
    return Response.json({ code: "ACCOUNT_EXISTS", message: "Already registered" }, { status: 409 });
  };
  try {
    await assert.rejects(registerCustomer("store-id", "customer@example.test",
      { username: "customer", password: "password-123456" }), error => error.code === "ACCOUNT_EXISTS");
  } finally { globalThis.fetch = original; clearCsrfDetails(); }
});
