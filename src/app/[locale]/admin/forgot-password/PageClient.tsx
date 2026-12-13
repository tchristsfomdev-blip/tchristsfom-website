"use client";

import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Field, ToastHost } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";
import { adminApi } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";

export default function ForgotPasswordPage() {
  const { theme } = useAdmin();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      await adminApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? "Too many requests. Wait a few minutes, then try again."
          : "Could not send the reset email. Try again in a moment.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-root" data-theme={theme}>
      <div className="admin-login">
        <form className="admin-card admin-login__card" onSubmit={onSubmit} noValidate>
          <div className="admin-login__logo">
            <Image src="/images/logo.png" alt="" width={48} height={48} />
            <div>
              <strong style={{ fontSize: 16 }}>Forgot password</strong>
              <p className="admin-page-lead">
                We&apos;ll email you a link to choose a new password.
              </p>
            </div>
          </div>
          <div style={{ display: "grid", gap: "0.85rem" }}>
            {sent ? (
              <p role="status">
                If an active admin account uses <strong>{email.trim()}</strong>, a reset
                link is on its way. It expires in 1 hour.
              </p>
            ) : (
              <>
                <Field label="Email" htmlFor="forgot-email">
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </Field>
                {error ? (
                  <p className="admin-field__error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="admin-btn" disabled={loading}>
                  {loading ? "Sending…" : "Send reset link"}
                </button>
              </>
            )}
            <Link
              href="/admin/login"
              className="admin-btn admin-btn--ghost admin-btn--sm"
            >
              Back to sign in
            </Link>
          </div>
        </form>
      </div>
      <ToastHost />
    </div>
  );
}
