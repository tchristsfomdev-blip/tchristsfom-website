"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Search } from "lucide-react";
import { useAdmin } from "../store/AdminProvider";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/students/new", label: "Add student" },
  { href: "/admin/students/upload", label: "Bulk upload" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/courses", label: "Create course" },
  { href: "/admin/certificates", label: "Generate certificate" },
  { href: "/admin/register", label: "Certificate register" },
  { href: "/admin/terms", label: "Terms & conditions" },
  { href: "/admin/settings", label: "Settings" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { students, records, certifications, canManageSettings } = useAdmin();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pageHits = links
      .filter((link) => {
        if (
          !canManageSettings &&
          (link.href === "/admin/terms" || link.href === "/admin/settings")
        ) {
          return false;
        }
        if (!canManageSettings && link.label === "Create course") return false;
        return !q || link.label.toLowerCase().includes(q);
      })
      .map((link) => ({ ...link, kind: "Page" }));
    const studentHits = students
      .filter((student) => !q || student.name.toLowerCase().includes(q))
      .slice(0, 6)
      .map((student) => ({
        href: `/admin/students/${student.id}`,
        label: student.name,
        kind: "Student",
      }));
    const certHits = certifications
      .filter((cert) => !q || cert.title.toLowerCase().includes(q))
      .slice(0, 4)
      .map((cert) => ({
        href: "/admin/courses",
        label: cert.title,
        kind: "Programme",
      }));
    const numberHits = records
      .filter((record) => !q || record.certificateNo.toLowerCase().includes(q))
      .slice(0, 4)
      .map((record) => ({
        href: `/admin/students/${record.studentId}`,
        label: record.certificateNo,
        kind: "Certificate",
      }));
    return [...pageHits, ...studentHits, ...certHits, ...numberHits];
  }, [canManageSettings, certifications, query, records, students]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((index) => Math.max(index - 1, 0));
      }
      if (event.key === "Enter" && results[active]) {
        router.push(results[active].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose, open, results, router]);

  if (!open) return null;

  return (
    <div className="admin-command" role="presentation" onClick={onClose}>
      <div
        className="admin-command__panel"
        role="dialog"
        aria-label="Global search"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            paddingInline: "0.75rem",
          }}
        >
          <Search size={16} aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder="Search students, certificates, pages…"
            aria-label="Search"
          />
        </div>
        <div className="admin-command__list">
          {results.length === 0 ? (
            <p style={{ padding: "1rem", color: "var(--admin-muted)" }}>No matches.</p>
          ) : (
            results.map((item, index) => (
              <button
                key={`${item.href}-${item.label}`}
                type="button"
                className={index === active ? "is-active" : undefined}
                onMouseEnter={() => setActive(index)}
                onClick={() => {
                  router.push(item.href);
                  onClose();
                }}
              >
                <span style={{ color: "var(--admin-muted)", minWidth: "5.5rem" }}>
                  {item.kind}
                </span>
                <span>{item.label}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
