import { useState } from "react";
import { AccountTypePicker, PasswordField } from "./AuthControls.jsx";
import { signIn } from "./authApi.js";
import AuthenticationLayout from "./AuthenticationLayout.jsx";

export default function SignInPage({ onSignedIn, onCreateStore, onJoin, onVerifyEmail, onForgotPassword, notice, sessionExpired }) {
  const [access, setAccess] = useState("ADMIN");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try { onSignedIn(await signIn(username, password, access)); }
    catch (failure) { setError(failure.message); }
    finally { setSubmitting(false); }
  }

  return <AuthenticationLayout audience={access}><section className="sign-in-card" aria-labelledby="sign-in-title">
      <span className="sign-in-kicker">WELCOME BACK</span>
      <h1 tabIndex={-1} id="sign-in-title">Good to see you again.</h1>
      <p>Choose your role, then sign in to pick up where you left off.</p>
      {sessionExpired && <div className="sign-in-notice" role="status">Your session ended. Sign in to continue.</div>}
      {notice && <div className="sign-in-notice" role="status">{notice}</div>}
      {error && <div className="sign-in-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <AccountTypePicker value={access} onChange={setAccess} disabled={submitting} />
        <label htmlFor="username">Username</label>
        <input id="username" name="username" disabled={submitting} autoComplete="username" required value={username} onChange={event => setUsername(event.target.value)} />
        <PasswordField id="password" name="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} disabled={submitting} />
        <p className="auth-switch auth-forgot"><button type="button" disabled={submitting} onClick={onForgotPassword}>Forgot password?</button></p>
        <button className="button primary" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
      </form>
      <div className="fl-auth-options">
        <p className="auth-switch">Opening your own store? <button type="button" disabled={submitting} onClick={onCreateStore}>Create a store</button></p>
        <p className="auth-switch">Have an invitation or store link? <button type="button" disabled={submitting} onClick={onJoin}>Join your store</button></p>
        <details className="fl-auth-help"><summary>Need to finish setting up your account?</summary><p className="auth-switch">Activate your account using the code in your email. <button type="button" disabled={submitting} onClick={onVerifyEmail}>Verify your email</button></p></details>
      </div>
    </section>
  </AuthenticationLayout>;
}
