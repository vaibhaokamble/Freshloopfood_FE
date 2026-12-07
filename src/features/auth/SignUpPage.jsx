import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import AuthenticationLayout from "./AuthenticationLayout.jsx";
import { signUp } from "./authApi.js";

export default function SignUpPage({ onSignedUp, onSignIn }) {
  const [storeName, setStoreName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (password !== confirmation) { setError("Passwords do not match."); return; }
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

  return <AuthenticationLayout><section className="sign-in-card" aria-labelledby="sign-up-title">
    <span className="sign-in-kicker">Start a store</span>
    <h1 id="sign-up-title">Create your store</h1>
    <p>Your account will be the store owner with ADMIN access.</p>
    {error && <div className="sign-in-error" role="alert">{error}</div>}
    <form onSubmit={submit}>
      <label htmlFor="store-name">Store name</label>
      <input id="store-name" name="storeName" autoComplete="organization" maxLength={120} required value={storeName} onChange={event => setStoreName(event.target.value)} />
      <label htmlFor="new-username">Username</label>
      <input id="new-username" name="username" autoComplete="username" minLength={3} maxLength={40} pattern="[A-Za-z0-9._-]+" required value={username} onChange={event => setUsername(event.target.value)} />
      {fieldErrors.username && <span className="field-error" role="alert">{fieldErrors.username}</span>}
      <label htmlFor="new-email">Email</label>
      <input id="new-email" name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} />
      {fieldErrors.email && <span className="field-error" role="alert">{fieldErrors.email}</span>}
      <label htmlFor="new-password">Password</label>
      <div className="password-control"><input id="new-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      <label htmlFor="confirm-password">Confirm password</label>
      <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} />
      <button className="button primary" type="submit" disabled={submitting}>{submitting ? "Creating store…" : "Create store"}</button>
    </form>
    <p className="auth-switch">Already have an account? <button type="button" onClick={onSignIn}>Sign in</button></p>
  </section></AuthenticationLayout>;
}
