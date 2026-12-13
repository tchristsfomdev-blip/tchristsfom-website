"use client";

import { Link } from "@/i18n/navigation";
import { useParams, useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, Drawer, EmptyState, Field, Modal, Tabs } from "@/admin/components/ui";
import { formatCertificateDate, initials } from "@/admin/lib/format";
import { useAdmin } from "@/admin/store/AdminProvider";
import { RNR_LABEL, RNR_OPTIONS, type RenewalFlag } from "@/admin/types";

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const {
    students,
    records,
    certifications,
    activity,
    updateStudent,
    deleteStudent,
    addCertificationToStudent,
    revokeCertificate,
    loadStudentActivity,
    canDelete,
    canRevoke,
  } = useAdmin();
  const student = students.find((item) => item.id === id);
  const studentRecords = records.filter((record) => record.studentId === id);
  const events = activity.filter((item) => item.studentId === id);
  const [tab, setTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(search.get("edit") === "1");
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName] = useState(student?.name ?? "");
  const [email, setEmail] = useState(student?.email ?? "");
  const [phone, setPhone] = useState(student?.phone ?? "");
  const [studentIdValue, setStudentIdValue] = useState(student?.studentId ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(student?.dateOfBirth ?? "");
  const [busy, setBusy] = useState(false);
  const [formStudent, setFormStudent] = useState(student);
  if (student && student !== formStudent) {
    setFormStudent(student);
    setName(student.name);
    setEmail(student.email);
    setPhone(student.phone);
    setStudentIdValue(student.studentId ?? "");
    setDateOfBirth(student.dateOfBirth ?? "");
  }

  useEffect(() => {
    if (!id) return;
    void loadStudentActivity(id).catch(() => undefined);
  }, [id, loadStudentActivity]);

  const primary = studentRecords[0];
  const formDefaults = useMemo(
    () => ({
      certificationId: certifications[0]?.id ?? "",
      duration: certifications[0]?.defaultDuration ?? "6 Months",
      startDate: "",
      completionDate: "",
      rNr: "NR" as RenewalFlag,
      remarks: "",
    }),
    [certifications],
  );
  const [certForm, setCertForm] = useState(formDefaults);

  if (!student) {
    return (
      <EmptyState
        title="Student not found"
        body="This record may have been deleted, or data is still loading."
        action={
          <Link href="/admin/students" className="admin-btn">
            Back to students
          </Link>
        }
      />
    );
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/admin", label: "Dashboard" },
          { href: "/admin/students", label: "Students" },
          { label: student.name },
        ]}
      />

      <div
        className="admin-card admin-card__body"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: "0.9rem", alignItems: "center" }}>
          <div
            aria-hidden
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              display: "grid",
              placeItems: "center",
              background: "color-mix(in srgb, var(--admin-gold) 20%, transparent)",
              fontWeight: 700,
            }}
          >
            {initials(student.name)}
          </div>
          <div>
            <h1 className="admin-page-title">{student.name}</h1>
            <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
              <Badge status={primary?.status ?? "pending"} />
              <span className="admin-field__hint">{student.email || "No email"}</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => setEditOpen(true)}
          >
            Edit
          </button>
          <Link
            href={`/admin/certificates?student=${student.id}${primary ? `&record=${primary.id}` : ""}`}
            className="admin-btn"
          >
            Generate certificate
          </Link>
          {canDelete ? (
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      <div style={{ marginTop: "1.25rem" }}>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: "overview", label: "Overview" },
            { id: "certifications", label: "Certifications" },
            { id: "activity", label: "Activity" },
          ]}
        />

        {tab === "overview" ? (
          <div className="admin-card admin-card__body admin-grid-2">
            <div>
              <h2 className="admin-section-title">Personal</h2>
              <p>Email: {student.email || "—"}</p>
              <p>Phone: {student.phone || "—"}</p>
              <p>Student ID: {student.studentId || "—"}</p>
              <p>
                Date of birth:{" "}
                {student.dateOfBirth ? formatCertificateDate(student.dateOfBirth) : "—"}
              </p>
              <p>Created: {formatCertificateDate(student.createdAt)}</p>
            </div>
            <div>
              <h2 className="admin-section-title">Register</h2>
              <p>Sr No: {primary?.srNo ?? "—"}</p>
              <p>
                R / NR:{" "}
                {primary?.rNr ? `${primary.rNr} — ${RNR_LABEL[primary.rNr]}` : "—"}
              </p>
              <p style={{ wordBreak: "break-word" }}>
                Certificate No.: {primary?.certificateNo ?? "—"}
              </p>
              <p>Remarks: {primary?.remarks || "—"}</p>
            </div>
          </div>
        ) : null}

        {tab === "certifications" ? (
          <div className="admin-card">
            <div
              className="admin-card__body"
              style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
            >
              <h2 className="admin-section-title">Certifications</h2>
              <button
                type="button"
                className="admin-btn"
                onClick={() => setAddOpen(true)}
              >
                + Add certification
              </button>
            </div>
            {studentRecords.length === 0 ? (
              <EmptyState
                title="No certifications yet"
                body="Assign a programme to this student."
              />
            ) : (
              <div className="admin-table-wrap" style={{ border: 0, borderRadius: 0 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Duration</th>
                      <th>Start</th>
                      <th>Completion</th>
                      <th>Certificate No.</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentRecords.map((record) => (
                      <tr key={record.id}>
                        <td>
                          {certifications.find(
                            (item) => item.id === record.certificationId,
                          )?.title ?? "—"}
                        </td>
                        <td>{record.duration}</td>
                        <td>{formatCertificateDate(record.startDate)}</td>
                        <td>{formatCertificateDate(record.completionDate)}</td>
                        <td
                          style={{
                            maxWidth: 180,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {record.certificateNo}
                        </td>
                        <td>
                          <Badge status={record.status} />
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            <Link
                              href={`/admin/certificates?student=${student.id}&record=${record.id}`}
                              className="admin-btn admin-btn--ghost admin-btn--sm"
                            >
                              Preview
                            </Link>
                            <button
                              type="button"
                              className="admin-btn admin-btn--ghost admin-btn--sm"
                              onClick={() => window.print()}
                            >
                              Download PDF
                            </button>
                            {canRevoke ? (
                              <button
                                type="button"
                                className="admin-btn admin-btn--ghost admin-btn--sm"
                                onClick={() => void revokeCertificate(record.id)}
                              >
                                Revoke
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        {tab === "activity" ? (
          <div className="admin-card admin-card__body">
            {events.length === 0 ? (
              <EmptyState
                title="No activity yet"
                body="Edits and certificate events will appear here."
              />
            ) : (
              <div className="admin-timeline">
                {events.map((event) => (
                  <article key={event.id}>
                    <i />
                    <div>
                      <strong>{event.label}</strong>
                      <p className="admin-field__hint">
                        {formatCertificateDate(event.at)} · {event.detail}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      <Drawer
        open={editOpen}
        title="Edit student"
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setEditOpen(false)}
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
                    await updateStudent(student.id, {
                      name,
                      email,
                      phone,
                      studentId: studentIdValue,
                      dateOfBirth,
                    });
                    setEditOpen(false);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Save
            </button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "0.85rem" }}>
          <Field label="Name" htmlFor="edit-name">
            <input
              id="edit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field label="Email" htmlFor="edit-email">
            <input
              id="edit-email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Phone" htmlFor="edit-phone">
            <input
              id="edit-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Student ID" htmlFor="edit-student-id">
            <input
              id="edit-student-id"
              value={studentIdValue}
              onChange={(event) => setStudentIdValue(event.target.value)}
              maxLength={40}
            />
          </Field>
          <Field label="Date of birth" htmlFor="edit-dob">
            <input
              id="edit-dob"
              type="date"
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
            />
          </Field>
        </div>
      </Drawer>

      <Modal
        open={addOpen}
        title="Add certification"
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  if (!certForm.startDate || !certForm.completionDate) return;
                  setBusy(true);
                  try {
                    await addCertificationToStudent(student.id, certForm);
                    setAddOpen(false);
                    setTab("certifications");
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Add
            </button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "0.85rem" }}>
          <Field label="Certification">
            <select
              value={certForm.certificationId}
              onChange={(event) => {
                const programme = certifications.find(
                  (item) => item.id === event.target.value,
                );
                setCertForm((prev) => ({
                  ...prev,
                  certificationId: event.target.value,
                  duration: programme?.defaultDuration ?? prev.duration,
                }));
              }}
            >
              {certifications.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Duration">
            <input
              value={certForm.duration}
              onChange={(event) =>
                setCertForm((prev) => ({ ...prev, duration: event.target.value }))
              }
            />
          </Field>
          <div className="admin-grid-2">
            <Field label="Start date">
              <input
                type="date"
                value={certForm.startDate}
                onChange={(event) =>
                  setCertForm((prev) => ({ ...prev, startDate: event.target.value }))
                }
              />
            </Field>
            <Field label="Completion date">
              <input
                type="date"
                value={certForm.completionDate}
                onChange={(event) =>
                  setCertForm((prev) => ({ ...prev, completionDate: event.target.value }))
                }
              />
            </Field>
          </div>
          <Field label="R / NR (CPD-UK regulation)">
            <select
              value={certForm.rNr}
              onChange={(event) =>
                setCertForm((prev) => ({
                  ...prev,
                  rNr: event.target.value as RenewalFlag,
                }))
              }
            >
              {RNR_OPTIONS.map((flag) => (
                <option key={flag} value={flag}>
                  {flag} — {RNR_LABEL[flag]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Remarks">
            <input
              value={certForm.remarks}
              onChange={(event) =>
                setCertForm((prev) => ({ ...prev, remarks: event.target.value }))
              }
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={confirmDelete}
        title="Delete this student?"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  try {
                    await deleteStudent(student.id);
                    router.push("/admin/students");
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Delete
            </button>
          </>
        }
      >
        <p>Only admins can delete. This is a soft-delete on the server.</p>
      </Modal>
    </>
  );
}
