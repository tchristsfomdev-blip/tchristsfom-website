import { Suspense } from "react";
import { AdminShell } from "@/admin/components/AdminShell";

/** Client shell uses pathname/search params; do not force instant validation. */
export const instant = false;

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  // usePathname suspends while prerendering /admin/students/[id], whose id
  // is unknown at build time. Search-param pages keep their own boundary.
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

function AdminShellFallback() {
  return (
    <div className="admin-root">
      <div className="admin-content">
        <div className="admin-card admin-card__body" aria-hidden>
          <div className="admin-skeleton" style={{ height: 24, width: "40%" }} />
        </div>
      </div>
    </div>
  );
}
