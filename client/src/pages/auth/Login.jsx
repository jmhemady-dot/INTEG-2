import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { Shell, ErrorText } from "../../components/auth/AuthShell";
import GoogleOption from "../../components/auth/GoogleOption";
import { errorMessage } from "../../utils/authError";

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resetUrl = import.meta.env.VITE_PASSWORD_RESET_URL;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", { email, password });
      navigate(data.user?.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return <Shell mode="login"><div className="cp-card cp-auth-card">
    <h2>Welcome Back!</h2>
    <p>Log in to your Campus Prints account</p>
    {import.meta.env.VITE_GOOGLE_CLIENT_ID && <p>Sign in with your Google account or ADNU Prints password.</p>}
    <GoogleOption />
    <ErrorText message={error} />
    <form onSubmit={submit}>
      <label className="cp-field">School Email Address<input type="email" placeholder="Enter your school email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="cp-field">Password<input type="password" placeholder="Enter your password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {resetUrl ? <a className="cp-forgot" href={resetUrl}>Forgot password?</a> :
        <button className="cp-forgot" type="button" disabled title="Password recovery is not configured">Forgot password?</button>}
      <button className="cp-button cp-fill" disabled={busy}>{busy ? "Logging in…" : "Log In"}</button>
    </form>
    <p className="cp-auth-switch">Don't have an account? <Link to="/register">Create an account</Link></p>
    <p className="cp-note">Your campus printing companion.</p>
  </div></Shell>;
}
