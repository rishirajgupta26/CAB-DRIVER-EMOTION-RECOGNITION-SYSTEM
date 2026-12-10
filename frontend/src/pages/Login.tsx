
import { useState, type FormEvent } from "react";
import { loginUser, type LoginResponse } from "../services/auth";
import "./Login.css";

interface LoginProps {
  onLogin: (response: LoginResponse) => void;
}

function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser({ email, password });
      onLogin(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to login. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand-icon">⌁</div>

        <h1>DriveSafe</h1>
        <p className="login-subtitle">AI Driver Monitoring System</p>

        <div className="login-heading">
          <h2>Welcome Back</h2>
          <p>Sign in to access your monitoring dashboard.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <div className="login-footer">
          <span className="status-dot"></span>
          Secure authentication powered by DriveSafe
        </div>
      </div>
    </div>
  );
}

export default Login;
