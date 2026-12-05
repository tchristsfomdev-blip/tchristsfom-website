"use client";

import { useState } from "react";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, Modal } from "@/admin/components/ui";
import { formatCertificateDate } from "@/admin/lib/format";
import { useAdmin } from "@/admin/store/AdminProvider";

export default function TermsPage() {
  const { terms, saveTermsDraft, publishTerms, canManageSettings } = useAdmin();
  const published = terms.find((item) => item.status === "published") ?? terms[0];
  const [content, setContent] = useState(published?.content ?? "");
  const [showOnCertificate, setShowOnCertificate] = useState(
    published?.showOnCertificate ?? false,
  );
  const [showOnVerification, setShowOnVerification] = useState(
    published?.showOnVerification ?? true,
  );
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!canManageSettings) {
    return (
      <>
        <Breadcrumbs
          items={[{ href: "/admin", label: "Dashboard" }, { label: "Terms" }]}
        />
        <h1 className="admin-page-title">Terms & conditions</h1>
        <p className="admin-page-lead" role="alert">
          Forbidden. Only admins can edit or publish terms.
        </p>
      </>
    );
  }

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/admin", label: "Dashboard" }, { label: "Terms & conditions" }]}
      />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h1 className="admin-page-title">Terms & conditions</h1>
          <p className="admin-page-lead">
            Draft, publish, and choose where terms appear.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => setPreview(true)}
          >
            Preview
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            disabled={busy}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  await saveTermsDraft(content, {
                    showOnCertificate,
                    showOnVerification,
                  });
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            Save draft
          </button>
          <button
            type="button"
            className="admin-btn"
            onClick={() => setConfirmPublish(true)}
          >
            Publish
          </button>
        </div>
      </div>

      <div className="admin-split" style={{ marginTop: "1.25rem" }}>
        <div
          className="admin-card admin-card__body"
          style={{ display: "grid", gap: "0.85rem" }}
        >
          <label className="admin-field">
            <span>Content</span>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              aria-label="Terms content"
              style={{ minHeight: 260 }}
            />
          </label>
          <p className="admin-field__hint">
            Simple HTML is supported: headings, bold, lists, and links.
          </p>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={showOnCertificate}
              onChange={(event) => setShowOnCertificate(event.target.checked)}
            />
            Show on certificate footer
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={showOnVerification}
              onChange={(event) => setShowOnVerification(event.target.checked)}
            />
            Show on verification page
          </label>
        </div>

        <div className="admin-card">
          <div className="admin-card__body">
            <h2 className="admin-section-title">Version history</h2>
          </div>
          <div className="admin-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Editor</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {terms.map((item) => (
                  <tr key={item.id}>
                    <td>v{item.version}</td>
                    <td>
                      <Badge status={item.status === "published" ? "issued" : "draft"} />
                    </td>
                    <td>{item.editor}</td>
                    <td>{formatCertificateDate(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={preview} title="Website preview" onClose={() => setPreview(false)}>
        <div dangerouslySetInnerHTML={{ __html: content }} />
      </Modal>

      <Modal
        open={confirmPublish}
        title="Publish these terms?"
        onClose={() => setConfirmPublish(false)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setConfirmPublish(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  try {
                    await publishTerms(content, {
                      showOnCertificate,
                      showOnVerification,
                    });
                    setConfirmPublish(false);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Publish
            </button>
          </>
        }
      >
        <p>
          The current draft becomes the live version for the verification page and
          certificate options.
        </p>
      </Modal>
    </>
  );
}
