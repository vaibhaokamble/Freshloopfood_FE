import { useEffect, useState } from "react";
import { PasswordField } from "./AuthControls.jsx";
import AuthenticationLayout from "./AuthenticationLayout.jsx";
import { inspectInvitation, acceptInvitation, customerStore, registerCustomer, roleLabels, linkValue } from "./accessApi.js";

export default function JoinAccountPage({ onRegistered, onBack }) {
  const initial = new URLSearchParams(window.location.hash.slice(1));
  const [kind, setKind] = useState(initial.has("store") ? "customer" : "invitation");
  const [code, setCode] = useState(initial.get("invite") || initial.get("store") || "");
  const [details, setDetails] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  async function inspect(value = code, mode = kind) {
    setBusy(true); setError(""); setDetails(null);
    const identifier = linkValue(value, mode === "customer" ? "store" : "invite");
    try {
      const result = mode === "customer" ? await customerStore(identifier) : await inspectInvitation(identifier);
      setCode(identifier);
      setDetails(mode === "customer" ? { storeName: result.name, role: "CUSTOMER" } : result);
    } catch (failure) { setError(failure.message); setFieldErrors(Object.fromEntries((failure.fieldErrors || []).map(({ field, message }) => [field.replace(/^account\./, ""), message]))); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (code) inspect(); }, []);
  async function submit(event) {
    event.preventDefault();
    if (password !== confirmation) { setError("Check the highlighted field below."); setFieldErrors({ confirmation: "Enter the same password in both fields." }); return; }
    setBusy(true); setError(""); setFieldErrors({});
    try {
      const account = { username, password };
      const result = kind === "customer" ? await registerCustomer(code, email, account) : await acceptInvitation(code, account);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      onRegistered(result);
    } catch (failure) { setError(failure.message); setFieldErrors(Object.fromEntries((failure.fieldErrors || []).map(({ field, message }) => [field.replace(/^account\./, ""), message]))); }
    finally { setBusy(false); }
  }
  return <AuthenticationLayout steps={["Find your store", "Your account", "Verify email"]} currentStep={details ? 1 : 0} audience={details?.role || (kind === "customer" ? "CUSTOMER" : undefined)}><section className="sign-in-card" aria-labelledby="join-title">
    <span className="sign-in-kicker">BETTER TOGETHER</span>
    <h1 tabIndex={-1} id="join-title">{details ? "Make yourself at home." : "Join your store."}</h1>
    <p>{details ? "Your store and role are ready. Choose your sign-in details below." : "Start with the link shared by your store. We’ll help you find the right place."}</p>
    {error && <p className="sign-in-error" role="alert">{error}</p>}
    {!details ? <form onSubmit={event => { event.preventDefault(); inspect(); }}>
      <label htmlFor="account-kind">Who are you joining as?</label>
      <select id="account-kind" value={kind} disabled={busy} onChange={event => { setKind(event.target.value); setCode(""); setError(""); }}>
        <option value="invitation">Storekeeper, cashier or supplier</option>
        <option value="customer">Customer</option>
      </select>
      <p>{kind === "customer" ? "Ask the store for its customer signup link." : "Ask the store owner for your personal invitation link. Your invitation includes your role."}</p>
      <label htmlFor="join-code">{kind === "customer" ? "Store signup link or store code" : "Invitation link or code"}</label>
      <input id="join-code" disabled={busy} required value={code} onChange={event => setCode(event.target.value)} autoComplete="off" />
      <button className="button primary" disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
    </form> : <form onSubmit={submit}>
      <div className="fl-auth-identity">Your store<br /><strong>{details.storeName}</strong><br />Joining as <strong>{roleLabels[details.role]}</strong></div>
      {details.email ? <p>Verification email will be sent to <strong>{details.email}</strong></p> : <>
        <label htmlFor="join-email">Your email</label>
        <input id="join-email" disabled={busy} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "join-email-error" : undefined} type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
        {fieldErrors.email && <span id="join-email-error" className="field-error" role="alert">{fieldErrors.email}</span>}
      </>}
      <label htmlFor="join-username">Choose a username</label>
      <input id="join-username" disabled={busy} aria-invalid={!!fieldErrors.username} aria-describedby={fieldErrors.username ? "join-username-help join-username-error" : "join-username-help"} autoComplete="username" minLength={3} maxLength={40} pattern="[A-Za-z0-9._-]+" required value={username} onChange={event => setUsername(event.target.value)} />
      {fieldErrors.username && <span id="join-username-error" className="field-error" role="alert">{fieldErrors.username}</span>}
      <span className="field-help" id="join-username-help">3–40 letters, numbers, dots, underscores or hyphens.</span>
      <PasswordField id="join-password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} help="Use 12–128 characters. Choose a password just for your account." error={fieldErrors.password} />
      <PasswordField id="join-confirmation" label="Confirm password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} error={fieldErrors.confirmation} />
      <button className="button primary" disabled={busy}>{busy ? "Creating account…" : "Create account and verify email"}</button>
      <button className="text-button" type="button" disabled={busy} onClick={() => { setDetails(null); setFieldErrors({}); setError(""); }}>Use a different link</button>
    </form>}
    <p className="auth-switch"><button type="button" disabled={busy} onClick={onBack}>Back to sign in</button></p>
  </section></AuthenticationLayout>;
}
