"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  CreditCard,
  FileText,
  ChartNoAxesCombined,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const features = [
  {
    icon: FileCheck2,
    title: "Request & Approval",
  },
  {
    icon: CreditCard,
    title: "Payment Processing",
  },
  {
    icon: FileText,
    title: "IOU Management",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports & Audit",
  },
];

function getLandingRoute(roles: string[] = []): string {
  if (roles.includes("Admin")) return "/dashboard";
  if (roles.includes("Auditor")) return "/dashboard/audit";
  if (roles.includes("Financial User")) return "/dashboard/finance";
  if (roles.includes("Approver")) return "/dashboard/approvals";
  if (roles.includes("Company User")) return "/dashboard/company-user";
  return "/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.message || "Unable to sign in. Please try again.");
        setLoading(false);
        return;
      }

      if (data.token) {
        localStorage.setItem("petty_cash_token", data.token);
      }
      if (data.user) {
        localStorage.setItem("petty_cash_user", JSON.stringify(data.user));
      }

      const targetRoute = getLandingRoute(data.user?.roles);
      router.push(targetRoute);
    } catch {
      setErrorMessage(
        "Cannot reach the server. Make sure the backend is running on port 5000."
      );
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        {/* Left promotional panel */}
        <section className="login-hero">
          <div className="hero-content">
            <h1 className="hero-title">
              Petty Cash <span>System</span>
            </h1>

            <div className="feature-list">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div className="feature-item" key={feature.title}>
                    <span className="feature-icon">
                      <Icon size={23} strokeWidth={1.8} />
                    </span>

                    <span>{feature.title}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right login panel */}
        <section className="login-form-panel">
          <div className="login-content">
            <div className="brand-logo" aria-hidden="true">
              <svg
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M17 15C9 16 7 8 7 8C17 7 21 12 17 15Z"
                  fill="#249E94"
                />
                <path
                  d="M21 16C21 6 29 3 29 3C32 13 27 17 21 16Z"
                  fill="#3BC1A8"
                />
                <path
                  d="M32 12C32 6 38 3 42 8C46 13 39 18 32 12Z"
                  fill="#E8B72D"
                />
                <path
                  d="M14 19L25 14L29 23L18 28Z"
                  fill="#16875E"
                />
                <path
                  d="M16 24H47C51 24 54 27 54 31V49C54 53 51 56 47 56H17C12 56 9 52 9 47V31C9 27 12 24 16 24Z"
                  fill="#176849"
                />
                <path
                  d="M9 31H50C54 31 57 34 57 38V45H44C39 45 36 42 36 38C36 34 39 31 44 31H54"
                  fill="#249E94"
                />
                <path
                  d="M44 34H57V45H44C39 45 36 42 36 38C36 36 39 34 44 34Z"
                  fill="#176849"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <circle cx="45" cy="39.5" r="2" fill="#FFFFFF" />
              </svg>
            </div>

            <h2 className="login-heading">Petty Cash System</h2>

            <form className="login-form" onSubmit={handleSubmit}>
              {errorMessage && (
                <div role="alert" className="login-error">
                  {errorMessage}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email</label>

                <div className="input-wrapper">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="field-icon"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <path d="M4 7L12 13L20 7" />
                  </svg>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group password-group">
                <label htmlFor="password">Password</label>

                <div className="input-wrapper">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="field-icon"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <path d="M3 3L21 21" />
                        <path d="M10.6 10.6A2 2 0 0 0 13.4 13.4" />
                        <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 5 9 7a11 11 0 0 1-3 4" />
                        <path d="M6.2 6.2C3.9 7.8 2.4 10 2 12c.5 2 4 7 10 7 1.3 0 2.5-.3 3.5-.8" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <path d="M2 12S5.5 5 12 5s10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  className="forgot-password"
                  onClick={() => {}}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                className="sign-in-button"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>

              <div className="login-divider">
  <span>OR</span>
</div>

<div className="create-account-box">
  <p>Don&apos;t have an account?</p>
  <button
    type="button"
    className="create-account-button"
    onClick={() => router.push("/register")}
  >
    Create Account &rarr;
  </button>
</div>

            </form>

            

            <footer className="login-footer">
              <span>Need help?</span>
              <button type="button" onClick={() => {}}>
                Contact your administrator
              </button>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}