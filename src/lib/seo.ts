import type { Metadata } from "next";
import { siteImages } from "@/config/media";
import { siteConfig } from "@/config/site";
import { routing, type Locale } from "@/i18n/routing";

/**
 * SEO helpers: canonical + hreflang alternates, Open Graph / Twitter cards
 * and JSON-LD structured data. Canonical URLs always use the production
 * origin so previews and staging never compete with www.tchrists.com.
 */

export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL &&
  !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://www.tchrists.com"
).replace(/\/$/, "");

const OG_LOCALE: Record<Locale, string> = { en: "en_GB", ar: "ar_AE", ml: "ml_IN" };
const HREFLANG: Record<Locale, string> = { en: "en-GB", ar: "ar", ml: "ml" };

function asLocale(value: string): Locale {
  return (routing.locales as readonly string[]).includes(value)
    ? (value as Locale)
    : "en";
}

/** Public path for a locale ("as-needed" prefix: English has none). */
export function localePath(locale: string, path = "/"): string {
  const clean = path === "/" ? "" : path.replace(/\/$/, "");
  const loc = asLocale(locale);
  if (loc === routing.defaultLocale) return clean || "/";
  return `/${loc}${clean}`;
}

export function absoluteUrl(locale: string, path = "/"): string {
  const p = localePath(locale, path);
  return `${SITE_ORIGIN}${p === "/" ? "/" : p}`;
}

/** hreflang map for one path, including x-default. */
export function languageAlternates(path = "/"): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[HREFLANG[loc]] = absoluteUrl(loc, path);
  }
  languages["x-default"] = absoluteUrl(routing.defaultLocale, path);
  return languages;
}

type PageMetaInput = {
  locale: string;
  /** Path without the locale prefix, e.g. "/courses/hr-payroll-management". */
  path: string;
  title: string;
  description: string;
  /** Use the title as-is instead of the "%s | TchristsFoM" template. */
  absoluteTitle?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  image?: { src: string; alt?: string; width?: number; height?: number };
};

export function pageMetadata({
  locale,
  path,
  title,
  description,
  absoluteTitle = false,
  type = "website",
  publishedTime,
  image,
}: PageMetaInput): Metadata {
  const loc = asLocale(locale);
  const url = absoluteUrl(loc, path);
  const fullTitle = absoluteTitle ? title : `${title} | ${siteConfig.brandName}`;
  const ogImage = image ?? siteImages.hero;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      type,
      url,
      siteName: siteConfig.tradingName,
      title: fullTitle,
      description,
      locale: OG_LOCALE[loc],
      alternateLocale: routing.locales.filter((l) => l !== loc).map((l) => OG_LOCALE[l]),
      images: [
        {
          url: `${SITE_ORIGIN}${ogImage.src}`,
          alt: ogImage.alt,
          width: ogImage.width,
          height: ogImage.height,
        },
      ],
      ...(type === "article" && publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [`${SITE_ORIGIN}${ogImage.src}`],
    },
  };
}

/* ----------------------------- JSON-LD ----------------------------- */

const ORG_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

export function organizationJsonLd() {
  const c = siteConfig.contact;
  return {
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORG_ID,
    name: siteConfig.tradingName,
    legalName: siteConfig.legalName,
    alternateName: siteConfig.brandName,
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}${siteConfig.logo.src}`,
    image: `${SITE_ORIGIN}${siteConfig.logo.src}`,
    description: siteConfig.description,
    slogan: siteConfig.businessTagline,
    foundingDate: String(siteConfig.foundedYear),
    email: c.email,
    telephone: c.primaryPhone,
    areaServed: ["AE", "IN", "GB", "IQ", "QA", "SA"],
    address: [
      {
        "@type": "PostalAddress",
        streetAddress: "Sharjah Media City (Shams), PO Box 515000",
        addressLocality: "Sharjah",
        addressCountry: "AE",
      },
      {
        "@type": "PostalAddress",
        streetAddress: "Behind Sacred Heart Church, Convent Road, Perinchery",
        addressLocality: "Thrissur",
        postalCode: "680306",
        addressRegion: "Kerala",
        addressCountry: "IN",
      },
    ],
    contactPoint: c.phones.map((p) => ({
      "@type": "ContactPoint",
      telephone: p.value,
      contactType: "customer service",
      areaServed:
        p.label === "UK"
          ? "GB"
          : p.label === "UAE"
            ? "AE"
            : p.label === "India"
              ? "IN"
              : "IQ",
      availableLanguage: ["English", "Arabic", "Malayalam"],
    })),
    sameAs: siteConfig.social.map((s) => s.href),
  };
}

export function websiteJsonLd(locale: string) {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_ORIGIN}/`,
    name: siteConfig.tradingName,
    alternateName: siteConfig.brandName,
    inLanguage: HREFLANG[asLocale(locale)],
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbJsonLd(
  locale: string,
  items: { name: string; path: string }[],
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(locale, item.path),
    })),
  };
}

export function faqJsonLd(faqs: readonly { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function courseJsonLd(
  locale: string,
  course: { slug: string; title: string; shortDescription: string },
) {
  return {
    "@type": "Course",
    "@id": `${absoluteUrl(locale, `/courses/${course.slug}`)}#course`,
    name: course.title,
    description: course.shortDescription,
    url: absoluteUrl(locale, `/courses/${course.slug}`),
    inLanguage: HREFLANG[asLocale(locale)],
    provider: { "@id": ORG_ID },
  };
}

export function serviceJsonLd(
  locale: string,
  service: { slug: string; title: string; description: string },
) {
  return {
    "@type": "Service",
    name: service.title,
    description: service.description,
    url: absoluteUrl(locale, `/services/${service.slug}`),
    provider: { "@id": ORG_ID },
    areaServed: ["AE", "IN", "GB", "IQ", "QA", "SA"],
  };
}

export function articleJsonLd(
  locale: string,
  post: { slug: string; title: string; excerpt: string; date: string; author?: string },
) {
  const url = absoluteUrl(locale, `/blog/${post.slug}`);
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    url,
    mainEntityOfPage: url,
    inLanguage: HREFLANG[asLocale(locale)],
    author: post.author ? { "@type": "Person", name: post.author } : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    image: `${SITE_ORIGIN}${siteImages.hero.src}`,
  };
}

/** Wrap one or more nodes in a single @graph document. */
export function jsonLdGraph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
