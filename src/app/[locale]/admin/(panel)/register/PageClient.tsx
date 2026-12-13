"use client";

import { useEffect, useState } from "react";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge, EmptyState } from "@/admin/components/ui";
import { formatCertificateDate } from "@/admin/lib/format";
import { useAdmin } from "@/admin/store/AdminProvider";
import type { RegisterRow } from "@/lib/api/types";
import { RNR_LABEL, type RenewalFlag } from "@/admin/types";

const PAGE_SIZE = 20;

export default function CertificateRegisterPage() {
  const { exportRegister, loadRegister, toast } = useAdmin();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<RegisterRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const handle = window.setTimeout(() => {
      setLoading(true);
      void loadRegister({
        q: q.trim() || undefined,
        status: status || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
        .then((result) => {
          if (cancelled) return;
          setRows(result.data);
          setTotal(result.total);
        })
        .catch(() => {
          if (cancelled) return;
          setRows([]);
          setTotal(0);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [loadRegister, page, q, status]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/admin", label: "Dashboard" },
          { label: "Certificate register" },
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
          <h1 className="admin-page-title">Certificate register</h1>
          <p className="admin-page-lead">
            Same columns as the CPD Certificate Register workbook.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="admin-btn"
            disabled={busy}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  await exportRegister();
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            Export Excel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={() => {
              window.print();
              toast("info", "Use the browser print dialog for PDF");
            }}
          >
            Export PDF
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search admin-toolbar__grow">
          <input
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
            placeholder="Search register"
            aria-label="Search register"
          />
        </div>
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="issued">Issued</option>
          <option value="pending">Pending</option>
          <option value="draft">Draft</option>
          <option value="revoked">Revoked</option>
          <option value="active">Active (legacy issued)</option>
        </select>
      </div>

      {loading ? (
        <div className="admin-card admin-card__body">
          <p className="admin-page-lead">Loading register…</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            title="Register is empty"
            body="Imported or added students appear here."
          />
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>CPD REF</th>
                <th title="R = Regulated by CPD-UK, NR = Non-regulated by CPD-UK">
                  R / NR
                </th>
                <th>Srno</th>
                <th>Certification</th>
                <th>Name</th>
                <th>Duration</th>
                <th>Start Date</th>
                <th>Completion Date</th>
                <th>Certificate Number</th>
                <th>Remarks</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.srNo}-${row.certificateNo}-${row.name}`}>
                  <td
                    style={{
                      maxWidth: 160,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {row.cpdRef}
                  </td>
                  <td title={RNR_LABEL[row.rNr as RenewalFlag] ?? undefined}>
                    {row.rNr}
                  </td>
                  <td>{row.srNo}</td>
                  <td>{row.certification}</td>
                  <td>{row.name}</td>
                  <td>{row.duration}</td>
                  <td>{formatCertificateDate(row.startDate)}</td>
                  <td>{formatCertificateDate(row.completionDate)}</td>
                  <td
                    style={{
                      maxWidth: 180,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {row.certificateNo}
                  </td>
                  <td>{row.remarks || "—"}</td>
                  <td>
                    <Badge status={row.status} />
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
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
        >
          Previous
        </button>
        <span>
          Page {page} of {pageCount}
          {total ? ` · ${total} rows` : ""}
        </span>
        <button
          type="button"
          className="admin-btn admin-btn--secondary admin-btn--sm"
          disabled={page >= pageCount || loading}
          onClick={() => setPage((current) => current + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
