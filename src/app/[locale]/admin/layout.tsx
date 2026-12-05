import type { Metadata } from "next";
import { AdminProvider } from "@/admin/store/AdminProvider";
import "@/admin/admin.css";

/** Admin is client-session driven; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s | TchristsFoM Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminProvider>{children}</AdminProvider>;
}
