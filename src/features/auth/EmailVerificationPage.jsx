import { useEffect, useRef, useState } from "react";
import AuthenticationLayout from "./AuthenticationLayout.jsx";
import { resendVerification, verifyEmail } from "./authApi.js";

export default function EmailVerificationPage({ email: initialEmail, onVerified, onBack, onCodeSent }) {
  const [email, setEmail] = useState(initialEmail || "");
  const [requested, setRequested] = useState(!!initialEmail);
  const [remaining, setRemaining] = useState(initialEmail ? 60 : 0);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  async function send(event) {
    event.preventDefault();
    if (busy.current || remaining) return;
    busy.current = true;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const normalized = email.trim().toLowerCase();
      setNotice(await resendVerification(normalized));
      setEmail(normalized);
      setCode("");
      setRequested(true);
      setRemaining(60);
      onCodeSent?.(normalized);
    } catch (failure) {
      setError(failure.message);
      if (failure.code === "OTP_COOLDOWN") setRemaining(60);
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setError("");
    setSubmitting(true);
    try {
      await verifyEmail(email, code);
      onVerified();
    } catch (failure) {
      setError(failure.message);
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return <AuthenticationLayout><section className="sign-in-card verification-card" aria-labelledby="verify-email-title">
    <span className="sign-in-kicker">Almost there</span>
    <h1 id="verify-email-title">Verify your email</h1>
    <p>{requested ? <>Enter the six-digit code sent to <strong>{email}</strong>. It expires after 10 minutes.</>
      : "Enter the email address you used to sign up to request a new verification code."}</p>
    {error && <div className="sign-in-error" role="alert">{error}</div>}
    {notice && <div className="sign-in-notice" role="status">{notice}</div>}
    {!requested ? <form onSubmit={send}>
      <label htmlFor="recovery-email">Signup email</label>
      <input id="recovery-email" type="email" autoComplete="email" maxLength={254} required
        value={email} onChange={event => setEmail(event.target.value)} disabled={submitting} />
      <button className="button primary" disabled={submitting || remaining > 0}>
        {remaining ? `Try again in ${remaining}s` : submitting ? "Sending…" : "Send verification code"}
      </button>
    </form> : <><form onSubmit={submit}>
      <label htmlFor="verification-code">Verification code</label>
      <input
        id="verification-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        minLength={6}
        maxLength={6}
        placeholder="000000"
        required
        value={code}
        onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
      />
      <button className="button primary" type="submit" disabled={submitting || code.length !== 6}>
        {submitting ? "Verifying…" : "Verify email"}
      </button>
    </form>
    <p className="auth-switch"><button type="button" onClick={send} disabled={submitting || remaining > 0}>
      {remaining ? `Resend code in ${remaining}s` : "Resend code"}
    </button></p>
    <p className="field-help">Five incorrect attempts lock the current code. Request a new code to try again.</p>
    <p className="auth-switch"><button type="button" disabled={submitting}
      onClick={() => { setRequested(false); setError(""); setNotice(""); setCode(""); }}>Use another email</button></p>
    </>}
    <p className="auth-switch"><button type="button" disabled={submitting} onClick={onBack}>Back to sign in</button></p>
  </section></AuthenticationLayout>;
}
