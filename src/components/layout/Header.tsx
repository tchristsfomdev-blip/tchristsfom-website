"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { Link, usePathname } from "@/i18n/navigation";
import { getCampusPages } from "@/content/campus";
import { localizeCourses, localizeServices } from "@/i18n/content";
import { siteConfig } from "@/config/site";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/layout/Logo";
import { NavDropdown } from "@/components/layout/NavDropdown";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { Icon } from "@/components/ui/Icon";
import { Magnetic } from "@/components/motion/Magnetic";

const navLabel = {
  "/about": "about",
  "/services": "services",
  "/campus": "campus",
  "/courses": "courses",
  "/verify": "verify",
  "/blog": "insights",
  "/contact": "contact",
} as const;

export function Header() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("ui");
  const services = localizeServices(locale);
  const courses = localizeCourses(locale);
  const campus = getCampusPages(locale);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const open = menuPath === pathname;

  const primaryNavItems = siteConfig.nav.filter((item) => item.href !== "/verify");
  const verifyActive = pathname === "/verify" || pathname.startsWith("/verify/");

  useLenis((lenis) => {
    const y = lenis.scroll;
    setScrolled(y > 8);
    setHidden(y > 96 && y > lastY.current);
    lastY.current = y;
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > 96 && y > lastY.current);
      lastY.current = y;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerClass = [
    "site-header",
    scrolled ? "is-scrolled" : "",
    hidden && !open ? "is-hidden" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={headerClass}>
      <Container className="site-header__inner">
        <Logo />
        <nav className="primary-nav" aria-label={t("primary")}>
          {primaryNavItems.map((item) =>
            item.href === "/services" ? (
              <NavDropdown
                key={item.href}
                label={t("services")}
                href="/services"
                allLabel={t("allServices")}
                items={services}
              />
            ) : item.href === "/courses" ? (
              <NavDropdown
                key={item.href}
                label={t("courses")}
                href="/courses"
                allLabel={t("allCourses")}
                items={courses}
              />
            ) : item.href === "/campus" ? (
              <NavDropdown
                key={item.href}
                label={t("campus")}
                href="/campus"
                allLabel={t("allCampus")}
                items={campus}
              />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {t(navLabel[item.href as keyof typeof navLabel] ?? "home")}
              </Link>
            ),
          )}
        </nav>
        <div className="header-actions">
          <Link
            href="/verify"
            className="header-verify"
            aria-current={verifyActive ? "page" : undefined}
            prefetch={true}
          >
            <Icon name="shield" className="header-verify__icon size-3.5" />
            <span>{t("verifyStudent")}</span>
          </Link>
          <LocaleSwitcher />
          <Magnetic className="header-cta">
            <Link href={siteConfig.cta.href} className="cta header-cta__link">
              {t("enquire")}
              <Icon name="arrow-right" className="size-3.5" />
            </Link>
          </Magnetic>
          <button
            type="button"
            className="menu-button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setMenuPath(pathname)}
          >
            <span className="sr-only">{t("openMenu")}</span>
            <MenuIcon />
          </button>
        </div>
      </Container>
      <nav className="nav-fallback" aria-label={t("primary")}>
        {siteConfig.nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="nav-link"
            aria-current={pathname === item.href ? "page" : undefined}
            prefetch={item.href === "/verify" ? true : undefined}
          >
            {t(navLabel[item.href as keyof typeof navLabel] ?? "home")}
          </Link>
        ))}
        <Link href={siteConfig.cta.href} className="cta mt-2">
          {t("enquire")}
        </Link>
      </nav>
      <MobileMenu open={open} onClose={() => setMenuPath(null)} />
    </header>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
