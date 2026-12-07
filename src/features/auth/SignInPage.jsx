import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn } from "./authApi.js";
import AuthenticationLayout from "./AuthenticationLayout.jsx";

export default function SignInPage({ onSignedIn, onCreateStore, onVerifyEmail, onForgotPassword, notice, sessionExpired }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try { onSignedIn(await signIn(username, password)); }
    catch (failure) { setError(failure.message); }
    finally { setSubmitting(false); }
  }

  return <AuthenticationLayout><section className="sign-in-card" aria-labelledby="sign-in-title">
      <span className="sign-in-kicker">Store workspace</span>
      <h1 id="sign-in-title">Sign in</h1>
      <p>Open your store’s stock, sales and risk workspace.</p>
      {sessionExpired && <div className="sign-in-notice" role="status">Your session ended. Sign in to continue.</div>}
      {notice && <div className="sign-in-notice" role="status">{notice}</div>}
      {error && <div className="sign-in-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" required value={username} onChange={event => setUsername(event.target.value)} />
        <label htmlFor="password">Password</label>
        <div className="password-control"><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        <button className="button primary" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="auth-switch"><button type="button" onClick={onForgotPassword}>Forgot password?</button></p>
      <p className="auth-switch">New store owner? <button type="button" onClick={onCreateStore}>Create a store</button></p>
      <p className="auth-switch">Account not verified? <button type="button" onClick={onVerifyEmail}>Verify your email</button></p>
    </section>
  </AuthenticationLayout>;
}
