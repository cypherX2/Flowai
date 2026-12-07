
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FlowAILogo from "@/components/FlowAILogo";
import { createClient } from "@/app/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      router.replace("/app");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-glow login-glow-purple" />
      <div className="login-glow login-glow-green" />
      <div className="login-grid" />

      <nav className="login-nav">
        <FlowAILogo />
        <div className="login-nav-right">
          <span>Don't have an account?</span>
          <Link href="/signup" className="login-signup-link">
            Sign up
          </Link>
        </div>
      </nav>

      <section className="login-container">
        <div className="login-card">
          <div className="login-card-header">
            <div className="login-welcome-icon">✦</div>
            <h1>Welcome back</h1>
            <p>Sign in to continue building your workflows.</p>
          </div>

          <button type="button" className="google-button" disabled>
            <span className="google-icon">G</span>
            Google sign-in coming soon
          </button>

          <div className="login-divider">
            <span />
            <p>or continue with email</p>
            <span />
          </div>

          <form className="login-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

           
<div className="form-group">
  <div className="password-label">
    <label htmlFor="password">Password</label>
    <span>Forgot password?</span>
  </div>

  <div className="password-wrapper">
    <input
      id="password"
      type={showPassword ? "text" : "password"}
      placeholder="Enter your password"
      autoComplete="current-password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      required
    />
    <button
      type="button"
      className="show-password"
      onClick={() => setShowPassword(!showPassword)}
    >
      {showPassword ? "Hide" : "Show"}
    </button>
  </div>
</div>


            {error && (
              <p role="alert" style={{ color: "#dc4545", fontSize: 13 }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              <span>{loading ? "Signing in..." : "Sign in"}</span>
              <span>→</span>
            </button>
          </form>

          <div className="login-bottom">
            <span>New to FlowAI?</span>
            <Link href="/signup">Create an account</Link>
          </div>
        </div>

        <div className="security-note">
          <span>🔒</span>
          Your data is encrypted and securely stored.
        </div>
      </section>
    </main>
  );
}
