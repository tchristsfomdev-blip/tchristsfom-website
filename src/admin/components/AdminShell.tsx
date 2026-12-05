"use client";

import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  Users,
  ScrollText,
} from "lucide-react";
import { useAdmin } from "../store/AdminProvider";
import { CommandPalette } from "./CommandPalette";
import { ToastHost } from "./ui";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/courses", label: "Courses", icon: BookOpen },
  { href: "/admin/certificates", label: "Certificate generator", icon: Award },
  { href: "/admin/register", label: "Certificate register", icon: FileSpreadsheet },
  { href: "/admin/terms", label: "Terms & conditions", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, logout, theme, setTheme, canManageSettings } = useAdmin();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [navPath, setNavPath] = useState(pathname);
  if (pathname !== navPath) {
    setNavPath(pathname);
    setMobileOpen(false);
    setProfileOpen(false);
  }

  useEffect(() => {
    if (ready && !session) router.replace("/admin/login");
  }, [ready, router, session]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!ready || !session) {
    return (
      <div className="admin-root" data-theme={theme}>
        <div className="admin-content">
          <div className="admin-card admin-card__body">
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div className="admin-skeleton" style={{ height: 24, width: "40%" }} />
              <div className="admin-skeleton" style={{ height: 120 }} />
            </div>
          </div>
          {/* Keep route children mounted so Next can validate the segment. */}
          <div hidden>{children}</div>
        </div>
      </div>
    );
  }

  const visibleNav = nav.filter((item) => {
    if (
      (item.href === "/admin/terms" || item.href === "/admin/settings") &&
      !canManageSettings
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="admin-root" data-theme={theme}>
      <div
        className={`admin-shell${collapsed ? "is-collapsed" : ""}${mobileOpen ? "is-sidebar-open" : ""}`}
      >
        <aside className="admin-sidebar" aria-label="Admin">
          <div className="admin-brand">
            <Image src="/images/logo.png" alt="" width={36} height={36} />
            {!collapsed ? (
              <div className="admin-brand__text">
                <strong>TchristsFoM</strong>
                <span>Admin panel</span>
              </div>
            ) : null}
          </div>
          <nav className="admin-nav">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={active ? "is-active" : undefined}
                  title={item.label}
                >
                  <Icon size={18} aria-hidden />
                  {!collapsed ? <span className="label">{item.label}</span> : null}
                </Link>
              );
            })}
          </nav>
          <button
            type="button"
            className="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            {!collapsed ? "Collapse" : null}
          </button>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <button
              type="button"
              className="admin-btn admin-btn--secondary admin-btn--sm"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label="Open menu"
            >
              <Menu size={16} />
            </button>
            <button
              type="button"
              className="admin-search"
              style={{ flex: 1, maxWidth: "28rem", cursor: "text" }}
              onClick={() => setCommandOpen(true)}
            >
              <Search size={16} aria-hidden />
              <span>Search students, certificates…</span>
              <kbd style={{ marginLeft: "auto", fontSize: 11 }}>⌘K</kbd>
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--ghost admin-btn--sm"
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <div className="admin-menu">
              <button
                type="button"
                className="admin-btn admin-btn--secondary admin-btn--sm"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((value) => !value)}
              >
                {session.name.split(" ")[0]}
              </button>
              {profileOpen ? (
                <div className="admin-menu__panel" role="menu">
                  <div
                    style={{
                      padding: "0.55rem 0.7rem",
                      color: "var(--admin-muted)",
                      fontSize: 12,
                    }}
                  >
                    {session.email}
                    <br />
                    Role: {session.role}
                  </div>
                  <Link href="/admin/settings" prefetch={false}>
                    {canManageSettings ? "Profile & settings" : "Change password"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      void logout().finally(() => router.replace("/admin/login"));
                    }}
                  >
                    <span
                      style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                    >
                      <LogOut size={14} /> Log out
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          </header>
          <div className="admin-content">{children}</div>
        </div>
      </div>
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <ToastHost />
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ href?: string; label: string }>;
}) {
  return (
    <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`}>
          {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
          {index < items.length - 1 ? " / " : null}
        </span>
      ))}
    </nav>
  );
}
