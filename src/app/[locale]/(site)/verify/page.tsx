import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localizeSite } from "@/i18n/content";
import { Section } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { HeroMotion } from "@/components/motion/HeroMotion";
import { VerificationForm } from "@/components/verify/VerificationForm";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const site = localizeSite(locale);
  return pageMetadata({
    locale,
    path: "/verify",
    title: site.pages.verify.title,
    description: site.pages.verify.description,
  });
}

export default function VerifyPage({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <Suspense fallback={null}>
      <VerifyContent params={params} />
    </Suspense>
  );
}

async function VerifyContent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <CachedVerify locale={locale} />;
}

async function CachedVerify({ locale }: { locale: string }) {
  "use cache";
  cacheLife("max");
  const t = await getTranslations({ locale, namespace: "verify" });
  const site = localizeSite(locale);
  const steps = [t("step1"), t("step2"), t("step3")];

  return (
    <>
      <Section className="verify-hero" labelledBy="verify-h1">
        <HeroMotion>
          <div className="verify-hero__top" data-hero="eyebrow">
            <Link href="/" className="verify-back-link">
              <Icon name="arrow-right" className="verify-back-link__icon size-3.5" />
              <span>{t("backHome")}</span>
            </Link>
            <span className="verify-badge">
              <Icon name="shield" className="size-3.5" />
              <span>{t("eyebrow")}</span>
            </span>
          </div>
          <div className="verify-hero__head">
            <h1 id="verify-h1" className="verify-hero__title" data-hero="title">
              {site.pages.verify.title}
            </h1>
            <p className="verify-hero__lead" data-hero="body">
              {site.pages.verify.description}
            </p>
          </div>
          <ul className="verify-hero__meta" data-hero="cta">
            <li>
              <Icon name="clock" className="size-3.5" />
              <span>{t("instantCheck")}</span>
            </li>
            <li>
              <Icon name="check" className="size-3.5" />
              <span>{t("privacyFirst")}</span>
            </li>
            <li>
              <Icon name="shield" className="size-3.5" />
              <span>{t("secureLink")}</span>
            </li>
          </ul>
        </HeroMotion>
      </Section>

      <Section className="verify-workspace" labelledBy="verify-form-heading">
        <div className="verify-grid">
          <VerificationForm />
          <aside className="verify-rail" aria-labelledby="verify-how-heading">
            <div className="verify-rail__card">
              <div className="verify-rail__head">
                <p className="eyebrow">{t("portalTitle")}</p>
                <h2 id="verify-how-heading">{t("howTitle")}</h2>
                <p>{t("howLead")}</p>
              </div>
              <ol className="verify-timeline">
                {steps.map((step, index) => (
                  <li key={step}>
                    <span className="verify-timeline__num">0{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="verify-scope">
              <h3>{t("disclosedTitle")}</h3>
              <ul>
                <li>
                  <span className="verify-scope__icon verify-scope__icon--ok">
                    <Icon name="check" className="size-3.5" />
                  </span>
                  <span>{t("disclosedItems")}</span>
                </li>
                <li>
                  <span className="verify-scope__icon">
                    <Icon name="shield" className="size-3.5" />
                  </span>
                  <span>{t("protectedItems")}</span>
                </li>
              </ul>
              <p className="verify-note">{t("httpsNote")}</p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
