"use client";

import { Link } from "@/i18n/navigation";
import { Breadcrumbs } from "@/admin/components/AdminShell";
import { Badge } from "@/admin/components/ui";
import { formatCertificateDate } from "@/admin/lib/format";
import { useAdmin } from "@/admin/store/AdminProvider";

export default function AdminDashboardPage() {
  const { students, records, certifications, dashboard, loading } = useAdmin();

  const totals = dashboard?.totals ?? {
    students: students.length,
    certificatesIssued: records.filter((record) => record.status === "issued").length,
    pendingDraft: records.filter(
      (record) => record.status === "pending" || record.status === "draft",
    ).length,
    issuedThisMonth: 0,
  };

  const recentStudents = dashboard?.recentStudents?.length
    ? dashboard.recentStudents
    : [...students].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  const recentCertificates = dashboard?.recentCertificates?.length
    ? dashboard.recentCertificates
    : [...records]
        .filter((record) => record.status === "issued")
        .sort((a, b) => b.completionDate.localeCompare(a.completionDate))
        .slice(0, 5)
        .map((record) => ({
          id: record.id,
          studentId: record.studentId,
          studentName: students.find((item) => item.id === record.studentId)?.name,
          certificationId: record.certificationId,
          certificationTitle: certifications.find(
            (item) => item.id === record.certificationId,
          )?.title,
          status: record.status,
          completionDate: record.completionDate,
          certificateNo: record.certificateNo,
        }));

  return (
    <>
      <Breadcrumbs items={[{ label: "Dashboard" }]} />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h1 className="admin-page-title">Dashboard</h1>
          <p className="admin-page-lead">
            {loading
              ? "Loading live data…"
              : "Students, certificates, and quick actions."}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <Link href="/admin/students/new" prefetch={false} className="admin-btn">
            Add student
          </Link>
          <Link
            href="/admin/courses"
            prefetch={false}
            className="admin-btn admin-btn--secondary"
          >
            Courses
          </Link>
          <Link
            href="/admin/students/upload"
            prefetch={false}
            className="admin-btn admin-btn--secondary"
          >
            Bulk upload
          </Link>
          <Link
            href="/admin/certificates"
            prefetch={false}
            className="admin-btn admin-btn--secondary"
          >
            Generate certificate
          </Link>
        </div>
      </div>

      <div className="admin-stats" style={{ marginTop: "1.25rem" }}>
        {[
          { label: "Total students", value: totals.students },
          { label: "Certificates issued", value: totals.certificatesIssued },
          { label: "Pending / draft", value: totals.pendingDraft },
          { label: "Issued this month", value: totals.issuedThisMonth },
        ].map((stat) => (
          <div key={stat.label} className="admin-card admin-stat">
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </div>
        ))}
      </div>

      <div className="admin-split" style={{ marginTop: "1.25rem" }}>
        <section className="admin-card">
          <div
            className="admin-card__body"
            style={{ borderBottom: "1px solid var(--admin-line)" }}
          >
            <h2 className="admin-section-title">Recent students</h2>
          </div>
          {recentStudents.length === 0 ? (
            <div className="admin-card__body">
              <p className="admin-page-lead">No students yet.</p>
            </div>
          ) : (
            <ul className="admin-feed">
              {recentStudents.map((student) => (
                <li key={student.id} className="admin-feed__item">
                  <div>
                    <div className="admin-feed__title">{student.name}</div>
                    <div className="admin-feed__meta">
                      <span>Created {formatCertificateDate(student.createdAt)}</span>
                    </div>
                  </div>
                  <div className="admin-feed__action">
                    <Link
                      href={`/admin/students/${student.id}`}
                      prefetch={false}
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                    >
                      View
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-card">
          <div
            className="admin-card__body"
            style={{ borderBottom: "1px solid var(--admin-line)" }}
          >
            <h2 className="admin-section-title">Recent certificates</h2>
          </div>
          {recentCertificates.length === 0 ? (
            <div className="admin-card__body">
              <p className="admin-page-lead">No certificates issued yet.</p>
            </div>
          ) : (
            <ul className="admin-feed">
              {recentCertificates.map((record) => {
                const studentName =
                  "studentName" in record && record.studentName
                    ? record.studentName
                    : (students.find((item) => item.id === record.studentId)?.name ??
                      "—");
                const programme =
                  "certificationTitle" in record && record.certificationTitle
                    ? record.certificationTitle
                    : (certifications.find(
                        (item) =>
                          item.id ===
                          ("certificationId" in record
                            ? record.certificationId
                            : undefined),
                      )?.title ?? "—");
                return (
                  <li key={record.id} className="admin-feed__item">
                    <div>
                      <div className="admin-feed__title">{studentName}</div>
                      <div className="admin-feed__meta">
                        <span>{programme}</span>
                        <Badge status={record.status} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
