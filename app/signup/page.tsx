
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FlowAILogo from "@/components/FlowAILogo";
import { createClient } from "@/app/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        setError(error.message);
        return;
      }

      if (data.session) {
        router.replace("/app");
        router.refresh();
        return;
      }

      setSuccess(
        "Account created! Please check your email and confirm your address before signing in."
      );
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
          <span>Already have an account?</span>
          <Link href="/login" className="login-signup-link">
            Sign in
          </Link>
        </div>
      </nav>

      <section className="login-container">
        <div className="login-card signup-card">
          <div className="login-card-header">
            <div className="login-welcome-icon">✦</div>
            <h1>Create your account</h1>
            <p>Start automating your work with FlowAI.</p>
          </div>

          <button type="button" className="google-button" disabled>
            <span className="google-icon">G</span>
            Google sign-in coming soon
          </button>

          <div className="login-divider">
            <span />
            <p>OR CONTINUE WITH EMAIL</p>
            <span />
          </div>

          <form className="login-form" onSubmit={handleSignup}>
            <div className="form-group">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                type="text"
                placeholder="Your name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="signup-email">Email address</label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="signup-password">Password</label>
              <div className="password-wrapper">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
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

            <div className="form-group">
              <label htmlFor="confirm-password">Confirm password</label>
              <div className="password-wrapper">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="show-password"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" style={{ color: "#dc4545", fontSize: 13 }}>
                {error}
              </p>
            )}

            {success && (
              <p role="status" style={{ color: "#159b5b", fontSize: 13 }}>
                {success}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              <span>{loading ? "Creating account..." : "Create account"}</span>
              <span>→</span>
            </button>
          </form>

          <div className="login-bottom">
            <span>Already have an account?</span>
            <Link href="/login">Sign in</Link>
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
