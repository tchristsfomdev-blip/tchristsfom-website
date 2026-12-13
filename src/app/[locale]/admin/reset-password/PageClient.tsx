"use client";

import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Field, ToastHost } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";
import { adminApi } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";

export default function ResetPasswordPage() {
  const { theme } = useAdmin();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    setError("");
    if (!token.trim()) {
      setError("This reset link is missing its token. Request a new one.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await adminApi.resetPassword(token.trim(), password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not reset your password. Try again.",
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
              <strong style={{ fontSize: 16 }}>Choose a new password</strong>
              <p className="admin-page-lead">
                You&apos;ll be signed out on other devices.
              </p>
            </div>
          </div>
          <div style={{ display: "grid", gap: "0.85rem" }}>
            {done ? (
              <p role="status">
                Your password has been changed. Sign in with the new one.
              </p>
            ) : (
              <>
                <Field label="New password" htmlFor="reset-password">
                  <input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={10}
                  />
                </Field>
                <Field label="Confirm password" htmlFor="reset-confirm">
                  <input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    minLength={10}
                  />
                </Field>
                {error ? (
                  <p className="admin-field__error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="admin-btn" disabled={loading}>
                  {loading ? "Saving…" : "Save new password"}
                </button>
              </>
            )}
            <Link
              href={done ? "/admin/login" : "/admin/forgot-password"}
              className={done ? "admin-btn" : "admin-btn admin-btn--ghost admin-btn--sm"}
            >
              {done ? "Go to sign in" : "Request a new link"}
            </Link>
          </div>
        </form>
      </div>
      <ToastHost />
    </div>
  );
}
