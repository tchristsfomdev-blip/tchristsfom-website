"use client";

import Image from "next/image";
import { Link, useRouter } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, ToastHost } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";

// Demo logins exist only in seeded dev databases; never pre-fill or show them in production.
const isDev = process.env.NODE_ENV !== "production";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, loginFailures, session, ready, theme } = useAdmin();
  const [email, setEmail] = useState(isDev ? "admin@tchrists.com" : "");
  const [password, setPassword] = useState(isDev ? "Admin123!" : "");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && session) router.replace("/admin");
  }, [ready, router, session]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    const result = await login(email, password, remember);
    setLoading(false);
    if (result === "locked") {
      setError("Too many attempts. Wait a moment, then try again.");
      return;
    }
    if (result === "unreachable") {
      setError(
        "Unable to reach the API. Check that it is running and that this site origin is allowed.",
      );
      return;
    }
    if (result === "invalid") {
      setError("Those details don’t match. Check your email and password.");
      return;
    }
    router.replace("/admin");
  };

  return (
    <div className="admin-root" data-theme={theme}>
      <div className="admin-login">
        <form className="admin-card admin-login__card" onSubmit={onSubmit} noValidate>
          <div className="admin-login__logo">
            <Image src="/images/logo.png" alt="" width={48} height={48} />
            <div>
              <strong style={{ fontSize: 16 }}>TchristsFoM Admin</strong>
              <p className="admin-page-lead">
                Sign in to manage students and certificates.
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gap: "0.85rem" }}>
            <Field
              label="Email"
              htmlFor="admin-email"
              error={error && !password ? error : undefined}
            >
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="admin-password">
              <div style={{ position: "relative" }}>
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  style={{ paddingRight: "2.75rem" }}
                />
                <button
                  type="button"
                  className="admin-btn admin-btn--ghost admin-btn--sm"
                  style={{ position: "absolute", right: 4, top: 4 }}
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "1rem",
                fontSize: 12,
              }}
            >
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                Remember me
              </label>
              <Link
                href="/admin/forgot-password"
                className="admin-btn admin-btn--ghost admin-btn--sm"
              >
                Forgot password
              </Link>
            </div>
            {error ? (
              <p className="admin-field__error" role="alert">
                {error}
              </p>
            ) : null}
            {loginFailures >= 3 && loginFailures < 5 ? (
              <p className="admin-field__hint">
                {5 - loginFailures} attempt{5 - loginFailures === 1 ? "" : "s"} left
                before a short lockout.
              </p>
            ) : null}
            <button
              type="submit"
              className="admin-btn"
              disabled={loading || loginFailures >= 5}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
            {isDev ? (
              <p className="admin-field__hint">
                Demo: admin@tchrists.com / Admin123! or staff@tchrists.com / Staff123!
              </p>
            ) : null}
          </div>
        </form>
      </div>
      <ToastHost />
    </div>
  );
}
