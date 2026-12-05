"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, EmptyState, Modal } from "@/admin/components/ui";
import { formatCertificateDate } from "@/admin/lib/format";
import { useAdmin } from "@/admin/store/AdminProvider";

export default function StudentsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const {
    students,
    records,
    certifications,
    deleteStudent,
    bulkDeleteStudents,
    canDelete,
    exportRegister,
  } = useAdmin();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [columns, setColumns] = useState({
    certification: true,
    duration: true,
    completion: true,
    certificateNo: true,
    status: true,
  });

  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const certification = params.get("certification") ?? "";
  const page = Number(params.get("page") ?? "1");
  const sort = params.get("sort") ?? "srNo";
  const dir = params.get("dir") ?? "asc";

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    router.replace(`/admin/students?${next.toString()}`);
  };

  const rows = useMemo(() => {
    const joined = records.map((record) => {
      const student = students.find((item) => item.id === record.studentId);
      const programme = certifications.find((item) => item.id === record.certificationId);
      return {
        ...record,
        name: student?.name ?? "—",
        studentId: record.studentId,
        certificationTitle: programme?.title ?? "—",
      };
    });

    return joined
      .filter((row) => {
        if (
          q &&
          !`${row.name} ${row.certificateNo}`.toLowerCase().includes(q.toLowerCase())
        ) {
          return false;
        }
        if (status && row.status !== status) return false;
        if (certification && row.certificationId !== certification) return false;
        return true;
      })
      .sort((a, b) => {
        const left = String((a as Record<string, unknown>)[sort] ?? "");
        const right = String((b as Record<string, unknown>)[sort] ?? "");
        const result = left.localeCompare(right, undefined, { numeric: true });
        return dir === "desc" ? -result : result;
      });
  }, [certification, certifications, dir, q, records, sort, status, students]);

  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(page, 1), pageCount);
  const paged = rows.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key: string) => {
    if (sort === key) setParam("dir", dir === "asc" ? "desc" : "asc");
    else {
      setParam("sort", key);
      setParam("dir", "asc");
    }
  };

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/admin", label: "Dashboard" }, { label: "Students" }]}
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
          <h1 className="admin-page-title">Students</h1>
          <p className="admin-page-lead">Search, filter, and manage the CPD register.</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/admin/students/new" className="admin-btn">
            + Add student
          </Link>
          <Link href="/admin/students/upload" className="admin-btn admin-btn--secondary">
            Bulk upload
          </Link>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search admin-toolbar__grow">
          <input
            value={q}
            onChange={(event) => setParam("q", event.target.value)}
            placeholder="Search name or certificate no."
            aria-label="Search students"
          />
        </div>
        <select
          aria-label="Filter by certification"
          value={certification}
          onChange={(event) => setParam("certification", event.target.value)}
        >
          <option value="">All programmes</option>
          {certifications.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => setParam("status", event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="issued">Issued</option>
          <option value="pending">Pending</option>
          <option value="draft">Draft</option>
          <option value="revoked">Revoked</option>
        </select>
        <details>
          <summary className="admin-btn admin-btn--secondary admin-btn--sm">
            Columns
          </summary>
          <div
            className="admin-card admin-card__body"
            style={{ marginTop: 8, display: "grid", gap: 8 }}
          >
            {(Object.keys(columns) as Array<keyof typeof columns>).map((key) => (
              <label key={key} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={columns[key]}
                  onChange={(event) =>
                    setColumns((prev) => ({ ...prev, [key]: event.target.checked }))
                  }
                />
                {key}
              </label>
            ))}
          </div>
        </details>
      </div>

      {selected.length > 0 ? (
        <div className="admin-toolbar">
          <span>{selected.length} selected</span>
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={() => void exportRegister()}
          >
            Export
          </button>
          {canDelete ? (
            <button
              type="button"
              className="admin-btn admin-btn--danger admin-btn--sm"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  try {
                    await bulkDeleteStudents(selected);
                    setSelected([]);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Delete
            </button>
          ) : null}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="No students match"
            body="Try clearing filters, or add the first student to the register."
            action={
              <Link href="/admin/students/new" className="admin-btn">
                Add student
              </Link>
            }
          />
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Select all on page"
                    checked={
                      paged.every((row) => selected.includes(row.studentId)) &&
                      paged.length > 0
                    }
                    onChange={(event) => {
                      if (event.target.checked) {
                        setSelected((prev) => [
                          ...new Set([...prev, ...paged.map((row) => row.studentId)]),
                        ]);
                      } else {
                        setSelected((prev) =>
                          prev.filter((id) => !paged.some((row) => row.studentId === id)),
                        );
                      }
                    }}
                  />
                </th>
                <th>
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost admin-btn--sm"
                    onClick={() => toggleSort("srNo")}
                  >
                    Sr No
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost admin-btn--sm"
                    onClick={() => toggleSort("name")}
                  >
                    Name
                  </button>
                </th>
                {columns.certification ? <th>Certification</th> : null}
                {columns.duration ? <th>Duration</th> : null}
                {columns.completion ? <th>Completion</th> : null}
                {columns.certificateNo ? <th>Certificate No.</th> : null}
                {columns.status ? <th>Status</th> : null}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((row) => (
                <tr key={row.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.name}`}
                      checked={selected.includes(row.studentId)}
                      onChange={(event) => {
                        setSelected((prev) =>
                          event.target.checked
                            ? [...prev, row.studentId]
                            : prev.filter((id) => id !== row.studentId),
                        );
                      }}
                    />
                  </td>
                  <td>{row.srNo}</td>
                  <td>{row.name}</td>
                  {columns.certification ? <td>{row.certificationTitle}</td> : null}
                  {columns.duration ? <td>{row.duration}</td> : null}
                  {columns.completion ? (
                    <td>{formatCertificateDate(row.completionDate)}</td>
                  ) : null}
                  {columns.certificateNo ? (
                    <td
                      style={{
                        maxWidth: 220,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {row.certificateNo}
                    </td>
                  ) : null}
                  {columns.status ? (
                    <td>
                      <Badge status={row.status} />
                    </td>
                  ) : null}
                  <td>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      <Link
                        href={`/admin/students/${row.studentId}`}
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                      >
                        View
                      </Link>
                      <Link
                        href={`/admin/students/${row.studentId}?edit=1`}
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/admin/certificates?student=${row.studentId}&record=${row.id}`}
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                      >
                        Generate
                      </Link>
                      {canDelete ? (
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          onClick={() => setConfirmId(row.studentId)}
                        >
                          Delete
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

      <div className="admin-toolbar" style={{ justifyContent: "flex-end" }}>
        <button
          type="button"
          className="admin-btn admin-btn--secondary admin-btn--sm"
          disabled={current <= 1}
          onClick={() => setParam("page", String(current - 1))}
        >
          Previous
        </button>
        <span>
          Page {current} of {pageCount}
        </span>
        <button
          type="button"
          className="admin-btn admin-btn--secondary admin-btn--sm"
          disabled={current >= pageCount}
          onClick={() => setParam("page", String(current + 1))}
        >
          Next
        </button>
      </div>

      <Modal
        open={Boolean(confirmId)}
        title="Delete student?"
        onClose={() => setConfirmId(null)}
        footer={
          <>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setConfirmId(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  if (!confirmId) return;
                  setBusy(true);
                  try {
                    await deleteStudent(confirmId);
                    setConfirmId(null);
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
        <p>This soft-deletes the student on the server. Staff accounts cannot delete.</p>
      </Modal>
    </>
  );
}
