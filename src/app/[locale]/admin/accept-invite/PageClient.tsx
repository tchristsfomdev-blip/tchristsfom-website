"use client";

import Image from "next/image";
import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { Field, ToastHost } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";
import { ApiError } from "@/lib/api/client";

export default function AcceptInvitePage() {
  const router = useRouter();
  const { acceptInvite, theme, toast } = useAdmin();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    setError("");
    if (!token.trim()) {
      setError("This invite link is missing a token.");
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
      await acceptInvite(token.trim(), password, true);
      router.replace("/admin");
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not accept this invite.";
      setError(message);
      toast("error", message);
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
              <strong style={{ fontSize: 16 }}>Accept invite</strong>
              <p className="admin-page-lead">
                Choose a password to activate your admin account.
              </p>
            </div>
          </div>
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <Field label="New password" htmlFor="invite-password">
              <input
                id="invite-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={10}
              />
            </Field>
            <Field label="Confirm password" htmlFor="invite-confirm">
              <input
                id="invite-confirm"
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
              {loading ? "Saving…" : "Activate account"}
            </button>
          </div>
        </form>
      </div>
      <ToastHost />
    </div>
  );
}
