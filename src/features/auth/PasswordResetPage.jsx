import { useEffect, useRef, useState } from "react";
import AuthenticationLayout from "./AuthenticationLayout.jsx";
import { requestPasswordReset, resetPassword } from "./authApi.js";

export default function PasswordResetPage({ onComplete, onBack }) {
  const [email, setEmail] = useState("");
  const [requested, setRequested] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  function showError(failure) {
    setError(failure.fieldErrors?.length
      ? [...new Set(failure.fieldErrors.map(field => field.message))].join(" ")
      : failure.message);
  }

  async function send(event) {
    event.preventDefault();
    if (busy.current || remaining > 0) return;
    busy.current = true;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const normalized = email.trim().toLowerCase();
      setNotice(await requestPasswordReset(normalized));
      setEmail(normalized);
      setRequested(true);
      setCode("");
      setRemaining(60);
    } catch (failure) {
      showError(failure);
      if (failure.code === "RESET_COOLDOWN") setRemaining(60);
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must be at most 72 UTF-8 bytes. Try a shorter password."); return;
    }
    busy.current = true;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const message = await resetPassword(email, code, password, confirmation);
      setPassword("");
      setConfirmation("");
      setCode("");
      onComplete(message);
    } catch (failure) { showError(failure); }
    finally { busy.current = false; setSubmitting(false); }
  }

  return <AuthenticationLayout><section className="sign-in-card" aria-labelledby="password-reset-title">
    <span className="sign-in-kicker">Account recovery</span>
    <h1 id="password-reset-title">Reset your password</h1>
    <p>{requested ? <>Enter the reset code sent to <strong>{email}</strong> and choose a new password. The code expires after 10 minutes.</>
      : "Enter your registered email to request a password reset code."}</p>
    {error && <div className="sign-in-error" role="alert">{error}</div>}
    {notice && <div className="sign-in-notice" role="status">{notice}</div>}
    {!requested ? <form onSubmit={send}>
      <label htmlFor="reset-email">Registered email</label>
      <input id="reset-email" type="email" autoComplete="email" required maxLength={254}
        disabled={submitting} value={email} onChange={event => setEmail(event.target.value)} />
      <button className="button primary" disabled={submitting || remaining > 0}>
        {remaining ? `Try again in ${remaining}s` : submitting ? "Sending…" : "Send reset code"}
      </button>
    </form> : <>
      <form onSubmit={submit}>
        <label htmlFor="reset-code">Reset code</label>
        <input id="reset-code" name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6}" minLength={6} maxLength={6} required disabled={submitting}
          value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
        <label htmlFor="reset-password">New password</label>
        <input id="reset-password" type="password" autoComplete="new-password" minLength={12} maxLength={72}
          required disabled={submitting} value={password} onChange={event => setPassword(event.target.value)} />
        <span className="field-help">At least 12 characters, up to 72 UTF-8 bytes</span>
        <label htmlFor="reset-confirmation">Confirm new password</label>
        <input id="reset-confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72}
          required disabled={submitting} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
        <button className="button primary" disabled={submitting || code.length !== 6}>
          {submitting ? "Resetting…" : "Reset password"}
        </button>
      </form>
      <p className="auth-switch"><button type="button" onClick={send} disabled={submitting || remaining > 0}>
        {remaining ? `Resend code in ${remaining}s` : "Resend reset code"}
      </button></p>
      <p className="field-help">Five incorrect codes lock the current code. Request a new code to try again.</p>
      <p className="auth-switch"><button type="button" disabled={submitting}
        onClick={() => { setRequested(false); setCode(""); setPassword(""); setConfirmation(""); setError(""); setNotice(""); }}>Use another email</button></p>
    </>}
    <p className="auth-switch"><button type="button" onClick={onBack} disabled={submitting}>Back to sign in</button></p>
  </section></AuthenticationLayout>;
}
