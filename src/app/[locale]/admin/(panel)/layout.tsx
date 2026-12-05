import { AdminShell } from "@/admin/components/AdminShell";

/** Client shell uses pathname/search params; do not force instant validation. */
export const instant = false;

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  // No Suspense boundary here — wrapping client pages in Suspense was causing
  // Next.js to drop segments and spend seconds on instant-navigation checks.
  return <AdminShell>{children}</AdminShell>;
}
