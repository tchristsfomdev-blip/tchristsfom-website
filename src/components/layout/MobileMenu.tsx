"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { Icon } from "@/components/ui/Icon";
import { getCampusPages } from "@/content/campus";
import { localizeCourses, localizeServices } from "@/i18n/content";
import { siteConfig } from "@/config/site";

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
};

const navLabel = {
  "/about": "about",
  "/services": "services",
  "/campus": "campus",
  "/courses": "courses",
  "/verify": "verify",
  "/blog": "insights",
  "/contact": "contact",
} as const;

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const t = useTranslations("ui");
  const verify = useTranslations("verify");
  const locale = useLocale();
  const pathname = usePathname();
  const services = localizeServices(locale);
  const courses = localizeCourses(locale);
  const campus = getCampusPages(locale);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const primaryItems = siteConfig.nav.filter((item) => item.href !== "/verify");
  const verifyActive = pathname === "/verify" || pathname.startsWith("/verify/");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      id="mobile-menu"
      aria-label={t("menu")}
      className="mobile-menu"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex items-center justify-between">
        <p className="font-display text-lg">{siteConfig.shortName}</p>
        <button
          ref={closeRef}
          type="button"
          className="border-line inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-4"
          data-close-menu
          onClick={onClose}
        >
          {t("close")}
        </button>
      </div>

      <Link
        href="/verify"
        className={`mobile-verify-card ${verifyActive ? "is-active" : ""}`}
        aria-current={verifyActive ? "page" : undefined}
        onClick={onClose}
        prefetch={true}
      >
        <span className="mobile-verify-card__icon">
          <Icon name="shield" className="size-4" />
        </span>
        <span className="mobile-verify-card__copy">
          <strong>{t("verifyStudent")}</strong>
          <span>{verify("eyebrow")}</span>
        </span>
        <Icon name="arrow-right" className="mobile-verify-card__arrow size-4" />
      </Link>

      <nav className="mt-6 flex flex-col" aria-label={t("primary")}>
        {primaryItems.map((item) =>
          item.href === "/services" ||
          item.href === "/courses" ||
          item.href === "/campus" ? (
            <div key={item.href} className="mobile-submenu">
              <Link href={item.href} className="nav-link text-2xl" onClick={onClose}>
                {t(navLabel[item.href])}
              </Link>
              <ul>
                {(item.href === "/services"
                  ? services
                  : item.href === "/courses"
                    ? courses
                    : campus
                ).map((entry) => (
                  <li key={entry.slug}>
                    <Link href={`${item.href}/${entry.slug}`} onClick={onClose}>
                      {entry.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link text-2xl"
              onClick={onClose}
            >
              {t(navLabel[item.href as keyof typeof navLabel] ?? "home")}
            </Link>
          ),
        )}
        <LocaleSwitcher className="mt-8" />
        <Link href={siteConfig.cta.href} className="cta mt-8 w-fit" onClick={onClose}>
          {t("enquire")}
        </Link>
      </nav>
    </dialog>
  );
}
