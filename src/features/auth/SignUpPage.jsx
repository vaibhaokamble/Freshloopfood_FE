import { useState } from "react";
import { PasswordField } from "./AuthControls.jsx";
import AuthenticationLayout from "./AuthenticationLayout.jsx";
import { signUp } from "./authApi.js";

export default function SignUpPage({ onSignedUp, onSignIn }) {
  const [storeName, setStoreName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (password !== confirmation) { setError("Check the highlighted field below."); setFieldErrors({ confirmation: "Enter the same password in both fields." }); return; }
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    try { onSignedUp(await signUp(storeName, username, email, password)); }
    catch (failure) {
      setError(failure.message);
      setFieldErrors(Object.fromEntries((failure.fieldErrors || []).map(({ field, message }) => [field, message])));
    }
    finally { setSubmitting(false); }
  }

  return <AuthenticationLayout steps={["Your store", "Verify email", "Sign in"]}><section className="sign-in-card" aria-labelledby="sign-up-title">
    <span className="sign-in-kicker">Start a store</span>
    <h1 tabIndex={-1} id="sign-up-title">Create your store</h1>
    <p>Start with your store details. You’ll be its owner and can invite your team after signing in.</p>
    {error && <div className="sign-in-error" role="alert">{error}</div>}
    <form onSubmit={submit} aria-busy={submitting}>
      <fieldset className="fl-auth-form-section" disabled={submitting}><legend>01 / Your store</legend>
      <label htmlFor="store-name">Store name</label>
      <input id="store-name" name="storeName" aria-invalid={!!fieldErrors.storeName} aria-describedby={fieldErrors.storeName ? "store-name-error" : undefined} autoComplete="organization" maxLength={120} required value={storeName} onChange={event => setStoreName(event.target.value)} />
      {fieldErrors.storeName && <span id="store-name-error" className="field-error" role="alert">{fieldErrors.storeName}</span>}
      </fieldset><fieldset className="fl-auth-form-section" disabled={submitting}><legend>02 / Your owner account</legend>
      <label htmlFor="new-username">Username</label>
      <input id="new-username" name="username" aria-invalid={!!fieldErrors.username} aria-describedby={fieldErrors.username ? "username-help username-error" : "username-help"} autoComplete="username" minLength={3} maxLength={40} pattern="[A-Za-z0-9._-]+" required value={username} onChange={event => setUsername(event.target.value)} />
      <span className="field-help" id="username-help">3–40 letters, numbers, dots, underscores or hyphens.</span>
      {fieldErrors.username && <span id="username-error" className="field-error" role="alert">{fieldErrors.username}</span>}
      <label htmlFor="new-email">Email</label>
      <input id="new-email" name="email" aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-error" : undefined} type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} />
      {fieldErrors.email && <span id="email-error" className="field-error" role="alert">{fieldErrors.email}</span>}
      <PasswordField id="new-password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} help="Use 12–128 characters. A few memorable words work well." error={fieldErrors.password} disabled={submitting} />
      <PasswordField id="confirm-password" label="Confirm password" name="confirmPassword" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} error={fieldErrors.confirmation} disabled={submitting} />
      </fieldset>
      <button className="button primary" type="submit" disabled={submitting}>{submitting ? "Creating store…" : "Create store"}</button>
    </form>
    <p className="auth-switch">Already have an account? <button type="button" disabled={submitting} onClick={onSignIn}>Sign in</button></p>
  </section></AuthenticationLayout>;
}
