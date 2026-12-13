"use client";

import { useState } from "react";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, Field, Modal } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";
import type { Role } from "@/admin/types";

export default function SettingsPage() {
  const {
    org,
    users,
    updateOrg,
    inviteUser,
    setUserStatus,
    canManageSettings,
    session,
    toast,
    changePassword,
  } = useAdmin();
  const [name, setName] = useState(org.name);
  const [defaultCpdRef, setDefaultCpdRef] = useState(org.defaultCpdRef);
  const [authorised, setAuthorised] = useState(org.signatories.authorised);
  const [academic, setAcademic] = useState(org.signatories.academic);
  const [accreditation, setAccreditation] = useState(org.signatories.accreditation);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("staff");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteEmailSent, setInviteEmailSent] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [busy, setBusy] = useState(false);
  const [orgSnapshot, setOrgSnapshot] = useState(org);
  if (org !== orgSnapshot) {
    setOrgSnapshot(org);
    setName(org.name);
    setDefaultCpdRef(org.defaultCpdRef);
    setAuthorised(org.signatories.authorised);
    setAcademic(org.signatories.academic);
    setAccreditation(org.signatories.accreditation);
  }

  const onChangePassword = async () => {
    if (!currentPassword || !password || password !== password2) {
      toast("error", "Enter current password and matching new passwords.");
      return;
    }
    if (password.length < 10) {
      toast("error", "New password must be at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      await changePassword(currentPassword, password);
      setCurrentPassword("");
      setPassword("");
      setPassword2("");
    } finally {
      setBusy(false);
    }
  };

  const passwordForm = (
    <div
      className="admin-card admin-card__body"
      style={{ marginTop: "1rem", maxWidth: 420 }}
    >
      <h2 className="admin-section-title">Change password</h2>
      <p className="admin-field__hint">Signed in as {session?.email}</p>
      <div style={{ display: "grid", gap: "0.85rem", marginTop: "0.85rem" }}>
        <Field label="Current password">
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </Field>
        <Field label="New password">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Field label="Confirm password">
          <input
            type="password"
            value={password2}
            onChange={(event) => setPassword2(event.target.value)}
          />
        </Field>
        <button
          type="button"
          className="admin-btn"
          disabled={busy}
          onClick={() => void onChangePassword()}
        >
          Update password
        </button>
      </div>
    </div>
  );

  if (!canManageSettings) {
    return (
      <>
        <Breadcrumbs
          items={[{ href: "/admin", label: "Dashboard" }, { label: "Account" }]}
        />
        <h1 className="admin-page-title">Account</h1>
        <p className="admin-page-lead" role="alert">
          Forbidden. Organisation settings and users are limited to admins.
        </p>
        {passwordForm}
      </>
    );
  }

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/admin", label: "Dashboard" }, { label: "Settings" }]}
      />
      <h1 className="admin-page-title">Settings</h1>
      <p className="admin-page-lead">
        Organisation details, certificate defaults, and users.
      </p>

      <div className="admin-split" style={{ marginTop: "1.25rem" }}>
        <form
          className="admin-card admin-card__body"
          style={{ display: "grid", gap: "0.85rem" }}
          onSubmit={(event) => {
            event.preventDefault();
            void updateOrg({
              name,
              defaultCpdRef,
              signatories: {
                authorised,
                academic,
                accreditation,
              },
            });
          }}
        >
          <h2 className="admin-section-title">Organisation</h2>
          <Field label="Name">
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field
            label="Logo"
            hint="Using the site logo unless a remote URL is set on the API."
          >
            <input value={org.logoUrl} readOnly />
          </Field>
          <Field label="Default CPD REF">
            <textarea
              value={defaultCpdRef}
              onChange={(event) => setDefaultCpdRef(event.target.value)}
            />
          </Field>
          <Field label="Certificate number format">
            <input value={org.certificateNumberHint} readOnly />
          </Field>
          <Field label="Authorised signatory">
            <textarea
              value={authorised}
              onChange={(event) => setAuthorised(event.target.value)}
            />
          </Field>
          <Field label="Academic / programme head">
            <textarea
              value={academic}
              onChange={(event) => setAcademic(event.target.value)}
            />
          </Field>
          <Field label="Accreditation line">
            <textarea
              value={accreditation}
              onChange={(event) => setAccreditation(event.target.value)}
            />
          </Field>
          <button type="submit" className="admin-btn">
            Save settings
          </button>
        </form>

        <div className="admin-card">
          <div
            className="admin-card__body"
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
            }}
          >
            <h2 className="admin-section-title">Users</h2>
            <button
              type="button"
              className="admin-btn admin-btn--sm"
              onClick={() => setInviteOpen(true)}
            >
              Invite user
            </button>
          </div>
          <div className="admin-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>
                      <Badge status={user.status} />
                    </td>
                    <td>
                      {user.status !== "deactivated" ? (
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() => void setUserStatus(user.id, "deactivated")}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() => void setUserStatus(user.id, "active")}
                        >
                          Reactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {passwordForm}

      <Modal
        open={inviteOpen}
        title="Invite user"
        onClose={() => {
          setInviteOpen(false);
          setInviteToken(null);
        }}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => {
                setInviteOpen(false);
                setInviteToken(null);
              }}
            >
              {inviteToken ? "Close" : "Cancel"}
            </button>
            {!inviteToken ? (
              <button
                type="button"
                className="admin-btn"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    if (!inviteName.trim() || !inviteEmail.trim()) return;
                    setBusy(true);
                    try {
                      const result = await inviteUser(
                        inviteName,
                        inviteEmail,
                        inviteRole,
                      );
                      setInviteToken(result?.token ?? null);
                      setInviteEmailSent(result?.emailSent ?? false);
                      setInviteName("");
                      setInviteEmail("");
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                Send invite
              </button>
            ) : null}
          </>
        }
      >
        {inviteToken ? (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <p>
              {inviteEmailSent
                ? "The invite link has been emailed to the user. You can also copy it below; it is shown only once."
                : "The invite email could not be sent, so share this link with the user yourself. It is shown only once."}
            </p>
            <code style={{ wordBreak: "break-all" }}>
              {`${window.location.origin}/admin/accept-invite?token=${encodeURIComponent(inviteToken)}`}
            </code>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => {
                const link = `${window.location.origin}/admin/accept-invite?token=${encodeURIComponent(inviteToken)}`;
                void navigator.clipboard.writeText(link);
                toast("success", "Invite link copied");
              }}
            >
              Copy invite link
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <Field label="Name">
              <input
                value={inviteName}
                onChange={(event) => setInviteName(event.target.value)}
              />
            </Field>
            <Field label="Email">
              <input
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </Field>
            <Field label="Role">
              <select
                value={inviteRole}
                onChange={(event) => setInviteRole(event.target.value as Role)}
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}
