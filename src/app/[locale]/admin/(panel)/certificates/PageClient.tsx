"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { CertificatePreview } from "@/admin/components/CertificatePreview";
import { Field, Modal } from "@/admin/components/ui";
import { useAdmin } from "@/admin/store/AdminProvider";
import { adminApi } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";

export default function CertificateGeneratorPage() {
  const search = useSearchParams();
  const {
    students,
    records,
    certifications,
    org,
    issueCertificate,
    bulkIssueCertificates,
    previewCertificate,
    toast,
  } = useAdmin();
  const [downloading, setDownloading] = useState(false);
  const initialStudent = search.get("student") ?? students[0]?.id ?? "";
  const initialRecord = search.get("record") ?? "";
  const [studentId, setStudentId] = useState(initialStudent);
  const [recordId, setRecordId] = useState(
    initialRecord ||
      records.find((record) => record.studentId === initialStudent)?.id ||
      "",
  );
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const studentRecords = records.filter((record) => record.studentId === studentId);
  const record = records.find((item) => item.id === recordId) ?? studentRecords[0];
  const student = students.find((item) => item.id === studentId);
  const programme = certifications.find((item) => item.id === record?.certificationId);

  const selectionKey = `${student?.id ?? ""}:${record?.id ?? ""}`;
  const baseline = {
    studentName: student?.name ?? "",
    certification: programme?.title ?? "",
    duration: record?.duration ?? "",
    completionDate: record?.completionDate ?? "",
    certificateNo: record?.certificateNo ?? "",
    cpdRef: record?.cpdRef || org.defaultCpdRef,
    authorised: org.signatories.authorised,
    academic: org.signatories.academic,
    accreditation: org.signatories.accreditation,
  };
  const [applied, setApplied] = useState<{
    key: string;
    fields: typeof baseline;
  } | null>(null);
  const fields = applied?.key === selectionKey ? applied.fields : baseline;

  useEffect(() => {
    if (!student?.id || !record?.id) return;

    let cancelled = false;
    const key = `${student.id}:${record.id}`;
    void previewCertificate(student.id, record.id)
      .then((data) => {
        if (cancelled) return;
        setApplied({
          key,
          fields: {
            studentName: data.studentName,
            certification: data.certification,
            duration: data.duration,
            completionDate: data.completionDate,
            certificateNo: data.certificateNo,
            cpdRef: data.cpdRef,
            authorised: data.signatories.authorised || org.signatories.authorised,
            academic: data.signatories.academic || org.signatories.academic,
            accreditation:
              data.signatories.accreditation || org.signatories.accreditation,
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setApplied({
          key,
          fields: {
            studentName: student.name,
            certification: programme?.title ?? "",
            duration: record.duration,
            completionDate: record.completionDate,
            certificateNo: record.certificateNo,
            cpdRef: record.cpdRef || org.defaultCpdRef,
            authorised: org.signatories.authorised,
            academic: org.signatories.academic,
            accreditation: org.signatories.accreditation,
          },
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    org.defaultCpdRef,
    org.signatories.academic,
    org.signatories.accreditation,
    org.signatories.authorised,
    previewCertificate,
    programme?.title,
    record,
    student,
  ]);

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/admin", label: "Dashboard" },
          { label: "Certificate generator" },
        ]}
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
          <h1 className="admin-page-title">Certificate generator</h1>
          <p className="admin-page-lead">
            Official A4 portrait CPD format. Download PDF builds the certificate on the
            server from the saved record, so it looks the same in every browser.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn--secondary"
          onClick={() => setBulkOpen(true)}
        >
          Issue for multiple records
        </button>
      </div>

      <div className="admin-split" style={{ marginTop: "1.25rem" }}>
        <form
          className="admin-card admin-card__body"
          style={{ display: "grid", gap: "0.85rem" }}
        >
          <Field label="Student">
            <select
              value={studentId}
              onChange={(event) => {
                setStudentId(event.target.value);
                const next = records.find(
                  (item) => item.studentId === event.target.value,
                );
                setRecordId(next?.id ?? "");
              }}
            >
              {students.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Certification record">
            <select
              value={record?.id ?? ""}
              onChange={(event) => setRecordId(event.target.value)}
            >
              {studentRecords.map((item) => (
                <option key={item.id} value={item.id}>
                  {certifications.find((cert) => cert.id === item.certificationId)?.title}{" "}
                  · {(item.certificateNo || item.id).slice(-12)}
                </option>
              ))}
            </select>
          </Field>
          {(
            [
              ["studentName", "Student name"],
              ["certification", "Certification"],
              ["duration", "Duration"],
              ["completionDate", "Completion date"],
              ["certificateNo", "Certificate number"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <input
                type={key === "completionDate" ? "date" : "text"}
                value={fields[key]}
                onChange={(event) =>
                  setApplied({
                    key: selectionKey,
                    fields: { ...fields, [key]: event.target.value },
                  })
                }
              />
            </Field>
          ))}
          <Field
            label="CPD reference"
            hint="Shown under CPD / Accreditation Reference. Separate values with / or new lines (e.g. UKLRS:155425 / UKRLP:10081887)."
          >
            <textarea
              rows={3}
              value={fields.cpdRef}
              onChange={(event) =>
                setApplied({
                  key: selectionKey,
                  fields: { ...fields, cpdRef: event.target.value },
                })
              }
            />
          </Field>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="admin-btn"
              disabled={busy || !record}
              onClick={() => {
                if (!record) return;
                void (async () => {
                  setBusy(true);
                  try {
                    await issueCertificate(record.id);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Issue / save to student record
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              disabled={downloading || !record}
              onClick={() => {
                if (!record) return;
                void (async () => {
                  setDownloading(true);
                  try {
                    await adminApi.downloadCertificatePdf(
                      record.id,
                      record.certificateNo,
                    );
                  } catch (error) {
                    toast(
                      "error",
                      error instanceof ApiError && error.status === 404
                        ? "This certificate record no longer exists."
                        : "Could not download the PDF. Try again.",
                    );
                  } finally {
                    setDownloading(false);
                  }
                })();
              }}
            >
              {downloading ? "Preparing PDF…" : "Download PDF"}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={() => {
                // Wait a tick so images are painted before the print dialog opens.
                window.requestAnimationFrame(() => {
                  window.setTimeout(() => window.print(), 50);
                });
              }}
            >
              Print
            </button>
          </div>
          <p className="admin-field__hint">
            The PDF uses the saved record and signatory settings, not unsaved edits in
            this form. Records that are not issued are stamped DRAFT; revoked ones are
            stamped REVOKED.
          </p>
        </form>

        <CertificatePreview fields={fields} />
      </div>

      <Modal
        open={bulkOpen}
        title="Issue multiple certificates"
        onClose={() => setBulkOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setBulkOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn"
              disabled={busy || bulkIds.length === 0}
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  try {
                    await bulkIssueCertificates(bulkIds);
                    setBulkOpen(false);
                    setBulkIds([]);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Bulk issue
            </button>
          </>
        }
      >
        <div style={{ display: "grid", gap: 8 }}>
          <p className="admin-field__hint">
            Select certification records (not students).
          </p>
          {records
            .filter((item) => item.status === "pending" || item.status === "draft")
            .map((item) => (
              <label
                key={item.id}
                style={{ display: "flex", gap: 8, alignItems: "center" }}
              >
                <input
                  type="checkbox"
                  checked={bulkIds.includes(item.id)}
                  onChange={(event) =>
                    setBulkIds((prev) =>
                      event.target.checked
                        ? [...prev, item.id]
                        : prev.filter((id) => id !== item.id),
                    )
                  }
                />
                {students.find((studentItem) => studentItem.id === item.studentId)
                  ?.name ?? "Student"}{" "}
                · {item.certificateNo || item.id}
              </label>
            ))}
          {records.filter((item) => item.status === "pending" || item.status === "draft")
            .length === 0 ? (
            <p className="admin-field__hint">No pending/draft records to issue.</p>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
