"use client";

import { useMemo, useState } from "react";
import { Download, Upload } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { EmptyState, Stepper } from "@/admin/components/ui";
import {
  downloadSampleTemplate,
  parseRegisterFile,
  type BulkRow,
} from "@/admin/lib/excel";
import { useAdmin } from "@/admin/store/AdminProvider";

export default function BulkUploadPage() {
  const { records, importFile, toast } = useAdmin();
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [importValidOnly, setImportValidOnly] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [imported, setImported] = useState(0);
  const [failed, setFailed] = useState(0);
  const [dragging, setDragging] = useState(false);

  const existing = useMemo(
    () => new Set(records.map((record) => record.certificateNo)),
    [records],
  );
  const valid = rows.filter((row) => row.errors.length === 0);
  const invalid = rows.filter((row) => row.errors.length > 0);

  const onFile = async (next: File | null) => {
    if (!next) return;
    if (!/\.(xlsx|csv)$/i.test(next.name)) {
      toast("error", "Use an .xlsx or .csv file.");
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      toast("error", "File must be 5MB or smaller.");
      return;
    }
    const buffer = await next.arrayBuffer();
    const parsed = parseRegisterFile(buffer, existing);
    setFile(next);
    setRows(parsed);
    setStep(1);
    setDone(false);
    setProgress(0);
  };

  const runImport = async () => {
    if (!file) {
      toast("error", "Choose a file first.");
      return;
    }
    if (!importValidOnly && invalid.length > 0) {
      toast("error", "Fix invalid rows or enable “Import valid rows only”.");
      return;
    }
    if (importValidOnly && valid.length === 0) {
      toast("error", "No valid rows to import.");
      return;
    }
    setStep(2);
    setProgress(30);
    try {
      const result = await importFile(file, importValidOnly);
      setImported(result.imported);
      setFailed(result.failed);
      setProgress(100);
      setDone(true);
    } catch {
      setStep(1);
      setProgress(0);
    }
  };

  const downloadErrors = () => {
    const blob = new Blob(
      [
        ["Row", "Errors", "Name", "Certificate Number"].join(",") +
          "\n" +
          invalid
            .map((row) =>
              [
                row.rowNumber,
                `"${row.errors.join("; ")}"`,
                row.name,
                row.certificateNumber,
              ].join(","),
            )
            .join("\n"),
      ],
      { type: "text/csv" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "bulk-upload-errors.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/admin", label: "Dashboard" },
          { href: "/admin/students", label: "Students" },
          { label: "Bulk upload" },
        ]}
      />
      <h1 className="admin-page-title">Bulk upload</h1>
      <p className="admin-page-lead">
        Match the CPD Certificate Register columns. Blank rows are ignored. By default the
        API imports nothing if any row is invalid.
      </p>

      <div style={{ marginTop: "1.25rem" }}>
        <Stepper steps={["Upload", "Preview & validate", "Import"]} current={step} />
      </div>

      {step === 0 ? (
        <div className="admin-card admin-card__body">
          <label
            className={`admin-dropzone${dragging ? "is-active" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void onFile(event.dataTransfer.files?.[0] ?? null);
            }}
          >
            <Upload size={28} />
            <strong>Drop .xlsx or .csv here</strong>
            <span>or click to choose a file</span>
            <input
              type="file"
              accept=".xlsx,.csv"
              hidden
              onChange={(event) => void onFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            style={{ marginTop: "1rem" }}
            onClick={() => downloadSampleTemplate()}
          >
            <Download size={16} /> Download sample template
          </button>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="admin-card">
          <div
            className="admin-card__body"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              justifyContent: "space-between",
            }}
          >
            <div>
              <h2 className="admin-section-title">Preview</h2>
              <p className="admin-page-lead">
                {valid.length} valid, {invalid.length} with errors
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <input
                  type="checkbox"
                  checked={importValidOnly}
                  onChange={(event) => setImportValidOnly(event.target.checked)}
                />
                Import valid rows only
              </label>
              {invalid.length ? (
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={downloadErrors}
                >
                  Download error report
                </button>
              ) : null}
              <button
                type="button"
                className="admin-btn admin-btn--secondary admin-btn--sm"
                onClick={() => setStep(0)}
              >
                Back
              </button>
              <button
                type="button"
                className="admin-btn"
                onClick={() => void runImport()}
              >
                Import
              </button>
            </div>
          </div>
          {rows.length === 0 ? (
            <EmptyState
              title="No rows found"
              body="The file had no usable register rows."
            />
          ) : (
            <div className="admin-table-wrap" style={{ border: 0, borderRadius: 0 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Name</th>
                    <th>Certification</th>
                    <th>Certificate No.</th>
                    <th>Issues</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.rowNumber}
                      style={
                        row.errors.length
                          ? { background: "var(--admin-danger-bg)" }
                          : undefined
                      }
                    >
                      <td>{row.rowNumber}</td>
                      <td>{row.name || "—"}</td>
                      <td>{row.certification || "—"}</td>
                      <td
                        style={{
                          maxWidth: 220,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {row.certificateNumber || "—"}
                      </td>
                      <td>{row.errors.join("; ") || "Ready"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="admin-card admin-card__body">
          <h2 className="admin-section-title">
            {done ? "Import complete" : "Importing…"}
          </h2>
          <div className="admin-progress" style={{ marginTop: "1rem" }}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="admin-page-lead" style={{ marginTop: "0.75rem" }}>
            {done
              ? `Imported ${imported}. Failed ${failed}.`
              : "Please keep this tab open."}
          </p>
          {done ? (
            <Link
              href="/admin/students"
              className="admin-btn"
              style={{ marginTop: "1rem" }}
            >
              View students
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
