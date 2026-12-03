import type React from "react";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { API_BASE_URL, extractApiError, setAccessToken, type TokenResponse } from "../api/client";

export interface LoginFormProps {
  onAuthSuccess: (data: TokenResponse) => void;
  googleConfigured?: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({ onAuthSuccess, googleConfigured = false }: LoginFormProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError(null);
    setInfoMsg(null);
  };

  const validate = (): string | null => {
    if (!EMAIL_RE.test(email.trim())) return "Please enter a valid email address.";
    if (mode === "register") {
      if (fullName.trim().length < 2) return "Full name (>= 2 chars) is required.";
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return "Password must be >= 8 characters and include a letter and a number.";
      }
    } else if (!password) {
      return "Please enter your password.";
    }
    return null;
  };

  const loginRequest = async (cleanEmail: string, rawPassword: string): Promise<TokenResponse> => {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: cleanEmail, password: rawPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(extractApiError(data, "Authentication failed."));
    return data as TokenResponse;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === "register") {
        const regRes = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: cleanEmail, password, full_name: fullName.trim() }),
        });
        const regData = await regRes.json().catch(() => ({}));
        if (!regRes.ok) throw new Error(extractApiError(regData, "Registration failed."));
      }
      const tokenData = await loginRequest(cleanEmail, password);
      setAccessToken(tokenData.access_token);
      onAuthSuccess(tokenData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMsg(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError("Enter a valid email address above first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      setInfoMsg(extractApiError(data, "Password reset is not configured."));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="st-glass mx-auto w-full max-w-md p-6" style={{ color: "var(--st-text)" }}>
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-[var(--st-glass-border)] p-1"
        style={{ backgroundColor: "var(--st-bg-elevated)" }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => switchMode("login")}
          className="rounded-md py-2 text-sm font-medium transition-colors"
          style={mode === "login" ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" } : { color: "var(--st-text-muted)" }}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => switchMode("register")}
          className="rounded-md py-2 text-sm font-medium transition-colors"
          style={mode === "register" ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" } : { color: "var(--st-text-muted)" }}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === "register" && (
          <div>
            <label htmlFor="st-fullname" className="mb-1 block text-xs font-medium" style={{ color: "var(--st-text-muted)" }}>
              Full Name
            </label>
            <input
              id="st-fullname"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Sneha Padhi"
              className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm"
              style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text)" }}
            />
          </div>
        )}

        <div>
          <label htmlFor="st-email" className="mb-1 block text-xs font-medium" style={{ color: "var(--st-text-muted)" }}>
            Work Email
          </label>
          <input
            id="st-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="engineer@sitetwin.local"
            className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm"
            style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text)" }}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="st-password" className="block text-xs font-medium" style={{ color: "var(--st-text-muted)" }}>
              Password
            </label>
            {mode === "login" && (
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="text-xs underline-offset-2 hover:underline disabled:opacity-50"
                style={{ color: "var(--st-accent)" }}
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="st-password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Min 8 chars, letter + digit" : "Enter password"}
              className="w-full rounded-lg border border-[var(--st-glass-border)] py-2 pl-3 pr-10 text-sm"
              style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text)" }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3 opacity-80 hover:opacity-100"
              style={{ color: "var(--st-text-muted)" }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border px-3 py-2 text-xs" style={{ color: "var(--st-danger)", borderColor: "var(--st-danger)" }}>
            {error}
          </p>
        )}

        {infoMsg && (
          <p role="status" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-brass)" }}>
            {infoMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg py-2.5 text-sm font-semibold transition-opacity hover:opacity-95 disabled:opacity-50"
          style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
        >
          {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
        </button>
      </form>

      <div className="mt-4 border-t border-[var(--st-glass-border)] pt-4">
        <button
          type="button"
          disabled={!googleConfigured || loading}
          title={googleConfigured ? "Continue with Google" : "Google OAuth client credentials are not configured"}
          className="w-full rounded-lg border border-[var(--st-glass-border)] py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text-muted)" }}
        >
          {googleConfigured ? "Sign in with Google" : "Sign in with Google (Not configured)"}
        </button>
      </div>
    </div>
  );
}

export default LoginForm;
